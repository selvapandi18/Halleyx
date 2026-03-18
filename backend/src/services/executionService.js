const { Workflow, Step, Rule, Execution } = require('../models');
const { evaluateRules } = require('./ruleEngine');

const MAX_ITER = parseInt(process.env.MAX_LOOP_ITERATIONS || '10', 10);

// ── a) validateInputData ──────────────────────────────────────────────────────
function validateInputData(inputSchema, inputData) {
  if (!inputSchema || !inputSchema.fields || inputSchema.fields.length === 0) {
    return { valid: true };
  }
  const errors = [];
  for (const field of inputSchema.fields) {
    const { name, type, required, allowed_values } = field;
    const value   = inputData[name];
    const missing = value === undefined || value === null || value === '';
    if (required && missing) {
      errors.push(`Field "${name}" is required.`);
      continue;
    }
    if (missing) continue;
    if (type === 'number' && isNaN(Number(value))) {
      errors.push(`Field "${name}" must be a number.`);
    }
    if (allowed_values && allowed_values.length > 0 && !allowed_values.includes(value)) {
      errors.push(`Field "${name}" must be one of: ${allowed_values.join(', ')}.`);
    }
  }
  return errors.length > 0 ? { valid: false, errors } : { valid: true };
}

// ── b) startExecution ─────────────────────────────────────────────────────────
async function startExecution(workflowId, inputData, triggeredBy) {
  const workflow = await Workflow.findById(workflowId);
  if (!workflow)           throw new Error('Workflow not found.');
  if (!workflow.is_active) throw new Error(`Workflow "${workflow.name}" is not active.`);

  const validation = validateInputData(workflow.input_schema, inputData || {});
  if (!validation.valid) return { error: true, messages: validation.errors };

  // Cast number fields
  const castedData = { ...inputData };
  (workflow.input_schema?.fields || []).forEach((f) => {
    if (f.type === 'number' && castedData[f.name] !== undefined) {
      castedData[f.name] = Number(castedData[f.name]);
    }
  });

  const execution = await Execution.create({
    workflow_id:      workflowId,
    workflow_version: workflow.version,
    status:           'in_progress',
    data:             castedData,
    logs:             [],
    current_step_id:  workflow.start_step_id || null,
    triggered_by:     triggeredBy || null,
    started_at:       new Date()
  });

  if (!execution.current_step_id) {
    execution.status   = 'completed';
    execution.ended_at = new Date();
    await execution.save();
    return execution;
  }

  // processStep will run task/notification steps immediately
  // and STOP at the first approval step (status becomes pending)
  await processStep(execution._id.toString());
  return await Execution.findById(execution._id);
}

