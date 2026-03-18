const mongoose = require('mongoose');

const StepSchema = new mongoose.Schema(
  {
    workflow_id:   { type: String, required: true },
    name:          { type: String, required: true, trim: true },
    description:   { type: String, default: '' },
    step_type: {
      type:     String,
      enum:     ['task', 'approval', 'notification'],
      required: true
    },
    order:         { type: Number, default: 1 },
    allowed_roles: { type: [String], default: [] },
    metadata:      { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Step', StepSchema);