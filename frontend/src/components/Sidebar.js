import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { 
  FiUser, 
  FiBarChart2, 
  FiTrendingUp, 
  FiActivity,
  FiLogOut,
  FiCrop,
  FiLayers,
  FiSun,
  FiMoon
} from 'react-icons/fi';
import '../App.css';

const Sidebar = ({ isOpen = false, onClose = () => {} }) => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const menuItems = [
    { path: '/dashboard', label: 'User Profile', icon: FiUser },
    { path: '/soil-metrics', label: 'Soil Metrics', icon: FiLayers },
    { path: '/crop-recommendation', label: 'Crop Recommendation', icon: FiCrop },
    { path: '/yield-prediction', label: 'Yield Prediction', icon: FiBarChart2 },
    { path: '/yield-analytics', label: 'Yield Analytics', icon: FiTrendingUp },
    { path: '/predictive-analytics', label: 'Predictive Analytics', icon: FiActivity },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleLinkClick = () => {
    // Close sidebar on mobile when a link is clicked
    if (window.innerWidth <= 768 && onClose) {
      onClose();
    }
  };

  return (
    <div className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="logo-icon">
            <img src="/img_logo_min.png" alt="AgroCropAI Logo" style={{ width: '24px', height: '24px', objectFit: 'contain' }} />
          </div>
          <span className="logo-text">AgroCropAI</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          const IconComponent = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
              onClick={handleLinkClick}
            >
              <span className="nav-icon">
                <IconComponent size={20} />
              </span>
                <span className="nav-label">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="user-avatar">
            {user?.firstName?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="user-info">
            <div className="user-name">{user?.firstName} {user?.lastName}</div>
            <div className="user-role">{user?.role || 'Farmer'}</div>
          </div>
        </div>
        <button 
          onClick={toggleTheme} 
          className="theme-toggle-button"
          aria-label="Toggle dark mode"
        >
          {isDarkMode ? <FiSun size={18} /> : <FiMoon size={18} />}
          <span>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
        <button 
          onClick={handleLogout} 
          className="sidebar-logout"
        >
          <FiLogOut size={16} className="logout-icon" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
