// Utility Functions for Fee Portal

// API Configuration
const API_BASE_URL = window.location.origin + '/api';

// Token Management
const TokenManager = {
get: () => localStorage.getItem('authToken'),
set: (token) => localStorage.setItem('authToken', token),
remove: () => localStorage.removeItem('authToken'),
getUser: () => {
const user = localStorage.getItem('user');
return user ? JSON.parse(user) : null;
},
setUser: (user) => localStorage.setItem('user', JSON.stringify(user)),
removeUser: () => localStorage.removeItem('user')
};

// HTTP Request Helper
class ApiClient {
constructor(baseURL = API_BASE_URL) {
this.baseURL = baseURL;
}

// Safe JSON parse helper
async _parseResponseBody(response) {
const text = await response.text();
if (!text) return null;
try {
return JSON.parse(text);
} catch (e) {
return text;
}
}

async request(endpoint, options = {}) {
const url = `${this.baseURL}${endpoint}`;
const token = TokenManager.get();


const headers = {
  'Content-Type': 'application/json',
  ...(token && { Authorization: `Bearer ${token}` }),
  ...(options.headers || {})
};

const config = {
  ...options,
  headers
};

try {
  const response = await fetch(url, config);

  if (response.status === 204) return null;

  const data = await this._parseResponseBody(response);

  if (!response.ok) {
    if (response.status === 401) {
      TokenManager.remove();
      TokenManager.removeUser();
      if (window.location.pathname !== '/login' && window.location.pathname !== '/signup') {
        window.location.href = '/login';
      }
    }
    const errorMessage = (data && data.error) || data || `HTTP ${response.status}: ${response.statusText}`;
    throw new Error(errorMessage);
  }

  return data;
} catch (error) {
  if (error.name === 'TypeError' && error.message && error.message.includes('fetch')) {
    throw new Error('Network error. Please check your connection.');
  }
  throw error;
}


}

get(endpoint, options = {}) {
return this.request(endpoint, { ...options, method: 'GET' });
}

post(endpoint, data, options = {}) {
return this.request(endpoint, {
...options,
method: 'POST',
body: data !== undefined ? JSON.stringify(data) : options.body
});
}

put(endpoint, data, options = {}) {
return this.request(endpoint, {
...options,
method: 'PUT',
body: data !== undefined ? JSON.stringify(data) : options.body
});
}

delete(endpoint, options = {}) {
return this.request(endpoint, { ...options, method: 'DELETE' });
}
}

const api = new ApiClient();

// Message Display System
const MessageManager = {
show(text, type = 'success', duration = 5000) {
let container = document.getElementById('messageContainer');
if (!container) {
container = document.createElement('div');
container.id = 'messageContainer';
container.style.position = 'fixed';
container.style.top = '20px';
container.style.right = '20px';
container.style.zIndex = '9999';
document.body.appendChild(container);
}


const message = document.createElement('div');
message.className = `message ${type}`;
message.textContent = text;
message.style.marginBottom = '10px';
message.style.minWidth = '300px';
message.style.padding = '10px';
message.style.borderRadius = '6px';
message.style.boxShadow = '0 2px 6px rgba(0,0,0,0.12)';

if (type === 'success') {
  message.style.background = '#ecfdf5';
  message.style.color = '#065f46';
} else if (type === 'error') {
  message.style.background = '#ffebe6';
  message.style.color = '#7f1d1d';
} else if (type === 'info') {
  message.style.background = '#eef2ff';
  message.style.color = '#3730a3';
}

container.appendChild(message);

setTimeout(() => {
  if (container.contains(message)) {
    container.removeChild(message);
  }
  if (container.childElementCount === 0 && container.parentNode) {
    container.parentNode.removeChild(container);
  }
}, duration);

return message;


},

success(text, duration) {
return this.show(text, 'success', duration);
},

error(text, duration) {
return this.show(text, 'error', duration);
},

info(text, duration) {
return this.show(text, 'info', duration);
}
};

