import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/navbar/Navbar';

const DashboardLayout = ({ role }) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar role={role} />
      <main className="pt-16">
        <Outlet />
      </main>
    </div>
  );
};

export default DashboardLayout;