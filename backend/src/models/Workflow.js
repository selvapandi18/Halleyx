const mongoose = require('mongoose');

const WorkflowSchema = new mongoose.Schema(
  {
    name:          { type: String, required: true, trim: true },
    description:   { type: String, default: '' },
    version:       { type: Number, default: 1 },
    is_active:     { type: Boolean, default: true },
    input_schema:  { type: mongoose.Schema.Types.Mixed, default: {} },
    start_step_id: { type: String, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Workflow', WorkflowSchema);