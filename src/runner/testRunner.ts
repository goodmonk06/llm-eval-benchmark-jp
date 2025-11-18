import { readFile, writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { TestDefinition, TestResult, LLMClient } from '../types.js';
import { SimpleScorer } from '../scoring/simpleScorer.js';
import { validateTestDefinition } from '../validation/schemas.js';
import {
  TestDefinitionNotFoundError,
  TestDefinitionValidationError,
} from '../errors/customErrors.js';

/**
 * テストランナー
 */
export class TestRunner {
  private scorer: SimpleScorer;

  constructor() {
    this.scorer = new SimpleScorer();
  }

  /**
   * テスト定義ファイルを読み込む
   * @param testName テスト名（例: "summarization"）
   * @returns テスト定義
   */
  async loadTestDefinition(testName: string): Promise<TestDefinition> {
    const testPath = join(process.cwd(), 'tests', `${testName}.json`);
    try {
      const content = await readFile(testPath, 'utf-8');
      const data = JSON.parse(content);

      // バリデーション
      const validated = validateTestDefinition(data);

      return validated as TestDefinition;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new TestDefinitionNotFoundError(testName);
      }

      if (error instanceof Error && error.name === 'ZodError') {
        throw new TestDefinitionValidationError(
          `Invalid test definition format for ${testName}`,
          error
        );
      }

      throw error;
    }
  }

  /**
   * テストを実行
   * @param testDefinition テスト定義
   * @param client LLMクライアント
   * @returns テスト結果のリスト
   */
  async runTest(testDefinition: TestDefinition, client: LLMClient): Promise<TestResult[]> {
    const results: TestResult[] = [];

    console.log(`\n🚀 Running test: ${testDefinition.name}`);
    console.log(`📝 Description: ${testDefinition.description}`);
    console.log(`📊 Test cases: ${testDefinition.testCases.length}\n`);

    for (const testCase of testDefinition.testCases) {
      console.log(`⏳ Running test case: ${testCase.id}...`);

      const startTime = Date.now();

      try {
        // LLMを呼び出し
        const output = await client.generate(testCase.prompt);
        const executionTime = Date.now() - startTime;

        // スコアリング
        const { score, details } = this.scorer.score(output, testCase.evaluation);

        const result: TestResult = {
          testCaseId: testCase.id,
          model: client.modelName,
          prompt: testCase.prompt,
          output,
          score,
          scoreDetails: details,
          executionTime,
        };

        results.push(result);

        // 結果を表示
        console.log(`✅ Completed: ${testCase.id}`);
        console.log(`   Score: ${score}/100`);
        console.log(`   Time: ${executionTime}ms\n`);
      } catch (error) {
        console.error(`❌ Failed: ${testCase.id}`);
        console.error(`   Error: ${error instanceof Error ? error.message : String(error)}\n`);

        // エラーの場合も結果を記録
        results.push({
          testCaseId: testCase.id,
          model: client.modelName,
          prompt: testCase.prompt,
          output: `ERROR: ${error instanceof Error ? error.message : String(error)}`,
          score: 0,
          scoreDetails: { notes: 'Test execution failed' },
          executionTime: Date.now() - startTime,
        });
      }
    }

    return results;
  }

  /**
   * テスト結果のサマリーを表示
   * @param results テスト結果のリスト
   */
  printSummary(results: TestResult[]): void {
    console.log('\n' + '='.repeat(60));
    console.log('📈 TEST SUMMARY');
    console.log('='.repeat(60));

    const totalTests = results.length;
    const totalScore = results.reduce((sum, r) => sum + r.score, 0);
    const avgScore = totalTests > 0 ? totalScore / totalTests : 0;
    const totalTime = results.reduce((sum, r) => sum + r.executionTime, 0);

    console.log(`\nTotal test cases: ${totalTests}`);
    console.log(`Average score: ${avgScore.toFixed(2)}/100`);
    console.log(`Total execution time: ${totalTime}ms`);

    console.log('\nDetailed results:');
    for (const result of results) {
      console.log(`\n  ${result.testCaseId}: ${result.score}/100`);

      if (result.scoreDetails.foundRequiredKeywords?.length) {
        console.log(`    ✓ Found required: ${result.scoreDetails.foundRequiredKeywords.join(', ')}`);
      }
      if (result.scoreDetails.missingRequiredKeywords?.length) {
        console.log(`    ✗ Missing required: ${result.scoreDetails.missingRequiredKeywords.join(', ')}`);
      }
      if (result.scoreDetails.foundOptionalKeywords?.length) {
        console.log(`    + Found optional: ${result.scoreDetails.foundOptionalKeywords.join(', ')}`);
      }
      if (result.scoreDetails.notes) {
        console.log(`    Note: ${result.scoreDetails.notes}`);
      }
    }

    console.log('\n' + '='.repeat(60) + '\n');
  }

  /**
   * テスト結果をJSONファイルに保存
   * @param results テスト結果のリスト
   * @param testName テスト名
   * @param modelName モデル名
   */
  async saveResults(
    results: TestResult[],
    testName: string,
    modelName: string
  ): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `results_${testName}_${modelName}_${timestamp}.json`;
    const outputDir = join(process.cwd(), 'results');
    const filepath = join(outputDir, filename);

    // resultsディレクトリを作成（存在しない場合）
    await mkdir(outputDir, { recursive: true });

    // サマリー情報を追加
    const totalTests = results.length;
    const totalScore = results.reduce((sum, r) => sum + r.score, 0);
    const avgScore = totalTests > 0 ? totalScore / totalTests : 0;
    const totalTime = results.reduce((sum, r) => sum + r.executionTime, 0);

    const output = {
      metadata: {
        testName,
        modelName,
        timestamp: new Date().toISOString(),
        totalTests,
        averageScore: avgScore,
        totalExecutionTime: totalTime,
      },
      results,
    };

    await writeFile(filepath, JSON.stringify(output, null, 2), 'utf-8');
    return filepath;
  }
}
