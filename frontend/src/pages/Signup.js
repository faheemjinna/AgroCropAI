import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FiCrop, 
  FiUser, 
  FiMail, 
  FiPhone, 
  FiLock,
  FiMapPin,
  FiHome,
  FiLayers,
  FiDroplet
} from 'react-icons/fi';
import { motion } from 'framer-motion';
import '../App.css';

const Signup = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    phone: '',
    country: '',
    state: '',
    city: '',
    farmSize: '',
    farmType: 'medium',
    soilType: '',
    irrigationType: 'mixed'
  });
  const [errors, setErrors] = useState({});
  const { signup } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    // Clear error when user starts typing
    if (errors[e.target.name]) {
      setErrors({
        ...errors,
        [e.target.name]: ''
      });
    }
  };

  const validate = () => {
    const newErrors = {};
    
    if (!formData.username) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    }
    
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    if (!formData.firstName) {
      newErrors.firstName = 'First name is required';
    }
    
    if (!formData.lastName) {
      newErrors.lastName = 'Last name is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) {
      return;
    }

    const userData = {
      username: formData.username,
      email: formData.email,
      password: formData.password,
      firstName: formData.firstName,
      lastName: formData.lastName,
      phone: formData.phone || undefined,
      location: {
        country: formData.country || undefined,
        state: formData.state || undefined,
        city: formData.city || undefined
      },
      farmDetails: {
        farmSize: formData.farmSize ? parseFloat(formData.farmSize) : undefined,
        farmType: formData.farmType,
        soilType: formData.soilType || undefined,
        irrigationType: formData.irrigationType
      }
    };

    const result = await signup(userData);
    if (result.success) {
      navigate('/dashboard');
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: 0.5, staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <motion.div 
      style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        padding: '20px',
        position: 'relative',
        zIndex: 1
      }}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div 
        className="card" 
        style={{ maxWidth: '700px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}
        variants={itemVariants}
        whileHover={{ scale: 1.01 }}
        transition={{ type: "spring", stiffness: 300 }}
      >
        <motion.div 
          style={{ textAlign: 'center', marginBottom: '35px' }}
          variants={itemVariants}
        >
          <motion.div 
            style={{
              width: '80px',
              height: '80px',
              margin: '0 auto 20px',
              background: 'linear-gradient(135deg, #22c55e 0%, #10b981 100%)',
              borderRadius: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 20px rgba(34, 197, 94, 0.3)'
            }}
            whileHover={{ rotate: 360, scale: 1.1 }}
            transition={{ duration: 0.6 }}
          >
            <FiCrop size={40} color="white" />
          </motion.div>
          <motion.h1 
            style={{ 
              marginBottom: '10px',
              background: 'linear-gradient(135deg, #22c55e 0%, #10b981 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              fontSize: '36px',
              fontWeight: 'bold',
              letterSpacing: '-0.5px'
            }}
            variants={itemVariants}
          >
            AgroCropAI
          </motion.h1>
          <motion.p 
            style={{ color: '#666', fontSize: '14px', marginTop: '5px' }}
            variants={itemVariants}
          >
            Join the Future of Smart Farming
          </motion.p>
        </motion.div>
        <motion.h2 
          style={{ 
            textAlign: 'center', 
            marginBottom: '35px', 
            color: '#333',
            fontSize: '28px',
            fontWeight: '600'
          }}
          variants={itemVariants}
        >
          Create Your Account
        </motion.h2>
        
        <form onSubmit={handleSubmit}>
          <motion.div 
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}
            variants={itemVariants}
          >
            <div className="form-group">
              <label htmlFor="firstName">
                <FiUser size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                First Name *
              </label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                placeholder="First name"
              />
              {errors.firstName && <div className="error">{errors.firstName}</div>}
            </div>

            <div className="form-group">
              <label htmlFor="lastName">Last Name *</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                placeholder="Last name"
              />
              {errors.lastName && <div className="error">{errors.lastName}</div>}
            </div>
          </motion.div>

          <motion.div 
            className="form-group"
            variants={itemVariants}
          >
            <label htmlFor="username">Username *</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="Choose a username"
            />
            {errors.username && <div className="error">{errors.username}</div>}
          </motion.div>

          <motion.div 
            className="form-group"
            variants={itemVariants}
          >
            <label htmlFor="email">
              <FiMail size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
              Email *
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
            />
            {errors.email && <div className="error">{errors.email}</div>}
          </motion.div>

          <motion.div 
            className="form-group"
            variants={itemVariants}
          >
            <label htmlFor="phone">
              <FiPhone size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
              Phone
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Phone number (optional)"
            />
          </motion.div>

          <motion.div 
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}
            variants={itemVariants}
          >
            <div className="form-group">
              <label htmlFor="password">
                <FiLock size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                Password *
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Password (min 6 chars)"
              />
              {errors.password && <div className="error">{errors.password}</div>}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password *</label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm password"
              />
              {errors.confirmPassword && <div className="error">{errors.confirmPassword}</div>}
            </div>
          </motion.div>

          <motion.div 
            style={{
              marginTop: '30px',
              marginBottom: '20px',
              padding: '15px',
              background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.1) 0%, rgba(16, 185, 129, 0.1) 100%)',
              borderRadius: '10px',
              border: '1px solid rgba(34, 197, 94, 0.2)'
            }}
            variants={itemVariants}
            whileHover={{ scale: 1.01 }}
          >
            <h3 style={{ marginBottom: '15px', color: '#22c55e', fontSize: '18px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FiMapPin size={18} />
              Location (Optional)
            </h3>
          
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px' }}>
              <div className="form-group">
                <label htmlFor="country">Country</label>
                <input
                  type="text"
                  id="country"
                  name="country"
                  value={formData.country}
                  onChange={handleChange}
                  placeholder="Country"
                />
              </div>

              <div className="form-group">
                <label htmlFor="state">State</label>
                <input
                  type="text"
                  id="state"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  placeholder="State"
                />
              </div>

              <div className="form-group">
                <label htmlFor="city">City</label>
                <input
                  type="text"
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="City"
                />
              </div>
            </div>
          </motion.div>

          <motion.div 
            style={{
              marginTop: '30px',
              marginBottom: '20px',
              padding: '15px',
              background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.1) 0%, rgba(16, 185, 129, 0.1) 100%)',
              borderRadius: '10px',
              border: '1px solid rgba(34, 197, 94, 0.2)'
            }}
            variants={itemVariants}
            whileHover={{ scale: 1.01 }}
          >
            <h3 style={{ marginBottom: '15px', color: '#22c55e', fontSize: '18px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FiHome size={18} />
              Farm Details (Optional)
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <div className="form-group">
                <label htmlFor="farmSize">Farm Size (acres/hectares)</label>
                <input
                  type="number"
                  id="farmSize"
                  name="farmSize"
                  value={formData.farmSize}
                  onChange={handleChange}
                  placeholder="Farm size"
                  step="0.01"
                />
              </div>

              <div className="form-group">
                <label htmlFor="farmType">Farm Type</label>
                <select
                  id="farmType"
                  name="farmType"
                  value={formData.farmType}
                  onChange={handleChange}
                >
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                  <option value="commercial">Commercial</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginTop: '15px' }}>
              <div className="form-group">
                <label htmlFor="soilType">
                  <FiLayers size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                  Soil Type
                </label>
                <input
                  type="text"
                  id="soilType"
                  name="soilType"
                  value={formData.soilType}
                  onChange={handleChange}
                  placeholder="e.g., Loamy, Clay, Sandy"
                />
              </div>

              <div className="form-group">
                <label htmlFor="irrigationType">
                  <FiDroplet size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                  Irrigation Type
                </label>
                <select
                  id="irrigationType"
                  name="irrigationType"
                  value={formData.irrigationType}
                  onChange={handleChange}
                >
                  <option value="rainfed">Rainfed</option>
                  <option value="irrigated">Irrigated</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>
            </div>
          </motion.div>

          <motion.button 
            type="submit" 
            className="btn btn-primary btn-block" 
            style={{ marginTop: '30px' }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Create Account
          </motion.button>
        </form>

        <motion.p 
          style={{ textAlign: 'center', marginTop: '20px', color: '#666' }}
          variants={itemVariants}
        >
          Already have an account?{' '}
          <Link to="/login" className="link">
            Login
          </Link>
        </motion.p>
      </motion.div>
    </motion.div>
  );
};

export default Signup;
