# Fee Portal - Complete Project Documentation

A comprehensive fee management system with multi-role authentication, approval workflows, and payment processing.

## 📁 Project Structure

```
fee-portal/
├── server/                      # Backend application
│   ├── config/
│   │   └── database.js         # MongoDB connection
│   ├── models/
│   │   ├── User.js             # User model with authentication
│   │   └── FeeRequest.js       # Fee request model
│   ├── routes/
│   │   ├── auth.js             # Authentication endpoints
│   │   ├── fees.js             # Fee management endpoints
│   │   └── payments.js         # Payment processing endpoints
│   ├── middleware/
│   │   └── auth.js             # JWT authentication middleware
│   ├── server.js               # Main server file
│   ├── package.json            # Dependencies
│   └── .env                    # Environment variables
│
└── client/                      # Frontend application
    ├── css/
    │   ├── style.css           # Global styles
    │   ├── auth.css            # Authentication page styles
    │   ├── dashboard.css       # Student dashboard styles
    │   ├── faculty.css         # Faculty page styles
    │   ├── hod.css             # HOD dashboard styles
    │   └── payment.css         # Payment page styles
    ├── js/
    │   ├── utils.js            # Utility functions & API client
    │   ├── auth.js             # Authentication logic
    │   ├── student.js          # Student dashboard logic
    │   ├── faculty.js          # Faculty approval logic
    │   ├── hod.js              # HOD dashboard logic
    │   └── payment.js          # Payment processing logic
    └── pages/
        ├── signup.html         # Registration page
        ├── login.html          # Login page
        ├── dashboard.html      # Student dashboard
        ├── faculty.html        # Faculty approval page
        ├── hod.html            # HOD dashboard
        └── payment.html        # Payment page
```

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn package manager

### Step 1: Clone or Create Project Structure
Create the folder structure as shown above.

### Step 2: Server Setup

```bash
# Navigate to server directory
cd server

# Initialize npm (if package.json doesn't exist)
npm init -y

# Install dependencies
npm install express mongoose bcryptjs jsonwebtoken cors dotenv

# Install development dependencies
npm install --save-dev nodemon
```

### Step 3: Configure Environment Variables

Create a `.env` file in the `server` directory:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/feeportal
JWT_SECRET=your-secure-secret-key-change-this
JWT_EXPIRES_IN=24h
```

### Step 4: Update package.json Scripts

Add these scripts to `server/package.json`:

```json
{
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  }
}
```

### Step 5: Start MongoDB

```bash
# Start MongoDB service
mongod

# Or if using MongoDB as a service
brew services start mongodb-community  # macOS
sudo systemctl start mongod            # Linux
```

### Step 6: Start the Server

```bash
# From server directory
npm run dev
```

Server will start at `http://localhost:3000`

## 📱 Application Access

### Default URLs
- **Signup:** http://localhost:3000/signup
- **Login:** http://localhost:3000/login
- **Student Dashboard:** http://localhost:3000/dashboard
- **Faculty Portal:** http://localhost:3000/faculty
- **HOD Dashboard:** http://localhost:3000/hod
- **Payment:** http://localhost:3000/payment

## 👥 User Roles

### Student
- Submit fee requests
- Check request status
- Make payments for approved requests
- View payment history

### Faculty
- View pending requests
- Approve or reject requests
- Provide feedback/reasons
- View request details

### HOD (Head of Department)
- View all requests (any status)
- Override faculty decisions
- Access comprehensive statistics
- Filter and search requests
- Manage all fee requests

## 🔐 Authentication Flow

1. User registers with email, password, and role
2. Password is hashed using bcrypt
3. Upon login, JWT token is generated
4. Token is stored in localStorage
5. Token is sent with each API request in Authorization header
6. Middleware verifies token and extracts user info
7. Routes check user role for authorization

## 📡 API Endpoints

### Authentication
```
POST /api/auth/signup          - Register new user
POST /api/auth/login           - User login
POST /api/auth/verify-token    - Verify JWT token
POST /api/auth/logout          - Logout user
```

