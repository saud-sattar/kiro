/**
 * Renders a structured Spec into authentic Kiro-format spec files:
 *   .kiro/specs/<feature>/requirements.md   (user stories + EARS acceptance criteria)
 *   .kiro/specs/<feature>/design.md         (architecture, components, data, testing)
 *   .kiro/specs/<feature>/tasks.md          (checkbox plan, each task → requirements)
 *
 * Format mirrors Kiro's three-file spec convention so the "Kiro spec" deliverable
 * is genuine even though Kiro itself is not the runtime.
 */
import type { Spec } from "./schemas";

export function renderRequirementsMd(spec: Spec): string {
  const lines: string[] = [];
  lines.push(`# Requirements — ${spec.feature}`, "");
  lines.push("## Introduction", "", spec.summary, "");
  lines.push(
    "> Acceptance criteria use **EARS** notation (Easy Approach to Requirements Syntax):",
    "> `WHEN <trigger> THE SYSTEM SHALL <response>` and related patterns. Each is testable.",
    "",
  );
  lines.push("## Requirements", "");
  for (const r of spec.requirements) {
    lines.push(`### Requirement ${r.id}: ${r.title}`, "");
    lines.push(`**User Story:** ${r.userStory}`, "");
    lines.push("#### Acceptance Criteria", "");
    r.acceptanceCriteria.forEach((c, i) => {
      lines.push(`${i + 1}. _(${c.id}, ${c.pattern})_ ${c.ears}`);
    });
    lines.push("");
  }
  return lines.join("\n");
}

export function renderDesignMd(spec: Spec): string {
  const d = spec.design;
  const lines: string[] = [];
  lines.push(`# Design — ${spec.feature}`, "");
  lines.push("## Architecture Overview", "", d.architecture, "");
  lines.push("## Components & Interfaces", "");
  for (const c of d.components) {
    lines.push(`### ${c.name}`, "", `- **Responsibility:** ${c.responsibility}`, `- **Interface:** ${c.interface}`, "");
  }
  if (d.dataModels.length) {
    lines.push("## Data Models", "");
    for (const m of d.dataModels) lines.push(`- ${m}`);
    lines.push("");
  }
  if (d.errorHandling.length) {
    lines.push("## Error Handling & Edge Cases", "");
    for (const e of d.errorHandling) lines.push(`- ${e}`);
    lines.push("");
  }
  lines.push("## Testing Strategy", "", d.testingStrategy, "");
  lines.push(`## Technology Stack`, "", `- Target stack: **${spec.stack}**`, "");
  return lines.join("\n");
}

export function renderTasksMd(spec: Spec): string {
  const lines: string[] = [];
  lines.push(`# Implementation Plan — ${spec.feature}`, "");
  for (const t of spec.tasks) {
    const req = t.requirements.length ? `  \n  _Requirements: ${t.requirements.join(", ")}_` : "";
    lines.push(`- [ ] ${t.id} ${t.title}`);
    for (const detail of t.details) lines.push(`  - ${detail}`);
    if (req) lines.push(req.trimStart());
    lines.push("");
  }
  return lines.join("\n");
}

export interface KiroFiles {
  "requirements.md": string;
  "design.md": string;
  "tasks.md": string;
}

export function renderKiroSpec(spec: Spec): KiroFiles {
  return {
    "requirements.md": renderRequirementsMd(spec),
    "design.md": renderDesignMd(spec),
    "tasks.md": renderTasksMd(spec),
  };
}
