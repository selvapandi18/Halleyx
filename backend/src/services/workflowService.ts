import { v4 as uuidv4 } from 'uuid';
import { ObjectId } from 'mongodb';
import { getDB } from '../utils/db.js';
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
    const db = getDB();
    const workflowId = uuidv4();
    const now = new Date();

    const workflow: any = {
      _id: new ObjectId(),
      id: workflowId,
      name: data.name,
      description: data.description || null,
      version: 1,
      is_active: true,
      input_schema: data.input_schema || { fields: [] },
      start_step_id: null,
      created_by: data.created_by,
      created_at: now,
      updated_at: now
    };

    await db.collection('workflows').insertOne(workflow);

    logger.info(`Created workflow ${workflowId}: ${data.name}`);

    const { _id, ...result } = workflow;
    return result;
  }

  /**
   * Get a workflow by ID with steps and rules
   */
  async getWorkflow(workflowId: string): Promise<Workflow & { steps?: Step[]; rules?: Record<string, Rule[]> }> {
    const db = getDB();

    const workflow = await db.collection('workflows').findOne({ id: workflowId });
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    // Get steps
    const steps = await db
      .collection('steps')
      .find({ workflow_id: workflowId })
      .sort({ step_order: 1 })
      .toArray();

    // Get rules for each step
    const rules: Record<string, Rule[]> = {};
    for (const step of steps) {
      const stepRules = await db
        .collection('rules')
        .find({ step_id: step.id })
        .sort({ priority: 1 })
        .toArray();
      rules[step.id] = stepRules.map(r => {
        const { _id, ...rest } = r;
        return rest as Rule;
      });
    }

    const { _id, ...result } = workflow;
    return {
      ...result,
      steps: steps.map(s => {
        const { _id, ...rest } = s;
        return rest as Step;
      }),
      rules
    };
  }

  /**
   * Update a workflow (creates new version, preserves old)
   */
  async updateWorkflow(
    workflowId: string,
    data: { name?: string; description?: string; input_schema?: InputSchema; is_active?: boolean }
  ): Promise<Workflow> {
    const db = getDB();

    const workflow = await db.collection('workflows').findOne({ id: workflowId });
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    const newVersion = workflow.version + 1;
    const updatedWorkflow = {
      name: data.name !== undefined ? data.name : workflow.name,
      description: data.description !== undefined ? data.description : workflow.description,
      input_schema: data.input_schema !== undefined ? data.input_schema : workflow.input_schema,
      is_active: data.is_active !== undefined ? data.is_active : workflow.is_active,
      version: newVersion,
      updated_at: new Date()
    };

    await db.collection('workflows').updateOne(
      { id: workflowId },
      { $set: updatedWorkflow }
    );

    logger.info(`Updated workflow ${workflowId} to version ${newVersion}`);

    return {
      ...workflow,
      ...updatedWorkflow
    } as Workflow;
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
    const db = getDB();
    const filter: any = {};

    if (options.search) {
      filter.$text = { $search: options.search };
    }

    if (options.isActive !== undefined) {
      filter.is_active = options.isActive;
    }

    const skip = options.skip || 0;
    const limit = options.limit || 50;

    const total = await db.collection('workflows').countDocuments(filter);

    const workflows = await db
      .collection('workflows')
      .find(filter)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    return {
      workflows: workflows.map(w => {
        const { _id, ...rest } = w;
        return rest as Workflow;
      }),
      total
    };
  }

  /**
   * Delete a workflow
   */
  async deleteWorkflow(workflowId: string): Promise<void> {
    const db = getDB();

    const workflow = await db.collection('workflows').findOne({ id: workflowId });
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    // Delete workflow and all related data
    await db.collection('workflows').deleteOne({ id: workflowId });
    await db.collection('steps').deleteMany({ workflow_id: workflowId });
    await db.collection('rules').deleteMany({ workflow_id: workflowId }); // Will delete rules from this workflow's steps
    await db.collection('executions').deleteMany({ workflow_id: workflowId });

    logger.info(`Deleted workflow ${workflowId}`);
  }

  /**
   * Add a step to a workflow
   */
  async addStep(
    workflowId: string,
    data: {
      name: string;
      step_type: 'task' | 'approval' | 'notification';
      metadata?: Record<string, any>;
    }
  ): Promise<Step> {
    const db = getDB();

    const workflow = await db.collection('workflows').findOne({ id: workflowId });
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    // Get next step order
    const lastStep = await db
      .collection('steps')
      .findOne({ workflow_id: workflowId }, { sort: { step_order: -1 } });

    const stepOrder = lastStep ? lastStep.step_order + 1 : 1;

    const stepId = uuidv4();
    const now = new Date();

    const step: any = {
      _id: new ObjectId(),
      id: stepId,
      workflow_id: workflowId,
      name: data.name,
      step_type: data.step_type,
      step_order: stepOrder,
      metadata: data.metadata || {},
      created_at: now,
      updated_at: now
    };

    await db.collection('steps').insertOne(step);

    // If this is the first step, set it as start_step_id
    if (stepOrder === 1) {
      await db.collection('workflows').updateOne(
        { id: workflowId },
        { $set: { start_step_id: stepId } }
      );
    }

    logger.info(`Added step ${stepId} to workflow ${workflowId}`);

    const { _id, ...result } = step;
    return result;
  }

  /**
   * Update a step
   */
  async updateStep(
    stepId: string,
    data: {
      name?: string;
      step_type?: 'task' | 'approval' | 'notification';
      metadata?: Record<string, any>;
    }
  ): Promise<Step> {
    const db = getDB();

    const step = await db.collection('steps').findOne({ id: stepId });
    if (!step) {
      throw new Error(`Step ${stepId} not found`);
    }

    const updatedStep = {
      name: data.name !== undefined ? data.name : step.name,
      step_type: data.step_type !== undefined ? data.step_type : step.step_type,
      metadata: data.metadata !== undefined ? data.metadata : step.metadata,
      updated_at: new Date()
    };

    await db.collection('steps').updateOne(
      { id: stepId },
      { $set: updatedStep }
    );

    logger.info(`Updated step ${stepId}`);

    return {
      ...step,
      ...updatedStep
    } as Step;
  }

  /**
   * Delete a step
   */
  async deleteStep(stepId: string): Promise<void> {
    const db = getDB();

    const step = await db.collection('steps').findOne({ id: stepId });
    if (!step) {
      throw new Error(`Step ${stepId} not found`);
    }

    await db.collection('steps').deleteOne({ id: stepId });
    await db.collection('rules').deleteMany({ step_id: stepId });

    logger.info(`Deleted step ${stepId}`);
  }

  /**
   * Get steps for a workflow
   */
  async getSteps(workflowId: string): Promise<Step[]> {
    const db = getDB();

    const steps = await db
      .collection('steps')
      .find({ workflow_id: workflowId })
      .sort({ step_order: 1 })
      .toArray();

    return steps.map(s => {
      const { _id, ...rest } = s;
      return rest as Step;
    });
  }

  /**
   * Add a rule to a step
   */
  async addRule(
    stepId: string,
    data: {
      condition: string;
      next_step_id?: string;
      priority?: number;
    }
  ): Promise<Rule> {
    const db = getDB();

    const step = await db.collection('steps').findOne({ id: stepId });
    if (!step) {
      throw new Error(`Step ${stepId} not found`);
    }

    const ruleId = uuidv4();
    const now = new Date();

    const rule: any = {
      _id: new ObjectId(),
      id: ruleId,
      step_id: stepId,
      workflow_id: step.workflow_id,
      condition: data.condition,
      next_step_id: data.next_step_id || null,
      priority: data.priority ?? 100,
      created_at: now,
      updated_at: now
    };

    await db.collection('rules').insertOne(rule);

    logger.info(`Added rule ${ruleId} to step ${stepId}`);

    const { _id, ...result } = rule;
    return result;
  }

  /**
   * Update a rule
   */
  async updateRule(
    ruleId: string,
    data: {
      condition?: string;
      next_step_id?: string;
      priority?: number;
    }
  ): Promise<Rule> {
    const db = getDB();

    const rule = await db.collection('rules').findOne({ id: ruleId });
    if (!rule) {
      throw new Error(`Rule ${ruleId} not found`);
    }

    const updatedRule = {
      condition: data.condition !== undefined ? data.condition : rule.condition,
      next_step_id: data.next_step_id !== undefined ? data.next_step_id : rule.next_step_id,
      priority: data.priority !== undefined ? data.priority : rule.priority,
      updated_at: new Date()
    };

    await db.collection('rules').updateOne(
      { id: ruleId },
      { $set: updatedRule }
    );

    logger.info(`Updated rule ${ruleId}`);

    return {
      ...rule,
      ...updatedRule
    } as Rule;
  }

  /**
   * Delete a rule
   */
  async deleteRule(ruleId: string): Promise<void> {
    const db = getDB();

    const rule = await db.collection('rules').findOne({ id: ruleId });
    if (!rule) {
      throw new Error(`Rule ${ruleId} not found`);
    }

    await db.collection('rules').deleteOne({ id: ruleId });

    logger.info(`Deleted rule ${ruleId}`);
  }

  /**
   * Get rules for a step
   */
  async getRules(stepId: string): Promise<Rule[]> {
    const db = getDB();

    const rules = await db
      .collection('rules')
      .find({ step_id: stepId })
      .sort({ priority: 1 })
      .toArray();

    return rules.map(r => {
      const { _id, ...rest } = r;
      return rest as Rule;
    });
  }
}

export const workflowService = new WorkflowService();
