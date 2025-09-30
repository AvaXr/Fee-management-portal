// HOD Dashboard JavaScript

let selectedRequest = null;
let requests = [];
let filteredRequests = [];

// Check authentication on page load
document.addEventListener('DOMContentLoaded', async () => {
  // Verify authentication
  const isAuthenticated = await AuthGuard.check();
  if (!isAuthenticated) return;

  // Check if user is HOD
  if (!AuthGuard.hasRole('hod')) {
    MessageManager.error('Access denied. HOD access only.');
    setTimeout(() => window.location.href = '/login', 2000);
    return;
  }

  // Load requests
  loadRequests();

  // Add real-time search
  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('input', debounce(applyFilters, 300));
  }

  // Add status filter change listener
  const statusFilter = document.getElementById('statusFilter');
  if (statusFilter) {
    statusFilter.addEventListener('change', applyFilters);
  }
});

// Update statistics
function updateStats() {
  const total = requests.length;
  const pending = requests.filter(r => (r.status || 'Pending') === 'Pending').length;
  const approved = requests.filter(r => r.status === 'Approved').length;
  const rejected = requests.filter(r => r.status === 'Rejected').length;

  document.getElementById('totalRequests').textContent = total;
  document.getElementById('pendingRequests').textContent = pending;
  document.getElementById('approvedRequests').textContent = approved;
  document.getElementById('rejectedRequests').textContent = rejected;
}

// Load all requests
async function loadRequests() {
  try {
    const response = await api.get('/fees/all');
    
    if (response.requests) {
      requests = response.requests;
    } else {
      requests = [];
    }

    updateStats();
    renderTable();
    
    MessageManager.success(`Loaded ${requests.length} request(s) successfully!`);
  } catch (error) {
    console.error('Failed to load requests:', error);
    MessageManager.error(error.message || 'Failed to load requests');
    
    const tbody = document.getElementById('requestsTableBody');
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="empty-state">
          <div class="empty-icon">⚠️</div>
          <div class="empty-message">Error loading requests. Please refresh the page.</div>
        </td>
      </tr>
    `;
    
    // Reset stats on error
    document.getElementById('totalRequests').textContent = '0';
    document.getElementById('pendingRequests').textContent = '0';
    document.getElementById('approvedRequests').textContent = '0';
    document.getElementById('rejectedRequests').textContent = '0';
  }
}

// Apply filters
function applyFilters() {
  try {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    const statusFilter = document.getElementById('statusFilter').value;

    filteredRequests = requests.filter(request => {
      const matchesSearch = !searchTerm || 
        (request.studentName || '').toLowerCase().includes(searchTerm) ||
        (request.regNumber || '').toLowerCase().includes(searchTerm) ||
        (request.branch || '').toLowerCase().includes(searchTerm);
      
      const requestStatus = request.status || 'Pending';
      const matchesStatus = !statusFilter || requestStatus === statusFilter;
      
      return matchesSearch && matchesStatus;
    });

    renderTable(filteredRequests);
    
    if (filteredRequests.length === 0 && requests.length > 0) {
      MessageManager.info('No requests match your filter criteria');
    } else if (filteredRequests.length > 0) {
      MessageManager.success(`Found ${filteredRequests.length} matching request(s)`);
    }
  } catch (error) {
    console.error('Error applying filters:', error);
    MessageManager.error('Error applying filters. Please try again.');
  }
}

// Clear filters
function clearFilters() {
  try {
    document.getElementById('searchInput').value = '';
    document.getElementById('statusFilter').value = '';
    filteredRequests = [];
    renderTable(requests);
    MessageManager.success('Filters cleared. Showing all requests.');
  } catch (error) {
    console.error('Error clearing filters:', error);
    MessageManager.error('Error clearing filters. Please try again.');
  }
}

// Render table
function renderTable(requestsToRender = requests) {
  const tbody = document.getElementById('requestsTableBody');
  
  if (!tbody) {
    console.error('Table body not found');
    return;
  }
  
  tbody.innerHTML = '';

  if (requestsToRender.length === 0) {
    const emptyMessage = requests.length === 0 ? 'No requests found' : 'No requests match your criteria';
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="empty-state">
          <div class="empty-icon">📋</div>
          <div class="empty-message">${emptyMessage}</div>
        </td>
      </tr>
    `;
    return;
  }

  requestsToRender.forEach((request, index) => {
    const row = document.createElement('tr');
    const status = request.status || 'Pending';
    const requestId = request._id ? request._id.substring(0, 8) + '...' : 'N/A';
    const statusClass = `status-${status.toLowerCase()}`;
    
    row.innerHTML = `
      <td>${requestId}</td>
      <td>${request.studentName || 'N/A'}</td>
      <td>${request.regNumber || 'N/A'}</td>
      <td>${request.feeType || 'N/A'}</td>
      <td>${NumberUtils.formatCurrency(request.amount)}</td>
      <td><span class="status-badge ${statusClass}">${status}</span></td>
      <td>${request.faculty || 'N/A'}</td>
      <td><button class="select-btn" onclick="showDetails(${index})">View Details</button></td>
    `;
    tbody.appendChild(row);
  });
}

// Show details
function showDetails(index) {
  const currentRequests = filteredRequests.length > 0 ? filteredRequests : requests;
  const request = currentRequests[index];
  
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
  document.getElementById('requestId').value = request._id || '';
  document.getElementById('status').value = request.status || 'Pending';
  document.getElementById('reason').value = request.reason || '';
  document.getElementById('faculty').value = request.faculty || '';
  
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
  document.getElementById('status').value = 'Pending';
  document.getElementById('reason').value = '';
  document.getElementById('faculty').value = '';
}

// Handle form submission
const hodForm = document.getElementById('hodForm');
if (hodForm) {
  hodForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!selectedRequest) {
      MessageManager.error('Please select a request first');
      return;
    }
    
    const requestId = document.getElementById('requestId').value.trim();
    const status = document.getElementById('status').value;
    const faculty = document.getElementById('faculty').value.trim();
    const reason = document.getElementById('reason').value.trim();

    // Validation
    if (!requestId) {
      MessageManager.error('Request ID is required');
      return;
    }

    if (status === 'Rejected' && !reason) {
      MessageManager.error('Reason is required for rejection');
      return;
    }

    if (!faculty) {
      MessageManager.error('Faculty name is required');
      return;
    }

    // Set loading state
    FormUtils.setLoading('hodForm', true);

    try {
      const response = await api.post('/fees/update', {
        id: requestId,
        status,
        reason,
        faculty
      });

      MessageManager.success(response.message || 'Request updated successfully!');
      
      // Refresh data and clear form
      await loadRequests();
      hideDetails();
      
      // Clear any active filters to show updated data
      clearFilters();
      
    } catch (error) {
      console.error('Update failed:', error);
      MessageManager.error(error.message || 'Failed to update request');
    } finally {
      FormUtils.setLoading('hodForm', false);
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
    } else {
      reasonField.placeholder = 'Reason for status change (optional)';
      reasonField.style.borderColor = '#e1e5e9';
    }
  });
}

// Keyboard shortcut for clearing details
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && selectedRequest) {
    hideDetails();
  }
});

// Auto-refresh data every 30 seconds
setInterval(() => {
  if (document.visibilityState === 'visible' && !document.querySelector('.loading')) {
    loadRequests();
  }
}, 30000);

// Make functions globally available
window.showDetails = showDetails;
window.hideDetails = hideDetails;
window.loadRequests = loadRequests;
window.applyFilters = applyFilters;
window.clearFilters = clearFilters;