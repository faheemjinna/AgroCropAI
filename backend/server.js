const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const { loadCSVData } = require('./utils/csvLoader');

// Load environment variables - use explicit path to ensure .env is loaded
const envPath = path.join(__dirname, '.env');
dotenv.config({ path: envPath });

// Debug: Log if Gemini API key is loaded (first 10 chars only for security)
console.log('Environment loaded from:', envPath);
console.log('GEMINI_API_KEY loaded:', !!process.env.GEMINI_API_KEY);
console.log('USE_GEMINI_API:', process.env.USE_GEMINI_API);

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

// Health check endpoint (before other routes)
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    port: PORT
  });
});

// Request logging middleware (for debugging)
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.body);
  next();
});

// Health check endpoint (before routes for quick access)
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    port: PORT,
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    mongodbState: mongoose.connection.readyState
  });
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/crops', require('./routes/crops'));
app.use('/api/chat', require('./routes/chat'));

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
let isConnecting = false;
let reconnectTimeout = null;

// Set up connection event listeners ONCE (not on every connectDB call)
if (!mongoose.connection.listeners('connected').length) {
  mongoose.connection.on('connected', () => {
    isMongoConnected = true;
    isConnecting = false;
    const host = mongoose.connection.host || mongoose.connection.name || 'MongoDB Atlas';
    console.log(`✓ MongoDB Connected: ${host}`);
  });

  mongoose.connection.on('error', (err) => {
    isMongoConnected = false;
    isConnecting = false;
    console.error('✗ MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    isMongoConnected = false;
    isConnecting = false;
    // Only auto-reconnect if we're not already trying to connect
    if (!isConnecting && mongoose.connection.readyState === 0) {
      console.warn('⚠️  MongoDB disconnected. Attempting to reconnect...');
      // Clear any existing reconnect timeout
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
      reconnectTimeout = setTimeout(() => {
        if (mongoose.connection.readyState === 0) {
          connectDB(3, 5000);
        }
      }, 5000);
    }
  });
  
  // Increase max listeners to prevent warnings
  mongoose.connection.setMaxListeners(20);
}

const connectDB = async (retries = 5, delay = 5000) => {
  // Prevent multiple simultaneous connection attempts
  if (isConnecting || mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) {
    return;
  }
  
  isConnecting = true;
  const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/agrocropai';

  // Connection options
  const options = {
    serverSelectionTimeoutMS: 10000, // 10 seconds timeout
    socketTimeoutMS: 45000,
    family: 4, // Use IPv4, skip IPv6
    retryWrites: true,
    w: 'majority'
  };

  for (let i = 0; i < retries; i++) {
    try {
      // Check if already connected before attempting
      if (mongoose.connection.readyState === 1) {
        isMongoConnected = true;
        isConnecting = false;
        return;
      }
      
      const conn = await mongoose.connect(mongoURI, options);
      isMongoConnected = true;
      isConnecting = false;
      const host = conn.connection.host || conn.connection.name || 'MongoDB Atlas';
      console.log(`✓ MongoDB Connected: ${host}`);
      return;
    } catch (error) {
      console.error(`✗ MongoDB connection attempt ${i + 1}/${retries} failed:`, error.message);
      
      // Get current IP for whitelist instructions
      const currentIP = await getCurrentIP();
      
      if (error.message.includes('IP') || error.message.includes('whitelist') || error.message.includes('ENOTFOUND')) {
        console.error('\n   ⚠️  IP WHITELIST ISSUE DETECTED');
        console.error('   → Your current IP address:', currentIP);
        console.error('   → Add this IP to MongoDB Atlas:');
        console.error('     1. Go to https://cloud.mongodb.com/');
        console.error('     2. Select your cluster');
        console.error('     3. Click "Network Access" in the left sidebar');
        console.error(`     4. Click "Add IP Address" and add: ${currentIP}`);
        console.error('     5. OR click "Add Current IP Address" button (recommended)');
        console.error('     6. Wait 1-2 minutes for changes to propagate\n');
      } else if (error.message.includes('SSL') || error.message.includes('tlsv1')) {
        console.error('\n   ⚠️  SSL/TLS CONNECTION ERROR');
        console.error('   → This might be an IP whitelist issue or network problem');
        console.error(`   → Your current IP: ${currentIP}`);
        console.error('   → Try adding your IP to MongoDB Atlas Network Access\n');
      }
      
      if (i < retries - 1) {
        console.log(`   Retrying in ${delay/1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        isConnecting = false;
        console.error('\n⚠️  MongoDB connection failed after all retries.');
        console.error('⚠️  Server will continue but database features (auth, users) may not work.');
        console.error('⚠️  The server will automatically retry connection in the background.\n');
        // Continue trying in background (only if not already connected)
        if (mongoose.connection.readyState === 0) {
          reconnectTimeout = setTimeout(() => {
            if (mongoose.connection.readyState === 0 && !isConnecting) {
              connectDB(3, delay * 2);
            }
          }, delay * 2);
        }
      }
    }
  }
  
  isConnecting = false;
};

// Helper to get current IP
const getCurrentIP = async () => {
  try {
    const https = require('https');
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        resolve('Unable to determine (timeout)');
      }, 5000);
      
      // Try api.ipify.org first (returns plain text IP)
      https.get('https://api.ipify.org', (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          clearTimeout(timeout);
          const ip = data.trim();
          // Validate it looks like an IP address
          if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ip)) {
            resolve(ip);
          } else {
            // Try alternative
            tryAlternativeIP(resolve, timeout);
          }
        });
        res.on('error', () => {
          clearTimeout(timeout);
          tryAlternativeIP(resolve, timeout);
        });
      }).on('error', () => {
        clearTimeout(timeout);
        tryAlternativeIP(resolve, timeout);
      });
    });
  } catch (err) {
    return 'Unable to determine';
  }
};

// Alternative IP detection method
const tryAlternativeIP = (resolve, timeout) => {
  const https = require('https');
  // Try ifconfig.me/ip which returns plain text
  https.get('https://ifconfig.me/ip', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      clearTimeout(timeout);
      const ip = data.trim();
      if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ip)) {
        resolve(ip);
      } else {
        resolve('Unable to determine');
      }
    });
    res.on('error', () => {
      clearTimeout(timeout);
      resolve('Unable to determine');
    });
  }).on('error', () => {
    clearTimeout(timeout);
    resolve('Unable to determine');
  });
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

// Start server
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n✅ Server is running on port ${PORT}`);
  console.log(`📍 API available at http://localhost:${PORT}`);
  console.log(`🌐 Frontend should connect to http://localhost:${PORT}`);
  console.log(`💚 Health check: http://localhost:${PORT}/api/health\n`);
  
  // Test MongoDB connection status
  if (mongoose.connection.readyState === 1) {
    console.log('✅ MongoDB: Connected');
  } else {
    console.log('⚠️  MongoDB: Not connected (will retry automatically)');
  }
});

