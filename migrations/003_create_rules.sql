-- Migration: 003_create_rules.sql
-- Description: Create rules table for workflow step conditional logic

CREATE TABLE IF NOT EXISTS rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  step_id UUID NOT NULL,
  condition VARCHAR(1000) NOT NULL,
  -- Examples:
  -- "amount > 100 && country == 'US'"
  -- "priority == 'high'"
  -- "contains(approvers, 'john@example.com')"
  -- "DEFAULT" (fallback rule)
  next_step_id UUID,
  -- NULL means end workflow / complete
  priority INTEGER NOT NULL DEFAULT 100,
  -- Lower priority evaluates first
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT fk_rules_step_id FOREIGN KEY (step_id)
    REFERENCES steps(id) ON DELETE CASCADE,
  CONSTRAINT fk_rules_next_step_id FOREIGN KEY (next_step_id)
    REFERENCES steps(id) ON DELETE SET NULL,
  CONSTRAINT uq_rules_step_condition UNIQUE (step_id, condition)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_rules_step_id ON rules(step_id);
CREATE INDEX IF NOT EXISTS idx_rules_priority ON rules(step_id, priority ASC);
CREATE INDEX IF NOT EXISTS idx_rules_next_step_id ON rules(next_step_id);
