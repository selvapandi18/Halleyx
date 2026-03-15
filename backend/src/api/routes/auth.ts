import { Router, Response } from 'express';
import { z } from 'zod';
import { authService } from '../../services/authService.js';
import { AuthenticatedRequest } from '../../types/index.js';
import logger from '../../utils/logger.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

/**
 * POST /auth/register
 */
router.post('/register', async (req, res: Response) => {
  try {
    const data = registerSchema.parse(req.body);
    const result = await authService.register(data.email, data.password);
    res.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid input', details: error.issues });
    } else {
      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error(`Registration error: ${message}`);
      res.status(400).json({ error: message });
    }
  }
});

/**
 * POST /auth/login
 */
router.post('/login', async (req, res: Response) => {
  try {
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data.email, data.password);
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Login error: ${message}`);
    res.status(401).json({ error: message });
  }
});

/**
 * GET /auth/me
 */
router.get('/me', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const user = await authService.getUser(req.userId);
    res.json(user);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(400).json({ error: message });
  }
});

export default router;
