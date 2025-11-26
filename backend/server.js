const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const { loadCSVData } = require('./utils/csvLoader');

// Load environment variables
dotenv.config();

const app = express();

// CORS Configuration
// In development, allow all origins for easier debugging
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? (origin, callback) => {
        const allowedOrigins = [
          process.env.FRONTEND_URL,
          'http://localhost:3000',
          'http://127.0.0.1:3000'
        ];
        if (!origin || allowedOrigins.indexOf(origin) !== -1) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      }
    : true, // Allow all origins in development
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['Content-Range', 'X-Content-Range']
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Handle OPTIONS requests for CORS preflight
app.options('*', cors(corsOptions));

// Request logging middleware (for debugging)
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.body);
  next();
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/crops', require('./routes/crops'));
app.use('/api/chat', require('./routes/chat'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'AgroCropAI Backend is running',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    mongodbState: mongoose.connection.readyState // 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
  });
});

// Test endpoint for debugging
app.post('/api/test', (req, res) => {
  console.log('Test endpoint hit:', req.body);
  res.json({ 
    status: 'OK', 
    message: 'Test endpoint working',
    received: req.body 
  });
});

// MongoDB connection info endpoint
app.get('/api/mongodb-status', async (req, res) => {
  const currentIP = await getCurrentIP();
  const readyState = mongoose.connection.readyState;
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };
  
  res.json({
    status: states[readyState] || 'unknown',
    readyState: readyState,
    host: mongoose.connection.host || 'not connected',
    name: mongoose.connection.name || 'not connected',
    currentIP: currentIP,
    whitelistInstructions: {
      step1: 'Go to https://cloud.mongodb.com/',
      step2: 'Select your cluster',
      step3: 'Click "Network Access" in the left sidebar',
      step4: `Click "Add IP Address" and add: ${currentIP}`,
      step5: 'Or click "Add Current IP Address" button',
      step6: 'Wait 1-2 minutes for changes to propagate',
      step7: 'The server will automatically reconnect'
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// MongoDB Connection with retry logic and auto-reconnect
let isMongoConnected = false;

const connectDB = async (retries = 5, delay = 5000) => {
  const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/agrocropai';
  
  // Set up connection event listeners
  mongoose.connection.on('connected', () => {
    isMongoConnected = true;
    console.log(`✓ MongoDB Connected: ${mongoose.connection.host}`);
  });

  mongoose.connection.on('error', (err) => {
    isMongoConnected = false;
    console.error('✗ MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    isMongoConnected = false;
    console.warn('⚠️  MongoDB disconnected. Attempting to reconnect...');
    // Auto-reconnect after delay
    setTimeout(() => connectDB(3, delay), delay);
  });

  // Connection options
  const options = {
    serverSelectionTimeoutMS: 10000, // 10 seconds timeout
    socketTimeoutMS: 45000,
    family: 4 // Use IPv4, skip IPv6
  };

  for (let i = 0; i < retries; i++) {
    try {
      const conn = await mongoose.connect(mongoURI, options);
      isMongoConnected = true;
      console.log(`✓ MongoDB Connected: ${conn.connection.host}`);
      return;
    } catch (error) {
      console.error(`✗ MongoDB connection attempt ${i + 1}/${retries} failed:`, error.message);
      if (error.message.includes('IP') || error.message.includes('whitelist')) {
        console.error('   → IP whitelist issue detected.');
        console.error('   → Current IP:', await getCurrentIP());
        console.error('   → Add this IP to MongoDB Atlas Network Access: https://cloud.mongodb.com/');
      }
      if (i < retries - 1) {
        console.log(`   Retrying in ${delay/1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        console.error('⚠️  MongoDB connection failed after all retries.');
        console.error('⚠️  Server will continue but database features (auth, users) may not work.');
        console.error('⚠️  The server will automatically retry connection in the background.');
        // Continue trying in background
        setTimeout(() => connectDB(3, delay * 2), delay * 2);
      }
    }
  }
};

// Helper to get current IP
const getCurrentIP = async () => {
  try {
    const https = require('https');
    return new Promise((resolve) => {
      https.get('https://api.ipify.org', (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve(data.trim()));
        res.on('error', () => resolve('Unable to determine'));
      }).on('error', () => resolve('Unable to determine'));
    });
  } catch (err) {
    return 'Unable to determine';
  }
};

// Connect to database
connectDB();

// Load CSV data on startup
const loadCSVOnStartup = async () => {
  try {
    await loadCSVData();
    console.log('✓ CSV data loaded and cached');
  } catch (error) {
    console.warn('⚠ Warning: Could not load CSV file on startup:', error.message);
    console.warn('  The CSV will be loaded on first API request.');
    console.warn('  Please ensure Agrocrop_DB_1_train.csv is in one of these locations:');
    console.warn('    - backend/data/Agrocrop_DB_1_train.csv');
    console.warn('    - scripts/Agrocrop_DB_1_train.csv');
    console.warn('    - project root/Agrocrop_DB_1_train.csv');
  }
};

loadCSVOnStartup();

const PORT = process.env.PORT || 3030;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

