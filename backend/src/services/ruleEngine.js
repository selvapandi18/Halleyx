// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Evaluate an array of rules against inputData.
 * Rules are sorted by priority ascending (1 = highest).
 * First matching rule wins.
 */
function evaluateRules(rules, inputData) {
  const evaluationLog = [];
  if (!rules || rules.length === 0) return { nextStepId: null, evaluationLog };

  const sorted = [...rules].sort((a, b) => a.priority - b.priority);

  for (const rule of sorted) {
    try {
      const result = evaluateCondition(rule.condition, inputData || {});
      evaluationLog.push({
        rule_id:   rule._id?.toString() || rule.id || '',
        condition: rule.condition,
        result,
        error:     null
      });
      if (result) {
        return { nextStepId: rule.next_step_id || null, evaluationLog };
      }
    } catch (err) {
      evaluationLog.push({
        rule_id:   rule._id?.toString() || rule.id || '',
        condition: rule.condition,
        result:    false,
        error:     err.message
      });
    }
  }

  return { nextStepId: null, evaluationLog };
}

/**
 * Evaluate a single condition string against inputData.
 * Returns boolean. Never throws.
 */
function evaluateCondition(condition, inputData) {
  if (!condition) return false;
  if (condition.trim().toUpperCase() === 'DEFAULT') return true;

  try {
    const expr = buildExpression(condition.trim(), inputData || {});
    // eslint-disable-next-line no-new-func
    const fn = new Function(`"use strict"; return (${expr});`);
    return Boolean(fn());
  } catch {
    return false;
  }
}

/**
 * Validate condition syntax without running it against real data.
 */
function validateConditionSyntax(condition) {
  if (!condition || condition.trim().toUpperCase() === 'DEFAULT') {
    return { valid: true };
  }
  try {
    const expr = buildExpression(
      condition.trim(),
      new Proxy({}, { get: () => 0 })
    );
    // eslint-disable-next-line no-new-func
    new Function(`"use strict"; return (${expr});`);
    return { valid: true };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

// ── Expression builder ────────────────────────────────────────────────────────

function buildExpression(condition, inputData) {
  let expr = condition;

  // contains(field, 'value') or contains(field, "value")
  expr = expr.replace(
    /contains\(\s*(\w+)\s*,\s*(['"])(.*?)\2\s*\)/g,
    (_, field, _q, value) => {
      const v = serialize(inputData[field]);
      return `(${v} !== null && String(${v}).toLowerCase().includes(${JSON.stringify(value.toLowerCase())}))`;
    }
  );

  // startsWith(field, 'value')
  expr = expr.replace(
    /startsWith\(\s*(\w+)\s*,\s*(['"])(.*?)\2\s*\)/g,
    (_, field, _q, value) => {
      const v = serialize(inputData[field]);
      return `(${v} !== null && String(${v}).toLowerCase().startsWith(${JSON.stringify(value.toLowerCase())}))`;
    }
  );

  // endsWith(field, 'value')
  expr = expr.replace(
    /endsWith\(\s*(\w+)\s*,\s*(['"])(.*?)\2\s*\)/g,
    (_, field, _q, value) => {
      const v = serialize(inputData[field]);
      return `(${v} !== null && String(${v}).toLowerCase().endsWith(${JSON.stringify(value.toLowerCase())}))`;
    }
  );

  // Replace bare field names — skip quoted string literals
  expr = expr.replace(
    /(['"])(.*?)\1|(\b[a-zA-Z_][a-zA-Z0-9_]*\b)/g,
    (match, quote, inner, word) => {
      if (quote) return match; // inside quotes — leave alone
      if (Object.prototype.hasOwnProperty.call(inputData, word)) {
        return serialize(inputData[word]);
      }
      return match; // keyword or unknown identifier — leave alone
    }
  );

  return expr;
}

function serialize(value) {
  if (value === undefined || value === null) return 'null';
  if (typeof value === 'string')  return JSON.stringify(value);
  if (typeof value === 'number')  return String(value);
  if (typeof value === 'boolean') return String(value);
  return JSON.stringify(value);
}

module.exports = { evaluateRules, evaluateCondition, validateConditionSyntax };