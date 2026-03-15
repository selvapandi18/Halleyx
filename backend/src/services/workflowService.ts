import { v4 as uuidv4 } from 'uuid';
import db from '../utils/db.js';
import logger from '../utils/logger.js';
import { Workflow, InputSchema, Step, Rule } from '../types/index.js';

export class WorkflowService {
  /**
   * Create a new workflow
   */
  async createWorkflow(data: {
    name: string;
    description?: string;
    input_schema?: InputSchema;
    created_by?: string;
  }): Promise<Workflow> {
    const workflowId = uuidv4();
    const workflow: Workflow = {
      id: workflowId,
      name: data.name,
      description: data.description,
      version: 1,
      is_active: true,
      input_schema: data.input_schema || { fields: [] },
      created_by: data.created_by,
      created_at: new Date(),
      updated_at: new Date()
    };

    await db('workflows').insert(workflow);

    logger.info(`Created workflow ${workflowId}: ${data.name}`);

    return workflow;
  }

  /**
   * Get a workflow by ID with steps and rules
   */
  async getWorkflow(workflowId: string): Promise<Workflow & { steps?: Step[]; rules?: Record<string, Rule[]> }> {
    const workflow = await db('workflows').where('id', workflowId).first();
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    // Parse input_schema if it's a string
    if (typeof workflow.input_schema === 'string') {
      workflow.input_schema = JSON.parse(workflow.input_schema);
    }

    // Get steps
    const steps = await db('steps')
      .where('workflow_id', workflowId)
      .orderBy('step_order', 'asc');

    // Get rules for each step
    const rules: Record<string, Rule[]> = {};
    for (const step of steps) {
      const stepRules = await db('rules')
        .where('step_id', step.id)
        .orderBy('priority', 'asc');
      rules[step.id] = stepRules;
    }

    return { ...workflow, steps, rules } as any;
  }

  /**
   * Update a workflow (creates new version, preserves old)
   */
  async updateWorkflow(
    workflowId: string,
    data: { name?: string; description?: string; input_schema?: InputSchema; is_active?: boolean }
  ): Promise<Workflow> {
    const workflow = await db('workflows').where('id', workflowId).first();
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    const newVersion = workflow.version + 1;
    const updatedWorkflow: Workflow = {
      ...workflow,
      name: data.name !== undefined ? data.name : workflow.name,
      description: data.description !== undefined ? data.description : workflow.description,
      input_schema: data.input_schema !== undefined ? data.input_schema : workflow.input_schema,
      is_active: data.is_active !== undefined ? data.is_active : workflow.is_active,
      version: newVersion,
      updated_at: new Date()
    };

    // Update in database
    await db('workflows').where('id', workflowId).update({
      name: updatedWorkflow.name,
      description: updatedWorkflow.description,
      input_schema: JSON.stringify(updatedWorkflow.input_schema),
      is_active: updatedWorkflow.is_active,
      version: newVersion,
      updated_at: updatedWorkflow.updated_at
    });

    logger.info(`Updated workflow ${workflowId} to version ${newVersion}`);

    return updatedWorkflow;
  }

  /**
   * List workflows with pagination and search
   */
  async listWorkflows(options: {
    search?: string;
    isActive?: boolean;
    skip?: number;
    limit?: number;
  }): Promise<{ workflows: Workflow[]; total: number }> {
    let query = db('workflows');

    if (options.search) {
      query = query.where('name', 'ilike', `%${options.search}%`);
    }

    if (options.isActive !== undefined) {
      query = query.where('is_active', options.isActive);
    }

    const total = await query.clone().count('* as count').first() as any;
    const skip = options.skip || 0;
    const limit = options.limit || 50;

    const workflows = await query
      .offset(skip)
      .limit(limit)
      .orderBy('created_at', 'desc');

    // Parse input_schema for each workflow
    for (const workflow of workflows) {
      if (typeof workflow.input_schema === 'string') {
        workflow.input_schema = JSON.parse(workflow.input_schema);
      }
    }

    return {
      workflows: workflows as Workflow[],
      total: total.count
    };
  }

  /**
   * Delete a workflow
   */
  async deleteWorkflow(workflowId: string): Promise<void> {
    const workflow = await db('workflows').where('id', workflowId).first();
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    // Delete cascades to steps, rules, executions through foreign keys
    await db('workflows').where('id', workflowId).delete();

    logger.info(`Deleted workflow ${workflowId}`);
  }

