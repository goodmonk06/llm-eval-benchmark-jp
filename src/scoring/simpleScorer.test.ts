import { describe, it, expect } from 'vitest';
import { SimpleScorer } from './simpleScorer.js';
import { Evaluation } from '../types.js';

describe('SimpleScorer', () => {
  const scorer = new SimpleScorer();

  describe('keyword evaluation', () => {
    it('should give 100 points when all required and optional keywords are found', () => {
      const evaluation: Evaluation = {
        type: 'keyword',
        requiredKeywords: ['売上目標', 'マーケティング'],
        optionalKeywords: ['120%', 'SNS'],
      };

      const output =
        '売上目標は120%です。マーケティング戦略としてSNSを活用します。';

      const result = scorer.score(output, evaluation);

      expect(result.score).toBe(100);
      expect(result.details.foundRequiredKeywords).toEqual(['売上目標', 'マーケティング']);
      expect(result.details.foundOptionalKeywords).toEqual(['120%', 'SNS']);
      expect(result.details.missingRequiredKeywords).toEqual([]);
    });

    it('should give 70 points when only required keywords are found', () => {
      const evaluation: Evaluation = {
        type: 'keyword',
        requiredKeywords: ['売上目標', 'マーケティング'],
        optionalKeywords: ['120%', 'SNS'],
      };

      const output = '売上目標とマーケティングについて検討しました。';

      const result = scorer.score(output, evaluation);

      expect(result.score).toBe(70);
      expect(result.details.foundRequiredKeywords).toEqual(['売上目標', 'マーケティング']);
      expect(result.details.foundOptionalKeywords).toEqual([]);
      expect(result.details.missingRequiredKeywords).toEqual([]);
    });

    it('should calculate partial score when some required keywords are missing', () => {
      const evaluation: Evaluation = {
        type: 'keyword',
        requiredKeywords: ['売上目標', 'マーケティング', '開発'],
        optionalKeywords: [],
      };

      const output = '売上目標とマーケティングについて検討しました。';

      const result = scorer.score(output, evaluation);

      // 3個中2個 = 2/3 * 70 = 46.67 → 47点
      expect(result.score).toBe(77); // 47 (required) + 30 (optional baseline)
      expect(result.details.foundRequiredKeywords).toEqual(['売上目標', 'マーケティング']);
      expect(result.details.missingRequiredKeywords).toEqual(['開発']);
    });

    it('should give 0 points when no keywords are found', () => {
      const evaluation: Evaluation = {
        type: 'keyword',
        requiredKeywords: ['売上目標', 'マーケティング'],
        optionalKeywords: ['120%', 'SNS'],
      };

      const output = '関係のない内容です。';

      const result = scorer.score(output, evaluation);

      expect(result.score).toBe(0);
      expect(result.details.foundRequiredKeywords).toEqual([]);
      expect(result.details.foundOptionalKeywords).toEqual([]);
      expect(result.details.missingRequiredKeywords).toEqual(['売上目標', 'マーケティング']);
    });

    it('should handle empty keyword arrays', () => {
      const evaluation: Evaluation = {
        type: 'keyword',
        requiredKeywords: [],
        optionalKeywords: [],
      };

      const output = '任意の内容';

      const result = scorer.score(output, evaluation);

      // 必須キーワードがない場合は基本点70点、オプションも基本点30点
      expect(result.score).toBe(100);
    });
  });

  describe('exact match evaluation', () => {
    it('should give 100 points for exact match', () => {
      const evaluation: Evaluation = {
        type: 'exact',
        expectedOutput: 'こんにちは',
      };

      const output = 'こんにちは';

      const result = scorer.score(output, evaluation);

      expect(result.score).toBe(100);
      expect(result.details.notes).toContain('完全一致');
    });

    it('should give 0 points when output does not match', () => {
      const evaluation: Evaluation = {
        type: 'exact',
        expectedOutput: 'こんにちは',
      };

      const output = 'こんばんは';

      const result = scorer.score(output, evaluation);

      expect(result.score).toBe(0);
      expect(result.details.notes).toContain('一致しませんでした');
    });

    it('should ignore leading/trailing whitespace', () => {
      const evaluation: Evaluation = {
        type: 'exact',
        expectedOutput: 'こんにちは',
      };

      const output = '  こんにちは  ';

      const result = scorer.score(output, evaluation);

      expect(result.score).toBe(100);
    });
  });
});
