const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');

// @route   GET /api/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ user });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, async (req, res) => {
  try {
    const { firstName, lastName, phone, location, farmDetails } = req.body;
    
    const user = await User.findById(req.user._id);
    
    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (phone !== undefined) {
      // Allow setting phone to "Not given" or empty string
      user.phone = phone && phone.trim() ? phone.trim() : 'Not given';
    }
    if (location) {
      // Preserve existing coordinates before updating location
      let existingCoordinates = null;
      if (user.location && user.location.coordinates) {
        const coords = user.location.coordinates;
        if (coords && typeof coords === 'object' && 
            (coords.latitude !== undefined || coords.longitude !== undefined)) {
          existingCoordinates = {
            latitude: coords.latitude,
            longitude: coords.longitude
          };
        }
      }
      
      // Build location object without coordinates first
      const locationUpdate = {};
      
      // Update country
      if (location.country !== undefined) {
        if (location.country && location.country.trim()) {
          locationUpdate.country = location.country.trim();
        }
        // If empty string, don't include it (will be removed)
      } else if (user.location && user.location.country) {
        locationUpdate.country = user.location.country;
      }
      
      // Update state
      if (location.state !== undefined) {
        if (location.state && location.state.trim()) {
          locationUpdate.state = location.state.trim();
        }
        // If empty string, don't include it (will be removed)
      } else if (user.location && user.location.state) {
        locationUpdate.state = user.location.state;
      }
      
      // Update city
      if (location.city !== undefined) {
        if (location.city && location.city.trim()) {
          locationUpdate.city = location.city.trim();
        }
        // If empty string, don't include it (will be removed)
      } else if (user.location && user.location.city) {
        locationUpdate.city = user.location.city;
      }
      
      // Only add coordinates if they exist and are valid
      if (existingCoordinates) {
        locationUpdate.coordinates = existingCoordinates;
      }
      
      // Set the entire location object at once
      // This ensures coordinates is never undefined
      user.location = locationUpdate;
      user.markModified('location');
    }
    if (farmDetails) {
      // Build farmDetails object only with defined values
      const updatedFarmDetails = { ...user.farmDetails };
      
      if (farmDetails.farmSize !== undefined && farmDetails.farmSize !== null && farmDetails.farmSize !== '') {
        updatedFarmDetails.farmSize = parseFloat(farmDetails.farmSize);
      } else if (farmDetails.farmSize === '' || farmDetails.farmSize === null) {
        updatedFarmDetails.farmSize = undefined;
      }
      
      if (farmDetails.farmType !== undefined && farmDetails.farmType !== null) {
        updatedFarmDetails.farmType = farmDetails.farmType;
      }
      
      if (farmDetails.soilType !== undefined && farmDetails.soilType !== null) {
        updatedFarmDetails.soilType = farmDetails.soilType.trim() || undefined;
      } else if (farmDetails.soilType === '') {
        updatedFarmDetails.soilType = undefined;
      }
      
      if (farmDetails.irrigationType !== undefined && farmDetails.irrigationType !== null) {
        updatedFarmDetails.irrigationType = farmDetails.irrigationType;
      }
      
      // Set defaults if not provided
      if (!updatedFarmDetails.farmType) {
        updatedFarmDetails.farmType = 'medium';
      }
      if (!updatedFarmDetails.irrigationType) {
        updatedFarmDetails.irrigationType = 'mixed';
      }
      
      // Clean up: remove undefined values
      Object.keys(updatedFarmDetails).forEach(key => {
        if (updatedFarmDetails[key] === undefined) {
          delete updatedFarmDetails[key];
        }
      });
      
      user.farmDetails = updatedFarmDetails;
    }
    
    await user.save();
    
    res.json({ message: 'Profile updated successfully', user });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;





