const express             = require('express');
const router              = express.Router();
const workflowController  = require('../controllers/workflowController');
const stepController      = require('../controllers/stepController');
const executionController = require('../controllers/executionController');

router.post('/',   workflowController.createWorkflow);
router.get('/',    workflowController.listWorkflows);
router.get('/:id', workflowController.getWorkflow);
router.put('/:id', workflowController.updateWorkflow);
router.delete('/:id', workflowController.deleteWorkflow);

router.post('/:workflowId/steps',   stepController.addStep);
router.get('/:workflowId/steps',    stepController.listSteps);

router.post('/:workflowId/execute', executionController.executeWorkflow);

module.exports = router;