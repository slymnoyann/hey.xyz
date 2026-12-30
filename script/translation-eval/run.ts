/**
 * Translation quality eval: runs every post in posts.json through the real
 * translation pipeline (the Node handler, which shares its prompt, gate and
 * validation with the Edge function) against each of its target languages,
 * scores the output, and optionally compares it with a saved baseline.
 *
 *   pnpm eval:translate                              # run, save to results/
 *   pnpm eval:translate --compare script/translation-eval/baseline.json
 *   pnpm eval:translate --only tr-3,zh-1 --no-judge
 *   pnpm eval:translate --write-baseline             # replace baseline.json
 *
 * Needs DEEPSEEK_API_KEY (read from .env). The translation cache is never
 * used: every run asks the provider, so the numbers describe the prompt in
 * the working tree, not rows written by an older one.
 */
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { getLocaleLanguageName } from "../../server/getLocaleLanguageName.mjs";
import { createTranslateHandler } from "../../server/translateHandler.mjs";
import { TRANSLATION_PIPELINE_VERSION } from "../../supabase/functions/_shared/translationConstants.ts";
import { buildTranslationSystemPrompt } from "../../supabase/functions/_shared/translationCore.ts";
import { runChecks } from "./checks.ts";
import {
  compareReports,
  isCleanJob,
  type JobResult,
  type JudgeScore,
  printComparison,
  type RunReport,
  summarize
} from "./report.ts";

interface EvalPost {
  content: string;
  id: string;
  keep?: string[];
  sourceLanguage: string;
  tags: string[];
  targets: string[];
}

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "../..");
const BASELINE_PATH = join(HERE, "baseline.json");
const DEFAULT_MODEL = "deepseek-v4-flash";

const parseArgs = (argv: string[]) => {
  const args = new Map<string, string | true>();

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (!arg.startsWith("--")) {
      continue;
    }

    const next = argv[index + 1];

    if (next && !next.startsWith("--")) {
      args.set(arg.slice(2), next);
      index += 1;
    } else {
      args.set(arg.slice(2), true);
    }
  }

  return args;
};

const readDotEnv = (): Record<string, string> => {
  const path = join(ROOT, ".env");
  const values: Record<string, string> = {};

  if (!existsSync(path)) {
    return values;
  }

  for (const line of readFileSync(path, "utf8").split("\n")) {
    const match = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)\s*$/);

    if (match) {
      values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
    }
  }

  return values;
};

const git = (command: string): string => {
  try {
    return execSync(`git ${command}`, { cwd: ROOT, encoding: "utf8" }).trim();
  } catch {
    return "";
  }
};

interface UsageTotals {
  cacheHitTokens: number;
  cacheMissTokens: number;
  calls: number;
  completionTokens: number;
  repairCalls: number;
}

/**
 * The handler logs one `[translate-usage]` line per provider call. They are
 * summed here instead of printed; anything else still reaches the console.
 */
const captureUsage = (): UsageTotals => {
  const totals: UsageTotals = {
    cacheHitTokens: 0,
    cacheMissTokens: 0,
    calls: 0,
    completionTokens: 0,
    repairCalls: 0
  };
  const log = console.log.bind(console);

  console.log = (...values: unknown[]) => {
    const [first] = values;

    if (typeof first === "string" && first.startsWith("[translate-usage] ")) {
      try {
        const usage = JSON.parse(first.slice("[translate-usage] ".length));
        totals.calls += 1;
        totals.cacheHitTokens += usage.cacheHitTokens ?? 0;
        totals.cacheMissTokens += usage.cacheMissTokens ?? 0;
        totals.completionTokens += usage.completionTokens ?? 0;

        if (usage.stage !== "primary") {
          totals.repairCalls += 1;
        }
      } catch {
        // Not a usage line after all; drop it like the rest.
      }

      return;
    }

    log(...values);
  };

  return totals;
};

type Handler = ReturnType<typeof createTranslateHandler>;

/** Calls the handler the way the dev server does, without a socket. */
const translateOnce = async (
  handler: Handler,
  content: string,
  targetLocale: string
): Promise<{ body: Record<string, unknown>; status: number }> => {
  const payload = Buffer.from(JSON.stringify({ content, targetLocale }));
  const request = {
    async *[Symbol.asyncIterator]() {
      yield payload;
    },
    headers: { "x-forwarded-for": "127.0.0.1" },
    method: "POST"
  };
  const chunks: string[] = [];
  const response = {
    end(chunk?: string) {
      if (chunk) {
        chunks.push(chunk);
      }
    },
    setHeader() {},
    statusCode: 200,
    write(chunk: string) {
      chunks.push(chunk);
    }
  };

  await handler(request as any, response as any);

  return {
    body: JSON.parse(chunks.join("") || "{}"),
    status: response.statusCode
  };
};

