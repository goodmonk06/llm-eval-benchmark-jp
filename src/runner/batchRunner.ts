import { TestDefinition, TestResult } from '../types.js';
import { TestRunner } from './testRunner.js';
import { createLLMClient } from '../llm/clientFactory.js';

/**
 * Batch execution result for a single model
 */
export interface ModelBatchResult {
  modelName: string;
  results: TestResult[];
  averageScore: number;
  totalTime: number;
  error?: string;
}

/**
 * Comparison result across models
 */
export interface ComparisonResult {
  testName: string;
  models: ModelBatchResult[];
  timestamp: string;
  winner?: string;
  insights: string[];
}

/**
 * Batch runner for executing tests across multiple models
 */
export class BatchRunner {
  private runner: TestRunner;

  constructor() {
    this.runner = new TestRunner();
  }

  /**
   * Run a test across multiple models
   */
  async runBatch(
    testName: string,
    modelNames: string[]
  ): Promise<ComparisonResult> {
    console.log(`\n🚀 Batch Execution: ${testName}`);
    console.log(`📊 Models: ${modelNames.join(', ')}\n`);

    const testDefinition = await this.runner.loadTestDefinition(testName);
    const modelResults: ModelBatchResult[] = [];

    for (const modelName of modelNames) {
      try {
        console.log(`\n▶️  Testing with ${modelName}...`);
        const client = createLLMClient(modelName);
        const results = await this.runner.runTest(testDefinition, client);

        const averageScore =
          results.reduce((sum, r) => sum + r.score, 0) / results.length;
        const totalTime = results.reduce((sum, r) => sum + r.executionTime, 0);

        modelResults.push({
          modelName,
          results,
          averageScore,
          totalTime,
        });

        console.log(`✅ ${modelName}: ${averageScore.toFixed(2)}/100 (${totalTime}ms)`);
      } catch (error) {
        console.error(`❌ ${modelName} failed:`, error);
        modelResults.push({
          modelName,
          results: [],
          averageScore: 0,
          totalTime: 0,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    // Analyze results
    const insights = this.generateInsights(modelResults);
    const winner = this.determineWinner(modelResults);

    const comparison: ComparisonResult = {
      testName,
      models: modelResults,
      timestamp: new Date().toISOString(),
      winner,
      insights,
    };

    return comparison;
  }

  /**
   * Determine the winner (highest average score)
   */
  private determineWinner(results: ModelBatchResult[]): string | undefined {
    if (results.length === 0) return undefined;

    const validResults = results.filter((r) => !r.error);
    if (validResults.length === 0) return undefined;

    const sorted = validResults.sort((a, b) => b.averageScore - a.averageScore);
    return sorted[0].modelName;
  }

  /**
   * Generate insights from comparison
   */
  private generateInsights(results: ModelBatchResult[]): string[] {
    const insights: string[] = [];

    const validResults = results.filter((r) => !r.error);
    if (validResults.length === 0) {
      return ['All models failed to execute'];
    }

    // Score distribution
    const scores = validResults.map((r) => r.averageScore);
    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    const maxScore = Math.max(...scores);
    const minScore = Math.min(...scores);

    insights.push(`Average score across models: ${avgScore.toFixed(2)}/100`);
    insights.push(`Score range: ${minScore.toFixed(2)} - ${maxScore.toFixed(2)}`);

    if (maxScore - minScore > 20) {
      insights.push('⚠️  Significant performance variation detected (>20 points)');
    }

    // Speed comparison
    const times = validResults.map((r) => r.totalTime);
    const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
    const fastest = Math.min(...times);
    const slowest = Math.max(...times);

    insights.push(`Average execution time: ${avgTime.toFixed(0)}ms`);
    insights.push(`Time range: ${fastest}ms - ${slowest}ms`);

    // Best performance
    const sorted = validResults.sort((a, b) => b.averageScore - a.averageScore);
    if (sorted.length >= 2 && sorted[0].averageScore - sorted[1].averageScore > 5) {
      insights.push(
        `🏆 ${sorted[0].modelName} significantly outperformed others (+${(sorted[0].averageScore - sorted[1].averageScore).toFixed(1)} points)`
      );
    }

    // Failed models
    const failedModels = results.filter((r) => r.error);
    if (failedModels.length > 0) {
      insights.push(
        `⚠️  ${failedModels.length} model(s) failed: ${failedModels.map((m) => m.modelName).join(', ')}`
      );
    }

    return insights;
  }

  /**
   * Print comparison summary
   */
  printComparison(comparison: ComparisonResult): void {
    console.log('\n' + '='.repeat(60));
    console.log('📊 BATCH COMPARISON SUMMARY');
    console.log('='.repeat(60));

    console.log(`\nTest: ${comparison.testName}`);
    console.log(`Timestamp: ${comparison.timestamp}`);

    if (comparison.winner) {
      console.log(`\n🏆 Winner: ${comparison.winner}`);
    }

    console.log('\n📈 Model Rankings:');
    const sorted = comparison.models
      .filter((m) => !m.error)
      .sort((a, b) => b.averageScore - a.averageScore);

    sorted.forEach((model, index) => {
      const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '  ';
      console.log(
        `  ${medal} ${model.modelName.padEnd(20)} ${model.averageScore.toFixed(2)}/100  (${model.totalTime}ms)`
      );
    });

    console.log('\n💡 Insights:');
    comparison.insights.forEach((insight) => {
      console.log(`  • ${insight}`);
    });

    console.log('\n' + '='.repeat(60) + '\n');
  }
}