// ── c) processStep ────────────────────────────────────────────────────────────
// Processes the current step. For task/notification, auto-completes and recurses.
// For approval, sets status=pending and STOPS — waits for human via approveStep().
async function processStep(executionId) {
  // Always re-fetch so we have the freshest state
  const execution = await Execution.findById(executionId);
  if (!execution) throw new Error('Execution not found.');

  // No current step → workflow finished
  if (!execution.current_step_id) {
    execution.status   = 'completed';
    execution.ended_at = new Date();
    await execution.save();
    return;
  }

  // ── Loop guard ─────────────────────────────────────────────────────────────
  const visitCount = execution.logs.filter(
    (l) => String(l.step_id) === String(execution.current_step_id)
  ).length;

  if (visitCount >= MAX_ITER) {
    execution.logs.push({
      step_id:       String(execution.current_step_id),
      step_name:     'Unknown',
      step_type:     'unknown',
      status:        'failed',
      error_message: `Loop guard: step visited ${visitCount} times.`,
      started_at:    new Date(),
      ended_at:      new Date(),
      duration_ms:   0
    });
    execution.status   = 'failed';
    execution.ended_at = new Date();
    await execution.save();
    return;
  }

  const step = await Step.findById(execution.current_step_id);
  if (!step) {
    execution.status   = 'failed';
    execution.ended_at = new Date();
    await execution.save();
    return;
  }

  const rules     = await Rule.find({ step_id: step._id.toString() }).sort({ priority: 1 });
  const stepStart = new Date();
  const inputData = execution.data || {};

  // ── TASK ──────────────────────────────────────────────────────────────────
  if (step.step_type === 'task') {
    const { nextStepId, evaluationLog } = evaluateRules(rules, inputData);
    const stepEnd = new Date();

    if (nextStepId === null && !hasDefault(rules)) {
      execution.logs.push({
        step_id:         step._id.toString(),
        step_name:       step.name,
        step_type:       'task',
        status:          'failed',
        evaluated_rules: evaluationLog,
        error_message:   'No matching rule and no DEFAULT rule found.',
        started_at:      stepStart,
        ended_at:        stepEnd,
        duration_ms:     stepEnd - stepStart
      });
      execution.status   = 'failed';
      execution.ended_at = new Date();
      await execution.save();
      return;
    }

    const nextStepDoc  = nextStepId ? await Step.findById(nextStepId) : null;
    const nextStepName = nextStepDoc?.name || 'End Workflow';

    execution.logs.push({
      step_id:            step._id.toString(),
      step_name:          step.name,
      step_type:          'task',
      status:             'completed',
      evaluated_rules:    evaluationLog,
      selected_next_step: nextStepName,
      started_at:         stepStart,
      ended_at:           stepEnd,
      duration_ms:        stepEnd - stepStart
    });
    execution.current_step_id = nextStepId || null;
    await execution.save();

    if (nextStepId) {
      // Recurse — continue until we hit approval or end
      await processStep(executionId);
    } else {
      const fresh  = await Execution.findById(executionId);
      fresh.status   = 'completed';
      fresh.ended_at = new Date();
      await fresh.save();
    }
    return;
  }

  // ── NOTIFICATION ──────────────────────────────────────────────────────────
  if (step.step_type === 'notification') {
    const { nextStepId, evaluationLog } = evaluateRules(rules, inputData);
    const stepEnd = new Date();

    const meta     = step.metadata || {};
    const template = meta.template || '';
    const channel  = meta.channel  || 'system';

    // Replace {field} placeholders
    const rendered = template.replace(/\{(\w+)\}/g, (_, key) =>
      inputData[key] !== undefined ? String(inputData[key]) : `{${key}}`
    );

    console.log(`[Notification] "${step.name}" | channel:${channel} | ${rendered}`);

    if (nextStepId === null && !hasDefault(rules)) {
      execution.logs.push({
        step_id:         step._id.toString(),
        step_name:       step.name,
        step_type:       'notification',
        status:          'failed',
        evaluated_rules: evaluationLog,
        error_message:   'No matching rule and no DEFAULT rule found.',
        started_at:      stepStart,
        ended_at:        stepEnd,
        duration_ms:     stepEnd - stepStart
      });
      execution.status   = 'failed';
      execution.ended_at = new Date();
      await execution.save();
      return;
    }

    const nextStepDoc  = nextStepId ? await Step.findById(nextStepId) : null;
    const nextStepName = nextStepDoc?.name || 'End Workflow';

    execution.logs.push({
      step_id:              step._id.toString(),
      step_name:            step.name,
      step_type:            'notification',
      status:               'completed',
      evaluated_rules:      evaluationLog,
      notification_message: rendered,
      channel,
      selected_next_step:   nextStepName,
      started_at:           stepStart,
      ended_at:             stepEnd,
      duration_ms:          stepEnd - stepStart
    });
    execution.current_step_id = nextStepId || null;
    await execution.save();

    if (nextStepId) {
      await processStep(executionId);
    } else {
      const fresh  = await Execution.findById(executionId);
      fresh.status   = 'completed';
      fresh.ended_at = new Date();
      await fresh.save();
    }
    return;
  }

  // ── APPROVAL — PAUSE AND WAIT ─────────────────────────────────────────────
  // Pre-evaluate rules NOW so we know which step comes next.
  // Store the result in the log entry as pending_next_step_id.
  // Then SET STATUS TO PENDING and STOP. Do NOT recurse.
  // approveStep() will pick up pending_next_step_id when the human acts.
  if (step.step_type === 'approval') {
    const { nextStepId, evaluationLog } = evaluateRules(rules, inputData);

    execution.logs.push({
      step_id:              step._id.toString(),
      step_name:            step.name,
      step_type:            'approval',
      status:               'pending',
      required_roles:       step.allowed_roles || [],
      evaluated_rules:      evaluationLog,
      pending_next_step_id: nextStepId || null,   // ← stored for approveStep to use
      started_at:           new Date(),
      ended_at:             null,
      approver_id:          null,
      approver_name:        null,
      approver_role:        null,
      action:               null
    });

    // STOP here — set pending and save, do not recurse
    execution.status = 'pending';
    await execution.save();
    return;   // ← explicit return, no further processing
  }
}

