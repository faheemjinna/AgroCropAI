import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { 
  FiCrop, 
  FiBarChart2, 
  FiStar, 
  FiTrendingUp,
  FiActivity,
  FiZap,
  FiDroplet,
  FiCloud,
  FiMapPin,
  FiCalendar,
  FiInfo,
  FiCheckCircle,
  FiAlertCircle,
  FiAlertTriangle
} from 'react-icons/fi';
import '../App.css';

const PredictiveAnalytics = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    if (user) {
      loadAnalytics();
    }
  }, [user?.location?.state, user?.soilMetrics?.season]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const response = await api.get('/crops/analytics');
      setAnalytics(response.data);
    } catch (error) {
      console.error('Error loading analytics:', error);
      // Set default values if API fails
      setAnalytics({
        state: user?.location?.state || 'Not specified',
        season: user?.soilMetrics?.season || 'Not specified',
        totalCrops: 0,
        averageYield: 0,
        bestPerformingCrop: 'N/A',
        seasonalTrends: [],
        insights: [],
        dataQuality: 'Low',
      });
      
      if (error.response?.status !== 400) {
        toast.error('Failed to load analytics. Using default values.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Predictive Analytics</h1>
        <p className="page-subtitle">
          Comprehensive insights based on your location and farming data
          {analytics?.state && analytics?.season && (
            <span style={{ display: 'block', marginTop: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>
              <FiMapPin size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              {analytics.state} • 
              <FiCalendar size={14} style={{ marginLeft: '8px', marginRight: '4px', verticalAlign: 'middle' }} />
              {analytics.season} Season
            </span>
          )}
        </p>
      </div>

      {loading ? (
        <div className="card">
          <div className="loading-state">Loading analytics...</div>
        </div>
      ) : (
        <>
          <div className="analytics-grid">
            <div className="analytics-card">
              <div className="analytics-icon">
                <FiCrop size={32} />
              </div>
              <div className="analytics-label">Total Crops</div>
              <div className="analytics-value">{analytics?.totalCrops || 0}</div>
            </div>

            <div className="analytics-card">
              <div className="analytics-icon">
                <FiBarChart2 size={32} />
              </div>
              <div className="analytics-label">Average Yield</div>
              <div className="analytics-value">
                {analytics?.averageYield || 0} kg/hectare
              </div>
            </div>

            <div className="analytics-card">
              <div className="analytics-icon">
                <FiStar size={32} />
              </div>
              <div className="analytics-label">Best Performing Crop</div>
              <div className="analytics-value">{analytics?.bestPerformingCrop || 'N/A'}</div>
              {analytics?.bestCropAverageYield > 0 && (
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  Avg: {analytics.bestCropAverageYield.toFixed(2)} kg/ha
                </div>
              )}
            </div>

            <div className="analytics-card">
              <div className="analytics-icon">
                <FiTrendingUp size={32} />
              </div>
              <div className="analytics-label">Growth Rate</div>
              <div className="analytics-value" style={{ 
                color: analytics?.growthRate >= 0 ? 'var(--primary-green)' : '#ef4444' 
              }}>
                {analytics?.growthRate !== undefined 
                  ? `${analytics.growthRate >= 0 ? '+' : ''}${analytics.growthRate.toFixed(1)}%`
                  : 'N/A'}
              </div>
              {analytics?.dataQuality && (
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {analytics.aiGenerated && (
                    <span style={{ 
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontSize: '10px',
                      fontWeight: '600'
                    }}>
                      AI
                    </span>
                  )}
                  Data Quality: {analytics.dataQuality}
                </div>
              )}
            </div>
          </div>

          {/* AI Generated Notice */}
          {analytics?.aiGenerated && (
            <div className="card" style={{ marginTop: '30px', background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.08) 0%, rgba(118, 75, 162, 0.08) 100%)', border: '2px solid #667eea' }}>
              <div style={{ padding: '20px', display: 'flex', alignItems: 'flex-start', gap: '15px' }}>
                <div style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  padding: '10px',
                  borderRadius: '12px',
                  fontSize: '24px'
                }}>
                  🤖
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: '0 0 8px 0', color: 'var(--text-primary)', fontSize: '16px', fontWeight: '600' }}>
                    AI-Generated Analytics
                  </h4>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6' }}>
                    {analytics.aiReasoning || 'These analytics were generated using AI based on your location, soil conditions, and climate data. For more accurate predictions with historical data, consider using crop recommendations.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="card" style={{ marginTop: '30px' }}>
            <div className="card-header">
              <div className="card-header-icon">
                <FiActivity size={24} />
              </div>
              <h3 className="card-title">Seasonal Trends</h3>
            </div>
            <div className="trends-container">
              {analytics?.seasonalTrends?.length > 0 ? (
                <div className="trends-list">
                  {analytics.seasonalTrends.map((trend, index) => (
                    <div key={index} className="trend-item">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div className="trend-season">{trend.season}</div>
                        {trend.records && (
                          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                            {trend.records} records
                          </div>
                        )}
                      </div>
                      <div className="trend-value">{trend.value}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p>
                    {analytics?.state && analytics?.season 
                      ? `No seasonal data available for ${analytics.state} in ${analytics.season} season. Update your profile with location and season information, or use crop recommendations to generate insights.`
                      : 'No seasonal data available yet. Please update your profile with location (state) and season information to see personalized analytics.'}
                  </p>
                  {(!user?.location?.state || !user?.soilMetrics?.season) && (
                    <div style={{ marginTop: '15px', padding: '15px', background: 'var(--green-gradient-light)', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <FiInfo size={18} style={{ color: 'var(--primary-green)' }} />
                        <strong style={{ color: 'var(--text-primary)' }}>Tip:</strong>
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: 0, lineHeight: '1.6' }}>
                        Go to <strong>User Profile</strong> to add your location (state) and visit <strong>Soil Metrics</strong> to set your season. 
                        This will enable personalized analytics based on your region.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Insights Section */}
          {analytics?.insights && analytics.insights.length > 0 && (
            <div className="card" style={{ marginTop: '30px' }}>
              <div className="card-header">
                <div className="card-header-icon">
                  <FiZap size={24} />
                </div>
                <h3 className="card-title">Data-Driven Insights</h3>
              </div>
              <div className="insights-container">
                {analytics.insights.map((insight, index) => (
                  <div key={index} className="insight-item" style={{
                    borderLeft: `4px solid ${
                      insight.type === 'success' ? 'var(--primary-green)' :
                      insight.type === 'warning' ? '#f59e0b' :
                      insight.type === 'info' ? '#3b82f6' : 'var(--border-color)'
                    }`
                  }}>
                    <div className="insight-icon" style={{
                      color: insight.type === 'success' ? 'var(--primary-green)' :
                             insight.type === 'warning' ? '#f59e0b' :
                             insight.type === 'info' ? '#3b82f6' : 'var(--text-secondary)'
                    }}>
                      {insight.type === 'success' ? <FiCheckCircle size={32} /> :
                       insight.type === 'warning' ? <FiAlertTriangle size={32} /> :
                       <FiInfo size={32} />}
                    </div>
                    <div className="insight-content">
                      <h4>{insight.title}</h4>
                      <p>{insight.message}</p>
                      {insight.crops && insight.crops.length > 0 && (
                        <div style={{ marginTop: '12px', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
                          <div style={{ fontSize: '13px', fontWeight: '600', marginBottom: '8px', color: 'var(--text-primary)' }}>
                            Top Crops:
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {insight.crops.map((crop, idx) => (
                              <span key={idx} style={{
                                padding: '6px 12px',
                                background: 'var(--green-gradient-light)',
                                borderRadius: '6px',
                                fontSize: '12px',
                                fontWeight: '500',
                                color: 'var(--primary-green-dark)'
                              }}>
                                {crop.crop} ({crop.avgYield.toFixed(1)} kg/ha)
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card" style={{ marginTop: '30px' }}>
            <div className="card-header">
              <div className="card-header-icon">
                <FiZap size={24} />
              </div>
              <h3 className="card-title">Insights & Recommendations</h3>
            </div>
            <div className="insights-container">
              <div className="insight-item">
                <div className="insight-icon">
                  <FiCrop size={32} />
                </div>
                <div className="insight-content">
                  <h4>Optimize Crop Selection</h4>
                  <p>Based on your farm location and soil type, consider diversifying your crop selection for better yield stability.</p>
                </div>
              </div>
              <div className="insight-item">
                <div className="insight-icon">
                  <FiDroplet size={32} />
                </div>
                <div className="insight-content">
                  <h4>Irrigation Management</h4>
                  <p>Monitor soil moisture levels and adjust irrigation schedules based on seasonal weather patterns.</p>
                </div>
              </div>
              <div className="insight-item">
                <div className="insight-icon">
                  <FiCloud size={32} />
                </div>
                <div className="insight-content">
                  <h4>Climate Adaptation</h4>
                  <p>Stay updated with weather forecasts and adjust planting schedules accordingly for optimal yields.</p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default PredictiveAnalytics;
