Payroll System
A full-stack payroll management system built with React, Node.js, Express, and MongoDB.
Features

Dashboard with company overview and quick actions
Employee management (list, view, edit profiles)
Attendance management with daily tracking
Monthly time sheet for individual employees
Leave management with festival holiday support
PDF export for employee profiles
Excel export for master employee data
Consistent UI with Tailwind CSS and a custom color theme

Project Structure
payroll-system/
├── client/                     # React frontend
│   ├── public/
│   │   ├── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── EmployeeList.jsx
│   │   │   ├── EmployeeProfileView.jsx
│   │   │   ├── EmployeeProfileEdit.jsx
│   │   │   ├── AttendanceManagement.jsx
│   │   │   ├── MonthlyTimeSheet.jsx
│   │   │   ├── LeaveManagement.jsx
│   │   ├── styles/
│   │   │   ├── index.css
│   │   ├── App.jsx
│   │   ├── main.jsx
│   ├── package.json
├── server/                     # Node.js backend
│   ├── models/
│   │   ├── Employee.js
│   │   ├── Attendance.js
│   │   ├── Leave.js
│   ├── routes/
│   │   ├── employees.js
│   │   ├── attendance.js
│   │   ├── leaves.js
│   ├── uploads/
│   ├── index.js
│   ├── package.json
├── .env
├── README.md

Prerequisites

Node.js (v18 or later)
MongoDB Community Edition (running locally on mongodb://localhost:27017)
Git (optional, for cloning)

Setup Instructions

Clone the Repository (if applicable):
git clone <repository-url>
cd payroll-system


Backend Setup:
cd server
npm install


Create a .env file in the server directory:MONGO_URI=mongodb://localhost:27017/payroll
PORT=5000


Create an uploads directory for file storage:mkdir uploads


Start the backend:npm start




Frontend Setup:
cd client
npm install


Start the frontend:npm start




Access the Application:

Open http://localhost:3000 in your browser.



Usage

Dashboard: View company overview, employee stats, tasks, and notifications.
Employee List: Search, filter, and export employee data to Excel.
Employee Profile View/Edit: View or update employee details, including documents, with PDF export.
Attendance Management: Record daily attendance for employees.
Monthly Time Sheet: View individual employee attendance for a selected month.
Leave Management: Add and manage leave requests, including festival holidays.

Notes

Ensure MongoDB is running before starting the backend.
The application uses a consistent color theme (--brand-primary: #a16207, --brand-secondary: #854d0e, etc.).
File uploads (e.g., Aadhaar, PAN) are stored in server/uploads.
Use nodemon for development (npm run dev in the server directory).
