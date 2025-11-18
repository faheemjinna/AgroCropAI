import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FiUser, 
  FiBarChart2, 
  FiTrendingUp, 
  FiActivity,
  FiLogOut,
  FiCrop
} from 'react-icons/fi';
import { motion } from 'framer-motion';
import '../App.css';

const Sidebar = () => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const menuItems = [
    { path: '/dashboard', label: 'User Profile', icon: FiUser },
    { path: '/crop-recommendation', label: 'Crop Recommendation', icon: FiCrop },
    { path: '/yield-prediction', label: 'Yield Prediction', icon: FiBarChart2 },
    { path: '/yield-analytics', label: 'Yield Analytics', icon: FiTrendingUp },
    { path: '/predictive-analytics', label: 'Predictive Analytics', icon: FiActivity },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarVariants = {
    hidden: { x: -260 },
    visible: { 
      x: 0,
      transition: { duration: 0.3, ease: "easeOut" }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: (i) => ({
      opacity: 1,
      x: 0,
      transition: { delay: i * 0.1, duration: 0.3 }
    })
  };

  return (
    <motion.div 
      className="sidebar"
      initial="hidden"
      animate="visible"
      variants={sidebarVariants}
    >
      <div className="sidebar-header">
        <motion.div 
          className="sidebar-logo"
          whileHover={{ scale: 1.05 }}
          transition={{ type: "spring", stiffness: 400 }}
        >
          <div className="logo-icon">
            <FiCrop size={24} />
          </div>
          <span className="logo-text">AgroCropAI</span>
        </motion.div>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item, index) => {
          const isActive = location.pathname === item.path;
          const IconComponent = item.icon;
          return (
            <motion.div
              key={item.path}
              custom={index}
              initial="hidden"
              animate="visible"
              variants={itemVariants}
            >
              <Link
                to={item.path}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
              >
                <motion.span 
                  className="nav-icon"
                  whileHover={{ scale: 1.2, rotate: 5 }}
                  transition={{ type: "spring", stiffness: 400 }}
                >
                  <IconComponent size={20} />
                </motion.span>
                <span className="nav-label">{item.label}</span>
              </Link>
            </motion.div>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <motion.div 
            className="user-avatar"
            whileHover={{ scale: 1.1, rotate: 360 }}
            transition={{ duration: 0.5 }}
          >
            {user?.firstName?.[0]?.toUpperCase() || 'U'}
          </motion.div>
          <div className="user-info">
            <div className="user-name">{user?.firstName} {user?.lastName}</div>
            <div className="user-role">{user?.role || 'Farmer'}</div>
          </div>
        </div>
        <motion.button 
          onClick={handleLogout} 
          className="sidebar-logout"
          whileHover={{ scale: 1.02, x: 2 }}
          whileTap={{ scale: 0.98 }}
        >
          <FiLogOut size={16} className="logout-icon" />
          <span>Logout</span>
        </motion.button>
      </div>
    </motion.div>
  );
};

export default Sidebar;
