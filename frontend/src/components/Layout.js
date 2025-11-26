import React from 'react';
import Sidebar from './Sidebar';
import AgrobotChat from './AgrobotChat';
import '../App.css';

const Layout = ({ children }) => {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        {children}
        <AgrobotChat />
      </div>
    </div>
  );
};

export default Layout;

