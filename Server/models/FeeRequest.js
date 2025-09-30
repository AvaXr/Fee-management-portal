import mongoose from 'mongoose';

const feeRequestSchema = new mongoose.Schema({
  studentName: {
    type: String,
    required: [true, 'Student name is required'],
    trim: true,
    maxlength: [100, 'Student name cannot exceed 100 characters']
  },
  regNumber: {
    type: String,
    required: [true, 'Registration number is required'],
    trim: true,
    uppercase: true,
    unique: true,
    maxlength: [20, 'Registration number cannot exceed 20 characters']
  },
  year: {
    type: String,
    required: [true, 'Academic year is required'],
    trim: true,
    maxlength: [20, 'Year cannot exceed 20 characters']
  },
  branch: {
    type: String,
    required: [true, 'Branch is required'],
    trim: true,
    maxlength: [100, 'Branch name cannot exceed 100 characters']
  },
  section: {
    type: String,
    required: [true, 'Section is required'],
    trim: true,
    uppercase: true,
    maxlength: [10, 'Section cannot exceed 10 characters']
  },
  feeType: {
    type: String,
    enum: {
      values: ['semester', 'minor'],
      message: 'Fee type must be either semester or minor'
    },
    required: [true, 'Fee type is required']
  },
  status: {
    type: String,
    enum: {
      values: ['Pending', 'Approved', 'Rejected', 'Paid'],
      message: 'Status must be Pending, Approved, Rejected, or Paid'
    },
    default: 'Pending'
  },
  reason: {
    type: String,
    trim: true,
    maxlength: [500, 'Reason cannot exceed 500 characters']
  },
  faculty: {
    type: String,
    trim: true,
    maxlength: [100, 'Faculty name cannot exceed 100 characters']
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0, 'Amount cannot be negative'],
    validate: {
      validator: function(value) {
        return Number.isFinite(value) && value >= 0;
      },
      message: 'Amount must be a valid positive number'
    }
  },
  crtFee: {
    type: Number,
    default: 0,
    min: [0, 'CRT fee cannot be negative'],
    validate: {
      validator: function(value) {
        return Number.isFinite(value) && value >= 0;
      },
      message: 'CRT fee must be a valid positive number'
    }
  },
  attendance: {
    type: String,
    trim: true,
    validate: {
      validator: function(value) {
        if (!value) return true; // Allow empty values
        const num = parseFloat(value);
        return !isNaN(num) && num >= 0 && num <= 100;
      },
      message: 'Attendance must be a percentage between 0 and 100'
    }
  },
  paymentDate: {
    type: Date
  },
  approvedDate: {
    type: Date
  },
  rejectedDate: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes for better query performance
feeRequestSchema.index({ regNumber: 1 });
feeRequestSchema.index({ status: 1 });
feeRequestSchema.index({ feeType: 1 });
feeRequestSchema.index({ createdAt: -1 });

// Update dates based on status changes
feeRequestSchema.pre('save', function(next) {
  if (this.isModified('status')) {
    const now = new Date();
    
    switch (this.status) {
      case 'Approved':
        if (!this.approvedDate) {
          this.approvedDate = now;
        }
        break;
      case 'Rejected':
        if (!this.rejectedDate) {
          this.rejectedDate = now;
        }
        break;
      case 'Paid':
        if (!this.paymentDate) {
          this.paymentDate = now;
        }
        break;
    }
  }
  
  next();
});

// Virtual for total amount (amount + crtFee)
feeRequestSchema.virtual('totalAmount').get(function() {
  return (this.amount || 0) + (this.crtFee || 0);
});

// Ensure virtual fields are included in JSON output
feeRequestSchema.set('toJSON', { virtuals: true });

const FeeRequest = mongoose.model('FeeRequest', feeRequestSchema);

export default FeeRequest;