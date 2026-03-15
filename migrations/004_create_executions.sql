-- Migration: 004_create_executions.sql
-- Description: Create executions table for workflow execution tracking

CREATE TABLE IF NOT EXISTS executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id UUID NOT NULL,
  workflow_version INTEGER NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'completed', 'failed', 'canceled')),
  data JSONB NOT NULL DEFAULT '{}',
  -- Input values for the execution
  -- Example: {"amount": 500, "country": "US", "priority": "high"}
  logs JSONB NOT NULL DEFAULT '[]',
  -- Array of step execution logs
  -- Example:
  -- [
  --   {
  --     "stepId": "...",
  --     "stepName": "Manager Approval",
  --     "stepType": "approval",
  --     "rules": [
  --       {"condition": "amount > 100", "result": true, "nextStepId": "..."},
  --       {"condition": "amount <= 100", "result": false, "nextStepId": null}
  --     ],
  --     "selectedNextStepId": "...",
  --     "status": "completed",
  --     "timestamp": "2025-03-15T10:30:00Z",
  --     "error": null,
  --     "durationMs": 125,
  --     "approvalStatus": "approved"
  --   }
  -- ]
  current_step_id UUID,
  retries INTEGER DEFAULT 0,
  max_iterations INTEGER DEFAULT 50,
  -- Guard against infinite loops
  iteration_count INTEGER DEFAULT 0,
  triggered_by UUID,
  -- User ID who triggered the execution
  started_at TIMESTAMP,
  ended_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT fk_executions_workflow_id FOREIGN KEY (workflow_id)
    REFERENCES workflows(id) ON DELETE CASCADE,
  CONSTRAINT fk_executions_current_step_id FOREIGN KEY (current_step_id)
    REFERENCES steps(id) ON DELETE SET NULL
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_executions_workflow_id ON executions(workflow_id);
CREATE INDEX IF NOT EXISTS idx_executions_status ON executions(status);
CREATE INDEX IF NOT EXISTS idx_executions_triggered_by ON executions(triggered_by);
CREATE INDEX IF NOT EXISTS idx_executions_created_at ON executions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_executions_workflow_status ON executions(workflow_id, status);
