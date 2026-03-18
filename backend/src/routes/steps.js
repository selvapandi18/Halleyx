const express        = require('express');
const router         = express.Router();
const stepController = require('../controllers/stepController');
const ruleController = require('../controllers/ruleController');

router.get('/:id',    stepController.getStepById);
router.put('/:id',    stepController.updateStep);
router.delete('/:id', stepController.deleteStep);

router.post('/:stepId/rules', ruleController.addRule);
router.get('/:stepId/rules',  ruleController.listRules);

module.exports = router;