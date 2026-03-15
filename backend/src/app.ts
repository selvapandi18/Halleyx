import express, { Request, Response, ErrorRequestHandler } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import logger from './utils/logger.js';
import { connectDB } from './utils/db.js';
import { authMiddleware } from './api/middleware/auth.js';
import authRoutes from './api/routes/auth.js';
import workflowRoutes from './api/routes/workflows.js';
import stepsRoutes from './api/routes/steps.js';
import rulesRoutes from './api/routes/rules.js';
import executionRoutes from './api/routes/executions.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Auth routes (no auth required)
app.use('/api/auth', authRoutes);

// Protected routes
app.use('/api/workflows', authMiddleware, workflowRoutes);
app.use('/api/workflows', authMiddleware, stepsRoutes);
app.use('/api/steps', authMiddleware, rulesRoutes);
app.use('/api/workflows', authMiddleware, executionRoutes);
app.use('/api/executions', authMiddleware, executionRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`, err);
  res.status(500).json({ error: 'Internal server error' });
};

app.use(errorHandler);

// Start server with database connection
async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
}

startServer();

export default app;

