/**
 * Report shape and the comparison between two runs. Kept apart from the runner
 * so `compare.ts` can diff two saved reports without touching the provider.
 */
import type { CheckName, CheckResult } from "./checks.ts";

export interface JudgeScore {
  /** Meaning carried over, nothing added or dropped. 1–5. */
  adequacy: number;
  /** Reads like a native post in the target language. 1–5. */
  fluency: number;
  issues: string[];
  /** Slang, jokes, tone and crypto jargon handled the way a native poster would. 1–5. */
  register: number;
}

export interface JobResult {
  checks: CheckResult[];
  error?: string;
  id: string;
  judge?: JudgeScore;
  ms: number;
  noTranslationNeeded: boolean;
  tags: string[];
  target: string;
  translated: string;
}

export interface RunReport {
  jobs: JobResult[];
  meta: {
    date: string;
    gitDirty: boolean;
    gitSha: string;
    judgeModel: string | null;
    label: string;
    model: string;
    pipelineVersion: string;
    /** Changes whenever the system prompt text changes. */
    promptHash: string;
  };
  summary: RunSummary;
  usage: {
    cacheHitTokens: number;
    cacheMissTokens: number;
    calls: number;
    completionTokens: number;
    repairCalls: number;
  };
}

export interface RunSummary {
  /** Share of jobs that passed every check and produced a translation. */
  cleanRate: number;
  checkFailures: Partial<Record<CheckName, number>>;
  errors: number;
  jobs: number;
  judge: {
    adequacy: number;
    fluency: number;
    overall: number;
    register: number;
  } | null;
  noTranslation: number;
}

/** A job is clean when it produced a translation and passed every check. */
export const isCleanJob = (job: JobResult): boolean =>
  !job.error &&
  !job.noTranslationNeeded &&
  job.checks.every((check) => check.pass);

const mean = (values: number[]): number =>
  values.length
    ? Math.round(
        (values.reduce((total, value) => total + value, 0) / values.length) *
          100
      ) / 100
    : 0;

export const judgeOverall = (judge: JudgeScore): number =>
  (judge.adequacy + judge.fluency + judge.register) / 3;

export const summarize = (jobs: JobResult[]): RunSummary => {
  const checkFailures: Partial<Record<CheckName, number>> = {};

  for (const job of jobs) {
    for (const check of job.checks) {
      if (!check.pass) {
        checkFailures[check.name] = (checkFailures[check.name] ?? 0) + 1;
      }
    }
  }

  const judged = jobs.flatMap((job) => (job.judge ? [job.judge] : []));

  return {
    checkFailures,
    cleanRate: mean(jobs.map((job) => (isCleanJob(job) ? 1 : 0))),
    errors: jobs.filter((job) => job.error).length,
    jobs: jobs.length,
    judge: judged.length
      ? {
          adequacy: mean(judged.map((judge) => judge.adequacy)),
          fluency: mean(judged.map((judge) => judge.fluency)),
          overall: mean(judged.map(judgeOverall)),
          register: mean(judged.map((judge) => judge.register))
        }
      : null,
    noTranslation: jobs.filter((job) => job.noTranslationNeeded).length
  };
};

const jobKey = (job: Pick<JobResult, "id" | "target">) =>
  `${job.id}→${job.target}`;

const failingChecks = (job: JobResult): Set<string> =>
  new Set([
    ...job.checks.filter((check) => !check.pass).map((check) => check.name),
    ...(job.error ? ["error"] : []),
    ...(job.noTranslationNeeded ? ["noTranslation"] : [])
  ]);

/** A judge drop this large on one job is reported as a regression. */
export const JUDGE_REGRESSION_DROP = 1;

export interface Comparison {
  improvements: string[];
  lines: string[];
  regressions: string[];
}

const signed = (value: number, digits = 2): string =>
  `${value >= 0 ? "+" : ""}${value.toFixed(digits)}`;

export const compareReports = (
  baseline: RunReport,
  candidate: RunReport
): Comparison => {
  const lines: string[] = [];
  const regressions: string[] = [];
  const improvements: string[] = [];
  const before = new Map(baseline.jobs.map((job) => [jobKey(job), job]));

  lines.push(
    `clean jobs   ${(baseline.summary.cleanRate * 100).toFixed(0)}% → ${(candidate.summary.cleanRate * 100).toFixed(0)}% (${signed((candidate.summary.cleanRate - baseline.summary.cleanRate) * 100, 0)} pts)`
  );

  if (baseline.summary.judge && candidate.summary.judge) {
    for (const key of ["overall", "adequacy", "fluency", "register"] as const) {
      lines.push(
        `judge ${key.padEnd(9)}${baseline.summary.judge[key].toFixed(2)} → ${candidate.summary.judge[key].toFixed(2)} (${signed(candidate.summary.judge[key] - baseline.summary.judge[key])})`
      );
    }
  }

  const names = new Set([
    ...Object.keys(baseline.summary.checkFailures),
    ...Object.keys(candidate.summary.checkFailures)
  ]) as Set<CheckName>;

  for (const name of [...names].sort()) {
    const from = baseline.summary.checkFailures[name] ?? 0;
    const to = candidate.summary.checkFailures[name] ?? 0;

    if (from !== to) {
      lines.push(`fails ${name.padEnd(15)}${from} → ${to}`);
    }
  }

  lines.push(
    `provider calls ${baseline.usage.calls} → ${candidate.usage.calls}, repairs ${baseline.usage.repairCalls} → ${candidate.usage.repairCalls}`
  );

  for (const job of candidate.jobs) {
    const previous = before.get(jobKey(job));

    if (!previous) {
      continue;
    }

    const was = failingChecks(previous);
    const now = failingChecks(job);
    const broke = [...now].filter((name) => !was.has(name));
    const fixed = [...was].filter((name) => !now.has(name));

    if (broke.length) {
      regressions.push(`${jobKey(job)} now fails ${broke.join(", ")}`);
    }

    if (fixed.length) {
      improvements.push(`${jobKey(job)} now passes ${fixed.join(", ")}`);
    }

    if (previous.judge && job.judge) {
      const delta = judgeOverall(job.judge) - judgeOverall(previous.judge);

      if (delta <= -JUDGE_REGRESSION_DROP) {
        regressions.push(
          `${jobKey(job)} judge ${signed(delta)}: ${job.judge.issues.join("; ") || "no issue given"}`
        );
      } else if (delta >= JUDGE_REGRESSION_DROP) {
        improvements.push(`${jobKey(job)} judge ${signed(delta)}`);
      }
    }
  }

  if (baseline.meta.promptHash === candidate.meta.promptHash) {
    lines.push(
      "note: same prompt hash — the prompt did not change; differences come from pipeline code or run-to-run noise"
    );
  }

  return { improvements, lines, regressions };
};

export const printComparison = (comparison: Comparison): void => {
  console.log("\n— compared with baseline —");

  for (const line of comparison.lines) {
    console.log(`  ${line}`);
  }

  if (comparison.regressions.length) {
    console.log(`\n  regressions (${comparison.regressions.length}):`);

    for (const line of comparison.regressions) {
      console.log(`    ✗ ${line}`);
    }
  }

  if (comparison.improvements.length) {
    console.log(`\n  improvements (${comparison.improvements.length}):`);

    for (const line of comparison.improvements) {
      console.log(`    ✓ ${line}`);
    }
  }
};
