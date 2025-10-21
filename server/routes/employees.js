const express = require('express');
const router = express.Router();
const Employee = require('../models/Employee');
const multer = require('multer');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

// Configure Multer for file uploads
const storage = multer.diskStorage({
  destination: './Uploads/',
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type for ${file.fieldname}. Only JPEG, PNG, and PDF are allowed.`));
    }
  }
});

// Get all employees
router.get('/', async (req, res) => {
  try {
    const employees = await Employee.find();
    res.json(employees);
  } catch (err) {
    console.error('Error fetching employees:', err);
    res.status(500).json({ message: err.message });
  }
});

// Get single employee by ID
router.get('/:id', async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.json(employee);
  } catch (err) {
    console.error('Error fetching employee:', err);
    res.status(500).json({ message: err.message });
  }
});

// Add new employee
router.post('/', upload.fields([
  { name: 'panCard', maxCount: 1 },
  { name: 'aadhaarCard', maxCount: 1 },
  { name: 'photo', maxCount: 1 },
  { name: 'drivingLicense', maxCount: 1 },
  { name: 'passport', maxCount: 1 },
  { name: 'cv', maxCount: 1 }
]), async (req, res) => {
  try {
    // Log received data for debugging
    console.log('Received req.body:', JSON.stringify(req.body, null, 2));
    console.log('Received req.files:', req.files);

    // Validate mandatory fields
    const requiredFields = {
      fullName: req.body.fullName,
      employeeId: req.body.employeeId,
      position: req.body.position,
      department: req.body.department,
      dob: req.body.dob,
      doj: req.body.doj,
      doe: req.body.doe,
      gender: req.body.gender,
      bloodGroup: req.body.bloodGroup,
      permanentAddress: req.body.permanentAddress,
      presentAddress: req.body.presentAddress,
      contactNumber: req.body.contactNumber,
      aadhaarNumber: req.body.aadhaarNumber,
      maritalStatus: req.body.maritalStatus,
      fatherName: req.body.fatherName,
      emergencyContact: req.body.emergencyContact,
      'bankDetails.bankName': req.body.bankDetails?.bankName,
      'bankDetails.accountNumber': req.body.bankDetails?.accountNumber,
      'bankDetails.ifscCode': req.body.bankDetails?.ifscCode,
      'bankDetails.branch': req.body.bankDetails?.branch,
      'salaryDetails.basicPay': req.body.salaryDetails?.basicPay,
      'salaryDetails.totalSalary': req.body.salaryDetails?.totalSalary,
      'salaryDetails.standardWorkingHoursPerDay': req.body.salaryDetails?.standardWorkingHoursPerDay,
      'salaryDetails.earnedLeaves': req.body.salaryDetails?.earnedLeaves
      // isOvertimeApplicable is optional, defaults to false
    };
    const requiredFiles = {
      aadhaarCard: req.files['aadhaarCard'],
      photo: req.files['photo'],
      cv: req.files['cv']
    };

    const missingFields = Object.keys(requiredFields).filter(key => 
      requiredFields[key] === undefined || requiredFields[key] === null || requiredFields[key] === ''
    );
    const missingFiles = Object.keys(requiredFiles).filter(key => !requiredFiles[key] || !requiredFiles[key][0]);

    if (missingFields.length > 0 || missingFiles.length > 0) {
      console.log('Validation failed:', { missingFields, missingFiles });
      return res.status(400).json({ 
        message: 'Missing required fields or files',
        missingFields,
        missingFiles
      });
    }

    let nominees;
    try {
      nominees = JSON.parse(req.body.nominees || '[]');
      if (!Array.isArray(nominees) || nominees.length === 0 || nominees.some(n => 
        !n.name || !n.relationship || !n.contactNumber || !n.address || !n.aadhaarNumber || !n.dob
      )) {
        return res.status(400).json({ message: 'At least one complete nominee is required' });
      }
    } catch (err) {
      console.error('Nominee parsing error:', err);
      return res.status(400).json({ message: 'Invalid nominees data', error: err.message });
    }

    const employee = new Employee({
      fullName: req.body.fullName,
      dob: req.body.dob,
      doj: req.body.doj,
      doe: req.body.doe,
      gender: req.body.gender,
      bloodGroup: req.body.bloodGroup,
      permanentAddress: req.body.permanentAddress,
      presentAddress: req.body.presentAddress,
      contactNumber: req.body.contactNumber,
      aadhaarNumber: req.body.aadhaarNumber,
      panNumber: req.body.panNumber,
      maritalStatus: req.body.maritalStatus,
      fatherName: req.body.fatherName,
      emergencyContact: req.body.emergencyContact,
      bankDetails: {
        bankName: req.body.bankDetails?.bankName,
        accountNumber: req.body.bankDetails?.accountNumber,
        ifscCode: req.body.bankDetails?.ifscCode,
        branch: req.body.bankDetails?.branch
      },
      nominees,
      documents: {
        panCard: req.files['panCard'] ? req.files['panCard'][0].path : null,
        aadhaarCard: req.files['aadhaarCard'] ? req.files['aadhaarCard'][0].path : null,
        photo: req.files['photo'] ? req.files['photo'][0].path : null,
        drivingLicense: req.files['drivingLicense'] ? req.files['drivingLicense'][0].path : null,
        passport: req.files['passport'] ? req.files['passport'][0].path : null,
        cv: req.files['cv'] ? req.files['cv'][0].path : null
      },
      employeeId: req.body.employeeId,
      position: req.body.position,
      department: req.body.department,
      salaryDetails: {
        basicPay: parseFloat(req.body.salaryDetails?.basicPay) || 0,
        totalSalary: parseFloat(req.body.salaryDetails?.totalSalary) || 0,
        standardWorkingHoursPerDay: parseFloat(req.body.salaryDetails?.standardWorkingHoursPerDay) || 0,
        earnedLeaves: parseInt(req.body.salaryDetails?.earnedLeaves, 10) || 0,
        isOvertimeApplicable: req.body.salaryDetails?.isOvertimeApplicable === 'true' || req.body.salaryDetails?.isOvertimeApplicable === true || false
      }
    });

    const newEmployee = await employee.save();
    res.status(201).json(newEmployee);
  } catch (err) {
    console.error('Error saving employee:', err);
    res.status(400).json({ message: err.message });
  }
});

// Update employee
router.put('/:id', upload.fields([
  { name: 'panCard', maxCount: 1 },
  { name: 'aadhaarCard', maxCount: 1 },
  { name: 'photo', maxCount: 1 },
  { name: 'drivingLicense', maxCount: 1 },
  { name: 'passport', maxCount: 1 },
  { name: 'cv', maxCount: 1 }
]), async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Update fields
    employee.fullName = req.body.fullName || employee.fullName;
    employee.dob = req.body.dob || employee.dob;
    employee.doj = req.body.doj || employee.doj;
    employee.doe = req.body.doe || employee.doe;
    employee.gender = req.body.gender || employee.gender;
    employee.bloodGroup = req.body.bloodGroup || employee.bloodGroup;
    employee.permanentAddress = req.body.permanentAddress || employee.permanentAddress;
    employee.presentAddress = req.body.presentAddress || employee.presentAddress;
    employee.contactNumber = req.body.contactNumber || employee.contactNumber;
    employee.aadhaarNumber = req.body.aadhaarNumber || employee.aadhaarNumber;
    employee.panNumber = req.body.panNumber || employee.panNumber;
    employee.maritalStatus = req.body.maritalStatus || employee.maritalStatus;
    employee.fatherName = req.body.fatherName || employee.fatherName;
    employee.emergencyContact = req.body.emergencyContact || employee.emergencyContact;
    employee.employeeId = req.body.employeeId || employee.employeeId;
    employee.position = req.body.position || employee.position;
    employee.department = req.body.department || employee.department;

    if (req.body.bankDetails) {
      employee.bankDetails.bankName = req.body.bankDetails.bankName || employee.bankDetails.bankName;
      employee.bankDetails.accountNumber = req.body.bankDetails.accountNumber || employee.bankDetails.accountNumber;
      employee.bankDetails.ifscCode = req.body.bankDetails.ifscCode || employee.bankDetails.ifscCode;
      employee.bankDetails.branch = req.body.bankDetails.branch || employee.bankDetails.branch;
    }

    if (req.body.salaryDetails) {
      employee.salaryDetails.basicPay = parseFloat(req.body.salaryDetails.basicPay) || employee.salaryDetails.basicPay;
      employee.salaryDetails.totalSalary = parseFloat(req.body.salaryDetails.totalSalary) || employee.salaryDetails.totalSalary;
      employee.salaryDetails.standardWorkingHoursPerDay = parseFloat(req.body.salaryDetails.standardWorkingHoursPerDay) || employee.salaryDetails.standardWorkingHoursPerDay;
      employee.salaryDetails.earnedLeaves = parseInt(req.body.salaryDetails.earnedLeaves, 10) || employee.salaryDetails.earnedLeaves;
      employee.salaryDetails.isOvertimeApplicable = req.body.salaryDetails.isOvertimeApplicable === 'true' || req.body.salaryDetails.isOvertimeApplicable === true || employee.salaryDetails.isOvertimeApplicable;
    }

    if (req.body.nominees) {
      try {
        employee.nominees = JSON.parse(req.body.nominees);
      } catch (err) {
        console.error('Nominee parsing error:', err);
        return res.status(400).json({ message: 'Invalid nominees data', error: err.message });
      }
    }

    // Update documents if new files are uploaded
    employee.documents.panCard = req.files['panCard'] ? req.files['panCard'][0].path : employee.documents.panCard;
    employee.documents.aadhaarCard = req.files['aadhaarCard'] ? req.files['aadhaarCard'][0].path : employee.documents.aadhaarCard;
    employee.documents.photo = req.files['photo'] ? req.files['photo'][0].path : employee.documents.photo;
    employee.documents.drivingLicense = req.files['drivingLicense'] ? req.files['drivingLicense'][0].path : employee.documents.drivingLicense;
    employee.documents.passport = req.files['passport'] ? req.files['passport'][0].path : employee.documents.passport;
    employee.documents.cv = req.files['cv'] ? req.files['cv'][0].path : employee.documents.cv;

    const updatedEmployee = await employee.save();
    res.json(updatedEmployee);
  } catch (err) {
    console.error('Error updating employee:', err);
    res.status(400).json({ message: err.message });
  }
});

// Delete employee
router.delete('/:id', async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    Object.values(employee.documents).forEach(file => {
      if (file && fs.existsSync(file)) {
        fs.unlinkSync(file);
      }
    });
    await employee.remove();
    res.json({ message: 'Employee deleted' });
  } catch (err) {
    console.error('Error deleting employee:', err);
    res.status(500).json({ message: err.message });
  }
});

// Generate PDF for employee profile
router.get('/:id/pdf', async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=${employee.fullName}_profile.pdf`);
    doc.pipe(res);

    // Header
    doc.fontSize(20).text('Employee Profile', { align: 'center' });
    doc.moveDown();

    // Basic Details
    doc.fontSize(14).text('Basic Details', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12).text(`Full Name: ${employee.fullName}`);
    doc.text(`Employee ID: ${employee.employeeId}`);
    doc.text(`Position: ${employee.position}`);
    doc.text(`Department: ${employee.department}`);
    doc.text(`Date of Birth: ${new Date(employee.dob).toLocaleDateString()}`);
    doc.text(`Date of Joining: ${new Date(employee.doj).toLocaleDateString()}`);
    doc.text(`Date of Exit: ${employee.doe}`);
    doc.text(`Gender: ${employee.gender}`);
    doc.text(`Blood Group: ${employee.bloodGroup}`);
    doc.text(`Permanent Address: ${employee.permanentAddress}`);
    doc.text(`Present Address: ${employee.presentAddress}`);
    doc.text(`Contact Number: ${employee.contactNumber}`);
    doc.text(`Aadhaar Number: ${employee.aadhaarNumber}`);
    doc.text(`PAN Number: ${employee.panNumber || 'N/A'}`);
    doc.text(`Marital Status: ${employee.maritalStatus}`);
    doc.text(`Father's Name: ${employee.fatherName}`);
    doc.text(`Emergency Contact: ${employee.emergencyContact}`);
    doc.moveDown();

    // Bank Details
    doc.fontSize(14).text('Bank Details', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12).text(`Bank Name: ${employee.bankDetails.bankName}`);
    doc.text(`Account Number: ${employee.bankDetails.accountNumber}`);
    doc.text(`IFSC Code: ${employee.bankDetails.ifscCode}`);
    doc.text(`Branch: ${employee.bankDetails.branch}`);
    doc.moveDown();

    // Salary Details
    doc.fontSize(14).text('Salary Details', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12).text(`Basic Pay: ₹${employee.salaryDetails.basicPay}`);
    doc.text(`Total Salary: ₹${employee.salaryDetails.totalSalary}`);
    doc.text(`Standard Working Hours/Day: ${employee.salaryDetails.standardWorkingHoursPerDay}`);
    doc.text(`Earned Leaves: ${employee.salaryDetails.earnedLeaves}`);
    doc.text(`Overtime Applicable: ${employee.salaryDetails.isOvertimeApplicable ? 'Yes' : 'No'}`);
    doc.moveDown();

    // Nominee Details
    doc.fontSize(14).text('Nominee Details', { underline: true });
    employee.nominees.forEach((nominee, index) => {
      doc.moveDown(0.5);
      doc.fontSize(12).text(`Nominee ${index + 1}:`);
      doc.text(`Name: ${nominee.name}`);
      doc.text(`Relationship: ${nominee.relationship}`);
      doc.text(`Contact Number: ${nominee.contactNumber}`);
      doc.text(`Address: ${nominee.address}`);
      doc.text(`Aadhaar Number: ${nominee.aadhaarNumber}`);
      doc.text(`Date of Birth: ${new Date(nominee.dob).toLocaleDateString()}`);
    });

    doc.end();
  } catch (err) {
    console.error('Error generating PDF:', err);
    res.status(500).json({ message: err.message });
  }
});