  /**
   * Add a step to a workflow
   */
  async addStep(workflowId: string, data: {
    name: string;
    step_type: 'task' | 'approval' | 'notification';
    metadata?: Record<string, any>;
  }): Promise<Step> {
    const workflow = await db('workflows').where('id', workflowId).first();
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    // Get next step order
    const lastStep = await db('steps')
      .where('workflow_id', workflowId)
      .orderBy('step_order', 'desc')
      .first();

    const stepOrder = lastStep ? lastStep.step_order + 1 : 1;

    const stepId = uuidv4();
    const step: Step = {
      id: stepId,
      workflow_id: workflowId,
      name: data.name,
      step_type: data.step_type,
      step_order: stepOrder,
      metadata: data.metadata || {},
      created_at: new Date(),
      updated_at: new Date()
    };

    await db('steps').insert(step);

    // If this is the first step, set it as start_step_id
    if (stepOrder === 1) {
      await db('workflows').where('id', workflowId).update({ start_step_id: stepId });
    }

    logger.info(`Added step ${stepId} to workflow ${workflowId}`);

    return step;
  }

  /**
   * Update a step
   */
  async updateStep(stepId: string, data: {
    name?: string;
    step_type?: 'task' | 'approval' | 'notification';
    metadata?: Record<string, any>;
  }): Promise<Step> {
    const step = await db('steps').where('id', stepId).first();
    if (!step) {
      throw new Error(`Step ${stepId} not found`);
    }

    const updatedStep: Step = {
      ...step,
      name: data.name !== undefined ? data.name : step.name,
      step_type: data.step_type !== undefined ? data.step_type : step.step_type,
      metadata: data.metadata !== undefined ? data.metadata : step.metadata,
      updated_at: new Date()
    };

    await db('steps').where('id', stepId).update({
      name: updatedStep.name,
      step_type: updatedStep.step_type,
      metadata: JSON.stringify(updatedStep.metadata),
      updated_at: updatedStep.updated_at
    });

    logger.info(`Updated step ${stepId}`);

    return updatedStep;
  }

  /**
   * Delete a step
   */
  async deleteStep(stepId: string): Promise<void> {
    const step = await db('steps').where('id', stepId).first();
    if (!step) {
      throw new Error(`Step ${stepId} not found`);
    }

    await db('steps').where('id', stepId).delete();

    logger.info(`Deleted step ${stepId}`);
  }

  /**
   * Get steps for a workflow
   */
  async getSteps(workflowId: string): Promise<Step[]> {
    return await db('steps')
      .where('workflow_id', workflowId)
      .orderBy('step_order', 'asc');
  }

  /**
   * Add a rule to a step
   */
  async addRule(stepId: string, data: {
    condition: string;
    next_step_id?: string;
    priority?: number;
  }): Promise<Rule> {
    const step = await db('steps').where('id', stepId).first();
    if (!step) {
      throw new Error(`Step ${stepId} not found`);
    }

    const ruleId = uuidv4();
    const rule: Rule = {
      id: ruleId,
      step_id: stepId,
      condition: data.condition,
      next_step_id: data.next_step_id,
      priority: data.priority ?? 100,
      created_at: new Date(),
      updated_at: new Date()
    };

    await db('rules').insert(rule);

    logger.info(`Added rule ${ruleId} to step ${stepId}`);

    return rule;
  }

  /**
   * Update a rule
   */
  async updateRule(ruleId: string, data: {
    condition?: string;
    next_step_id?: string;
    priority?: number;
  }): Promise<Rule> {
    const rule = await db('rules').where('id', ruleId).first();
    if (!rule) {
      throw new Error(`Rule ${ruleId} not found`);
    }

    const updatedRule: Rule = {
      ...rule,
      condition: data.condition !== undefined ? data.condition : rule.condition,
      next_step_id: data.next_step_id !== undefined ? data.next_step_id : rule.next_step_id,
      priority: data.priority !== undefined ? data.priority : rule.priority,
      updated_at: new Date()
    };

    await db('rules').where('id', ruleId).update({
      condition: updatedRule.condition,
      next_step_id: updatedRule.next_step_id,
      priority: updatedRule.priority,
      updated_at: updatedRule.updated_at
    });

    logger.info(`Updated rule ${ruleId}`);

    return updatedRule;
  }

  /**
   * Delete a rule
   */
  async deleteRule(ruleId: string): Promise<void> {
    const rule = await db('rules').where('id', ruleId).first();
    if (!rule) {
      throw new Error(`Rule ${ruleId} not found`);
    }

    await db('rules').where('id', ruleId).delete();

    logger.info(`Deleted rule ${ruleId}`);
  }

  /**
   * Get rules for a step
   */
  async getRules(stepId: string): Promise<Rule[]> {
    return await db('rules')
      .where('step_id', stepId)
      .orderBy('priority', 'asc');
  }
}

export const workflowService = new WorkflowService();
