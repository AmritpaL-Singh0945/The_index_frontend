import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, FolderKanban, LayoutGrid, Timer, Users, MessageSquare, UserRound, Shield } from 'lucide-react';
import { apiFetch, clearToken, isTokenValid } from '../utils/auth';

const NAV_LINKS = [
  { label: 'HQ', path: '/dashboard', Icon: LayoutGrid },
  { label: 'Pulse', path: '/pulse', Icon: Activity },
  { label: 'Focus', path: '/pomodoro', Icon: Timer },
  { label: 'Vault', path: '/vault', Icon: FolderKanban },
  { label: 'Buddies', path: '/buddy-finder', Icon: Users },
  { label: 'Chat', path: '/chat', Icon: MessageSquare }
];

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(() => isTokenValid());
  const [isStaff, setIsStaff] = useState(false);

  useEffect(() => {
    const syncAuth = () => {
      const ok = isTokenValid();
      setIsAuthenticated(ok);
      if (!ok) setIsStaff(false);
    };
    window.addEventListener('the-index-auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('the-index-auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let active = true;
    const checkRole = async () => {
      try {
        const res = await apiFetch('/api/users/profile');
        if (!active || !res.ok) return;
        const data = await res.json();
        setIsStaff(data.role === 'owner' || data.role === 'coadmin');
      } catch {
        // non-fatal
      }
    };
    checkRole();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleLogout = () => {
    clearToken();
    navigate('/');
  };

  return (
    <>
      <nav className="sticky top-0 z-50 px-3 py-2.5 md:px-6 md:py-3 bg-[#F4F4F0]/90 backdrop-blur-xl border-b-[3px] border-black">
        <div className="flex items-center justify-between max-w-7xl mx-auto gap-3">
          {/* Brand Logo */}
          <button
            onClick={() => navigate(isAuthenticated ? '/dashboard' : '/')}
            className="flex items-center gap-2 group"
          >
            <span className="flex items-center justify-center w-9 h-9 text-base font-black bg-[#A3E635] border-[3px] border-black rounded-xl shadow-[2px_2px_0_0_#000] group-hover:-rotate-6 transition-transform">
              IX
            </span>
            <span className="text-xl font-bold tracking-tight md:text-2xl">
              The Index<span className="text-[#FF2E93]">.</span>
            </span>
          </button>

          {/* Desktop Center Segmented Pill Nav */}
          {isAuthenticated && (
            <div className="hidden md:flex items-center gap-1 p-1 bg-white border-[3px] border-black rounded-full shadow-[3px_3px_0_0_#000]">
              {NAV_LINKS.map(({ label, path, Icon }) => {
                const active = location.pathname === path;
                return (
                  <button
                    key={path}
                    onClick={() => navigate(path)}
                    className={`relative px-4 py-1.5 text-sm font-bold rounded-full transition-colors flex items-center gap-1.5 ${
                      active ? 'text-black' : 'text-gray-600 hover:text-black'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                        className="absolute inset-0 bg-[#A3E635] border-2 border-black rounded-full"
                      />
                    )}
                    <Icon className="relative z-10 w-3.5 h-3.5" strokeWidth={2.5} />
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                {isStaff && (
                  <button
                    onClick={() => navigate('/admin')}
                    title="Admin Panel"
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-bold border-[3px] border-black rounded-full nb-btn ${
                      location.pathname === '/admin' ? 'bg-[#00E5FF]' : 'bg-[#FFE600]'
                    }`}
                  >
                    <Shield className="w-4 h-4" strokeWidth={2.5} />
                    <span className="hidden lg:inline">Admin</span>
                  </button>
                )}

                <button
                  onClick={() => navigate('/profile')}
                  title="Profile & ID Card"
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-bold border-[3px] border-black rounded-full nb-btn ${
                    location.pathname === '/profile' ? 'bg-[#FFE600]' : 'bg-white'
                  }`}
                >
                  <UserRound className="w-4 h-4" strokeWidth={2.5} />
                  <span className="hidden sm:inline">ID</span>
                </button>

                <button
                  onClick={handleLogout}
                  className="px-3.5 py-1.5 text-xs md:text-sm font-bold text-white bg-black rounded-full nb-btn-lime"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => navigate('/login')}
                  className="px-4 py-1.5 text-sm font-bold rounded-full border-2 border-transparent hover:border-black transition-colors"
                >
                  Log In
                </button>

                <button
                  onClick={() => navigate('/register')}
                  className="px-4 py-1.5 text-sm font-bold text-white bg-black rounded-full nb-btn-lime"
                >
                  Join Free
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Dock */}
      {isAuthenticated && (
        <div className="fixed bottom-3 left-2 right-2 z-50 md:hidden">
          <div className="flex items-center justify-around p-1 bg-white/95 backdrop-blur-xl border-[3px] border-black rounded-2xl shadow-[5px_5px_0_0_#000]">
            {[
              { label: 'HQ', path: '/dashboard', Icon: LayoutGrid },
              { label: 'Pulse', path: '/pulse', Icon: Activity },
              { label: 'Focus', path: '/pomodoro', Icon: Timer },
              { label: 'Vault', path: '/vault', Icon: FolderKanban },
              { label: 'Chat', path: '/chat', Icon: MessageSquare }
            ].map(({ label, path, Icon }) => {
              const active = location.pathname === path;
              return (
                <button
                  key={path}
                  onClick={() => navigate(path)}
                  className={`flex flex-col items-center justify-center px-2 py-1.5 rounded-xl transition-all ${
                    active ? 'bg-[#A3E635] border-2 border-black -translate-y-1 shadow-[2px_2px_0_0_#000]' : 'text-gray-600'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={2.5} />
                  <span className="text-[10px] font-bold mt-0.5">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
