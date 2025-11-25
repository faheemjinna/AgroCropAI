const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const { loadCSVData } = require('./utils/csvLoader');
const { loadYieldData } = require('./utils/yieldDataLoader');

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

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'AgroCropAI Backend is running' });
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

// MongoDB Connection
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/agrocropai', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('Error connecting to MongoDB:', error.message);
    process.exit(1);
  }
};

// Connect to database
connectDB();

// Load CSV data on startup
const loadCSVOnStartup = async () => {
  try {
    await loadCSVData();
    // Load yield data on startup
    try {
      await loadYieldData();
    } catch (error) {
      console.warn('Warning: Could not load yield data:', error.message);
    }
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

