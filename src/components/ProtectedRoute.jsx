import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

export default function ProtectedRoute() {
  // Check if the user is authenticated by looking for the JWT token
  const token = localStorage.getItem('token');

  // If there is no token, redirect them to the login page immediately
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // If they have a token, render the protected page they requested
  return <Outlet />;
}