### Fee Management
```
POST /api/fees/request         - Submit fee request (Student)
GET  /api/fees/status/:regNum  - Check request status
GET  /api/fees/pending         - Get pending requests (Faculty/HOD)
GET  /api/fees/all             - Get all requests (HOD)
POST /api/fees/update          - Update request status (Faculty/HOD)
GET  /api/fees/request/:id     - Get specific request
```

### Payments
```
POST /api/payments/process            - Process payment
GET  /api/payments/history/:regNum    - Get payment history
GET  /api/payments/statistics         - Get payment stats (HOD)
```

## 🎨 Features

### Design
- Modern gradient backgrounds
- Glassmorphism effects
- Smooth animations and transitions
- Floating shape animations
- Responsive design for all devices
- Form validation with visual feedback
- Loading states and error handling

### Functionality
- Role-based access control
- Multi-level approval workflow
- Real-time status tracking
- Search and filter capabilities
- Comprehensive statistics dashboard
- Secure payment processing
- Auto-refresh functionality

## 🔧 Customization

### Change Colors
Edit the gradient values in `client/css/style.css`:

```css
/* Change primary gradient */
background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);

/* Change button colors */
background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
```

### Add New Fee Types
Update the `feeType` enum in `server/models/FeeRequest.js`:

```javascript
feeType: {
  type: String,
  enum: ['semester', 'minor', 'exam', 'library'],  // Add new types
  required: true
}
```

### Modify Status Options
Update the `status` enum in `server/models/FeeRequest.js`:

```javascript
status: {
  type: String,
  enum: ['Pending', 'Approved', 'Rejected', 'Paid', 'Refunded'],
  default: 'Pending'
}
```

## 🐛 Troubleshooting

### MongoDB Connection Error
```
Error: Failed to connect to MongoDB
```
**Solution:** Ensure MongoDB is running and the URI in `.env` is correct.

### CORS Error
```
Access-Control-Allow-Origin error
```
**Solution:** Check CORS configuration in `server.js` and ensure client URL is allowed.

### Authentication Failed
```
Error: Token verification failed
```
**Solution:** Clear localStorage and login again. Check if JWT_SECRET matches between sessions.

### Port Already in Use
```
Error: Port 3000 is already in use
```
**Solution:** Change PORT in `.env` file or kill the process using the port:
```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>
```

## 📊 Database Schema

### Users Collection
```javascript
{
  username: String,
  email: String (unique),
  password: String (hashed),
  role: String (student/faculty/hod),
  isActive: Boolean,
  lastLogin: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### FeeRequests Collection
```javascript
{
  studentName: String,
  regNumber: String (unique),
  year: String,
  branch: String,
  section: String,
  feeType: String,
  status: String,
  reason: String,
  faculty: String,
  amount: Number,
  crtFee: Number,
  attendance: String,
  paymentDate: Date,
  approvedDate: Date,
  rejectedDate: Date,
  createdAt: Date,
  updatedAt: Date
}
```

## 🔒 Security Best Practices

1. **Never commit .env file** - Add to .gitignore
2. **Use strong JWT secrets** - Generate random strings
3. **Implement rate limiting** - Prevent brute force attacks
4. **Validate all inputs** - Both client and server side
5. **Use HTTPS in production** - Enable SSL/TLS
6. **Regular dependency updates** - Keep packages up to date
7. **Implement CSRF protection** - For production deployment

## 🚢 Deployment

### Deploy to Heroku
```bash
# Install Heroku CLI
npm install -g heroku

# Login to Heroku
heroku login

# Create new app
heroku create your-app-name

# Set environment variables
heroku config:set JWT_SECRET=your-secret
heroku config:set MONGODB_URI=your-mongodb-uri

# Deploy
git push heroku main
```

### Deploy to Vercel (Frontend)
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy from client directory
cd client
vercel
```

## 📝 License

MIT License - Feel free to use this project for learning and development.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📧 Support

For issues or questions, please create an issue in the repository or contact the development team.

---

**Happy Coding! 🎉**