import React from 'react';
import { useAuth } from '../context/AuthContext';
import '../App.css';

const Dashboard = () => {
  const { user, logout } = useAuth();

  return (
    <div>
      <nav style={{
        background: 'white',
        padding: '20px 30px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h1 style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          margin: 0
        }}>
          AgroCropAI
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <span style={{ color: '#333' }}>Welcome, {user?.firstName} {user?.lastName}</span>
          <button onClick={logout} className="btn btn-secondary">
            Logout
          </button>
        </div>
      </nav>

      <div className="container">
        <div className="card" style={{ marginTop: '30px' }}>
          <h2 style={{ marginBottom: '20px', color: '#333' }}>Dashboard</h2>
          
          <div style={{ marginBottom: '30px' }}>
            <h3 style={{ color: '#667eea', marginBottom: '15px' }}>User Profile</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <div>
                <strong>Username:</strong> {user?.username}
              </div>
              <div>
                <strong>Email:</strong> {user?.email}
              </div>
              <div>
                <strong>Role:</strong> {user?.role}
              </div>
              {user?.phone && (
                <div>
                  <strong>Phone:</strong> {user.phone}
                </div>
              )}
            </div>

            {user?.location && (user.location.country || user.location.state || user.location.city) && (
              <div style={{ marginTop: '15px' }}>
                <strong>Location:</strong>{' '}
                {[user.location.city, user.location.state, user.location.country]
                  .filter(Boolean)
                  .join(', ') || 'Not specified'}
              </div>
            )}

            {user?.farmDetails && (
              <div style={{ marginTop: '15px' }}>
                <h4 style={{ marginBottom: '10px', color: '#555' }}>Farm Details:</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  {user.farmDetails.farmSize && (
                    <div><strong>Farm Size:</strong> {user.farmDetails.farmSize} acres/hectares</div>
                  )}
                  <div><strong>Farm Type:</strong> {user.farmDetails.farmType}</div>
                  {user.farmDetails.soilType && (
                    <div><strong>Soil Type:</strong> {user.farmDetails.soilType}</div>
                  )}
                  <div><strong>Irrigation:</strong> {user.farmDetails.irrigationType}</div>
                </div>
              </div>
            )}
          </div>

          <div style={{ 
            borderTop: '2px solid #eee', 
            paddingTop: '30px',
            marginTop: '30px'
          }}>
            <h3 style={{ color: '#667eea', marginBottom: '15px' }}>Features Coming Soon</h3>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
              gap: '20px' 
            }}>
              <div style={{
                padding: '20px',
                background: '#f8f9fa',
                borderRadius: '8px',
                border: '2px dashed #ddd'
              }}>
                <h4 style={{ color: '#333', marginBottom: '10px' }}>🌾 Crop Recommendation</h4>
                <p style={{ color: '#666', fontSize: '14px' }}>
                  Get AI-powered crop recommendations based on your location and farm details
                </p>
              </div>
              
              <div style={{
                padding: '20px',
                background: '#f8f9fa',
                borderRadius: '8px',
                border: '2px dashed #ddd'
              }}>
                <h4 style={{ color: '#333', marginBottom: '10px' }}>📊 Yield Prediction</h4>
                <p style={{ color: '#666', fontSize: '14px' }}>
                  Predict crop yields using advanced LLM models and historical data
                </p>
              </div>
              
              <div style={{
                padding: '20px',
                background: '#f8f9fa',
                borderRadius: '8px',
                border: '2px dashed #ddd'
              }}>
                <h4 style={{ color: '#333', marginBottom: '10px' }}>📈 Analytics</h4>
                <p style={{ color: '#666', fontSize: '14px' }}>
                  Track your farming performance and get insights
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;





