import express from 'express';
import FeeRequest from '../models/FeeRequest.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// @route   POST /api/fees/request
// @desc    Submit a new fee request
// @access  Private (Student)
router.post('/request', authenticate, authorize(['student']), async (req, res) => {
  try {
    const {
      studentName,
      regNumber,
      year,
      branch,
      section,
      feeType,
      amount,
      crtFee,
      attendance
    } = req.body;

    // Validation
    const requiredFields = ['studentName', 'regNumber', 'year', 'branch', 'section', 'feeType', 'amount'];
    const missingFields = requiredFields.filter(field => !req.body[field]);

    if (missingFields.length > 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        missing: missingFields
      });
    }

    // Check if request already exists for this registration number
    const existingRequest = await FeeRequest.findOne({ 
      regNumber: regNumber.toUpperCase() 
    });

    if (existingRequest) {
      return res.status(400).json({
        error: 'A fee request already exists for this registration number',
        existingStatus: existingRequest.status
      });
    }

    // Create new fee request
    const newRequest = new FeeRequest({
      studentName: studentName.trim(),
      regNumber: regNumber.toUpperCase().trim(),
      year: year.trim(),
      branch: branch.trim(),
      section: section.toUpperCase().trim(),
      feeType,
      amount: parseFloat(amount),
      crtFee: crtFee ? parseFloat(crtFee) : 0,
      attendance: attendance ? attendance.trim() : ''
    });

    await newRequest.save();

    res.status(201).json({
      message: 'Fee request submitted successfully!',
      request: {
        id: newRequest._id,
        regNumber: newRequest.regNumber,
        status: newRequest.status,
        totalAmount: newRequest.totalAmount
      }
    });

  } catch (error) {
    console.error('Fee request submission error:', error);

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation failed',
        details: errors
      });
    }

    if (error.code === 11000) {
      return res.status(400).json({
        error: 'A fee request already exists for this registration number'
      });
    }

    res.status(500).json({
      error: 'Server error while submitting request. Please try again.'
    });
  }
});

// @route   GET /api/fees/status/:regNumber
// @desc    Check fee request status by registration number
// @access  Public
router.get('/status/:regNumber', async (req, res) => {
  try {
    const { regNumber } = req.params;

    if (!regNumber) {
      return res.status(400).json({
        error: 'Registration number is required'
      });
    }

    const request = await FeeRequest.findOne({
      regNumber: regNumber.toUpperCase()
    });

    if (!request) {
      return res.json({
        status: 'Not Found',
        message: 'No fee request found for this registration number'
      });
    }

    res.json({
      id: request._id,
      studentName: request.studentName,
      regNumber: request.regNumber,
      feeType: request.feeType,
      status: request.status,
      amount: request.amount,
      crtFee: request.crtFee,
      totalAmount: request.totalAmount,
      attendance: request.attendance,
      reason: request.reason || null,
      faculty: request.faculty || null,
      createdAt: request.createdAt,
      approvedDate: request.approvedDate || null,
      paymentDate: request.paymentDate || null
    });

  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({
      error: 'Server error while checking status. Please try again.'
    });
  }
});

// @route   GET /api/fees/pending
// @desc    Get pending fee requests for faculty approval
// @access  Private (Faculty, HOD)
router.get('/pending', authenticate, authorize(['faculty', 'hod']), async (req, res) => {
  try {
    const requests = await FeeRequest.find({ status: 'Pending' })
      .sort({ createdAt: -1 });

    res.json({
      count: requests.length,
      requests: requests.map(request => ({
        id: request._id,
        studentName: request.studentName,
        regNumber: request.regNumber,
        year: request.year,
        branch: request.branch,
        section: request.section,
        feeType: request.feeType,
        amount: request.amount,
        crtFee: request.crtFee,
        totalAmount: request.totalAmount,
        attendance: request.attendance,
        status: request.status,
        createdAt: request.createdAt
      }))
    });

  } catch (error) {
    console.error('Pending requests fetch error:', error);
    res.status(500).json({
      error: 'Server error while fetching pending requests. Please try again.'
    });
  }
});

// @route   GET /api/fees/all
// @desc    Get all fee requests for HOD dashboard
// @access  Private (HOD)
router.get('/all', authenticate, authorize(['hod']), async (req, res) => {
  try {
    const { status, page = 1, limit = 50, search } = req.query;

    // Build query
    let query = {};
    if (status && status !== 'all') {
      query.status = status;
    }

    // Add search functionality
    if (search) {
      query.$or = [
        { studentName: { $regex: search, $options: 'i' } },
        { regNumber: { $regex: search, $options: 'i' } },
        { branch: { $regex: search, $options: 'i' } }
      ];
    }

    const requests = await FeeRequest.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await FeeRequest.countDocuments(query);

    // Calculate statistics
    const stats = await FeeRequest.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const statusCounts = stats.reduce((acc, stat) => {
      acc[stat._id] = stat.count;
      return acc;
    }, {});

    res.json({
      requests,
      pagination: {
        current: page,
        total: Math.ceil(total / limit),
        count: requests.length,
        totalRecords: total
      },
      statistics: {
        total: total,
        pending: statusCounts.Pending || 0,
        approved: statusCounts.Approved || 0,
        rejected: statusCounts.Rejected || 0,
        paid: statusCounts.Paid || 0
      }
    });

  } catch (error) {
    console.error('All requests fetch error:', error);
    res.status(500).json({
      error: 'Server error while fetching requests. Please try again.'
    });
  }
});

// @route   POST /api/fees/update
// @desc    Update fee request status (Faculty/HOD approval)
// @access  Private (Faculty, HOD)
router.post('/update', authenticate, authorize(['faculty', 'hod']), async (req, res) => {
  try {
    const { id, status, reason, faculty } = req.body;

    // Validation
    if (!id || !status || !faculty) {
      return res.status(400).json({
        error: 'Request ID, status, and faculty name are required'
      });
    }

    if (!['Pending', 'Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({
        error: 'Invalid status. Must be Pending, Approved, or Rejected'
      });
    }

    if (status === 'Rejected' && !reason) {
      return res.status(400).json({
        error: 'Reason is required when rejecting a request'
      });
    }

    // Find and update request
    const request = await FeeRequest.findById(id);
    if (!request) {
      return res.status(404).json({
        error: 'Fee request not found'
      });
    }

    // Update request
    request.status = status;
    request.reason = reason?.trim() || '';
    request.faculty = faculty.trim();

    await request.save();

    res.json({
      message: `Request ${status.toLowerCase()} successfully!`,
      request: {
        id: request._id,
        status: request.status,
        reason: request.reason,
        faculty: request.faculty,
        updatedAt: request.updatedAt
      }
    });

  } catch (error) {
    console.error('Request update error:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({
        error: 'Invalid request ID format'
      });
    }

    res.status(500).json({
      error: 'Server error while updating request. Please try again.'
    });
  }
});

// @route   GET /api/fees/request/:id
// @desc    Get specific fee request by ID
// @access  Private
router.get('/request/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const request = await FeeRequest.findById(id);
    if (!request) {
      return res.status(404).json({
        error: 'Fee request not found'
      });
    }

    res.json(request);

  } catch (error) {
    console.error('Request fetch error:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({
        error: 'Invalid request ID format'
      });
    }

    res.status(500).json({
      error: 'Server error while fetching request. Please try again.'
    });
  }
});

export default router;