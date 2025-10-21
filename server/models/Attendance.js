const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  employeeId: { 
    type: String, 
    required: [true, 'Employee ID is required'],
    index: true 
  },
  fullName: { 
    type: String, 
    required: [true, 'Employee name is required']
  },
  date: { 
    type: Date, 
    required: [true, 'Date is required']
  },
  status: { 
    type: String, 
    enum: ['Present', 'Absent', 'Leave', 'Holiday'],
    required: [true, 'Status is required']
  },
  checkIn: { 
    type: Date,
    default: null 
  },
  checkOut: { 
    type: Date,
    default: null 
  },
  workHours: { 
    type: Number, 
    min: 0,
    default: 0 
  },
  notes: { 
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  }
}, {
  timestamps: true
});

// Indexes for fast queries
attendanceSchema.index({ employeeId: 1, date: 1 });
attendanceSchema.index({ date: 1, status: 1 });
attendanceSchema.index({ date: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);