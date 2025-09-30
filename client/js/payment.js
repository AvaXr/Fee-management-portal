// Payment Page JavaScript

// Get request ID from URL
const urlParams = new URLSearchParams(window.location.search);
const requestId = urlParams.get('requestId');

// Check authentication and load request details
document.addEventListener('DOMContentLoaded', async () => {
  // Verify authentication
  const isAuthenticated = await AuthGuard.check();
  if (!isAuthenticated) return;

  // Load request details
  if (requestId) {
    loadRequest();
  } else {
    showError('No request ID provided');
  }

  // Setup card input formatters
  setupCardFormatters();
});

// Load request details
async function loadRequest() {
  try {
    const data = await api.get(`/fees/request/${requestId}`);
    const amountDisplay = document.getElementById('amountDisplay');
    
    if (data.status === 'Approved') {
      const totalAmount = (data.amount || 0) + (data.crtFee || 0);
      
      amountDisplay.innerHTML = `
        <div class="payment-status status-approved">
          ✅ Payment Approved
        </div>
        <div class="amount-text">Amount to Pay</div>
        <div class="amount-value">${NumberUtils.formatCurrency(totalAmount)}</div>
        <div style="color: #6b7280; font-size: 14px; margin-top: 10px;">
          Fee Type: ${data.feeType || 'N/A'} | Registration: ${data.regNumber || 'N/A'}
        </div>
        <div style="color: #6b7280; font-size: 12px; margin-top: 5px;">
          Base Fee: ${NumberUtils.formatCurrency(data.amount)} | CRT Fee: ${NumberUtils.formatCurrency(data.crtFee)}
        </div>
      `;
    } else {
      amountDisplay.innerHTML = `
        <div class="payment-status status-error">
          ❌ Request not approved for payment
        </div>
        <div style="color: #6b7280; margin-top: 10px;">
          Current Status: <strong>${data.status}</strong>
        </div>
      `;
      document.getElementById('paymentCard').style.display = 'none';
    }
  } catch (error) {
    console.error('Failed to load request:', error);
    showError(error.message || 'Failed to load payment details');
  }
}

// Show error message
function showError(message) {
  const amountDisplay = document.getElementById('amountDisplay');
  amountDisplay.innerHTML = `
    <div class="payment-status status-error">
      ❌ ${message}
    </div>
  `;
  document.getElementById('paymentCard').style.display = 'none';
}

// Format card number
function formatCardNumber(value) {
  const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
  const matches = v.match(/\d{4,16}/g);
  const match = matches && matches[0] || '';
  const parts = [];
  
  for (let i = 0, len = match.length; i < len; i += 4) {
    parts.push(match.substring(i, i + 4));
  }
  
  if (parts.length) {
    return parts.join(' ');
  } else {
    return v;
  }
}

// Format expiry date
function formatExpiryDate(value) {
  const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
  if (v.length >= 2) {
    return v.substring(0, 2) + '/' + v.substring(2, 4);
  }
  return v;
}

// Setup card input formatters
function setupCardFormatters() {
  const cardNumberInput = document.getElementById('cardNumber');
  const expiryDateInput = document.getElementById('expiryDate');
  const cvvInput = document.getElementById('cvv');

  if (cardNumberInput) {
    cardNumberInput.addEventListener('input', function(e) {
      e.target.value = formatCardNumber(e.target.value);
    });
  }

  if (expiryDateInput) {
    expiryDateInput.addEventListener('input', function(e) {
      e.target.value = formatExpiryDate(e.target.value);
    });
  }

  if (cvvInput) {
    cvvInput.addEventListener('input', function(e) {
      e.target.value = e.target.value.replace(/[^0-9]/g, '');
    });
  }
}

// Validate card number
function validateCardNumber(cardNumber) {
  const cleaned = cardNumber.replace(/\s/g, '');
  return cleaned.length >= 13 && cleaned.length <= 19;
}

// Validate expiry date
function validateExpiryDate(expiryDate) {
  if (!/^\d{2}\/\d{2}$/.test(expiryDate)) {
    return false;
  }
  
  const [month, year] = expiryDate.split('/').map(Number);
  const now = new Date();
  const currentYear = now.getFullYear() % 100;
  const currentMonth = now.getMonth() + 1;
  
  if (month < 1 || month > 12) {
    return false;
  }
  
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return false;
  }
  
  return true;
}

// Validate CVV
function validateCVV(cvv) {
  return cvv.length >= 3 && cvv.length <= 4;
}

// Handle payment form submission
const paymentForm = document.getElementById('paymentForm');
if (paymentForm) {
  paymentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!requestId) {
      MessageManager.error('No request available for payment');
      return;
    }

    // Get form values
    const cardNumber = document.getElementById('cardNumber').value;
    const expiryDate = document.getElementById('expiryDate').value;
    const cvv = document.getElementById('cvv').value;

    // Validate inputs
    if (!validateCardNumber(cardNumber)) {
      MessageManager.error('Please enter a valid card number (13-19 digits)');
      document.getElementById('cardNumber').focus();
      return;
    }

    if (!validateExpiryDate(expiryDate)) {
      MessageManager.error('Please enter a valid expiry date (MM/YY)');
      document.getElementById('expiryDate').focus();
      return;
    }

    if (!validateCVV(cvv)) {
      MessageManager.error('Please enter a valid CVV (3-4 digits)');
      document.getElementById('cvv').focus();
      return;
    }

    // Set loading state
    const payButton = document.getElementById('payButton');
    const originalText = payButton.innerHTML;
    
    payButton.innerHTML = '⏳ Processing Payment...';
    payButton.disabled = true;
    paymentForm.classList.add('loading');

    try {
      const response = await api.post('/payments/process', { 
        requestId 
      });
      
      // Show success animation
      showPaymentSuccess();
      
      MessageManager.success('Payment processed successfully!');
      
      // Redirect to dashboard after delay
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 3000);
      
    } catch (error) {
      console.error('Payment failed:', error);
      MessageManager.error(error.message || 'Payment failed. Please try again.');
    } finally {
      payButton.innerHTML = originalText;
      payButton.disabled = false;
      paymentForm.classList.remove('loading');
    }
  });
}

// Show payment success animation
function showPaymentSuccess() {
  const amountDisplay = document.getElementById('amountDisplay');
  amountDisplay.innerHTML = `
    <svg class="success-checkmark" viewBox="0 0 52 52">
      <circle class="checkmark-circle" cx="26" cy="26" r="25" fill="none"/>
      <path class="checkmark-check" fill="none" d="m14.1 27.2l7.1 7.2 16.7-16.8"/>
    </svg>
    <div class="payment-status status-approved">
      🎉 Payment Successful!
    </div>
    <div style="color: #6b7280; margin-top: 15px;">
      Redirecting to dashboard in 3 seconds...
    </div>
  `;
  
  document.getElementById('paymentCard').style.display = 'none';
}

// Go back function
function goBack() {
  window.history.back();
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
});

// Prevent form submission on Enter in input fields (move to next field)
document.querySelectorAll('.form-input').forEach((input, index, inputs) => {
  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (index < inputs.length - 1) {
        inputs[index + 1].focus();
      } else {
        document.getElementById('payButton').click();
      }
    }
  });
});

// Make goBack available globally
window.goBack = goBack;