import { Router, Response } from 'express';
import { z } from 'zod';
import { workflowService } from '../../services/workflowService.js';
import { AuthenticatedRequest } from '../../types/index.js';
import logger from '../../utils/logger.js';

const router = Router();

const createStepSchema = z.object({
  name: z.string().min(1),
  step_type: z.enum(['task', 'approval', 'notification']),
  metadata: z.record(z.any()).optional()
});

const updateStepSchema = z.object({
  name: z.string().optional(),
  step_type: z.enum(['task', 'approval', 'notification']).optional(),
  metadata: z.record(z.any()).optional()
});

/**
 * POST /workflows/:workflow_id/steps - Add step
 */
router.post('/:workflow_id/steps', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createStepSchema.parse(req.body);
    const step = await workflowService.addStep(req.params.workflow_id, data);
    res.status(201).json(step);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid input', details: error.issues });
    } else {
      const message = error instanceof Error ? error.message : 'Unknown error';
      if (message.includes('not found')) {
        res.status(404).json({ error: message });
      } else {
        logger.error(`Add step error: ${message}`);
        res.status(400).json({ error: message });
      }
    }
  }
});

/**
 * GET /workflows/:workflow_id/steps - List steps
 */
router.get('/:workflow_id/steps', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const steps = await workflowService.getSteps(req.params.workflow_id);
    res.json(steps);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Get steps error: ${message}`);
    res.status(400).json({ error: message });
  }
});

/**
 * PUT /steps/:id - Update step
 */
router.put('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = updateStepSchema.parse(req.body);
    const step = await workflowService.updateStep(req.params.id, data);
    res.json(step);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid input', details: error.issues });
    } else {
      const message = error instanceof Error ? error.message : 'Unknown error';
      if (message.includes('not found')) {
        res.status(404).json({ error: message });
      } else {
        logger.error(`Update step error: ${message}`);
        res.status(400).json({ error: message });
      }
    }
  }
});

/**
 * DELETE /steps/:id - Delete step
 */
router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    await workflowService.deleteStep(req.params.id);
    res.status(204).send();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (message.includes('not found')) {
      res.status(404).json({ error: message });
    } else {
      logger.error(`Delete step error: ${message}`);
      res.status(400).json({ error: message });
    }
  }
});

export default router;
