import { Router, Response } from 'express';
import { z } from 'zod';
import { workflowService } from '../../services/workflowService.js';
import { AuthenticatedRequest, InputSchema } from '../../types/index.js';
import logger from '../../utils/logger.js';

const router = Router();

const createWorkflowSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  input_schema: z.object({
    fields: z.array(z.object({
      name: z.string(),
      type: z.enum(['string', 'number', 'boolean', 'date']),
      required: z.boolean(),
      allowedValues: z.array(z.any()).optional().nullable()
    }))
  }).optional()
});

const updateWorkflowSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  input_schema: z.object({
    fields: z.array(z.object({
      name: z.string(),
      type: z.enum(['string', 'number', 'boolean', 'date']),
      required: z.boolean(),
      allowedValues: z.array(z.any()).optional().nullable()
    }))
  }).optional(),
  is_active: z.boolean().optional()
});

/**
 * POST /workflows - Create workflow
 */
router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createWorkflowSchema.parse(req.body);
    const workflow = await workflowService.createWorkflow({
      ...data,
      created_by: req.userId
    });
    res.status(201).json(workflow);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid input', details: error.issues });
    } else {
      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error(`Create workflow error: ${message}`);
      res.status(400).json({ error: message });
    }
  }
});

/**
 * GET /workflows - List workflows
 */
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const search = req.query.search as string | undefined;
    const isActive = req.query.is_active ? req.query.is_active === 'true' : undefined;
    const skip = req.query.skip ? parseInt(req.query.skip as string) : 0;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;

    const result = await workflowService.listWorkflows({
      search,
      isActive,
      skip,
      limit
    });

    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`List workflows error: ${message}`);
    res.status(400).json({ error: message });
  }
});

/**
 * GET /workflows/:id - Get workflow with steps and rules
 */
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const workflow = await workflowService.getWorkflow(req.params.id);
    res.json(workflow);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (message.includes('not found')) {
      res.status(404).json({ error: message });
    } else {
      logger.error(`Get workflow error: ${message}`);
      res.status(400).json({ error: message });
    }
  }
});

/**
 * PUT /workflows/:id - Update workflow
 */
router.put('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = updateWorkflowSchema.parse(req.body);
    const workflow = await workflowService.updateWorkflow(req.params.id, data);
    res.json(workflow);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid input', details: error.issues });
    } else {
      const message = error instanceof Error ? error.message : 'Unknown error';
      if (message.includes('not found')) {
        res.status(404).json({ error: message });
      } else {
        logger.error(`Update workflow error: ${message}`);
        res.status(400).json({ error: message });
      }
    }
  }
});

/**
 * DELETE /workflows/:id - Delete workflow
 */
router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    await workflowService.deleteWorkflow(req.params.id);
    res.status(204).send();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (message.includes('not found')) {
      res.status(404).json({ error: message });
    } else {
      logger.error(`Delete workflow error: ${message}`);
      res.status(400).json({ error: message });
    }
  }
});

export default router;