// Form Utilities
const FormUtils = {
clear(formId) {
const form = document.getElementById(formId);
if (form) {
form.reset();
form.querySelectorAll('.form-input').forEach(input => {
input.style.borderColor = '';
});
}
},

getData(formId) {
const form = document.getElementById(formId);
if (!form) return {};


const formData = new FormData(form);
const data = {};
for (let [key, value] of formData.entries()) {
  data[key] = value;
}
return data;


},

validateRequired(formId, requiredFields = []) {
const form = document.getElementById(formId);
if (!form) return false;


const missingFields = [];

requiredFields.forEach(fieldName => {
  const field = form.querySelector(`[name="${fieldName}"], #${fieldName}`);
  const value = field ? (field.value || '').toString().trim() : '';
  if (!field || !value) {
    missingFields.push(fieldName);
    if (field) {
      field.style.borderColor = '#ef4444';
    }
  }
});

if (missingFields.length > 0) {
  MessageManager.error(`Please fill in: ${missingFields.join(', ')}`);
  return false;
}

return true;


},

setLoading(formId, isLoading = true) {
const form = document.getElementById(formId);
if (!form) return;


const submitBtn = form.querySelector('[type="submit"]');
if (isLoading) {
  form.classList.add('loading');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.dataset.originalText = submitBtn.textContent;
    submitBtn.textContent = 'Loading...';
  }
} else {
  form.classList.remove('loading');
  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = submitBtn.dataset.originalText || submitBtn.textContent;
  }
}


}
};

// Authentication Check
const AuthGuard = {
async check() {
const token = TokenManager.get();
if (!token) {
this.redirectToLogin();
return false;
}


try {
  const response = await api.post('/auth/verify-token', { token });
  if (response && response.user) {
    TokenManager.setUser(response.user);
    return true;
  }
  TokenManager.remove();
  TokenManager.removeUser();
  this.redirectToLogin();
  return false;
} catch (error) {
  console.error('Auth verification failed:', error);
  TokenManager.remove();
  TokenManager.removeUser();
  this.redirectToLogin();
  return false;
}


},

redirectToLogin() {
if (window.location.pathname !== '/login' && window.location.pathname !== '/signup') {
window.location.href = '/login';
}
},

hasRole(requiredRole) {
const user = TokenManager.getUser();
return user && user.role === requiredRole;
}
};

// Local Storage Utilities
const StorageUtils = {
set(key, value) {
try {
localStorage.setItem(key, JSON.stringify(value));
} catch (error) {
console.error('Failed to save to localStorage:', error);
}
},

get(key, defaultValue = null) {
try {
const item = localStorage.getItem(key);
return item ? JSON.parse(item) : defaultValue;
} catch (error) {
console.error('Failed to read from localStorage:', error);
return defaultValue;
}
},

remove(key) {
try {
localStorage.removeItem(key);
} catch (error) {
console.error('Failed to remove from localStorage:', error);
}
}
};

// Date/Time Utilities
const DateUtils = {
formatDate(date) {
if (!date) return 'N/A';
return new Date(date).toLocaleDateString('en-US', {
year: 'numeric',
month: 'short',
day: 'numeric'
});
},

formatDateTime(date) {
if (!date) return 'N/A';
return new Date(date).toLocaleString('en-US', {
year: 'numeric',
month: 'short',
day: 'numeric',
hour: '2-digit',
minute: '2-digit'
});
},

timeAgo(date) {
if (!date) return 'N/A';
const now = Date.now();
const past = new Date(date).getTime();
if (isNaN(past)) return 'N/A';


const diffMs = now - past;
const minutes = Math.floor(diffMs / 60000);
const hours = Math.floor(diffMs / 3600000);
const days = Math.floor(diffMs / 86400000);

if (minutes < 1) return 'Just now';
if (minutes < 60) return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
if (days < 30) return `${days} day${days !== 1 ? 's' : ''} ago`;
return this.formatDate(date);


}
};

// Number/Currency Utilities
const NumberUtils = {
formatCurrency(amount, currency = 'USD') {
return new Intl.NumberFormat('en-US', {
style: 'currency',
currency: currency
}).format(amount || 0);
},

parseNumber(value) {
const parsed = parseFloat(value);
return isNaN(parsed) ? 0 : parsed;
}
};

// Debounce function
function debounce(func, wait = 300) {
let timeout;
return function executedFunction(...args) {
const later = () => {
clearTimeout(timeout);
func(...args);
};
clearTimeout(timeout);
timeout = setTimeout(later, wait);
};
}

// Export utilities to window
window.TokenManager = TokenManager;
window.api = api;
window.MessageManager = MessageManager;
window.FormUtils = FormUtils;
window.AuthGuard = AuthGuard;
window.StorageUtils = StorageUtils;
window.DateUtils = DateUtils;
window.NumberUtils = NumberUtils;
window.debounce = debounce;

// ✅ Global Logout
window.logout = async function (event) {
if (event && event.preventDefault) event.preventDefault();

try {
TokenManager.remove();
TokenManager.removeUser();


try {
  await api.post('/auth/logout');
} catch (err) {
  // ignore backend errors
}

window.location.href = '/login'; // adjust path if needed


} catch (err) {
console.error('Logout failed:', err);
MessageManager.error('Logout failed. Please try again.');
}
};
