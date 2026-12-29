import { Navigate, Outlet } from 'react-router-dom';

function isTokenValid(token) {
  if (!token) return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const payload = JSON.parse(atob(parts[1]));
    if (!payload.exp) return true;
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export default function ProtectedRoute() {
  const token = localStorage.getItem('token');

  if (!isTokenValid(token)) {
    if (token) {
      localStorage.removeItem('token');
    }
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
