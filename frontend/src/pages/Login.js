import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiCrop, FiMail, FiLock } from 'react-icons/fi';
import { motion } from 'framer-motion';
import '../App.css';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState({});
  const { login } = useAuth();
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
    
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) {
      return;
    }

    const result = await login(formData.email, formData.password);
    if (result.success) {
      navigate('/dashboard');
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: 0.5, staggerChildren: 0.1 }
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
        style={{ maxWidth: '450px', width: '100%' }}
        variants={itemVariants}
        whileHover={{ scale: 1.02 }}
        transition={{ type: "spring", stiffness: 300 }}
      >
        <motion.div 
          style={{ textAlign: 'center', marginBottom: '40px' }}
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
            Smart Farming Solutions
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
          Welcome Back
        </motion.h2>
        
        <form onSubmit={handleSubmit}>
          <motion.div 
            className="form-group"
            variants={itemVariants}
          >
            <label htmlFor="email">
              <FiMail size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Email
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
            <label htmlFor="password">
              <FiLock size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Enter your password"
            />
            {errors.password && <div className="error">{errors.password}</div>}
          </motion.div>

          <motion.button 
            type="submit" 
            className="btn btn-primary btn-block"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Login
          </motion.button>
        </form>

        <motion.p 
          style={{ textAlign: 'center', marginTop: '20px', color: '#666' }}
          variants={itemVariants}
        >
          Don't have an account?{' '}
          <Link to="/signup" className="link">
            Sign up
          </Link>
        </motion.p>
      </motion.div>
    </motion.div>
  );
};

export default Login;
