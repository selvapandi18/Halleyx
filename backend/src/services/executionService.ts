import { v4 as uuidv4 } from 'uuid';
import { ObjectId } from 'mongodb';
import { getDB } from '../utils/db.js';
import logger from '../utils/logger.js';
import { evaluateRule } from '../utils/ruleEvaluator.js';
import { validateInputData } from '../utils/validateInput.js';
import {
  Workflow,
  Step,
  Rule,
  Execution,
  ExecutionStatus,
  StepExecutionLog,
  RuleEvaluationLog
} from '../types/index.js';

export class ExecutionService {
  /**
   * Start a new workflow execution
   */
  async startExecution(
    workflowId: string,
    inputData: Record<string, any>,
    triggeredBy?: string
  ): Promise<Execution> {
    const db = getDB();

    // Get the workflow
    const workflow = await db.collection('workflows').findOne({ id: workflowId });
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    if (!workflow.is_active) {
      throw new Error('Workflow is not active');
    }

    // Validate input data
    const validation = validateInputData(inputData, workflow.input_schema);
    if (!validation.valid) {
      throw new Error(`Input validation failed: ${JSON.stringify(validation.errors)}`);
    }

    // Create execution record
    const executionId = uuidv4();
    const now = new Date();

    const execution: any = {
      _id: new ObjectId(),
      id: executionId,
      workflow_id: workflowId,
      workflow_version: workflow.version,
      status: 'pending',
      data: validation.data || inputData,
      logs: [],
      current_step_id: workflow.start_step_id,
      retries: 0,
      max_iterations: 50,
      iteration_count: 0,
      triggered_by: triggeredBy || null,
      started_at: null,
      ended_at: null,
      created_at: now,
      updated_at: now
    };

    await db.collection('executions').insertOne(execution);

    logger.info(`Started execution ${executionId} for workflow ${workflowId}`);

    // Start executing
    return await this.executeNextStep(executionId);
  }

  /**
   * Execute the next step in a workflow
   */
  async executeNextStep(executionId: string): Promise<Execution> {
    const db = getDB();

    let execution = await db.collection('executions').findOne({ id: executionId });
    if (!execution) {
      throw new Error(`Execution ${executionId} not found`);
    }

    // If already completed or failed, return as is
    if (['completed', 'failed', 'canceled'].includes(execution.status)) {
      const { _id, ...result } = execution;
      return result;
    }

    // Get the workflow and start step if needed
    const workflow = await db.collection('workflows').findOne({ id: execution.workflow_id });
    if (!execution.current_step_id && !workflow.start_step_id) {
      await db.collection('executions').updateOne(
        { id: executionId },
        {
          $set: {
            status: 'failed',
            ended_at: new Date(),
            updated_at: new Date()
          }
        }
      );
      execution.status = 'failed';
      const { _id, ...result } = execution;
      return result;
    }

    // Set current step to start step if not set
    if (!execution.current_step_id) {
      execution.current_step_id = workflow.start_step_id;
    }

    // Check iteration guard
    if (execution.iteration_count >= execution.max_iterations) {
      logger.error(`Execution ${executionId} exceeded max iterations`);
      await db.collection('executions').updateOne(
        { id: executionId },
        {
          $set: {
            status: 'failed',
            ended_at: new Date(),
            updated_at: new Date()
          }
        }
      );
      execution.status = 'failed';
      const { _id, ...result } = execution;
      return result;
    }

    // Get current step
    const currentStep = await db.collection('steps').findOne({ id: execution.current_step_id });
    if (!currentStep) {
      logger.error(`Step ${execution.current_step_id} not found`);
      await db.collection('executions').updateOne(
        { id: executionId },
        {
          $set: {
            status: 'failed',
            ended_at: new Date(),
            updated_at: new Date()
          }
        }
      );
      execution.status = 'failed';
      const { _id, ...result } = execution;
      return result;
    }

    // Update execution as in_progress
    await db.collection('executions').updateOne(
      { id: executionId },
      {
        $set: {
          status: 'in_progress',
          started_at: execution.started_at || new Date(),
          iteration_count: execution.iteration_count + 1,
          updated_at: new Date()
        }
      }
    );

    // Evaluate rules for current step
    const stepLog = await this.executeStep(execution, currentStep);
    execution.logs.push(stepLog);

    // Determine next step
    let nextStepId = stepLog.selectedNextStepId;

    if (!nextStepId) {
      // No next step, workflow is complete
      await db.collection('executions').updateOne(
        { id: executionId },
        {
          $set: {
            status: 'completed',
            logs: execution.logs,
            current_step_id: null,
            ended_at: new Date(),
            updated_at: new Date()
          }
        }
      );
      execution.status = 'completed';
      execution.current_step_id = undefined;
      execution.ended_at = new Date();
      logger.info(`Execution ${executionId} completed`);
      const { _id, ...result } = execution;
      return result;
    }

    // Update execution with next step
    await db.collection('executions').updateOne(
      { id: executionId },
      {
        $set: {
          logs: execution.logs,
          current_step_id: nextStepId,
          updated_at: new Date()
        }
      }
    );

    execution.current_step_id = nextStepId;

    // Recursively execute next step
    return await this.executeNextStep(executionId);
  }

