import React, { useContext } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useContext(AuthContext);

  // If the user doesn't have a token, send them to login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // If children are passed (e.g., `<ProtectedRoute><DashboardLayout /></ProtectedRoute>`), render them
  // Otherwise, use `<Outlet />` for nested routing formats
  return children ? children : <Outlet />;
};

export default ProtectedRoute;
