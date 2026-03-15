import { Router, Response } from 'express';
import { z } from 'zod';
import { workflowService } from '../../services/workflowService.js';
import { validateRuleCondition } from '../../utils/ruleEvaluator.js';
import { AuthenticatedRequest } from '../../types/index.js';
import logger from '../../utils/logger.js';

const router = Router();

const createRuleSchema = z.object({
  condition: z.string().min(1),
  next_step_id: z.string().uuid().optional().nullable(),
  priority: z.number().int().optional()
});

const updateRuleSchema = z.object({
  condition: z.string().min(1).optional(),
  next_step_id: z.string().uuid().optional().nullable(),
  priority: z.number().int().optional()
});

/**
 * POST /steps/:step_id/rules - Add rule
 */
router.post('/:step_id/rules', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = createRuleSchema.parse(req.body);

    // Validate rule condition syntax
    if (data.condition !== 'DEFAULT') {
      const validation = validateRuleCondition(data.condition);
      if (!validation.valid) {
        res.status(400).json({ error: `Invalid condition: ${validation.error}` });
        return;
      }
    }

    const rule = await workflowService.addRule(req.params.step_id, data);
    res.status(201).json(rule);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid input', details: error.issues });
    } else {
      const message = error instanceof Error ? error.message : 'Unknown error';
      if (message.includes('not found')) {
        res.status(404).json({ error: message });
      } else {
        logger.error(`Add rule error: ${message}`);
        res.status(400).json({ error: message });
      }
    }
  }
});

/**
 * GET /steps/:step_id/rules - List rules
 */
router.get('/:step_id/rules', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rules = await workflowService.getRules(req.params.step_id);
    res.json(rules);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Get rules error: ${message}`);
    res.status(400).json({ error: message });
  }
});

/**
 * PUT /rules/:id - Update rule
 */
router.put('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = updateRuleSchema.parse(req.body);

    // Validate rule condition syntax if provided
    if (data.condition && data.condition !== 'DEFAULT') {
      const validation = validateRuleCondition(data.condition);
      if (!validation.valid) {
        res.status(400).json({ error: `Invalid condition: ${validation.error}` });
        return;
      }
    }

    const rule = await workflowService.updateRule(req.params.id, data);
    res.json(rule);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid input', details: error.issues });
    } else {
      const message = error instanceof Error ? error.message : 'Unknown error';
      if (message.includes('not found')) {
        res.status(404).json({ error: message });
      } else {
        logger.error(`Update rule error: ${message}`);
        res.status(400).json({ error: message });
      }
    }
  }
});

/**
 * DELETE /rules/:id - Delete rule
 */
router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    await workflowService.deleteRule(req.params.id);
    res.status(204).send();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (message.includes('not found')) {
      res.status(404).json({ error: message });
    } else {
      logger.error(`Delete rule error: ${message}`);
      res.status(400).json({ error: message });
    }
  }
});

export default router;
