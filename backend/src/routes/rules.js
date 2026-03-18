const express        = require('express');
const router         = express.Router();
const ruleController = require('../controllers/ruleController');

router.put('/:id',    ruleController.updateRule);
router.delete('/:id', ruleController.deleteRule);

module.exports = router;