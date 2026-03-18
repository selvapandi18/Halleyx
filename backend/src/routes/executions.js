const express             = require('express');
const router              = express.Router();
const executionController = require('../controllers/executionController');

router.get('/',             executionController.listExecutions);
router.get('/:id',          executionController.getExecution);
router.post('/:id/cancel',  executionController.cancelExecution);
router.post('/:id/retry',   executionController.retryExecution);
router.post('/:id/approve', executionController.approveStep);

module.exports = router;