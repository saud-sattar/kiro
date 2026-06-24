/**
 * AutoSpec orchestration — runs the four agents in a fixed, deterministic order
 * with a self-repair loop between Test and Build, and writes every artifact to a
 * per-run directory. Plain TypeScript control flow (no emergent delegation) so the
 * handoff, the loop, and the manifest are fully under our control.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { log } from "./log";
import { renderKiroSpec } from "./kiroSpec";
import { runSpecAgent } from "./agents/specAgent";
import { runBuildAgent } from "./agents/buildAgent";
import { runTestAgent } from "./agents/testAgent";
import { runReviewAgent } from "./agents/reviewAgent";
import type { Brief, TestReport, ReviewReport } from "./schemas";

export const MAX_REPAIR = 3;

export interface StageCost {
  stage: string;
  costUsd: number;
  numTurns: number;
}

export interface RunManifest {
  feature: string;
  stack: string;
  brief: string;
  coverageThreshold: number;
  startedAt: string;
  finishedAt: string;
  durationSec: number;
  outcome: "passed" | "failed" | "error";
  repairIterations: number;
  testReport: TestReport | null;
  reviewReport: ReviewReport | null;
  costs: StageCost[];
  totalCostUsd: number;
  runDir: string;
  paths: Record<string, string>;
}

export interface PipelineResult {
  manifest: RunManifest;
  ok: boolean;
}

export async function runPipeline(
  brief: Brief,
  steering: string,
  runsRoot: string,
): Promise<PipelineResult> {
  const startedAt = new Date();
  const stamp = startedAt.toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const runDir = join(runsRoot, `${stamp}-${brief.feature}`);
  const specDir = join(runDir, "spec");
  const appDir = join(runDir, "app");
  const reportsDir = join(runDir, "reports");
  const kiroDir = join(specDir, ".kiro", "specs", brief.feature);
  for (const d of [runDir, specDir, appDir, reportsDir, kiroDir]) mkdirSync(d, { recursive: true });

  log.info(`Run directory: ${runDir}`);

  const costs: StageCost[] = [];
  const track = (stage: string, c: { costUsd: number; numTurns: number }) => {
    costs.push({ stage, costUsd: c.costUsd, numTurns: c.numTurns });
    log.cost(stage, c.costUsd, c.numTurns);
  };

  let outcome: RunManifest["outcome"] = "error";
  let testReport: TestReport | null = null;
  let reviewReport: ReviewReport | null = null;
  let repairIterations = 0;

  try {
    // ── STAGE 1 — Spec ────────────────────────────────────────────────────
    log.stage(1, "SPEC", `${brief.feature} → requirements / design / tasks`);
    const specRes = await runSpecAgent(brief, steering);
    track("spec", specRes);
    if (!specRes.spec) {
      writeFileSync(join(specDir, "spec.raw.json"), JSON.stringify(specRes.raw, null, 2));
      throw new Error("Spec Agent did not return a valid specification");
    }
    const spec = specRes.spec;
    const nCriteria = spec.requirements.reduce((n, r) => n + r.acceptanceCriteria.length, 0);
    writeFileSync(join(specDir, "spec.json"), JSON.stringify(spec, null, 2));
    for (const [name, content] of Object.entries(renderKiroSpec(spec))) {
      writeFileSync(join(kiroDir, name), content);
    }
    log.ok(`Spec: ${spec.requirements.length} requirements, ${nCriteria} acceptance criteria. Kiro files written.`);

    // ── STAGE 2 — Build ───────────────────────────────────────────────────
    log.stage(2, "BUILD", `generating ${brief.stack} application`);
    const buildRes = await runBuildAgent({ spec, appDir, stack: brief.stack, steering });
    track("build", buildRes);
    buildRes.ok
      ? log.ok("Build complete.")
      : log.warn(`Build ended with "${buildRes.errorSubtype ?? "non-success"}" — continuing to test.`);

    // ── STAGE 3 — Test + self-repair loop ─────────────────────────────────
    for (let iter = 0; ; iter++) {
      log.stage(3, "TEST", iter === 0 ? "writing & running tests" : `re-test after repair #${iter}`);
      const testRes = await runTestAgent(spec, appDir, brief.stack, brief.coverageThreshold);
      track(iter === 0 ? "test" : `test#${iter}`, testRes);
      testReport = testRes.report;
      if (!testReport) {
        log.err("Test Agent returned no parseable report; stopping repair loop.");
        break;
      }
      log.info(
        `Result: ${testReport.passed}/${testReport.total} passed, ${testReport.failed} failed, ` +
          `coverage ${testReport.coveragePct}% (bar ${brief.coverageThreshold}%).`,
      );
      const passed = testReport.failed === 0 && testReport.coveragePct >= brief.coverageThreshold;
      if (passed) {
        log.ok("Quality bar met.");
        break;
      }
      if (iter >= MAX_REPAIR) {
        log.warn(`Quality bar not met after ${MAX_REPAIR} repair attempt(s); reporting last result.`);
        break;
      }
      repairIterations = iter + 1;
      log.stage(2, "BUILD·REPAIR", `attempt ${repairIterations}/${MAX_REPAIR}`);
      const repairRes = await runBuildAgent({
        spec,
        appDir,
        stack: brief.stack,
        steering,
        repair: { report: testReport, threshold: brief.coverageThreshold, iteration: repairIterations },
      });
      track(`build·repair#${repairIterations}`, repairRes);
    }

    // ── STAGE 4 — Review (bonus) ──────────────────────────────────────────
    log.stage(4, "REVIEW", "spec-to-code alignment audit");
    const reviewRes = await runReviewAgent(spec, appDir);
    track("review", reviewRes);
    reviewReport = reviewRes.report;
    reviewReport
      ? log.ok(`Alignment: ${reviewReport.verdict} (${reviewReport.metCount}/${reviewReport.totalCount} criteria met).`)
      : log.warn("Review Agent returned no parseable report.");

    if (testReport) writeFileSync(join(reportsDir, "test-report.json"), JSON.stringify(testReport, null, 2));
    if (reviewReport)
      writeFileSync(join(reportsDir, "alignment-report.json"), JSON.stringify(reviewReport, null, 2));

    outcome =
      testReport && testReport.failed === 0 && testReport.coveragePct >= brief.coverageThreshold
        ? "passed"
        : "failed";
  } catch (err) {
    outcome = "error";
    log.err(`Pipeline error: ${(err as Error).message}`);
  }

  const finishedAt = new Date();
  const manifest: RunManifest = {
    feature: brief.feature,
    stack: brief.stack,
    brief: brief.brief,
    coverageThreshold: brief.coverageThreshold,
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    durationSec: Math.round((finishedAt.getTime() - startedAt.getTime()) / 1000),
    outcome,
    repairIterations,
    testReport,
    reviewReport,
    costs,
    totalCostUsd: costs.reduce((s, c) => s + c.costUsd, 0),
    runDir,
    paths: {
      spec: join(specDir, "spec.json"),
      kiro: kiroDir,
      app: appDir,
      testReport: join(reportsDir, "test-report.json"),
      alignmentReport: join(reportsDir, "alignment-report.json"),
      manifest: join(reportsDir, "run-manifest.json"),
    },
  };
  writeFileSync(join(reportsDir, "run-manifest.json"), JSON.stringify(manifest, null, 2));
  return { manifest, ok: outcome === "passed" };
}
