import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  FiUser, 
  FiMail, 
  FiPhone, 
  FiMapPin, 
  FiHome,
  FiDroplet,
  FiLayers
} from 'react-icons/fi';
import { motion } from 'framer-motion';
import '../App.css';

const UserProfile = () => {
  const { user } = useAuth();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.5 }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.9 },
    visible: { 
      opacity: 1, 
      scale: 1,
      transition: { duration: 0.4 }
    },
    hover: {
      scale: 1.02,
      transition: { duration: 0.2 }
    }
  };

  return (
    <motion.div 
      className="page-content"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div className="page-header" variants={itemVariants}>
        <h1 className="page-title">User Profile</h1>
        <p className="page-subtitle">Manage your account information and farm details</p>
      </motion.div>

      <motion.div 
        className="card" 
        style={{ marginBottom: '30px' }}
        variants={cardVariants}
        whileHover="hover"
      >
        <div className="card-header">
          <div className="card-header-icon">
            <FiUser size={24} />
          </div>
          <h3 className="card-title">Personal Information</h3>
        </div>
        
        <div className="info-grid">
          <motion.div 
            className="info-card"
            variants={itemVariants}
            whileHover={{ scale: 1.05, y: -5 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="info-label">
              <FiUser size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
              Username
            </div>
            <div className="info-value">{user?.username}</div>
          </motion.div>
          <motion.div 
            className="info-card"
            variants={itemVariants}
            whileHover={{ scale: 1.05, y: -5 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="info-label">
              <FiMail size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
              Email
            </div>
            <div className="info-value">{user?.email}</div>
          </motion.div>
          <motion.div 
            className="info-card"
            variants={itemVariants}
            whileHover={{ scale: 1.05, y: -5 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="info-label">Role</div>
            <div className="info-value" style={{ textTransform: 'capitalize' }}>
              {user?.role || 'Farmer'}
            </div>
          </motion.div>
          {user?.phone && (
            <motion.div 
              className="info-card"
              variants={itemVariants}
              whileHover={{ scale: 1.05, y: -5 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <div className="info-label">
                <FiPhone size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                Phone
              </div>
              <div className="info-value">{user.phone}</div>
            </motion.div>
          )}
        </div>

        {user?.location && (user.location.country || user.location.state || user.location.city) && (
          <motion.div 
            className="info-section"
            variants={itemVariants}
            whileHover={{ scale: 1.02 }}
          >
            <div className="info-label">
              <FiMapPin size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Location
            </div>
            <div className="info-value">
              {[user.location.city, user.location.state, user.location.country]
                .filter(Boolean)
                .join(', ') || 'Not specified'}
            </div>
          </motion.div>
        )}

        {user?.farmDetails && (
          <motion.div 
            className="info-section" 
            style={{ marginTop: '20px' }}
            variants={itemVariants}
            whileHover={{ scale: 1.02 }}
          >
            <div className="info-label">
              <FiHome size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Farm Details
            </div>
            <div className="farm-details-grid">
              {user.farmDetails.farmSize && (
                <motion.div 
                  className="farm-detail-item"
                  whileHover={{ scale: 1.05, x: 5 }}
                >
                  <div className="farm-detail-label">Farm Size</div>
                  <div className="farm-detail-value">
                    {user.farmDetails.farmSize} acres/hectares
                  </div>
                </motion.div>
              )}
              <motion.div 
                className="farm-detail-item"
                whileHover={{ scale: 1.05, x: 5 }}
              >
                <div className="farm-detail-label">Farm Type</div>
                <div className="farm-detail-value" style={{ textTransform: 'capitalize' }}>
                  {user.farmDetails.farmType}
                </div>
              </motion.div>
              {user.farmDetails.soilType && (
                <motion.div 
                  className="farm-detail-item"
                  whileHover={{ scale: 1.05, x: 5 }}
                >
                  <div className="farm-detail-label">
                    <FiLayers size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                    Soil Type
                  </div>
                  <div className="farm-detail-value">{user.farmDetails.soilType}</div>
                </motion.div>
              )}
              <motion.div 
                className="farm-detail-item"
                whileHover={{ scale: 1.05, x: 5 }}
              >
                <div className="farm-detail-label">
                  <FiDroplet size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                  Irrigation
                </div>
                <div className="farm-detail-value" style={{ textTransform: 'capitalize' }}>
                  {user.farmDetails.irrigationType}
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default UserProfile;