  /**
   * Execute a single step and evaluate its rules
   */
  private async executeStep(execution: Execution, step: Step): Promise<StepExecutionLog> {
    const db = getDB();
    const startTime = Date.now();

    const stepLog: StepExecutionLog = {
      stepId: step.id,
      stepName: step.name,
      stepType: step.step_type,
      rules: [],
      status: 'in_progress',
      timestamp: new Date().toISOString(),
      durationMs: 0
    };

    try {
      // Get all rules for this step, ordered by priority
      const rules = await db
        .collection('rules')
        .find({ step_id: step.id })
        .sort({ priority: 1 })
        .toArray();

      // Evaluate rules in priority order
      let matchedRule: any = null;

      for (const rule of rules) {
        const ruleEval = evaluateRule(rule.condition, execution.data);

        stepLog.rules.push({
          condition: rule.condition,
          result: ruleEval.result,
          nextStepId: rule.next_step_id
        });

        if (ruleEval.result) {
          matchedRule = rule;
          break;
        }
      }

      // If no rule matched, check for DEFAULT rule
      if (!matchedRule) {
        const defaultRule = await db
          .collection('rules')
          .findOne({ step_id: step.id, condition: 'DEFAULT' });

        if (defaultRule) {
          matchedRule = defaultRule;
          stepLog.rules.push({
            condition: 'DEFAULT',
            result: true,
            nextStepId: defaultRule.next_step_id
          });
        }
      }

      // Set selected next step
      if (matchedRule) {
        stepLog.selectedNextStepId = matchedRule.next_step_id;
      }

      // Handle approval steps
      if (step.step_type === 'approval') {
        stepLog.approvalStatus = 'approved'; // Auto-approve for now (can be extended)
      }

      stepLog.status = 'completed';
      stepLog.durationMs = Date.now() - startTime;

      logger.info(
        `Step ${step.id} executed: matched=${!!matchedRule}, nextStepId=${stepLog.selectedNextStepId}`
      );

      return stepLog;
    } catch (error) {
      stepLog.status = 'failed';
      stepLog.error = error instanceof Error ? error.message : 'Unknown error';
      stepLog.durationMs = Date.now() - startTime;

      logger.error(`Step execution error: ${stepLog.error}`);

      return stepLog;
    }
  }

  /**
   * Cancel an execution
   */
  async cancelExecution(executionId: string): Promise<Execution> {
    const db = getDB();

    let execution = await db.collection('executions').findOne({ id: executionId });
    if (!execution) {
      throw new Error(`Execution ${executionId} not found`);
    }

    await db.collection('executions').updateOne(
      { id: executionId },
      {
        $set: {
          status: 'canceled',
          ended_at: new Date(),
          updated_at: new Date()
        }
      }
    );

    logger.info(`Execution ${executionId} canceled`);

    const { _id, ...result } = execution;
    return { ...result, status: 'canceled', ended_at: new Date() };
  }

  /**
   * Retry a failed step
   */
  async retryExecution(executionId: string): Promise<Execution> {
    const db = getDB();

    let execution = await db.collection('executions').findOne({ id: executionId });
    if (!execution) {
      throw new Error(`Execution ${executionId} not found`);
    }

    if (execution.status !== 'failed') {
      throw new Error('Can only retry failed executions');
    }

    // Reset execution to re-run from current step
    await db.collection('executions').updateOne(
      { id: executionId },
      {
        $set: {
          status: 'pending',
          retries: execution.retries + 1,
          updated_at: new Date()
        }
      }
    );

    logger.info(`Execution ${executionId} retrying (retry #${execution.retries + 1})`);

    return await this.executeNextStep(executionId);
  }

  /**
   * Get a single execution
   */
  async getExecution(executionId: string): Promise<Execution> {
    const db = getDB();

    const execution = await db.collection('executions').findOne({ id: executionId });
    if (!execution) {
      throw new Error(`Execution ${executionId} not found`);
    }

    const { _id, ...result } = execution;
    return result as Execution;
  }

  /**
   * List executions with pagination
   */
  async listExecutions(options: {
    workflowId?: string;
    status?: string;
    skip?: number;
    limit?: number;
  }): Promise<{ executions: Execution[]; total: number }> {
    const db = getDB();
    const filter: any = {};

    if (options.workflowId) {
      filter.workflow_id = options.workflowId;
    }

    if (options.status) {
      filter.status = options.status;
    }

    const total = await db.collection('executions').countDocuments(filter);
    const skip = options.skip || 0;
    const limit = options.limit || 50;

    const executions = await db
      .collection('executions')
      .find(filter)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    return {
      executions: executions.map(e => {
        const { _id, ...rest } = e;
        return rest as Execution;
      }),
      total
    };
  }
}

export const executionService = new ExecutionService();
