import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import AdminDashboard from './components/dashboards/AdminDashboard';
import ChefDashboard from './components/dashboards/ChefDashboard';
import CashierDashboard from './components/dashboards/CashierDashboard';
import CustomerDashboard from './components/dashboards/CustomerDashboard';
import Layout from './components/layout/Layout';
import { Spinner } from '@nextui-org/react';

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" color="primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const getDashboardComponent = () => {
    switch (user.role) {
      case 'administrador':
        return <AdminDashboard />;
      case 'cocinero':
        return <ChefDashboard />;
      case 'cajero':
        return <CashierDashboard />;
      case 'cliente':
        return <CustomerDashboard />;
      default:
        return <Navigate to="/login" replace />;
    }
  };

  return (
    <Layout>
      <Routes>
        <Route path="/" element={getDashboardComponent()} />
        <Route path="/dashboard" element={getDashboardComponent()} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Layout>
  );
}

export default App;