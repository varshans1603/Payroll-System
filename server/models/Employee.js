const mongoose = require('mongoose');

const EmployeeSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  dob: { type: Date, required: true },
  doj: { type: Date, required: true },
  doe: { type: String, default: 'present' },
  gender: { type: String, required: true },
  bloodGroup: String,
  permanentAddress: { type: String, required: true },
  presentAddress: { type: String, required: true },
  contactNumber: { type: String, required: true },
  aadhaarNumber: { type: String, required: true },
  panNumber: String,
  maritalStatus: { type: String, required: true },
  fatherName: { type: String, required: true },
  emergencyContact: { type: String, required: true },
  bankDetails: {
    bankName: { type: String, required: true },
    accountNumber: { type: String, required: true },
    ifscCode: { type: String, required: true },
    branch: { type: String, required: true }
  },
  nominees: [{
    name: { type: String, required: true },
    relationship: { type: String, required: true },
    contactNumber: { type: String, required: true },
    address: { type: String, required: true },
    aadhaarNumber: { type: String, required: true },
    dob: { type: Date, required: true }
  }],
  documents: {
    panCard: String,
    aadhaarCard: { type: String, required: true },
    photo: { type: String, required: true },
    drivingLicense: String,
    passport: String,
    cv: { type: String, required: true }
  },
  employeeId: { type: String, required: true, unique: true },
  position: { type: String, required: true },
  department: { type: String, required: true },
  salaryDetails: {
    basicPay: { type: Number, required: true },
    totalSalary: { type: Number, required: true },
    standardWorkingHoursPerDay: { type: Number, required: true },
    earnedLeaves: { type: Number, required: true, default: 0 },
    isOvertimeApplicable: { type: Boolean, required: true, default: false }
  }
});

module.exports = mongoose.model('Employee', EmployeeSchema);