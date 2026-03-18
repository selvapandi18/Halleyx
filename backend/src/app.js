const express         = require('express');
const cors            = require('cors');
const workflowRoutes  = require('./routes/workflows');
const stepRoutes      = require('./routes/steps');
const ruleRoutes      = require('./routes/rules');
const executionRoutes = require('./routes/executions');
const errorHandler    = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (_, res) => res.status(200).json({ status: 'ok' }));

app.use('/api/workflows',  workflowRoutes);
app.use('/api/steps',      stepRoutes);
app.use('/api/rules',      ruleRoutes);
app.use('/api/executions', executionRoutes);

app.use((req, res) =>
  res.status(404).json({ error: `${req.method} ${req.originalUrl} not found` })
);
app.use(errorHandler);

module.exports = app;