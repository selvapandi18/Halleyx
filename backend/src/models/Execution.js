const mongoose = require('mongoose');

const ExecutionSchema = new mongoose.Schema(
  {
    workflow_id:      { type: String, required: true },
    workflow_version: { type: Number, default: 1 },
    status: {
      type:    String,
      enum:    ['pending', 'in_progress', 'completed', 'failed', 'canceled'],
      default: 'in_progress'
    },
    data:            { type: mongoose.Schema.Types.Mixed, default: {} },
    logs:            { type: Array, default: [] },
    current_step_id: { type: String, default: null },
    retries:         { type: Number, default: 0 },
    triggered_by:    { type: String, default: null },
    started_at:      { type: Date, default: null },
    ended_at:        { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Execution', ExecutionSchema);