const express = require('express');
const Attendance = require('../models/Attendance');
const router = express.Router();

// ✅ ATTENDANCE STATS (Week/Month/Today/To Date)
router.get('/stats', async (req, res) => {
  try {
    const { period = 'week' } = req.query;
    console.log('📊 Attendance stats query:', { period });
    
    let matchQuery = {};
    const now = new Date();
    
    // Calculate date range based on period
    switch (period) {
      case 'today':
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);
        matchQuery.date = { $gte: startOfDay };
        break;
        
      case 'week':
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay() + 1); // Monday
        startOfWeek.setHours(0, 0, 0, 0);
        matchQuery.date = { $gte: startOfWeek };
        break;
        
      case 'month':
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        startOfMonth.setHours(0, 0, 0, 0);
        matchQuery.date = { $gte: startOfMonth };
        break;
        
      case 'all':
      default:
        // To Date - last 1 year for performance
        const oneYearAgo = new Date(now);
        oneYearAgo.setFullYear(now.getFullYear() - 1);
        matchQuery.date = { $gte: oneYearAgo };
    }
    
    // Get unique employees for total count
    const totalEmployees = await Attendance.aggregate([
      { $match: matchQuery },
      { $group: { _id: '$employeeId' } },
      { $count: 'totalEmployees' }
    ]);
    
    // Get status counts
    const statusCounts = await Attendance.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Initialize stats object
    const stats = {
      present: 0,
      absent: 0,
      leave: 0,
      holiday: 0,
      totalDays: statusCounts.reduce((sum, item) => sum + item.count, 0),
      totalEmployees: totalEmployees[0]?.totalEmployees || 0,
      attendanceRate: 0
    };
    
    // Fill status counts
    statusCounts.forEach(item => {
      stats[item._id.toLowerCase()] = item.count;
    });
    
    // Calculate attendance rate (Present / Total Employees)
    stats.attendanceRate = stats.totalEmployees > 0 
      ? Math.round((stats.present / stats.totalEmployees) * 100) 
      : 0;
    
    console.log('✅ Attendance stats:', stats);
    res.json(stats);
    
  } catch (error) {
    console.error('❌ Attendance stats error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch attendance stats', 
      error: error.message 
    });
  }
});

// ✅ ATTENDANCE BY DATE RANGE (for line chart)
router.get('/trend', async (req, res) => {
  try {
    const { period = 'week' } = req.query;
    let matchQuery = {};
    const now = new Date();
    
    switch (period) {
      case 'today':
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);
        matchQuery.date = { $gte: startOfDay };
        break;
      case 'week':
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay() + 1);
        startOfWeek.setHours(0, 0, 0, 0);
        matchQuery.date = { $gte: startOfWeek };
        break;
      case 'month':
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        matchQuery.date = { $gte: startOfMonth };
        break;
      default:
        const oneMonthAgo = new Date(now);
        oneMonthAgo.setDate(now.getDate() - 30);
        matchQuery.date = { $gte: oneMonthAgo };
    }
    
    const trendData = await Attendance.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            status: '$status'
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: '$_id.date',
          present: {
            $sum: { $cond: [{ $eq: ['$_id.status', 'Present'] }, '$count', 0] }
          },
          absent: {
            $sum: { $cond: [{ $eq: ['$_id.status', 'Absent'] }, '$count', 0] }
          },
          leave: {
            $sum: { $cond: [{ $eq: ['$_id.status', 'Leave'] }, '$count', 0] }
          }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 31 } // Max 31 days
    ]);
    
    res.json(trendData);
  } catch (error) {
    console.error('❌ Attendance trend error:', error);
    res.status(500).json({ message: 'Failed to fetch attendance trend' });
  }
});

module.exports = router;