const JUDGE_SYSTEM_PROMPT = `You grade translations of social media posts from a crypto-heavy network.
Score each from 1 (bad) to 5 (native-quality):
- adequacy: the meaning is carried over; nothing added, dropped or misread (numbers, negations, who did what).
- fluency: it reads like a post a native speaker of the target language would write, not like a translation.
- register: slang, jokes, wordplay, emphasis and tone are rendered the way a native poster would; crypto jargon (gm, airdrop, degen, TGE, etc.) is kept or rendered the way that community actually writes it.
Links, @handles, $tickers, #hashtags and emoji are meant to stay unchanged; do not penalise that.
Answer with JSON only: {"adequacy":n,"fluency":n,"register":n,"issues":["short, specific problem", ...]}. List at most 3 issues; an empty list when there are none.`;

const judgeTranslation = async (
  apiKey: string,
  model: string,
  source: string,
  translated: string,
  targetLocale: string
): Promise<JudgeScore | undefined> => {
  const response = await fetch("https://api.deepseek.com/chat/completions", {
    body: JSON.stringify({
      messages: [
        { content: JUDGE_SYSTEM_PROMPT, role: "system" },
        {
          content: JSON.stringify({
            source,
            targetLanguage: getLocaleLanguageName(targetLocale),
            translation: translated
          }),
          role: "user"
        }
      ],
      model,
      response_format: { type: "json_object" },
      temperature: 0
    }),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    method: "POST"
  });

  if (!response.ok) {
    console.warn(`judge failed: HTTP ${response.status}`);
    return undefined;
  }

  try {
    const data = await response.json();
    const parsed = JSON.parse(data.choices[0].message.content);
    const score = (value: unknown) =>
      Math.min(5, Math.max(1, Math.round(Number(value) || 1)));

    return {
      adequacy: score(parsed.adequacy),
      fluency: score(parsed.fluency),
      issues: Array.isArray(parsed.issues)
        ? parsed.issues.map(String).slice(0, 3)
        : [],
      register: score(parsed.register)
    };
  } catch {
    console.warn("judge answer was not JSON");
    return undefined;
  }
};

const runPool = async <T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>
): Promise<void> => {
  let next = 0;

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const item = items[next];
        next += 1;
        await worker(item);
      }
    })
  );
};

