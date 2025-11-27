import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import PrivateRoute from "./components/PrivateRoute";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import UserProfile from "./pages/UserProfile";
import CropRecommendation from "./pages/CropRecommendation";
import YieldPrediction from "./pages/YieldPrediction";
import PredictiveAnalytics from "./pages/PredictiveAnalytics";
import YieldAnalytics from "./pages/YieldAnalytics";
import SoilMetrics from "./pages/SoilMetrics";
import "./App.css";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <Layout>
                    <UserProfile />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path="/crop-recommendation"
              element={
                <PrivateRoute>
                  <Layout>
                    <CropRecommendation />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path="/yield-prediction"
              element={
                <PrivateRoute>
                  <Layout>
                    <YieldPrediction />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path="/predictive-analytics"
              element={
                <PrivateRoute>
                  <Layout>
                    <PredictiveAnalytics />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path="/yield-analytics"
              element={
                <PrivateRoute>
                  <Layout>
                    <YieldAnalytics />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path="/soil-metrics"
              element={
                <PrivateRoute>
                  <Layout>
                    <SoilMetrics />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Routes>
          <ToastContainer
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme="colored"
          />
        </div>
      </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;