// ── d) approveStep ────────────────────────────────────────────────────────────
// Called by humans. Validates role, updates log, then continues processing.
async function approveStep(executionId, approverId, approverName, approverRole, action) {
  const execution = await Execution.findById(executionId);
  if (!execution) throw new Error('Execution not found.');
  if (!['approve', 'reject'].includes(action)) {
    throw new Error('Action must be "approve" or "reject".');
  }

  // Load the current approval step
  const step = await Step.findById(execution.current_step_id);
  if (!step) throw new Error('Current step not found.');

  // ── Role authorization check ───────────────────────────────────────────────
  const allowedRoles = step.allowed_roles || [];
  if (allowedRoles.length > 0 && approverRole) {
    if (!allowedRoles.includes(approverRole)) {
      const label = allowedRoles
        .map((r) => r.charAt(0).toUpperCase() + r.slice(1))
        .join(' or ');
      throw Object.assign(
        new Error(`Only ${label} can approve this step.`),
        { statusCode: 403 }
      );
    }
  }

  const now  = new Date();
  const logs = [...execution.logs];

  // Find the pending log entry for this step and update it
  const pendingLogIndex = logs.findLastIndex(
    (l) => String(l.step_id) === String(step._id) && l.status === 'pending'
  );
  const pendingLog = pendingLogIndex >= 0 ? logs[pendingLogIndex] : null;

  if (pendingLog) {
    pendingLog.approver_id   = approverId   || null;
    pendingLog.approver_name = approverName || approverRole || 'Approver';
    pendingLog.approver_role = approverRole || null;
    pendingLog.action        = action;
    pendingLog.ended_at      = now;
    pendingLog.duration_ms   = now - new Date(pendingLog.started_at);
    pendingLog.status        = action === 'approve' ? 'completed' : 'rejected';
  }

  execution.logs = logs;

  // ── REJECT ────────────────────────────────────────────────────────────────
  if (action === 'reject') {
    execution.status   = 'failed';
    execution.ended_at = now;
    await execution.save();
    return await Execution.findById(executionId);
  }

  // ── APPROVE ───────────────────────────────────────────────────────────────
  // Get the next step that was pre-evaluated when the approval step started
  const nextStepId = pendingLog?.pending_next_step_id || null;

  execution.current_step_id = nextStepId || null;
  execution.status           = 'in_progress';
  await execution.save();

  if (nextStepId) {
    // Continue processing — will auto-run task/notification steps,
    // and stop again if another approval step is encountered
    await processStep(executionId);
  } else {
    // No next step — workflow is complete
    const fresh  = await Execution.findById(executionId);
    fresh.status   = 'completed';
    fresh.ended_at = now;
    await fresh.save();
  }

  return await Execution.findById(executionId);
}

// ── e) cancelExecution ────────────────────────────────────────────────────────
async function cancelExecution(executionId) {
  const execution = await Execution.findById(executionId);
  if (!execution) throw new Error('Execution not found.');
  execution.status   = 'canceled';
  execution.ended_at = new Date();
  await execution.save();
  return execution;
}

// ── f) retryExecution ─────────────────────────────────────────────────────────
async function retryExecution(executionId) {
  const execution = await Execution.findById(executionId);
  if (!execution) throw new Error('Execution not found.');
  if (execution.status !== 'failed') {
    throw new Error(`Only failed executions can be retried. Current: ${execution.status}`);
  }
  // Remove the last failed/rejected log for the current step
  execution.logs = execution.logs.filter(
    (l) => !(
      String(l.step_id) === String(execution.current_step_id) &&
      (l.status === 'failed' || l.status === 'rejected')
    )
  );
  execution.status   = 'in_progress';
  execution.retries  = (execution.retries || 0) + 1;
  execution.ended_at = null;
  await execution.save();
  await processStep(executionId);
  return await Execution.findById(executionId);
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function hasDefault(rules) {
  return (rules || []).some(
    (r) => r.condition && r.condition.trim().toUpperCase() === 'DEFAULT'
  );
}

module.exports = {
  validateInputData,
  startExecution,
  processStep,
  approveStep,
  cancelExecution,
  retryExecution
};