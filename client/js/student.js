// Student Dashboard JavaScript

let activeSection = 'feeFormSection';

// Check authentication on page load
document.addEventListener('DOMContentLoaded', async () => {
  // Verify authentication
  const isAuthenticated = await AuthGuard.check();
  if (!isAuthenticated) return;

  // Check if user is student
  if (!AuthGuard.hasRole('student')) {
    MessageManager.error('Access denied. Student access only.');
    setTimeout(() => window.location.href = '/login', 2000);
    return;
  }

  // Display user info
  displayUserInfo();
});

// Display user information
function displayUserInfo() {
  const user = TokenManager.getUser();
  if (user) {
    const welcomeSubtitle = document.querySelector('.page-subtitle');
    if (welcomeSubtitle) {
      welcomeSubtitle.textContent = `Welcome, ${user.username}! Manage your fee requests`;
    }
  }
}

// Section Navigation
function showSection(sectionId) {
  // Hide all sections
  document.getElementById('feeFormSection').classList.add('hidden');
  document.getElementById('statusSection').classList.add('hidden');
  
  // Remove active class from all nav links
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
  });
  
  // Show selected section
  document.getElementById(sectionId).classList.remove('hidden');
  activeSection = sectionId;
  
  // Add active class to corresponding nav link
  const navId = sectionId === 'feeFormSection' ? 'nav-fee-form' : 'nav-status';
  const navLink = document.getElementById(navId);
  if (navLink) {
    navLink.classList.add('active');
  }
}

// Handle Fee Request Form Submission
const feeForm = document.getElementById('feeForm');
if (feeForm) {
  feeForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = {
      studentName: document.getElementById('studentName').value.trim(),
      regNumber: document.getElementById('regNumber').value.trim(),
      year: document.getElementById('year').value.trim(),
      branch: document.getElementById('branch').value.trim(),
      section: document.getElementById('section').value.trim(),
      feeType: document.getElementById('feeType').value,
      amount: parseFloat(document.getElementById('amount').value),
      crtFee: parseFloat(document.getElementById('crtFee').value) || 0,
      attendance: document.getElementById('attendance').value.trim()
    };

    // Validation
    const requiredFields = ['studentName', 'regNumber', 'year', 'branch', 'section', 'feeType', 'amount'];
    const missing = requiredFields.filter(field => !formData[field]);

    if (missing.length > 0) {
      MessageManager.error('Please fill in all required fields');
      return;
    }

    if (formData.amount <= 0) {
      MessageManager.error('Amount must be greater than 0');
      return;
    }

    // Set loading state
    FormUtils.setLoading('feeForm', true);

    try {
      const response = await api.post('/fees/request', formData);

      // Show success message
      const successMessage = document.getElementById('successMessage');
      if (successMessage) {
        successMessage.classList.remove('hidden');
        successMessage.textContent = `✨ ${response.message}`;

        // Auto-hide after 5 seconds
        setTimeout(() => {
          successMessage.classList.add('hidden');
        }, 5000);
      }

      // Clear form
      FormUtils.clear('feeForm');
      MessageManager.success('Fee request submitted successfully!');

    } catch (error) {
      console.error('Fee request error:', error);
      MessageManager.error(error.message || 'Failed to submit request. Please try again.');
    } finally {
      FormUtils.setLoading('feeForm', false);
    }
  });
}

