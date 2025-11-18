import { describe, it, expect } from 'vitest';
import { validateTestDefinition, safeValidateTestDefinition } from './schemas.js';

describe('validateTestDefinition', () => {
  it('should validate a valid test definition', () => {
    const validDef = {
      name: 'test-1',
      description: 'Test description',
      testCases: [
        {
          id: 'case-1',
          prompt: 'Test prompt',
          evaluation: {
            type: 'keyword',
            requiredKeywords: ['keyword1'],
          },
        },
      ],
    };

    const result = validateTestDefinition(validDef);

    expect(result).toEqual(validDef);
  });

  it('should throw error for missing name', () => {
    const invalidDef = {
      description: 'Test description',
      testCases: [],
    };

    expect(() => validateTestDefinition(invalidDef)).toThrow();
  });

  it('should throw error for empty test cases array', () => {
    const invalidDef = {
      name: 'test-1',
      description: 'Test description',
      testCases: [],
    };

    expect(() => validateTestDefinition(invalidDef)).toThrow();
  });

  it('should throw error for invalid evaluation type', () => {
    const invalidDef = {
      name: 'test-1',
      description: 'Test description',
      testCases: [
        {
          id: 'case-1',
          prompt: 'Test prompt',
          evaluation: {
            type: 'invalid-type',
          },
        },
      ],
    };

    expect(() => validateTestDefinition(invalidDef)).toThrow();
  });

  it('should validate with safeValidateTestDefinition', () => {
    const validDef = {
      name: 'test-1',
      description: 'Test description',
      testCases: [
        {
          id: 'case-1',
          prompt: 'Test prompt',
          evaluation: {
            type: 'exact',
            expectedOutput: 'Expected',
          },
        },
      ],
    };

    const result = safeValidateTestDefinition(validDef);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(validDef);
    }
  });

  it('should return error with safeValidateTestDefinition for invalid data', () => {
    const invalidDef = {
      name: 'test-1',
      // missing description
      testCases: [],
    };

    const result = safeValidateTestDefinition(invalidDef);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBeDefined();
    }
  });
});
