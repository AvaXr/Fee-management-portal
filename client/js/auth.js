// Authentication JavaScript

// Handle Signup Form
const signupForm = document.getElementById('signupForm');
if (signupForm) {
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const designation = document.getElementById('designation').value;

    // Validation
    if (!username || !email || !password || !designation) {
      MessageManager.error('All fields are required');
      return;
    }

    if (password.length < 6) {
      MessageManager.error('Password must be at least 6 characters long');
      return;
    }

    // Set loading state
    FormUtils.setLoading('signupForm', true);

    try {
      const response = await api.post('/auth/signup', {
        username,
        email,
        password,
        designation
      });

      MessageManager.success(response.message || 'Account created successfully!');
      
      // Redirect to login after short delay
      setTimeout(() => {
        window.location.href = response.redirect || '/login';
      }, 1500);

    } catch (error) {
      console.error('Signup error:', error);
      
      if (error.message.includes('Email already exists')) {
        MessageManager.error('Email already exists. Redirecting to login...');
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
      } else {
        MessageManager.error(error.message || 'Signup failed. Please try again.');
      }
    } finally {
      FormUtils.setLoading('signupForm', false);
    }
  });
}

// Handle Login Form
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    // Validation
    if (!email || !password) {
      MessageManager.error('Email and password are required');
      return;
    }

    // Set loading state
    FormUtils.setLoading('loginForm', true);

    try {
      const response = await api.post('/auth/login', {
        email,
        password
      });

      // Store token and user data
      TokenManager.set(response.token);
      TokenManager.setUser(response.user);

      MessageManager.success('Login successful! Redirecting...');

      // Redirect based on user role
      setTimeout(() => {
        window.location.href = response.redirect || '/dashboard';
      }, 1000);

    } catch (error) {
      console.error('Login error:', error);
      MessageManager.error(error.message || 'Login failed. Please check your credentials.');
    } finally {
      FormUtils.setLoading('loginForm', false);
    }
  });
}

// Email validation on blur
const emailInput = document.getElementById('email');
if (emailInput) {
  emailInput.addEventListener('blur', function() {
    const email = this.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (email && !emailRegex.test(email)) {
      this.style.borderColor = '#ef4444';
      MessageManager.error('Please enter a valid email address');
    } else if (email) {
      this.style.borderColor = '#10b981';
    }
  });
}

// Password strength indicator for signup
const passwordInput = document.getElementById('password');
if (passwordInput && signupForm) {
  passwordInput.addEventListener('input', function() {
    const password = this.value;
    
    if (password.length === 0) {
      this.style.borderColor = '#e1e5e9';
    } else if (password.length < 6) {
      this.style.borderColor = '#ef4444';
    } else if (password.length < 10) {
      this.style.borderColor = '#f59e0b';
    } else {
      this.style.borderColor = '#10b981';
    }
  });
}

// Logout functionality
function logout() {
  TokenManager.remove();
  TokenManager.removeUser();
  MessageManager.success('Logged out successfully');
  setTimeout(() => {
    window.location.href = '/login';
  }, 1000);
}

// Make logout available globally
window.logout = logout;