// Check Status Function
async function checkStatus() {
  const regNumber = document.getElementById('statusRegNumber').value.trim();
  
  if (!regNumber) {
    MessageManager.error('Please enter your registration number');
    return;
  }
  
  const checkBtn = document.querySelector('.check-btn');
  const originalText = checkBtn.textContent;
  checkBtn.textContent = '⏳ Checking...';
  checkBtn.disabled = true;
  
  try {
    const data = await api.get(`/fees/status/${regNumber}`);
    const resultDiv = document.getElementById('statusResult');
    
    if (data.status === 'Not Found') {
      resultDiv.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📄</div>
          <div class="empty-message">No request found for registration number: ${regNumber}</div>
        </div>
      `;
    } else {
      // Determine status badge class
      let statusClass = 'status-pending';
      if (data.status === 'Approved') statusClass = 'status-approved';
      else if (data.status === 'Rejected') statusClass = 'status-rejected';
      else if (data.status === 'Paid') statusClass = 'status-paid';
      
      let html = `
        <div class="status-item">
          <span class="status-label">Status:</span>
          <span class="status-badge ${statusClass}">${data.status}</span>
        </div>
        <div class="status-item">
          <span class="status-label">Student Name:</span>
          <span class="status-value">${data.studentName || 'N/A'}</span>
        </div>
        <div class="status-item">
          <span class="status-label">Fee Type:</span>
          <span class="status-value">${data.feeType || 'N/A'}</span>
        </div>
        <div class="status-item">
          <span class="status-label">Amount:</span>
          <span class="status-value">${NumberUtils.formatCurrency(data.amount)}</span>
        </div>
        <div class="status-item">
          <span class="status-label">CRT Fee:</span>
          <span class="status-value">${NumberUtils.formatCurrency(data.crtFee)}</span>
        </div>
        <div class="status-item">
          <span class="status-label">Total Amount:</span>
          <span class="status-value">${NumberUtils.formatCurrency(data.totalAmount)}</span>
        </div>
        <div class="status-item">
          <span class="status-label">Attendance:</span>
          <span class="status-value">${data.attendance || 'N/A'}%</span>
        </div>
      `;

      if (data.faculty) {
        html += `
          <div class="status-item">
            <span class="status-label">Reviewed By:</span>
            <span class="status-value">${data.faculty}</span>
          </div>
        `;
      }

      if (data.reason) {
        html += `
          <div class="status-item">
            <span class="status-label">Reason:</span>
            <span class="status-value">${data.reason}</span>
          </div>
        `;
      }

      if (data.createdAt) {
        html += `
          <div class="status-item">
            <span class="status-label">Requested On:</span>
            <span class="status-value">${DateUtils.formatDate(data.createdAt)}</span>
          </div>
        `;
      }
      
      if (data.status === 'Approved') {
        html += `<button onclick="payFee('${data.id}')" class="pay-btn">💳 Proceed to Payment</button>`;
      }

      if (data.status === 'Paid' && data.paymentDate) {
        html += `
          <div class="status-item">
            <span class="status-label">Payment Date:</span>
            <span class="status-value">${DateUtils.formatDate(data.paymentDate)}</span>
          </div>
        `;
      }
      
      resultDiv.innerHTML = html;
    }
    
    resultDiv.style.display = 'block';
    
    // Smooth scroll to results
    resultDiv.scrollIntoView({ 
      behavior: 'smooth',
      block: 'center'
    });
    
  } catch (error) {
    console.error('Status check error:', error);
    MessageManager.error(error.message || 'Failed to check status. Please try again.');
  } finally {
    checkBtn.textContent = originalText;
    checkBtn.disabled = false;
  }
}

// Pay Fee Function
function payFee(requestId) {
  if (confirm('You will be redirected to the payment page. Continue?')) {
    window.location.href = `/payment?requestId=${requestId}`;
  }
}

// Form validation feedback
document.querySelectorAll('.form-input').forEach(input => {
  input.addEventListener('blur', function() {
    if (this.hasAttribute('required') && !this.value.trim()) {
      this.style.borderColor = '#ef4444';
    } else if (this.value.trim()) {
      this.style.borderColor = '#10b981';
    } else {
      this.style.borderColor = '#e1e5e9';
    }
  });
  
  input.addEventListener('input', function() {
    if (this.style.borderColor === 'rgb(239, 68, 68)' && this.value.trim()) {
      this.style.borderColor = '#e1e5e9';
    }
  });
});

// Number input validation
const amountInput = document.getElementById('amount');
const crtFeeInput = document.getElementById('crtFee');

[amountInput, crtFeeInput].forEach(input => {
  if (input) {
    input.addEventListener('input', function() {
      this.value = this.value.replace(/[^0-9.]/g, '');
      // Allow only one decimal point
      const parts = this.value.split('.');
      if (parts.length > 2) {
        this.value = parts[0] + '.' + parts.slice(1).join('');
      }
    });
  }
});

// Make functions available globally
window.showSection = showSection;
window.checkStatus = checkStatus;
window.payFee = payFee;