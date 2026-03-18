// Fixed: use central models index + correct _id field in response
const { Execution, Workflow } = require('../models');
const executionService = require('../services/executionService');

async function executeWorkflow(req, res) {
  try {
    const { workflowId } = req.params;
    const { triggered_by, ...inputData } = req.body || {};

    const result = await executionService.startExecution(
      workflowId,
      inputData,
      triggered_by || null
    );

    if (result?.error) {
      return res.status(400).json({
        error:    'Input validation failed.',
        messages: result.messages
      });
    }

    return res.status(201).json({
      // Return both id and _id so frontend works with either
      id:              result._id,
      _id:             result._id,
      status:          result.status,
      workflow_id:     result.workflow_id,
      current_step_id: result.current_step_id,
      triggered_by:    result.triggered_by,
      started_at:      result.started_at
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function getExecution(req, res) {
  try {
    const exec = await Execution.findById(req.params.id);
    if (!exec) return res.status(404).json({ error: 'Execution not found.' });

    const wf = await Workflow.findById(exec.workflow_id);
    return res.status(200).json({ ...exec.toObject(), Workflow: wf });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function listExecutions(req, res) {
  try {
    const { status, workflow_id, page = 1, limit = 10 } = req.query;
    const query = {};
    if (status)      query.status      = status;
    if (workflow_id) query.workflow_id = workflow_id;

    const skip  = (parseInt(page) - 1) * parseInt(limit);
    const total = await Execution.countDocuments(query);
    const execs = await Execution.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const data = await Promise.all(
      execs.map(async (e) => {
        const wf = await Workflow.findById(e.workflow_id);
        return { ...e.toObject(), Workflow: wf };
      })
    );

    return res.status(200).json({
      data,
      total,
      page:  parseInt(page),
      pages: Math.ceil(total / parseInt(limit))
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function cancelExecution(req, res) {
  try {
    const exec = await executionService.cancelExecution(req.params.id);
    return res.status(200).json(exec);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function retryExecution(req, res) {
  try {
    const exec = await executionService.retryExecution(req.params.id);
    return res.status(200).json(exec);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function approveStep(req, res) {
  try {
    const { id } = req.params;
    const { action, approver_id, approver_name, approver_role } = req.body;

    if (!action || !['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'action must be "approve" or "reject".' });
    }

    await executionService.approveStep(
      id,
      approver_id   || null,
      approver_name || null,
      approver_role || null,
      action
    );

    // Always re-fetch final state after all recursive processStep calls complete
    const fresh = await Execution.findById(id);
    if (!fresh) return res.status(404).json({ error: 'Execution not found.' });
    const wf = await Workflow.findById(fresh.workflow_id);
    return res.status(200).json({ ...fresh.toObject(), Workflow: wf });
  } catch (err) {
    const status = err.statusCode === 403 ? 403 : 500;
    return res.status(status).json({ error: err.message });
  }
}

module.exports = {
  executeWorkflow,
  getExecution,
  listExecutions,
  cancelExecution,
  retryExecution,
  approveStep
};