const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

// Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'your_super_secret_jwt_key_change_this_in_production', {
    expiresIn: '7d'
  });
};

// @route   POST /api/auth/signup
// @desc    Register a new user
// @access  Public
router.post('/signup', [
  body('username').trim().isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required')
], async (req, res) => {
  try {
    console.log('Signup request received:', req.body);
    
    // Check MongoDB connection first
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ 
        message: 'Database connection unavailable. Please try again in a moment.',
        error: 'MongoDB not connected',
        mongodbState: mongoose.connection.readyState
      });
    }
    
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password, firstName, lastName, phone, location, farmDetails, role } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      return res.status(400).json({
        message: 'User already exists with this email or username'
      });
    }

    // Create new user
    const user = new User({
      username,
      email,
      password,
      firstName,
      lastName,
      phone,
      location,
      farmDetails,
      role: role || 'farmer'
    });

    await user.save();

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Signup error:', error);
    console.error('Error stack:', error.stack);
    
    // Handle MongoDB connection/timeout errors
    if (error.message.includes('buffering timed out') || 
        error.name === 'MongoServerError' ||
        error.message.includes('ENOTFOUND')) {
      return res.status(503).json({ 
        message: 'Database connection unavailable. Please try again in a moment.',
        error: 'Database connection error'
      });
    }
    
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user (supports both email and username)
// @access  Public
router.post('/login', [
  body('email').optional().isString().withMessage('Email or username must be a string'),
  body('username').optional().isString().withMessage('Username must be a string'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    // Check MongoDB connection first
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ 
        message: 'Database connection unavailable. Please try again in a moment.',
        error: 'MongoDB not connected',
        mongodbState: mongoose.connection.readyState
      });
    }

    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, username, password } = req.body;

    // Validate that either email or username is provided
    if (!email && !username) {
      return res.status(400).json({ message: 'Email or username is required' });
    }

    // Find user by email or username and include password
    const query = email ? { email } : { username };
    
    // Set a timeout for the database query
    const user = await Promise.race([
      User.findOne(query).select('+password'),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Database query timeout')), 8000)
      )
    ]);

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is disabled' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Generate token
    const token = generateToken(user._id);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        location: user.location,
        farmDetails: user.farmDetails
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    
    // Handle MongoDB connection/timeout errors
    if (error.message.includes('buffering timed out') || 
        error.message.includes('Database query timeout') ||
        error.name === 'MongoServerError' ||
        error.message.includes('ENOTFOUND')) {
      return res.status(503).json({ 
        message: 'Database connection unavailable. Please try again in a moment.',
        error: 'Database connection error'
      });
    }
    
    // Handle other errors
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

