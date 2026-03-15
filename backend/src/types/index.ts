export type StepType = 'task' | 'approval' | 'notification';
export type ExecutionStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'canceled';
export type FieldType = 'string' | 'number' | 'boolean' | 'date';

export interface InputSchemaField {
  name: string;
  type: FieldType;
  required: boolean;
  allowedValues?: string[] | number[] | null;
}

export interface InputSchema {
  fields: InputSchemaField[];
}

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  version: number;
  is_active: boolean;
  input_schema: InputSchema;
  start_step_id?: string;
  created_by?: string;
  created_at: Date;
  updated_at: Date;
}

export interface StepMetadata {
  assigneeEmail?: string;
  notificationChannel?: string;
  template?: string;
  instructions?: string;
  approvers?: string[];
}

export interface Step {
  id: string;
  workflow_id: string;
  name: string;
  step_type: StepType;
  step_order: number;
  metadata: StepMetadata;
  created_at: Date;
  updated_at: Date;
}

export interface Rule {
  id: string;
  step_id: string;
  condition: string;
  next_step_id?: string;
  priority: number;
  created_at: Date;
  updated_at: Date;
}

export interface RuleEvaluationLog {
  condition: string;
  result: boolean;
  nextStepId?: string;
}

export interface StepExecutionLog {
  stepId: string;
  stepName: string;
  stepType: StepType;
  rules: RuleEvaluationLog[];
  selectedNextStepId?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  timestamp: string;
  error?: string;
  durationMs: number;
  approvalStatus?: 'approved' | 'rejected';
}

export interface Execution {
  id: string;
  workflow_id: string;
  workflow_version: number;
  status: ExecutionStatus;
  data: Record<string, any>;
  logs: StepExecutionLog[];
  current_step_id?: string;
  retries: number;
  max_iterations: number;
  iteration_count: number;
  triggered_by?: string;
  started_at?: Date;
  ended_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface User {
  id: string;
  email: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface JWTPayload {
  userId: string;
  email: string;
}

export interface AuthenticatedRequest extends Express.Request {
  userId?: string;
  email?: string;
}