const main = async () => {
  const args = parseArgs(process.argv.slice(2));
  const env = { ...readDotEnv(), ...process.env } as Record<string, string>;
  const apiKey = env.DEEPSEEK_API_KEY;

  if (!apiKey) {
    console.error("DEEPSEEK_API_KEY is not set (.env or environment).");
    process.exit(1);
  }

  const model = env.DEEPSEEK_MODEL || DEFAULT_MODEL;
  const judgeModel = args.has("no-judge")
    ? null
    : env.DEEPSEEK_JUDGE_MODEL || model;
  const only =
    typeof args.get("only") === "string"
      ? new Set(String(args.get("only")).split(","))
      : null;
  const posts = (
    JSON.parse(readFileSync(join(HERE, "posts.json"), "utf8")) as EvalPost[]
  ).filter((post) => !only || only.has(post.id));
  const jobs = posts.flatMap((post) =>
    post.targets.map((target) => ({ post, target }))
  );

  const usage = captureUsage();
  // Only the provider settings: no Supabase keys, so the cache stays off.
  const handler = createTranslateHandler(
    { DEEPSEEK_API_KEY: apiKey, DEEPSEEK_MODEL: model },
    { consumeRateLimit: () => true }
  );
  const results: JobResult[] = [];
  const concurrency = Number(args.get("concurrency")) || 4;
  let done = 0;

  console.log(
    `${jobs.length} jobs from ${posts.length} posts · model ${model} · judge ${judgeModel ?? "off"}`
  );

  await runPool(jobs, concurrency, async ({ post, target }) => {
    const startedAt = Date.now();
    let translated = post.content;
    let error: string | undefined;
    let noTranslationNeeded = false;

    try {
      const { body, status } = await translateOnce(
        handler,
        post.content,
        target
      );

      if (status !== 200) {
        error = String(body.message ?? `HTTP ${status}`);
      } else {
        translated = String(body.translatedContent ?? post.content);
        noTranslationNeeded = body.noTranslationNeeded === true;
      }
    } catch (caught) {
      error = caught instanceof Error ? caught.message : String(caught);
    }

    const ms = Date.now() - startedAt;
    // A failed job shipped the source text; checking that text would count
    // the same failure a second time under other names.
    const checks = error
      ? []
      : runChecks({
          keep: post.keep,
          source: post.content,
          targetLocale: target,
          translated
        });
    const judge =
      judgeModel && !error && !noTranslationNeeded
        ? await judgeTranslation(
            apiKey,
            judgeModel,
            post.content,
            translated,
            target
          )
        : undefined;
    const job: JobResult = {
      checks,
      error,
      id: post.id,
      judge,
      ms,
      noTranslationNeeded,
      tags: post.tags,
      target,
      translated
    };

    results.push(job);
    done += 1;

    const failed = checks.filter((check) => !check.pass).map((c) => c.name);
    const status = error
      ? `error: ${error}`
      : noTranslationNeeded
        ? "no translation"
        : failed.length
          ? `fails ${failed.join(", ")}`
          : "clean";
    const score = judge
      ? ` · judge ${judge.adequacy}/${judge.fluency}/${judge.register}`
      : "";

    console.log(
      `[${String(done).padStart(3)}/${jobs.length}] ${post.id}→${target} ${status}${score} (${(ms / 1000).toFixed(1)}s)`
    );
  });

  const order = new Map(
    jobs.map((job, index) => [`${job.post.id}→${job.target}`, index])
  );
  results.sort(
    (left, right) =>
      (order.get(`${left.id}→${left.target}`) ?? 0) -
      (order.get(`${right.id}→${right.target}`) ?? 0)
  );

  const label =
    typeof args.get("label") === "string" ? String(args.get("label")) : "run";
  const report: RunReport = {
    jobs: results,
    meta: {
      date: new Date().toISOString(),
      gitDirty: git("status --porcelain").length > 0,
      gitSha: git("rev-parse --short HEAD"),
      judgeModel,
      label,
      model,
      pipelineVersion: TRANSLATION_PIPELINE_VERSION,
      promptHash: createHash("sha256")
        .update(buildTranslationSystemPrompt())
        .digest("hex")
        .slice(0, 12)
    },
    summary: summarize(results),
    usage
  };

  const { summary } = report;
  console.log("\n— summary —");
  console.log(
    `  clean ${results.filter(isCleanJob).length}/${summary.jobs} (${(summary.cleanRate * 100).toFixed(0)}%) · errors ${summary.errors} · no translation ${summary.noTranslation}`
  );

  for (const [name, count] of Object.entries(summary.checkFailures)) {
    console.log(`  fails ${name.padEnd(15)}${count}`);
  }

  if (summary.judge) {
    console.log(
      `  judge overall ${summary.judge.overall} (adequacy ${summary.judge.adequacy}, fluency ${summary.judge.fluency}, register ${summary.judge.register})`
    );
  }

  console.log(
    `  provider calls ${usage.calls} (repairs ${usage.repairCalls}) · tokens in ${usage.cacheHitTokens + usage.cacheMissTokens} (cached ${usage.cacheHitTokens}) · out ${usage.completionTokens}`
  );

  const resultsDir = join(HERE, "results");
  mkdirSync(resultsDir, { recursive: true });
  const outPath =
    typeof args.get("out") === "string"
      ? String(args.get("out"))
      : join(
          resultsDir,
          `${report.meta.date.replace(/[:.]/g, "-")}-${label}.json`
        );
  writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`\n  saved ${relative(ROOT, outPath)}`);

  if (args.has("write-baseline")) {
    if (only) {
      console.error("  not writing a baseline from an --only subset");
    } else {
      writeFileSync(BASELINE_PATH, `${JSON.stringify(report, null, 2)}\n`);
      console.log(`  baseline updated: ${relative(ROOT, BASELINE_PATH)}`);
    }
  }

  const comparePath = args.get("compare");

  if (comparePath) {
    const baseline = JSON.parse(
      readFileSync(
        typeof comparePath === "string" ? comparePath : BASELINE_PATH,
        "utf8"
      )
    ) as RunReport;
    const comparison = compareReports(baseline, report);
    printComparison(comparison);

    if (args.has("fail-on-regression") && comparison.regressions.length) {
      process.exit(2);
    }
  }
};

await main();
