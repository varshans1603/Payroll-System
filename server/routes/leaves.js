const express = require('express');
const router = express.Router();
const Leave = require('../models/Leave');

router.post('/', async (req, res) => {
    const leave = new Leave(req.body);
    await leave.save();
    res.json(leave);
});

router.get('/:employeeId', async (req, res) => {
    const leaves = await Leave.find({ employeeId: req.params.employeeId });
    res.json(leaves);
});

module.exports = router;