import { Router, Response } from 'express';
import { z } from 'zod';
import { executionService } from '../../services/executionService.js';
import { AuthenticatedRequest } from '../../types/index.js';
import logger from '../../utils/logger.js';

const router = Router();

const executeWorkflowSchema = z.object({
  data: z.record(z.any()).default({})
});

/**
 * POST /workflows/:workflow_id/execute - Start execution
 */
router.post('/:workflow_id/execute', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = executeWorkflowSchema.parse(req.body);
    const execution = await executionService.startExecution(
      req.params.workflow_id,
      data.data,
      req.userId
    );
    res.status(201).json(execution);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Execute workflow error: ${message}`);
    res.status(400).json({ error: message });
  }
});

/**
 * GET /executions/:id - Get execution with logs
 */
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const execution = await executionService.getExecution(req.params.id);
    res.json(execution);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (message.includes('not found')) {
      res.status(404).json({ error: message });
    } else {
      logger.error(`Get execution error: ${message}`);
      res.status(400).json({ error: message });
    }
  }
});

/**
 * GET /executions - List executions
 */
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const workflowId = req.query.workflow_id as string | undefined;
    const status = req.query.status as string | undefined;
    const skip = req.query.skip ? parseInt(req.query.skip as string) : 0;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;

    const result = await executionService.listExecutions({
      workflowId,
      status,
      skip,
      limit
    });

    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`List executions error: ${message}`);
    res.status(400).json({ error: message });
  }
});

/**
 * POST /executions/:id/cancel - Cancel execution
 */
router.post('/:id/cancel', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const execution = await executionService.cancelExecution(req.params.id);
    res.json(execution);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (message.includes('not found')) {
      res.status(404).json({ error: message });
    } else {
      logger.error(`Cancel execution error: ${message}`);
      res.status(400).json({ error: message });
    }
  }
});

/**
 * POST /executions/:id/retry - Retry execution
 */
router.post('/:id/retry', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const execution = await executionService.retryExecution(req.params.id);
    res.json(execution);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (message.includes('not found') || message.includes('only retry')) {
      res.status(404).json({ error: message });
    } else {
      logger.error(`Retry execution error: ${message}`);
      res.status(400).json({ error: message });
    }
  }
});

export default router;
