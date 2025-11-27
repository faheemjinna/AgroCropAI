import React from 'react';
import { useAuth } from '../context/AuthContext';
import '../App.css';

const Dashboard = () => {
  const { user, logout } = useAuth();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <nav style={{
        background: 'var(--bg-secondary)',
        padding: '20px 30px',
        boxShadow: '0 2px 10px var(--shadow)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backdropFilter: 'blur(10px)',
        background: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border-color)',
        transition: 'background-color 0.3s ease, border-color 0.3s ease'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={{
            width: '45px',
            height: '45px',
            background: 'var(--green-gradient)',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
            boxShadow: '0 4px 12px var(--shadow-green)'
          }}>
            🌾
          </div>
          <h1 style={{
            background: 'var(--green-gradient)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            margin: 0,
            fontSize: '24px',
            fontWeight: '700'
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
            <span style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '15px', transition: 'color 0.3s ease' }}>
              {user?.firstName} {user?.lastName}
            </span>
            <span style={{ color: 'var(--text-secondary)', fontSize: '13px', transition: 'color 0.3s ease' }}>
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
            color: 'var(--text-primary)', 
            fontSize: '32px',
            fontWeight: '700',
            marginBottom: '10px',
            transition: 'color 0.3s ease'
          }}>
            Dashboard
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '16px', transition: 'color 0.3s ease' }}>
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
            borderBottom: '2px solid var(--border-color)',
            transition: 'border-color 0.3s ease'
          }}>
            <div style={{
              width: '50px',
              height: '50px',
              background: 'var(--green-gradient)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px'
            }}>
              👤
            </div>
            <h3 style={{ color: 'var(--primary-green)', margin: 0, fontSize: '22px', fontWeight: '600', transition: 'color 0.3s ease' }}>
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
              background: 'var(--green-gradient-light)',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              transition: 'background 0.3s ease, border-color 0.3s ease'
            }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '6px', fontWeight: '500', transition: 'color 0.3s ease' }}>
                Username
              </div>
              <div style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '600', transition: 'color 0.3s ease' }}>
                {user?.username}
              </div>
            </div>
            <div style={{
              padding: '20px',
              background: 'var(--green-gradient-light)',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              transition: 'background 0.3s ease, border-color 0.3s ease'
            }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '6px', fontWeight: '500', transition: 'color 0.3s ease' }}>
                Email
              </div>
              <div style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '600', transition: 'color 0.3s ease' }}>
                {user?.email}
              </div>
            </div>
            <div style={{
              padding: '20px',
              background: 'var(--green-gradient-light)',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              transition: 'background 0.3s ease, border-color 0.3s ease'
            }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '6px', fontWeight: '500', transition: 'color 0.3s ease' }}>
                Role
              </div>
              <div style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '600', textTransform: 'capitalize', transition: 'color 0.3s ease' }}>
                {user?.role || 'Farmer'}
              </div>
            </div>
            {user?.phone && (
              <div style={{
                padding: '20px',
                background: 'var(--green-gradient-light)',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                transition: 'background 0.3s ease, border-color 0.3s ease'
              }}>
                <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '6px', fontWeight: '500', transition: 'color 0.3s ease' }}>
                  Phone
                </div>
                <div style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: '600', transition: 'color 0.3s ease' }}>
                  {user.phone}
                </div>
              </div>
            )}
          </div>

            {user?.location && (user.location.country || user.location.state || user.location.city) && (
              <div style={{
                marginTop: '20px',
                padding: '20px',
                background: 'var(--green-gradient-light)',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                transition: 'background 0.3s ease, border-color 0.3s ease'
              }}>
                <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '8px', fontWeight: '500', transition: 'color 0.3s ease' }}>
                  📍 Location
                </div>
                <div style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '600', transition: 'color 0.3s ease' }}>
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
                background: 'var(--green-gradient-light)',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                transition: 'background 0.3s ease, border-color 0.3s ease'
              }}>
                <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '15px', fontWeight: '500', transition: 'color 0.3s ease' }}>
                  🚜 Farm Details
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                  {user.farmDetails.farmSize && (
                    <div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '4px', transition: 'color 0.3s ease' }}>Farm Size</div>
                      <div style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '600', transition: 'color 0.3s ease' }}>
                        {user.farmDetails.farmSize} acres/hectares
                      </div>
                    </div>
                  )}
                  <div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '4px', transition: 'color 0.3s ease' }}>Farm Type</div>
                    <div style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '600', textTransform: 'capitalize', transition: 'color 0.3s ease' }}>
                      {user.farmDetails.farmType}
                    </div>
                  </div>
                  {user.farmDetails.soilType && (
                    <div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '4px', transition: 'color 0.3s ease' }}>Soil Type</div>
                      <div style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '600', transition: 'color 0.3s ease' }}>
                        {user.farmDetails.soilType}
                      </div>
                    </div>
                  )}
                  <div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '4px', transition: 'color 0.3s ease' }}>Irrigation</div>
                    <div style={{ color: 'var(--text-primary)', fontSize: '16px', fontWeight: '600', textTransform: 'capitalize', transition: 'color 0.3s ease' }}>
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
            borderBottom: '2px solid var(--border-color)',
            transition: 'border-color 0.3s ease'
          }}>
            <div style={{
              width: '50px',
              height: '50px',
              background: 'var(--green-gradient)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px'
            }}>
              🚀
            </div>
            <h3 style={{ color: 'var(--primary-green)', margin: 0, fontSize: '22px', fontWeight: '600', transition: 'color 0.3s ease' }}>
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
              background: 'var(--green-gradient-light)',
              borderRadius: '16px',
              border: '2px dashed var(--border-color)',
              transition: 'all 0.3s ease',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 10px 30px var(--shadow-green)';
              e.currentTarget.style.borderColor = 'var(--primary-green)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
              e.currentTarget.style.borderColor = 'var(--border-color)';
            }}
            >
              <div style={{
                fontSize: '40px',
                marginBottom: '15px'
              }}>🌾</div>
              <h4 style={{ color: 'var(--text-primary)', marginBottom: '12px', fontSize: '18px', fontWeight: '600', transition: 'color 0.3s ease' }}>
                Crop Recommendation
              </h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6', transition: 'color 0.3s ease' }}>
                Get AI-powered crop recommendations based on your location and farm details
              </p>
            </div>
            
            <div style={{
              padding: '30px',
              background: 'var(--green-gradient-light)',
              borderRadius: '16px',
              border: '2px dashed var(--border-color)',
              transition: 'all 0.3s ease',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 10px 30px var(--shadow-green)';
              e.currentTarget.style.borderColor = 'var(--primary-green)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
              e.currentTarget.style.borderColor = 'var(--border-color)';
            }}
            >
              <div style={{
                fontSize: '40px',
                marginBottom: '15px'
              }}>📊</div>
              <h4 style={{ color: 'var(--text-primary)', marginBottom: '12px', fontSize: '18px', fontWeight: '600', transition: 'color 0.3s ease' }}>
                Yield Prediction
              </h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6', transition: 'color 0.3s ease' }}>
                Predict crop yields using advanced LLM models and historical data
              </p>
            </div>
        
            <div style={{
              padding: '30px',
              background: 'var(--green-gradient-light)',
              borderRadius: '16px',
              border: '2px dashed var(--border-color)',
              transition: 'all 0.3s ease',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 10px 30px var(--shadow-green)';
              e.currentTarget.style.borderColor = 'var(--primary-green)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
              e.currentTarget.style.borderColor = 'var(--border-color)';
            }}
            >
              <div style={{
                fontSize: '40px',
                marginBottom: '15px'
              }}>📈</div>
              <h4 style={{ color: 'var(--text-primary)', marginBottom: '12px', fontSize: '18px', fontWeight: '600', transition: 'color 0.3s ease' }}>
                Analytics
              </h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6', transition: 'color 0.3s ease' }}>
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





