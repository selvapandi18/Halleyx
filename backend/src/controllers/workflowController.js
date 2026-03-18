// Fixed: use central models index
const { Workflow, Step, Rule, Execution } = require('../models');

async function createWorkflow(req, res) {
  try {
    const { name, description, input_schema } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Workflow name is required.' });
    }
    const wf = await Workflow.create({
      name:         name.trim(),
      description:  description || '',
      input_schema: input_schema || {}
    });
    return res.status(201).json(wf);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function listWorkflows(req, res) {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;
    const query = {};
    if (search) query.name = { $regex: search, $options: 'i' };
    if (status === 'active')   query.is_active = true;
    if (status === 'inactive') query.is_active = false;

    const skip  = (parseInt(page) - 1) * parseInt(limit);
    const total = await Workflow.countDocuments(query);
    const wfs   = await Workflow.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const data = await Promise.all(
      wfs.map(async (wf) => {
        const step_count = await Step.countDocuments({ workflow_id: wf._id.toString() });
        return { ...wf.toObject(), step_count };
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

async function getWorkflow(req, res) {
  try {
    const wf = await Workflow.findById(req.params.id);
    if (!wf) return res.status(404).json({ error: 'Workflow not found.' });

    const stepDocs = await Step.find({ workflow_id: wf._id.toString() }).sort({ order: 1 });
    const Steps = await Promise.all(
      stepDocs.map(async (s) => {
        const Rules = await Rule.find({ step_id: s._id.toString() }).sort({ priority: 1 });
        return { ...s.toObject(), Rules };
      })
    );
    return res.status(200).json({ ...wf.toObject(), Steps });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function updateWorkflow(req, res) {
  try {
    const old = await Workflow.findById(req.params.id);
    if (!old) return res.status(404).json({ error: 'Workflow not found.' });

    const { name, description, input_schema } = req.body;

    const newWf = await Workflow.create({
      name:         name         !== undefined ? name.trim() : old.name,
      description:  description  !== undefined ? description  : old.description,
      input_schema: input_schema !== undefined ? input_schema : old.input_schema,
      version:      old.version + 1,
      is_active:    true,
      start_step_id: null
    });

    const oldSteps = await Step.find({ workflow_id: old._id.toString() }).sort({ order: 1 });
    const idMap    = {};

    for (const s of oldSteps) {
      const ns = await Step.create({
        workflow_id:   newWf._id.toString(),
        name:          s.name,
        description:   s.description,
        step_type:     s.step_type,
        order:         s.order,
        allowed_roles: s.allowed_roles,
        metadata:      s.metadata
      });
      idMap[s._id.toString()] = ns._id.toString();

      const oldRules = await Rule.find({ step_id: s._id.toString() });
      for (const r of oldRules) {
        await Rule.create({
          step_id:      ns._id.toString(),
          condition:    r.condition,
          next_step_id: r.next_step_id
            ? (idMap[r.next_step_id] || r.next_step_id)
            : null,
          priority:    r.priority,
          description: r.description
        });
      }
    }

    const newStart = old.start_step_id ? (idMap[old.start_step_id] || null) : null;
    newWf.start_step_id = newStart;
    await newWf.save();
    old.is_active = false;
    await old.save();

    return res.status(200).json(newWf);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function deleteWorkflow(req, res) {
  try {
    const wf = await Workflow.findById(req.params.id);
    if (!wf) return res.status(404).json({ error: 'Workflow not found.' });

    const stepDocs = await Step.find({ workflow_id: wf._id.toString() });
    for (const s of stepDocs) {
      await Rule.deleteMany({ step_id: s._id.toString() });
    }
    await Step.deleteMany({ workflow_id: wf._id.toString() });
    await Execution.deleteMany({ workflow_id: wf._id.toString() });
    await Workflow.findByIdAndDelete(req.params.id);

    return res.status(200).json({ message: 'Workflow deleted.' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = {
  createWorkflow,
  listWorkflows,
  getWorkflow,
  updateWorkflow,
  deleteWorkflow
};