const router = require('express').Router();
const tripCtrl = require('../controllers/tripCtrl');
const actionCtrl = require('../controllers/actionCtrl');

router.get('/trips', tripCtrl.getAll);
router.get('/trips/:id/drivers', tripCtrl.getDrivers);
router.get('/summary', tripCtrl.getSummary);

router.post('/trips/:id/assign', actionCtrl.assign);
router.post('/trips/:id/unassign', actionCtrl.unassign);
router.post('/trips/:id/start', actionCtrl.start);
router.post('/trips/:id/complete', actionCtrl.complete);
router.post('/trips/:id/cancel', actionCtrl.cancel);

module.exports = router;
