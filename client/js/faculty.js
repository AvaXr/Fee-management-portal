// Faculty Page JavaScript

let selectedRequest = null;
let requests = [];

// Check authentication on page load
document.addEventListener('DOMContentLoaded', async () => {
  // Verify authentication
  const isAuthenticated = await AuthGuard.check();
  if (!isAuthenticated) return;

  // Check if user is faculty or HOD
  const user = TokenManager.getUser();
  if (!user || (user.role !== 'faculty' && user.role !== 'hod')) {
    MessageManager.error('Access denied. Faculty access only.');
    setTimeout(() => window.location.href = '/login', 2000);
    return;
  }

  // Load requests
  loadRequests();
});

// Load all requests
async function loadRequests() {
  try {
    const response = await api.get('/fees/pending');
    requests = response.requests || [];
    
    renderRequestsTable();
    
    if (requests.length > 0) {
      MessageManager.success(`Loaded ${requests.length} pending request(s)`);
    }
  } catch (error) {
    console.error('Failed to load requests:', error);
    MessageManager.error(error.message || 'Failed to load requests');
    
    const tbody = document.getElementById('requestsTableBody');
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="empty-state">
          <div class="empty-icon">⚠️</div>
          <div class="empty-message">Error loading requests. Please refresh the page.</div>
        </td>
      </tr>
    `;
  }
}

// Render requests table
function renderRequestsTable() {
  const tbody = document.getElementById('requestsTableBody');
  tbody.innerHTML = '';

  if (requests.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="no-requests">
          <div class="no-requests-icon">📋</div>
          <div class="no-requests-text">No Pending Requests</div>
          <div class="no-requests-subtext">All requests have been processed</div>
        </td>
      </tr>
    `;
    return;
  }

  requests.forEach((request, index) => {
    const statusClass = `status-${request.status.toLowerCase()}`;
    const statusText = request.status || 'Pending';
    const requestId = request.id.substring(0, 8) + '...';
    
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${requestId}</td>
      <td>${request.studentName || 'N/A'}</td>
      <td>${request.regNumber || 'N/A'}</td>
      <td>${request.feeType || 'N/A'}</td>
      <td>${NumberUtils.formatCurrency(request.amount)}</td>
      <td><span class="status-badge ${statusClass}">${statusText}</span></td>
      <td><button onclick="showDetails(${index})" class="select-btn">Select</button></td>
    `;
    tbody.appendChild(row);
  });
}

// Show request details
function showDetails(index) {
  const request = requests[index];
  if (!request) return;
  
  selectedRequest = request;
  
  // Populate details
  document.getElementById('detailStudentName').textContent = request.studentName || 'N/A';
  document.getElementById('detailRegNumber').textContent = request.regNumber || 'N/A';
  document.getElementById('detailYear').textContent = request.year || 'N/A';
  document.getElementById('detailBranch').textContent = request.branch || 'N/A';
  document.getElementById('detailSection').textContent = request.section || 'N/A';
  document.getElementById('detailFeeType').textContent = request.feeType || 'N/A';
  document.getElementById('detailAmount').textContent = NumberUtils.formatCurrency(request.amount);
  document.getElementById('detailCrtFee').textContent = NumberUtils.formatCurrency(request.crtFee);
  document.getElementById('detailAttendance').textContent = `${request.attendance || '0'}%`;
  
  // Populate form
  document.getElementById('requestId').value = request.id;
  document.getElementById('status').value = 'Approved';
  document.getElementById('reason').value = '';
  document.getElementById('faculty').value = '';
  
  // Show details card
  document.getElementById('selectedDetails').classList.remove('hidden');
  
  // Scroll to details
  document.getElementById('selectedDetails').scrollIntoView({ 
    behavior: 'smooth',
    block: 'center'
  });
}

// Hide details
function hideDetails() {
  document.getElementById('selectedDetails').classList.add('hidden');
  selectedRequest = null;
  
  // Clear form
  document.getElementById('requestId').value = '';
  document.getElementById('status').value = 'Approved';
  document.getElementById('reason').value = '';
  document.getElementById('faculty').value = '';
}

// Handle form submission
const facultyForm = document.getElementById('facultyForm');
if (facultyForm) {
  facultyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!selectedRequest) {
      MessageManager.error('Please select a request first');
      return;
    }
    
    const status = document.getElementById('status').value;
    const reason = document.getElementById('reason').value.trim();
    const faculty = document.getElementById('faculty').value.trim();
    
    // Validation
    if (status === 'Rejected' && !reason) {
      MessageManager.error('Reason is required when rejecting a request');
      document.getElementById('reason').focus();
      return;
    }
    
    if (!faculty) {
      MessageManager.error('Faculty name is required');
      document.getElementById('faculty').focus();
      return;
    }
    
    // Set loading state
    FormUtils.setLoading('facultyForm', true);
    
    try {
      const response = await api.post('/fees/update', {
        id: selectedRequest.id,
        status,
        reason,
        faculty
      });
      
      MessageManager.success(response.message || 'Request updated successfully!');
      
      // Reload requests and clear form
      await loadRequests();
      hideDetails();
      
    } catch (error) {
      console.error('Update failed:', error);
      MessageManager.error(error.message || 'Failed to update request');
    } finally {
      FormUtils.setLoading('facultyForm', false);
    }
  });
}

// Update reason field requirement based on status
const statusSelect = document.getElementById('status');
if (statusSelect) {
  statusSelect.addEventListener('change', function() {
    const reasonField = document.getElementById('reason');
    
    if (this.value === 'Rejected') {
      reasonField.placeholder = 'Reason for rejection (required)';
      reasonField.style.borderColor = '#ef4444';
      reasonField.classList.add('reason-required');
    } else {
      reasonField.placeholder = 'Reason (optional)';
      reasonField.style.borderColor = '#e1e5e9';
      reasonField.classList.remove('reason-required');
    }
  });
}

// Make functions globally available
window.showDetails = showDetails;
window.hideDetails = hideDetails;