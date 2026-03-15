-- Migration: 002_create_steps.sql
-- Description: Create steps table for workflow steps/stages

CREATE TABLE IF NOT EXISTS steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id UUID NOT NULL,
  name VARCHAR(255) NOT NULL,
  step_type VARCHAR(50) NOT NULL CHECK (step_type IN ('task', 'approval', 'notification')),
  step_order INTEGER NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}',
  -- Example metadata:
  -- {
  --   "assigneeEmail": "manager@example.com",
  --   "notificationChannel": "email",
  --   "template": "Approval Request",
  --   "instructions": "Review and approve",
  --   "approvers": ["user1@example.com"]
  -- }
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT fk_steps_workflow_id FOREIGN KEY (workflow_id)
    REFERENCES workflows(id) ON DELETE CASCADE,
  CONSTRAINT uq_steps_workflow_order UNIQUE (workflow_id, step_order)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_steps_workflow_id ON steps(workflow_id);
CREATE INDEX IF NOT EXISTS idx_steps_step_type ON steps(step_type);
CREATE INDEX IF NOT EXISTS idx_steps_step_order ON steps(workflow_id, step_order);
