// Fixed: use central models index
const { Workflow, Step, Rule } = require('../models');

const VALID_TYPES = ['task', 'approval', 'notification'];

async function getStepById(req, res) {
  try {
    const step = await Step.findById(req.params.id);
    if (!step) return res.status(404).json({ error: 'Step not found.' });

    const wf    = await Workflow.findById(step.workflow_id);
    const Rules = await Rule.find({ step_id: step._id.toString() }).sort({ priority: 1 });

    return res.status(200).json({ ...step.toObject(), Workflow: wf, Rules });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function addStep(req, res) {
  try {
    const { workflowId } = req.params;
    const { name, description, step_type, allowed_roles, metadata } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Step name is required.' });
    }
    if (!VALID_TYPES.includes(step_type)) {
      return res.status(400).json({
        error: `step_type must be one of: ${VALID_TYPES.join(', ')}.`
      });
    }

    const wf = await Workflow.findById(workflowId);
    if (!wf) return res.status(404).json({ error: 'Workflow not found.' });

    const last      = await Step.findOne({ workflow_id: workflowId }).sort({ order: -1 });
    const nextOrder = last ? last.order + 1 : 1;

    const step = await Step.create({
      workflow_id:   workflowId,
      name:          name.trim(),
      description:   description || '',
      step_type,
      order:         nextOrder,
      allowed_roles: allowed_roles || [],
      metadata:      metadata || {}
    });

    if (nextOrder === 1) {
      wf.start_step_id = step._id.toString();
      await wf.save();
    }

    return res.status(201).json(step);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function listSteps(req, res) {
  try {
    const { workflowId } = req.params;
    const stepDocs = await Step.find({ workflow_id: workflowId }).sort({ order: 1 });
    const result   = await Promise.all(
      stepDocs.map(async (s) => {
        const Rules = await Rule.find({ step_id: s._id.toString() }).sort({ priority: 1 });
        return { ...s.toObject(), Rules };
      })
    );
    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function updateStep(req, res) {
  try {
    const step = await Step.findById(req.params.id);
    if (!step) return res.status(404).json({ error: 'Step not found.' });

    const { name, description, step_type, order, allowed_roles, metadata } = req.body;

    if (step_type !== undefined && !VALID_TYPES.includes(step_type)) {
      return res.status(400).json({
        error: `step_type must be one of: ${VALID_TYPES.join(', ')}.`
      });
    }

    if (name          !== undefined) step.name          = name.trim();
    if (description   !== undefined) step.description   = description;
    if (step_type     !== undefined) step.step_type     = step_type;
    if (order         !== undefined) step.order         = order;
    if (allowed_roles !== undefined) step.allowed_roles = allowed_roles;
    if (metadata      !== undefined) step.metadata      = metadata;

    await step.save();

    const Rules = await Rule.find({ step_id: step._id.toString() }).sort({ priority: 1 });
    return res.status(200).json({ ...step.toObject(), Rules });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function deleteStep(req, res) {
  try {
    const step = await Step.findById(req.params.id);
    if (!step) return res.status(404).json({ error: 'Step not found.' });

    await Rule.deleteMany({ step_id: step._id.toString() });
    await Step.findByIdAndDelete(req.params.id);

    return res.status(200).json({ message: 'Step deleted.' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = { getStepById, addStep, listSteps, updateStep, deleteStep };