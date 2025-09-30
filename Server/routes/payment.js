import express from 'express';
import FeeRequest from '../models/FeeRequest.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// @route   POST /api/payments/process
// @desc    Process payment for approved fee request
// @access  Private (Student)
router.post('/process', authenticate, async (req, res) => {
  try {
    const { requestId } = req.body;

    if (!requestId) {
      return res.status(400).json({
        error: 'Request ID is required'
      });
    }

    // Find the fee request
    const request = await FeeRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({
        error: 'Fee request not found'
      });
    }

    // Check if request is approved
    if (request.status !== 'Approved') {
      return res.status(400).json({
        error: 'Request must be approved before payment can be processed',
        currentStatus: request.status
      });
    }

    // Update request status to paid
    request.status = 'Paid';
    await request.save();

    res.json({
      message: 'Payment processed successfully!',
      request: {
        id: request._id,
        regNumber: request.regNumber,
        status: request.status,
        amount: request.amount,
        crtFee: request.crtFee,
        totalAmount: request.totalAmount,
        paymentDate: request.paymentDate
      }
    });

  } catch (error) {
    console.error('Payment processing error:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({
        error: 'Invalid request ID format'
      });
    }

    res.status(500).json({
      error: 'Server error while processing payment. Please try again.'
    });
  }
});

// @route   GET /api/payments/history/:regNumber
// @desc    Get payment history for a student
// @access  Private
router.get('/history/:regNumber', authenticate, async (req, res) => {
  try {
    const { regNumber } = req.params;

    if (!regNumber) {
      return res.status(400).json({
        error: 'Registration number is required'
      });
    }

    const payments = await FeeRequest.find({
      regNumber: regNumber.toUpperCase(),
      status: 'Paid'
    }).sort({ paymentDate: -1 });

    res.json({
      regNumber: regNumber.toUpperCase(),
      count: payments.length,
      payments: payments.map(payment => ({
        id: payment._id,
        feeType: payment.feeType,
        amount: payment.amount,
        crtFee: payment.crtFee,
        totalAmount: payment.totalAmount,
        paymentDate: payment.paymentDate,
        faculty: payment.faculty,
        year: payment.year,
        branch: payment.branch
      }))
    });

  } catch (error) {
    console.error('Payment history error:', error);
    res.status(500).json({
      error: 'Server error while fetching payment history. Please try again.'
    });
  }
});

// @route   GET /api/payments/statistics
// @desc    Get payment statistics (for admin dashboard)
// @access  Private (HOD)
router.get('/statistics', authenticate, async (req, res) => {
  try {
    // Payment statistics
    const totalPaid = await FeeRequest.countDocuments({ status: 'Paid' });
    const totalAmount = await FeeRequest.aggregate([
      { $match: { status: 'Paid' } },
      { $group: { _id: null, total: { $sum: { $add: ['$amount', '$crtFee'] } } } }
    ]);

    // Monthly payment statistics
    const monthlyStats = await FeeRequest.aggregate([
      { $match: { status: 'Paid', paymentDate: { $exists: true } } },
      {
        $group: {
          _id: {
            year: { $year: '$paymentDate' },
            month: { $month: '$paymentDate' }
          },
          count: { $sum: 1 },
          amount: { $sum: { $add: ['$amount', '$crtFee'] } }
        }
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 }
    ]);

    // Fee type breakdown
    const feeTypeStats = await FeeRequest.aggregate([
      { $match: { status: 'Paid' } },
      {
        $group: {
          _id: '$feeType',
          count: { $sum: 1 },
          amount: { $sum: { $add: ['$amount', '$crtFee'] } }
        }
      }
    ]);

    res.json({
      summary: {
        totalPayments: totalPaid,
        totalAmount: totalAmount[0]?.total || 0
      },
      monthly: monthlyStats,
      byFeeType: feeTypeStats
    });

  } catch (error) {
    console.error('Payment statistics error:', error);
    res.status(500).json({
      error: 'Server error while fetching payment statistics. Please try again.'
    });
  }
});

export default router;