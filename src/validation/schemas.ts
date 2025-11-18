import { z } from 'zod';

/**
 * 評価タイプのスキーマ
 */
export const EvaluationTypeSchema = z.enum(['keyword', 'exact', 'custom']);

/**
 * 評価基準のスキーマ
 */
export const EvaluationSchema = z.object({
  type: EvaluationTypeSchema,
  requiredKeywords: z.array(z.string()).optional(),
  optionalKeywords: z.array(z.string()).optional(),
  expectedOutput: z.string().optional(),
  evaluationPoints: z.array(z.string()).optional(),
});

/**
 * テストケースのスキーマ
 */
export const TestCaseSchema = z.object({
  id: z.string().min(1, 'Test case ID is required'),
  prompt: z.string().min(1, 'Prompt is required'),
  evaluation: EvaluationSchema,
});

/**
 * テスト定義のスキーマ
 */
export const TestDefinitionSchema = z.object({
  name: z.string().min(1, 'Test name is required'),
  description: z.string().min(1, 'Description is required'),
  testCases: z.array(TestCaseSchema).min(1, 'At least one test case is required'),
});

/**
 * テスト定義の型（zodから推論）
 */
export type ValidatedTestDefinition = z.infer<typeof TestDefinitionSchema>;
export type ValidatedTestCase = z.infer<typeof TestCaseSchema>;
export type ValidatedEvaluation = z.infer<typeof EvaluationSchema>;

/**
 * テスト定義をバリデーション
 */
export function validateTestDefinition(data: unknown): ValidatedTestDefinition {
  return TestDefinitionSchema.parse(data);
}

/**
 * テスト定義をバリデーション（安全版）
 */
export function safeValidateTestDefinition(
  data: unknown
): { success: true; data: ValidatedTestDefinition } | { success: false; error: z.ZodError } {
  const result = TestDefinitionSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error };
}
