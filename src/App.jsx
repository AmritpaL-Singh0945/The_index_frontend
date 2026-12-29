import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { SocketProvider } from './context/SocketContext';

import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import BuddyFinder from './pages/BuddyFinder';
import Pomodoro from './pages/Pomodoro';
import Chat from './pages/Chat';
import Profile from './pages/Profile';
import Vault from './pages/Vault';
import Admin from './pages/Admin';
import Pulse from './pages/Pulse';

function App() {
  return (
    <ToastProvider>
      <SocketProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected Routes (Requires valid, non-expired token) */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/buddy-finder" element={<BuddyFinder />} />
              <Route path="/pomodoro" element={<Pomodoro />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/vault" element={<Vault />} />
              <Route path="/pulse" element={<Pulse />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/profile" element={<Profile />} />
            </Route>
          </Routes>
        </Router>
      </SocketProvider>
    </ToastProvider>
  );
}

export default App;
