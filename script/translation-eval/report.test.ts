import { describe, expect, test } from "vitest";
import type { CheckResult } from "./checks";
import {
  compareReports,
  type JobResult,
  type RunReport,
  summarize
} from "./report";

const job = (overrides: Partial<JobResult> = {}): JobResult => ({
  checks: [{ name: "urls", pass: true } as CheckResult],
  id: "tr-1",
  judge: { adequacy: 5, fluency: 5, issues: [], register: 5 },
  ms: 1,
  noTranslationNeeded: false,
  tags: [],
  target: "en",
  translated: "x",
  ...overrides
});

const report = (jobs: JobResult[], promptHash = "a"): RunReport => ({
  jobs,
  meta: {
    date: "",
    gitDirty: false,
    gitSha: "",
    judgeModel: "m",
    label: "",
    model: "m",
    pipelineVersion: "v",
    promptHash
  },
  summary: summarize(jobs),
  usage: {
    cacheHitTokens: 0,
    cacheMissTokens: 0,
    calls: 1,
    completionTokens: 0,
    repairCalls: 0
  }
});

describe("compareReports", () => {
  test("flags a newly failing check and a judge drop as regressions", () => {
    const comparison = compareReports(
      report([job()]),
      report(
        [
          job({
            checks: [{ name: "urls", pass: false }],
            judge: {
              adequacy: 3,
              fluency: 4,
              issues: ["dropped a clause"],
              register: 4
            }
          })
        ],
        "b"
      )
    );

    expect(comparison.regressions).toEqual([
      "tr-1→en now fails urls",
      "tr-1→en judge -1.33: dropped a clause"
    ]);
    expect(comparison.lines[0]).toBe("clean jobs   100% → 0% (-100 pts)");
  });

  test("an unchanged prompt is labelled as noise", () => {
    const comparison = compareReports(report([job()]), report([job()]));

    expect(comparison.regressions).toEqual([]);
    expect(comparison.lines.at(-1)).toContain("run-to-run noise");
  });
});
