import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// Import your components and pages
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import BuddyFinder from './pages/BuddyFinder';
import Pomodoro from './pages/Pomodoro';
import Chat from './pages/Chat';
import Profile from './pages/Profile'; // (or Settings)

function App() {
  return (
    <Router>
      <Routes>
        {/* 🟢 PUBLIC ROUTES (Anyone can access these) */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* 🔴 PROTECTED ROUTES (Requires a valid token) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/buddy-finder" element={<BuddyFinder />} />
          <Route path="/pomodoro" element={<Pomodoro />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;