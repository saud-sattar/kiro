/**
 * Final-summary rendering: a colourised console block for the live demo and a
 * committed REPORT.md for each run.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import pc from "picocolors";
import type { RunManifest } from "./pipeline";

function outcomeBadge(outcome: RunManifest["outcome"]): string {
  if (outcome === "passed") return pc.bgGreen(pc.black(" PASSED "));
  if (outcome === "failed") return pc.bgYellow(pc.black(" FAILED "));
  return pc.bgRed(pc.white(" ERROR "));
}

export function printSummary(m: RunManifest): void {
  const tr = m.testReport;
  const rv = m.reviewReport;
  console.log("\n" + pc.bold("══════════════════ AutoSpec run summary ══════════════════"));
  console.log(`${pc.bold("Feature:")} ${m.feature}   ${pc.bold("Stack:")} ${m.stack}   ${outcomeBadge(m.outcome)}`);
  if (tr) {
    console.log(
      `${pc.bold("Tests:")}   ${tr.passed}/${tr.total} passed, ${tr.failed} failed   ` +
        `${pc.bold("Coverage:")} ${tr.coveragePct}% (bar ${m.coverageThreshold}%)`,
    );
    console.log(`${pc.bold("Command:")} ${tr.command}`);
  }
  if (rv) {
    console.log(`${pc.bold("Alignment:")} ${rv.verdict} — ${rv.metCount}/${rv.totalCount} criteria met`);
  }
  console.log(
    `${pc.bold("Repairs:")} ${m.repairIterations}   ` +
      `${pc.bold("Duration:")} ${m.durationSec}s   ` +
      `${pc.bold("Cost:")} $${m.totalCostUsd.toFixed(4)}`,
  );
  console.log(pc.dim("Artifacts:"));
  console.log(pc.dim(`  spec      ${m.paths.spec}`));
  console.log(pc.dim(`  kiro spec ${m.paths.kiro}`));
  console.log(pc.dim(`  app       ${m.paths.app}`));
  console.log(pc.dim(`  reports   ${join(m.runDir, "reports")}`));
  console.log(pc.bold("══════════════════════════════════════════════════════════") + "\n");
}

export function renderReportMd(m: RunManifest): string {
  const tr = m.testReport;
  const rv = m.reviewReport;
  const L: string[] = [];
  L.push(`# AutoSpec run — ${m.feature}`, "");
  L.push(`- **Outcome:** ${m.outcome.toUpperCase()}`);
  L.push(`- **Stack:** ${m.stack}`);
  L.push(`- **Brief:** ${m.brief}`);
  L.push(`- **Coverage threshold:** ${m.coverageThreshold}%`);
  L.push(`- **Repair iterations:** ${m.repairIterations}`);
  L.push(`- **Duration:** ${m.durationSec}s`);
  L.push(`- **Total model cost:** $${m.totalCostUsd.toFixed(4)}`);
  L.push("");
  if (tr) {
    L.push("## Test results", "");
    L.push(`- ${tr.passed}/${tr.total} passed, ${tr.failed} failed, coverage **${tr.coveragePct}%**`);
    L.push(`- Command: \`${tr.command}\``);
    L.push(`- ${tr.summary}`);
    if (tr.failures.length) {
      L.push("", "### Failures");
      for (const f of tr.failures) L.push(`- **${f.name}** — ${f.message}`);
    }
    L.push("");
  }
  if (rv) {
    L.push("## Spec-to-code alignment (Review Agent)", "");
    L.push(`Verdict: **${rv.verdict}** — ${rv.metCount}/${rv.totalCount} criteria met.`, "");
    L.push("| Criterion | Status | Evidence |", "| --- | --- | --- |");
    for (const it of rv.items) {
      L.push(`| ${it.criterionId} | ${it.status} | ${it.evidence.replace(/\|/g, "\\|")} |`);
    }
    L.push("", `> ${rv.notes}`, "");
  }
  L.push("## Per-stage cost", "");
  L.push("| Stage | Cost (USD) | Turns |", "| --- | --- | --- |");
  for (const c of m.costs) L.push(`| ${c.stage} | $${c.costUsd.toFixed(4)} | ${c.numTurns} |`);
  L.push(`| **total** | **$${m.totalCostUsd.toFixed(4)}** | |`, "");
  L.push("## Artifacts", "");
  L.push("- Spec (JSON): `spec/spec.json`");
  L.push(`- Kiro spec: \`spec/.kiro/specs/${m.feature}/{requirements,design,tasks}.md\``);
  L.push("- Generated app: `app/`");
  L.push("- Reports: `reports/{test-report,alignment-report,run-manifest}.json`");
  return L.join("\n") + "\n";
}

export function writeReport(m: RunManifest): string {
  const path = join(m.runDir, "REPORT.md");
  writeFileSync(path, renderReportMd(m));
  return path;
}
