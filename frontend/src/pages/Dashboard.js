import React from 'react';
import { useAuth } from '../context/AuthContext';
import '../App.css';

const Dashboard = () => {
  const { user, logout } = useAuth();

  return (
    <div style={{ minHeight: '100vh', background: '#f5f7fa' }}>
      <nav style={{
        background: 'white',
        padding: '20px 30px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backdropFilter: 'blur(10px)',
        background: 'rgba(255, 255, 255, 0.95)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={{
            width: '45px',
            height: '45px',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
            boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
          }}>
            🌾
          </div>
          <h1 style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: 0,
            fontSize: '24px',
            fontWeight: 'bold'
          }}>
            AgroCropAI
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: '4px'
          }}>
            <span style={{ color: '#333', fontWeight: '600', fontSize: '15px' }}>
              {user?.firstName} {user?.lastName}
            </span>
            <span style={{ color: '#666', fontSize: '13px' }}>
              {user?.email}
            </span>
          </div>
          <button onClick={logout} className="btn btn-secondary" style={{ padding: '10px 20px', fontSize: '14px' }}>
            Logout
          </button>
        </div>
      </nav>

      <div className="container">
        <div style={{ marginTop: '40px', marginBottom: '30px' }}>
          <h2 style={{ 
            color: '#333', 
            fontSize: '32px',
            fontWeight: '700',
            marginBottom: '10px'
          }}>
            Dashboard
          </h2>
          <p style={{ color: '#666', fontSize: '16px' }}>
            Welcome back! Here's your farming overview.
          </p>
        </div>

        <div className="card" style={{ marginBottom: '30px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '25px',
            paddingBottom: '20px',
            borderBottom: '2px solid #f0f0f0'
          }}>
            <div style={{
              width: '50px',
              height: '50px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px'
            }}>
              👤
            </div>
            <h3 style={{ color: '#667eea', margin: 0, fontSize: '22px', fontWeight: '600' }}>
              User Profile
            </h3>
          </div>
          
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
            gap: '20px',
            marginBottom: '25px'
          }}>
            <div style={{
              padding: '20px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
              borderRadius: '12px',
              border: '1px solid rgba(102, 126, 234, 0.1)'
            }}>
              <div style={{ color: '#666', fontSize: '13px', marginBottom: '6px', fontWeight: '500' }}>
                Username
              </div>
              <div style={{ color: '#333', fontSize: '18px', fontWeight: '600' }}>
                {user?.username}
              </div>
            </div>
            <div style={{
              padding: '20px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
              borderRadius: '12px',
              border: '1px solid rgba(102, 126, 234, 0.1)'
            }}>
              <div style={{ color: '#666', fontSize: '13px', marginBottom: '6px', fontWeight: '500' }}>
                Email
              </div>
              <div style={{ color: '#333', fontSize: '18px', fontWeight: '600' }}>
                {user?.email}
              </div>
            </div>
            <div style={{
              padding: '20px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
              borderRadius: '12px',
              border: '1px solid rgba(102, 126, 234, 0.1)'
            }}>
              <div style={{ color: '#666', fontSize: '13px', marginBottom: '6px', fontWeight: '500' }}>
                Role
              </div>
              <div style={{ color: '#333', fontSize: '18px', fontWeight: '600', textTransform: 'capitalize' }}>
                {user?.role || 'Farmer'}
              </div>
            </div>
            {user?.phone && (
              <div style={{
                padding: '20px',
                background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
                borderRadius: '12px',
                border: '1px solid rgba(102, 126, 234, 0.1)'
              }}>
                <div style={{ color: '#666', fontSize: '13px', marginBottom: '6px', fontWeight: '500' }}>
                  Phone
                </div>
                <div style={{ color: '#333', fontSize: '18px', fontWeight: '600' }}>
                  {user.phone}
                </div>
              </div>
            )}
          </div>

            {user?.location && (user.location.country || user.location.state || user.location.city) && (
              <div style={{
                marginTop: '20px',
                padding: '20px',
                background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
                borderRadius: '12px',
                border: '1px solid rgba(102, 126, 234, 0.1)'
              }}>
                <div style={{ color: '#666', fontSize: '13px', marginBottom: '8px', fontWeight: '500' }}>
                  📍 Location
                </div>
                <div style={{ color: '#333', fontSize: '16px', fontWeight: '600' }}>
                  {[user.location.city, user.location.state, user.location.country]
                    .filter(Boolean)
                    .join(', ') || 'Not specified'}
                </div>
              </div>
            )}

            {user?.farmDetails && (
              <div style={{
                marginTop: '20px',
                padding: '20px',
                background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
                borderRadius: '12px',
                border: '1px solid rgba(102, 126, 234, 0.1)'
              }}>
                <div style={{ color: '#666', fontSize: '13px', marginBottom: '15px', fontWeight: '500' }}>
                  🚜 Farm Details
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                  {user.farmDetails.farmSize && (
                    <div>
                      <div style={{ color: '#666', fontSize: '12px', marginBottom: '4px' }}>Farm Size</div>
                      <div style={{ color: '#333', fontSize: '16px', fontWeight: '600' }}>
                        {user.farmDetails.farmSize} acres/hectares
                      </div>
                    </div>
                  )}
                  <div>
                    <div style={{ color: '#666', fontSize: '12px', marginBottom: '4px' }}>Farm Type</div>
                    <div style={{ color: '#333', fontSize: '16px', fontWeight: '600', textTransform: 'capitalize' }}>
                      {user.farmDetails.farmType}
                    </div>
                  </div>
                  {user.farmDetails.soilType && (
                    <div>
                      <div style={{ color: '#666', fontSize: '12px', marginBottom: '4px' }}>Soil Type</div>
                      <div style={{ color: '#333', fontSize: '16px', fontWeight: '600' }}>
                        {user.farmDetails.soilType}
                      </div>
                    </div>
                  )}
                  <div>
                    <div style={{ color: '#666', fontSize: '12px', marginBottom: '4px' }}>Irrigation</div>
                    <div style={{ color: '#333', fontSize: '16px', fontWeight: '600', textTransform: 'capitalize' }}>
                      {user.farmDetails.irrigationType}
                    </div>
                  </div>
                </div>
              </div>
            )}
        </div>

        <div className="card">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '25px',
            paddingBottom: '20px',
            borderBottom: '2px solid #f0f0f0'
          }}>
            <div style={{
              width: '50px',
              height: '50px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px'
            }}>
              🚀
            </div>
            <h3 style={{ color: '#667eea', margin: 0, fontSize: '22px', fontWeight: '600' }}>
              Features Coming Soon
            </h3>
          </div>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', 
            gap: '25px' 
          }}>
            <div style={{
              padding: '30px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
              borderRadius: '16px',
              border: '2px dashed rgba(102, 126, 234, 0.3)',
              transition: 'all 0.3s ease',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 10px 30px rgba(102, 126, 234, 0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
            >
              <div style={{
                fontSize: '40px',
                marginBottom: '15px'
              }}>🌾</div>
              <h4 style={{ color: '#333', marginBottom: '12px', fontSize: '18px', fontWeight: '600' }}>
                Crop Recommendation
              </h4>
              <p style={{ color: '#666', fontSize: '14px', lineHeight: '1.6' }}>
                Get AI-powered crop recommendations based on your location and farm details
              </p>
            </div>
            
            <div style={{
              padding: '30px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
              borderRadius: '16px',
              border: '2px dashed rgba(102, 126, 234, 0.3)',
              transition: 'all 0.3s ease',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 10px 30px rgba(102, 126, 234, 0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
            >
              <div style={{
                fontSize: '40px',
                marginBottom: '15px'
              }}>📊</div>
              <h4 style={{ color: '#333', marginBottom: '12px', fontSize: '18px', fontWeight: '600' }}>
                Yield Prediction
              </h4>
              <p style={{ color: '#666', fontSize: '14px', lineHeight: '1.6' }}>
                Predict crop yields using advanced LLM models and historical data
              </p>
            </div>
        
            <div style={{
              padding: '30px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
              borderRadius: '16px',
              border: '2px dashed rgba(102, 126, 234, 0.3)',
              transition: 'all 0.3s ease',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 10px 30px rgba(102, 126, 234, 0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
            >
              <div style={{
                fontSize: '40px',
                marginBottom: '15px'
              }}>📈</div>
              <h4 style={{ color: '#333', marginBottom: '12px', fontSize: '18px', fontWeight: '600' }}>
                Analytics
              </h4>
              <p style={{ color: '#666', fontSize: '14px', lineHeight: '1.6' }}>
                Track your farming performance and get insights
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;





