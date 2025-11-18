#!/usr/bin/env node

import { Command } from 'commander';
import { config } from 'dotenv';
import { TestRunner } from './runner/testRunner.js';
import { createLLMClient } from './llm/clientFactory.js';
import { getAvailableModels } from './llm/modelConfig.js';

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
  .action(async (options) => {
    const { model, test } = options;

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

      // 結果をJSONで保存（オプション）
      // await writeFile(`results_${test}_${model}_${Date.now()}.json`, JSON.stringify(results, null, 2));
    } catch (error) {
      console.error('\n❌ Error:', error instanceof Error ? error.message : String(error));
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
