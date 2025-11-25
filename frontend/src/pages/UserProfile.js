import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  FiUser, 
  FiMail, 
  FiPhone, 
  FiMapPin, 
  FiHome,
  FiDroplet,
  FiLayers,
  FiEdit2,
  FiSave,
  FiX
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import '../App.css';

const UserProfile = () => {
  const { user, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone && user.phone !== 'Not given' ? user.phone : '',
    location: {
      country: user?.location?.country || '',
      state: user?.location?.state || '',
      city: user?.location?.city || ''
    },
    farmDetails: {
      farmSize: user?.farmDetails?.farmSize || '',
      farmType: user?.farmDetails?.farmType || 'medium',
      soilType: user?.farmDetails?.soilType || '',
      irrigationType: user?.farmDetails?.irrigationType || 'mixed'
    }
  });

  React.useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone && user.phone !== 'Not given' ? user.phone : '',
        location: {
          country: user.location?.country || '',
          state: user.location?.state || '',
          city: user.location?.city || ''
        },
        farmDetails: {
          farmSize: user.farmDetails?.farmSize || '',
          farmType: user.farmDetails?.farmType || 'medium',
          soilType: user.farmDetails?.soilType || '',
          irrigationType: user.farmDetails?.irrigationType || 'mixed'
        }
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name.startsWith('location.')) {
      const field = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        location: {
          ...prev.location,
          [field]: value
        }
      }));
    } else if (name.startsWith('farmDetails.')) {
      const field = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        farmDetails: {
          ...prev.farmDetails,
          [field]: field === 'farmSize' && value ? parseFloat(value) : value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Build profile data object, only including fields that have values
    const profileData = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      phone: formData.phone && formData.phone.trim() ? formData.phone.trim() : 'Not given'
    };
    
    // Only include location if at least one field has a value
    const locationFields = {
      country: formData.location.country?.trim() || '',
      state: formData.location.state?.trim() || '',
      city: formData.location.city?.trim() || ''
    };
    
    if (locationFields.country || locationFields.state || locationFields.city) {
      profileData.location = {};
      if (locationFields.country) profileData.location.country = locationFields.country;
      if (locationFields.state) profileData.location.state = locationFields.state;
      if (locationFields.city) profileData.location.city = locationFields.city;
    } else {
      // Send empty strings to clear location
      profileData.location = {
        country: '',
        state: '',
        city: ''
      };
    }
    
    // Build farmDetails
    profileData.farmDetails = {
      farmType: formData.farmDetails.farmType || 'medium',
      irrigationType: formData.farmDetails.irrigationType || 'mixed'
    };
    
    if (formData.farmDetails.farmSize && formData.farmDetails.farmSize.toString().trim()) {
      profileData.farmDetails.farmSize = parseFloat(formData.farmDetails.farmSize);
    }
    
    if (formData.farmDetails.soilType && formData.farmDetails.soilType.trim()) {
      profileData.farmDetails.soilType = formData.farmDetails.soilType.trim();
    }

    const result = await updateProfile(profileData);
    if (result.success) {
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      phone: user?.phone && user.phone !== 'Not given' ? user.phone : '',
      location: {
        country: user?.location?.country || '',
        state: user?.location?.state || '',
        city: user?.location?.city || ''
      },
      farmDetails: {
        farmSize: user?.farmDetails?.farmSize || '',
        farmType: user?.farmDetails?.farmType || 'medium',
        soilType: user?.farmDetails?.soilType || '',
        irrigationType: user?.farmDetails?.irrigationType || 'mixed'
      }
    });
    setIsEditing(false);
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">User Profile</h1>
        <p className="page-subtitle">Manage your account information and farm details</p>
      </div>

      <div 
        className="card" 
        style={{ marginBottom: '30px' }}
      >
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="card-header-icon">
              <FiUser size={24} />
            </div>
            <h3 className="card-title">Personal Information</h3>
          </div>
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="btn"
              style={{ 
                padding: '8px 16px', 
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'var(--green-gradient)',
                color: 'white',
                border: 'none'
              }}
            >
              <FiEdit2 size={16} />
              Edit
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={handleSubmit}
                className="btn"
                style={{ 
                  padding: '8px 16px', 
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'var(--green-gradient)',
                  color: 'white',
                  border: 'none'
                }}
              >
                <FiSave size={16} />
                Save
              </button>
              <button
                onClick={handleCancel}
                className="btn"
                style={{ 
                  padding: '8px 16px', 
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'var(--gray-200)',
                  color: 'var(--gray-700)',
                  border: 'none'
                }}
              >
                <FiX size={16} />
                Cancel
              </button>
            </div>
          )}
        </div>
        
        {isEditing ? (
          <form onSubmit={handleSubmit}>
            <div className="form-row">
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
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="lastName">Last Name *</label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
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
                  placeholder="Leave empty for 'Not given'"
                />
              </div>
              <div className="form-group">
                <label htmlFor="email">
                  <FiMail size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  value={user?.email || ''}
                  disabled
                  style={{ background: 'var(--gray-100)', cursor: 'not-allowed' }}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Role</label>
                <input
                  type="text"
                  value={user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Farmer'}
                  disabled
                  style={{ background: 'var(--gray-100)', cursor: 'not-allowed' }}
                />
              </div>
              <div className="form-group">
                <label>Username</label>
                <input
                  type="text"
                  value={user?.username || ''}
                  disabled
                  style={{ background: 'var(--gray-100)', cursor: 'not-allowed' }}
                />
              </div>
            </div>
          </form>
        ) : (
          <div className="info-grid">
            <div className="info-card">
              <div className="info-label">
                <FiUser size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                Username
              </div>
              <div className="info-value">{user?.username}</div>
            </div>
            <div className="info-card">
              <div className="info-label">
                <FiMail size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                Email
              </div>
              <div className="info-value">{user?.email}</div>
            </div>
            <div className="info-card">
              <div className="info-label">Role</div>
              <div className="info-value" style={{ textTransform: 'capitalize' }}>
                {user?.role || 'Farmer'}
              </div>
            </div>
            <div className="info-card">
              <div className="info-label">
                <FiPhone size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                Phone
              </div>
              <div className="info-value">{user?.phone || 'Not given'}</div>
            </div>
          </div>
        )}

        {isEditing ? (
          <>
            <div className="info-section" style={{ marginTop: '20px' }}>
              <div className="info-label">
                <FiMapPin size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Location
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="location.city">City</label>
                  <input
                    type="text"
                    id="location.city"
                    name="location.city"
                    value={formData.location.city}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="location.state">State</label>
                  <input
                    type="text"
                    id="location.state"
                    name="location.state"
                    value={formData.location.state}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="location.country">Country</label>
                  <input
                    type="text"
                    id="location.country"
                    name="location.country"
                    value={formData.location.country}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <div className="info-section" style={{ marginTop: '20px' }}>
              <div className="info-label">
                <FiHome size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Farm Details
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="farmDetails.farmSize">Farm Size (acres/hectares)</label>
                  <input
                    type="number"
                    id="farmDetails.farmSize"
                    name="farmDetails.farmSize"
                    value={formData.farmDetails.farmSize}
                    onChange={handleChange}
                    step="0.01"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="farmDetails.farmType">Farm Type</label>
                  <select
                    id="farmDetails.farmType"
                    name="farmDetails.farmType"
                    value={formData.farmDetails.farmType}
                    onChange={handleChange}
                  >
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
                    <option value="commercial">Commercial</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="farmDetails.soilType">
                    <FiLayers size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                    Soil Type
                  </label>
                  <input
                    type="text"
                    id="farmDetails.soilType"
                    name="farmDetails.soilType"
                    value={formData.farmDetails.soilType}
                    onChange={handleChange}
                    placeholder="e.g., Loamy, Clay, Sandy"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="farmDetails.irrigationType">
                    <FiDroplet size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                    Irrigation Type
                  </label>
                  <select
                    id="farmDetails.irrigationType"
                    name="farmDetails.irrigationType"
                    value={formData.farmDetails.irrigationType}
                    onChange={handleChange}
                  >
                    <option value="rainfed">Rainfed</option>
                    <option value="irrigated">Irrigated</option>
                    <option value="mixed">Mixed</option>
                  </select>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {user?.location && (user.location.country || user.location.state || user.location.city) && (
              <div className="info-section">
                <div className="info-label">
                  <FiMapPin size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                  Location
                </div>
                <div className="info-value">
                  {[user.location.city, user.location.state, user.location.country]
                    .filter(Boolean)
                    .join(', ') || 'Not specified'}
                </div>
              </div>
            )}

            {user?.farmDetails && (
              <div className="info-section" style={{ marginTop: '20px' }}>
                <div className="info-label">
                  <FiHome size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                  Farm Details
                </div>
                <div className="farm-details-grid">
                  {user.farmDetails.farmSize && (
                    <div className="farm-detail-item">
                      <div className="farm-detail-label">Farm Size</div>
                      <div className="farm-detail-value">
                        {user.farmDetails.farmSize} acres/hectares
                      </div>
                    </div>
                  )}
                  <div className="farm-detail-item">
                    <div className="farm-detail-label">Farm Type</div>
                    <div className="farm-detail-value" style={{ textTransform: 'capitalize' }}>
                      {user.farmDetails.farmType}
                    </div>
                  </div>
                  {user.farmDetails.soilType && (
                    <div className="farm-detail-item">
                      <div className="farm-detail-label">
                        <FiLayers size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                        Soil Type
                      </div>
                      <div className="farm-detail-value">{user.farmDetails.soilType}</div>
                    </div>
                  )}
                  <div className="farm-detail-item">
                    <div className="farm-detail-label">
                      <FiDroplet size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                      Irrigation
                    </div>
                    <div className="farm-detail-value" style={{ textTransform: 'capitalize' }}>
                      {user.farmDetails.irrigationType}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default UserProfile;
