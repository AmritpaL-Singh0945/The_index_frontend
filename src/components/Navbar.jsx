import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation(); 
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Track location.pathname instead of the whole location object
  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsAuthenticated(!!token);
  }, [location.pathname]);

  const handleLogout = () => {
    // 1. Remove the token from storage
    localStorage.removeItem('token');
    // 2. Update the state
    setIsAuthenticated(false);
    // 3. Redirect back to the landing page
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 flex items-center justify-between px-4 py-3 md:px-8 md:py-4 bg-[#F4F4F0]/70 backdrop-blur-xl border-b-2 border-black">
      
      {/* Logo */}
      <div 
        onClick={() => navigate(isAuthenticated ? '/dashboard' : '/')} 
        className="text-xl font-black tracking-tight cursor-pointer md:text-2xl"
      >
        The Index.
      </div>
      
      {/* Buttons Container */}
      <div className="flex items-center gap-2 md:gap-4">
        
        {isAuthenticated ? (
          // --- LOGGED IN VIEW ---
          <>
            {/* Profile Icon */}
            <button 
              onClick={() => navigate('/profile')}
              title="Profile"
              className="flex items-center justify-center px-3 py-1.5 md:px-4 md:py-1.5 text-sm md:text-base transition-all bg-white border-2 border-black rounded-full shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] md:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] md:hover:translate-x-[2px] md:hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] md:hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
            >
              👤
            </button>

            <button 
              onClick={handleLogout}
              className="px-3 py-1.5 md:px-5 md:py-2 text-sm md:text-base font-bold text-white transition-all bg-red-500 border-2 border-black rounded-full shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] md:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] md:hover:translate-x-[2px] md:hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] md:hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
            >
              Log Out
            </button>
          </>
        ) : (
          // --- LOGGED OUT VIEW ---
          <>
            <button 
              onClick={() => navigate('/login')}
              className="px-3 py-1.5 md:px-5 md:py-2 text-sm md:text-base font-bold transition-colors border-2 border-transparent rounded-full hover:border-black"
            >
              Log In
            </button>
            
            <button 
              onClick={() => navigate('/register')}
              className="px-3 py-1.5 md:px-5 md:py-2 text-sm md:text-base font-bold text-white transition-all bg-black border-2 border-black rounded-full shadow-[2px_2px_0px_0px_#A3E635] md:shadow-[4px_4px_0px_0px_#A3E635] hover:translate-x-[1px] hover:translate-y-[1px] md:hover:translate-x-[2px] md:hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_#A3E635] md:hover:shadow-[2px_2px_0px_0px_#A3E635]"
            >
              Sign Up
            </button>
          </>
        )}
      </div>
      
    </nav>
  );
}