#!/usr/bin/env node

import { Command } from 'commander';
import { config } from 'dotenv';
import { TestRunner } from './runner/testRunner.js';
import { createLLMClient } from './llm/clientFactory.js';
import { getAvailableModels } from './llm/modelConfig.js';
import { ErrorFormatter } from './errors/customErrors.js';

// 環境変数の読み込み
config();

const program = new Command();

program
  .name('llm-eval')
  .description('日本語ビジネスタスク向けLLMベンチマーク')
  .version('0.1.0');

program
  .command('run')
  .description('指定されたテストを実行')
  .requiredOption('-m, --model <model>', 'LLMモデル名（例: gpt-4, gpt-3.5-turbo）')
  .requiredOption('-t, --test <test>', 'テスト名（例: summarization, proposal-structure）')
  .option('-o, --output', '結果をJSONファイルに保存')
  .action(async (options) => {
    const { model, test, output } = options;

    try {
      console.log('🔧 LLM Evaluation Benchmark');
      console.log('─'.repeat(60));
      console.log(`Model: ${model}`);
      console.log(`Test: ${test}`);

      // LLMクライアントを作成
      const client = createLLMClient(model);

      // テストランナーを作成
      const runner = new TestRunner();

      // テスト定義を読み込み
      const testDefinition = await runner.loadTestDefinition(test);

      // テストを実行
      const results = await runner.runTest(testDefinition, client);

      // サマリーを表示
      runner.printSummary(results);

      // 結果をJSONファイルに保存
      if (output) {
        const filepath = await runner.saveResults(results, test, model);
        console.log(`\n💾 Results saved to: ${filepath}\n`);
      }
    } catch (error) {
      const formatted = ErrorFormatter.format(error);
      console.error('\n❌ Error:', formatted.message);
      if (formatted.code) {
        console.error(`   Code: ${formatted.code}`);
      }
      if (formatted.details) {
        console.error(`   Details:`, formatted.details);
      }
      console.error('');
      process.exit(1);
    }
  });

program
  .command('list-models')
  .description('利用可能なモデルの一覧を表示')
  .action(() => {
    const models = getAvailableModels();
    console.log('\n📋 Available models:');
    models.forEach((model) => {
      console.log(`  - ${model}`);
    });
    console.log('');
  });

program
  .command('list-tests')
  .description('利用可能なテストの一覧を表示')
  .action(async () => {
    const { readdir } = await import('fs/promises');
    const { join } = await import('path');

    try {
      const testsDir = join(process.cwd(), 'tests');
      const files = await readdir(testsDir);
      const testFiles = files.filter((f) => f.endsWith('.json'));

      console.log('\n📋 Available tests:');
      testFiles.forEach((file) => {
        console.log(`  - ${file.replace('.json', '')}`);
      });
      console.log('');
    } catch (error) {
      console.error('Error reading tests directory:', error);
      process.exit(1);
    }
  });

program.parse(process.argv);

// 引数なしで実行された場合はヘルプを表示
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
