// Fixed: use central models index
const { Step, Rule } = require('../models');
const { validateConditionSyntax } = require('../services/ruleEngine');

async function addRule(req, res) {
  try {
    const { stepId } = req.params;
    const { condition, next_step_id, priority, description } = req.body;

    if (!condition || !condition.trim()) {
      return res.status(400).json({ error: 'Condition is required.' });
    }

    const step = await Step.findById(stepId);
    if (!step) return res.status(404).json({ error: 'Step not found.' });

    const syntax = validateConditionSyntax(condition);
    if (!syntax.valid) {
      return res.status(400).json({ error: `Invalid condition syntax: ${syntax.error}` });
    }

    if (condition.trim().toUpperCase() === 'DEFAULT') {
      const existing = await Rule.findOne({ step_id: stepId, condition: 'DEFAULT' });
      if (existing) {
        return res.status(400).json({ error: 'A DEFAULT rule already exists for this step.' });
      }
    }

    const last = await Rule.findOne({ step_id: stepId }).sort({ priority: -1 });
    const nextPriority = priority !== undefined ? priority : (last ? last.priority + 1 : 1);

    const rule = await Rule.create({
      step_id:      stepId,
      condition:    condition.trim(),
      next_step_id: next_step_id || null,
      priority:     nextPriority,
      description:  description || ''
    });

    return res.status(201).json(rule);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function listRules(req, res) {
  try {
    const { stepId } = req.params;
    const step = await Step.findById(stepId);
    if (!step) return res.status(404).json({ error: 'Step not found.' });

    const rules = await Rule.find({ step_id: stepId }).sort({ priority: 1 });
    return res.status(200).json(rules);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function updateRule(req, res) {
  try {
    const rule = await Rule.findById(req.params.id);
    if (!rule) return res.status(404).json({ error: 'Rule not found.' });

    const { condition, next_step_id, priority, description } = req.body;

    if (condition !== undefined) {
      const syntax = validateConditionSyntax(condition);
      if (!syntax.valid) {
        return res.status(400).json({ error: `Invalid condition syntax: ${syntax.error}` });
      }
      rule.condition = condition.trim();
    }
    if (next_step_id !== undefined) rule.next_step_id = next_step_id || null;
    if (priority     !== undefined) rule.priority     = priority;
    if (description  !== undefined) rule.description  = description;

    await rule.save();
    return res.status(200).json(rule);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function deleteRule(req, res) {
  try {
    const rule = await Rule.findById(req.params.id);
    if (!rule) return res.status(404).json({ error: 'Rule not found.' });

    let warning = null;
    if (rule.condition.trim().toUpperCase() === 'DEFAULT') {
      const count = await Rule.countDocuments({
        step_id:   rule.step_id,
        condition: 'DEFAULT'
      });
      if (count === 1) {
        warning = 'Deleting the only DEFAULT rule — executions may fail if no other rule matches.';
      }
    }

    await Rule.findByIdAndDelete(req.params.id);

    const response = { message: 'Rule deleted.' };
    if (warning) response.warning = warning;
    return res.status(200).json(response);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = { addRule, listRules, updateRule, deleteRule };