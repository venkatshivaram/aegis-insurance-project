
import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import CustomerDashboard from './pages/CustomerDashboard';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('aegis_auth_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('aegis_auth_user', JSON.stringify(user));
    } catch {
      // Ignore storage errors
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('aegis_auth_user');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route
          path="/login"
          element={
            currentUser ? (
              <Navigate
                to={currentUser.role === 'admin' ? '/admin' : '/customer'}
                replace
              />
            ) : (
              <LoginPage onLoginSuccess={handleLoginSuccess} />
            )
          }
        />

        <Route
          path="/customer"
          element={
            currentUser?.role === 'customer' ? (
              <CustomerDashboard
                currentUser={currentUser}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate
                to={currentUser ? '/admin' : '/login'}
                replace
              />
            )
          }
        />

        <Route
          path="/admin"
          element={
            currentUser?.role === 'admin' ? (
              <AdminDashboard
                currentUser={currentUser}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate
                to={currentUser ? '/customer' : '/login'}
                replace
              />
            )
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
