/**
 * Single source of truth for every structured handoff in the pipeline.
 *
 * Each zod schema both (a) types the TypeScript and (b) is compiled to a JSON
 * Schema fed to the SDK's `outputFormat: { type:'json_schema', schema }`, so the
 * agent's final answer is coerced+validated to exactly this shape.
 */
import { z } from "zod";

/** Compile a zod schema to a plain JSON Schema object for the SDK outputFormat. */
function toJson<T extends z.ZodType>(schema: T): Record<string, unknown> {
  const j = z.toJSONSchema(schema, { target: "draft-7" }) as Record<string, unknown>;
  delete j["$schema"];
  return j;
}

// ────────────────────────────────────────────────────────────── Brief (input)

export const BriefSchema = z.object({
  feature: z.string().describe("kebab-case feature name, used for folders"),
  brief: z.string().describe("2-3 sentence plain-English product brief"),
  acceptanceHints: z.array(z.string()).default([]),
  stack: z.enum(["node", "python"]),
  coverageThreshold: z.number().min(0).max(100).default(80),
});
export type Brief = z.infer<typeof BriefSchema>;

// ─────────────────────────────────────────────────── Spec (Spec Agent output)

export const EARS_PATTERNS = [
  "ubiquitous",
  "event",
  "state",
  "optional",
  "unwanted",
] as const;

export const AcceptanceCriterionSchema = z.object({
  id: z.string().describe('criterion id, e.g. "1.1"'),
  ears: z
    .string()
    .describe(
      "a single EARS-notation acceptance criterion, e.g. 'WHEN a user submits an invalid URL THE SYSTEM SHALL reject it with a validation error'",
    ),
  pattern: z.enum(EARS_PATTERNS),
});

export const RequirementSchema = z.object({
  id: z.string().describe('requirement id, e.g. "1"'),
  title: z.string(),
  userStory: z.string().describe("As a <role>, I want <capability>, so that <benefit>"),
  acceptanceCriteria: z.array(AcceptanceCriterionSchema).min(1),
});

export const ComponentSchema = z.object({
  name: z.string(),
  responsibility: z.string(),
  interface: z.string().describe("key functions / signatures this component exposes"),
});

export const TaskSchema = z.object({
  id: z.string().describe('task id, e.g. "1.1"'),
  title: z.string(),
  details: z.array(z.string()).default([]),
  requirements: z.array(z.string()).default([]).describe("criterion ids this task implements"),
});

export const SpecSchema = z.object({
  feature: z.string(),
  summary: z.string().describe("one-paragraph introduction"),
  stack: z.enum(["node", "python"]),
  requirements: z.array(RequirementSchema).min(1),
  design: z.object({
    architecture: z.string(),
    components: z.array(ComponentSchema).min(1),
    dataModels: z.array(z.string()).default([]),
    errorHandling: z.array(z.string()).default([]),
    testingStrategy: z.string(),
  }),
  tasks: z.array(TaskSchema).min(1),
});
export type Spec = z.infer<typeof SpecSchema>;
export type Requirement = z.infer<typeof RequirementSchema>;
export const SpecJsonSchema = toJson(SpecSchema);

// ──────────────────────────────────────────────── Test report (Test Agent out)

export const TestReportSchema = z.object({
  command: z.string().describe("the exact shell command that was run to execute the tests"),
  total: z.number(),
  passed: z.number(),
  failed: z.number(),
  coveragePct: z.number().describe("line coverage percentage as reported by the test runner"),
  failures: z
    .array(z.object({ name: z.string(), message: z.string() }))
    .default([]),
  summary: z.string().describe("one or two sentences on the outcome"),
});
export type TestReport = z.infer<typeof TestReportSchema>;
export const TestReportJsonSchema = toJson(TestReportSchema);

// ─────────────────────────────────────── Review report (Review Agent, bonus)

export const AlignmentItemSchema = z.object({
  criterionId: z.string(),
  ears: z.string(),
  status: z.enum(["met", "partial", "unmet"]),
  evidence: z.string().describe("concrete evidence: file path, function name, or test name"),
});

export const ReviewReportSchema = z.object({
  verdict: z.enum(["aligned", "partial", "misaligned"]),
  metCount: z.number(),
  totalCount: z.number(),
  items: z.array(AlignmentItemSchema),
  notes: z.string(),
});
export type ReviewReport = z.infer<typeof ReviewReportSchema>;
export const ReviewReportJsonSchema = toJson(ReviewReportSchema);
