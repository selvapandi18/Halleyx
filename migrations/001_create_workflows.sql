-- Migration: 001_create_workflows.sql
-- Description: Create workflows table for storing workflow definitions

CREATE TABLE IF NOT EXISTS workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  version INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  input_schema JSONB NOT NULL DEFAULT '{}',
  -- Example input_schema:
  -- {
  --   "fields": [
  --     {"name": "amount", "type": "number", "required": true, "allowedValues": null},
  --     {"name": "country", "type": "string", "required": true, "allowedValues": ["US", "EU"]},
  --     {"name": "priority", "type": "string", "required": false, "allowedValues": ["low", "high"]}
  --   ]
  -- }
  start_step_id UUID,
  created_by UUID,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Index for common queries
CREATE INDEX IF NOT EXISTS idx_workflows_created_at ON workflows(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_workflows_is_active ON workflows(is_active);
CREATE INDEX IF NOT EXISTS idx_workflows_created_by ON workflows(created_by);