// Export employees to Excel
router.get('/export/excel', async (req, res) => {
  try {
    const employees = await Employee.find();
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Employees');

    worksheet.columns = [
      { header: 'Employee ID', key: 'employeeId', width: 15 },
      { header: 'Full Name', key: 'fullName', width: 20 },
      { header: 'Position', key: 'position', width: 20 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Date of Birth', key: 'dob', width: 15 },
      { header: 'Date of Joining', key: 'doj', width: 15 },
      { header: 'Date of Exit', key: 'doe', width: 15 },
      { header: 'Gender', key: 'gender', width: 10 },
      { header: 'Blood Group', key: 'bloodGroup', width: 12 },
      { header: 'Permanent Address', key: 'permanentAddress', width: 30 },
      { header: 'Present Address', key: 'presentAddress', width: 30 },
      { header: 'Contact Number', key: 'contactNumber', width: 15 },
      { header: 'Aadhaar Number', key: 'aadhaarNumber', width: 15 },
      { header: 'PAN Number', key: 'panNumber', width: 15 },
      { header: 'Marital Status', key: 'maritalStatus', width: 15 },
      { header: 'Father\'s Name', key: 'fatherName', width: 20 },
      { header: 'Emergency Contact', key: 'emergencyContact', width: 15 },
      { header: 'Basic Pay', key: 'basicPay', width: 15 },
      { header: 'Total Salary', key: 'totalSalary', width: 15 },
      { header: 'Working Hours/Day', key: 'standardWorkingHoursPerDay', width: 15 },
      { header: 'Earned Leaves', key: 'earnedLeaves', width: 12 },
      { header: 'Overtime Applicable', key: 'isOvertimeApplicable', width: 15 }
    ];

    employees.forEach(emp => {
      worksheet.addRow({
        employeeId: emp.employeeId,
        fullName: emp.fullName,
        position: emp.position,
        department: emp.department,
        dob: emp.dob ? new Date(emp.dob).toLocaleDateString() : '',
        doj: emp.doj ? new Date(emp.doj).toLocaleDateString() : '',
        doe: emp.doe,
        gender: emp.gender,
        bloodGroup: emp.bloodGroup,
        permanentAddress: emp.permanentAddress,
        presentAddress: emp.presentAddress,
        contactNumber: emp.contactNumber,
        aadhaarNumber: emp.aadhaarNumber,
        panNumber: emp.panNumber || 'N/A',
        maritalStatus: emp.maritalStatus,
        fatherName: emp.fatherName,
        emergencyContact: emp.emergencyContact,
        basicPay: emp.salaryDetails.basicPay,
        totalSalary: emp.salaryDetails.totalSalary,
        standardWorkingHoursPerDay: emp.salaryDetails.standardWorkingHoursPerDay,
        earnedLeaves: emp.salaryDetails.earnedLeaves,
        isOvertimeApplicable: emp.salaryDetails.isOvertimeApplicable ? 'Yes' : 'No'
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=employees.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error('Error exporting Excel:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;