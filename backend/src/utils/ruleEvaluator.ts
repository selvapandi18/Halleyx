import { Parser } from 'expr-eval';
import logger from './logger.js';

interface CustomFunctions {
  contains: (field: any, value: any) => boolean;
  startsWith: (field: string, value: string) => boolean;
  endsWith: (field: string, value: string) => boolean;
}

export interface RuleEvaluationResult {
  condition: string;
  result: boolean;
  error?: string;
  durationMs: number;
}

const parser = new Parser();

const customFunctions: CustomFunctions = {
  contains: (field: any, value: any) => {
    if (Array.isArray(field)) {
      return field.includes(value);
    }
    return String(field).includes(String(value));
  },
  startsWith: (field: string, value: string) => {
    return String(field).startsWith(String(value));
  },
  endsWith: (field: string, value: string) => {
    return String(field).endsWith(String(value));
  }
};

// Add custom functions to parser
Object.entries(customFunctions).forEach(([name, func]) => {
  parser.setFunction(name, func);
});

/**
 * Evaluate a rule condition against execution data
 */
export function evaluateRule(condition: string, data: Record<string, any>): RuleEvaluationResult {
  const startTime = Date.now();

  try {
    if (condition === 'DEFAULT') {
      return {
        condition,
        result: true,
        durationMs: Date.now() - startTime
      };
    }

    const expression = parser.parse(condition);
    const result = expression.evaluate(data);

    const durationMs = Date.now() - startTime;

    logger.debug(`Rule evaluation: condition="${condition}", result=${result}, durationMs=${durationMs}`);

    return {
      condition,
      result: Boolean(result),
      durationMs
    };
  } catch (error) {
    const durationMs = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    logger.error(`Rule evaluation error: condition="${condition}", error="${errorMessage}"`);

    return {
      condition,
      result: false,
      error: errorMessage,
      durationMs
    };
  }
}

/**
 * Validate a rule condition syntax without executing it
 */
export function validateRuleCondition(condition: string): { valid: boolean; error?: string } {
  if (condition === 'DEFAULT') {
    return { valid: true };
  }

  try {
    parser.parse(condition);
    return { valid: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { valid: false, error: errorMessage };
  }
}
