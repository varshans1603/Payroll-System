const mongoose = require('mongoose');

const leaveSchema = new mongoose.Schema({
    employeeId: { type: String, required: true },
    date: { type: Date, required: true },
    type: { type: String, enum: ['Earned Leave', 'Sick Leave', 'Casual Leave', 'Festival Holiday', 'Absent'], required: true },
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    description: String
});

module.exports = mongoose.model('Leave', leaveSchema);