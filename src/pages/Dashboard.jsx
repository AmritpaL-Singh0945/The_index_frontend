import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { motion } from 'framer-motion';

export default function Dashboard() {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch the user's data when the dashboard loads
  const fetchProfile = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/users/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setUserData(data);
      }
    } catch (error) {
      console.error("Failed to fetch profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [navigate]);

  // Handle Accepting a Friend
  const handleAccept = async (targetUsername) => {
    const token = localStorage.getItem('token');
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/users/accept-friend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ targetUsername })
      });
      
      if (response.ok) {
        // Refresh the dashboard data to show the new friend
        fetchProfile();
      }
    } catch (error) {
      console.error("Failed to accept friend");
    }
  };

  // Handle Rejecting a Friend
  const handleReject = async (targetUsername) => {
    const token = localStorage.getItem('token');
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/users/reject-friend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ targetUsername })
      });
      
      if (response.ok) {
        fetchProfile();
      }
    } catch (error) {
      console.error("Failed to reject friend");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-2xl font-black bg-[#F4F4F0]">
        Loading Headquarters... 📡
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#F4F4F0] text-black font-sans selection:bg-black selection:text-white">
      <Navbar />

      <main className="flex flex-col flex-grow w-full max-w-6xl px-4 py-8 mx-auto md:py-12">
        
        {/* Welcome Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <h1 className="text-4xl font-black tracking-tight md:text-5xl">
            Welcome back, {userData?.displayName || userData?.username}.
          </h1>
          <p className="mt-2 text-lg font-medium text-gray-600 md:text-xl">
            One place solution for study and network overview.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          
          {/* LEFT COLUMN: App Navigation */}
          <div className="flex flex-col gap-6 lg:col-span-2">
            <h2 className="text-2xl font-black">Applications</h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              
              <div 
                onClick={() => navigate('/buddy-finder')}
                className="flex flex-col items-center justify-center p-8 transition-transform bg-white border-4 border-black cursor-pointer rounded-3xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-2 hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]"
              >
                <div className="mb-4 text-5xl">🤝</div>
                <h3 className="text-xl font-black">Buddy Finder</h3>
                <p className="mt-2 text-sm font-bold text-center text-gray-500">Find study partners.</p>
              </div>

              <div 
                onClick={() => navigate('/pomodoro')}
                className="flex flex-col items-center justify-center p-8 transition-transform bg-white border-4 border-black cursor-pointer rounded-3xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-2 hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]"
              >
                <div className="mb-4 text-5xl">🍅</div>
                <h3 className="text-xl font-black">Pomodoro Rooms</h3>
                <p className="mt-2 text-sm font-bold text-center text-gray-500">Live sync timers.</p>
              </div>

              <div 
                onClick={() => navigate('/chat')}
                className="flex flex-col items-center justify-center p-8 transition-transform bg-white border-4 border-black cursor-pointer sm:col-span-2 rounded-3xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-2 hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]"
              >
                <div className="mb-4 text-5xl">💬</div>
                <h3 className="text-xl font-black">Comms Hub</h3>
                <p className="mt-2 text-sm font-bold text-center text-gray-500">Global and private chat channels.</p>
              </div>

            </div>
          </div>

          {/* RIGHT COLUMN: Social Hub (Inbox & Friends) */}
          <div className="flex flex-col gap-8">
            
            {/* The Inbox Panel */}
            <div className="flex flex-col bg-[#A3E635] border-4 border-black rounded-3xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] p-6 overflow-hidden">
              <h2 className="mb-4 text-xl font-black">Inbox 📥</h2>
              
              <div className="flex flex-col gap-3 max-h-[250px] overflow-y-auto">
                {!userData?.receivedRequests || userData.receivedRequests.length === 0 ? (
                  <p className="font-bold text-green-900">No pending requests.</p>
                ) : (
                  userData.receivedRequests.map((reqUser, idx) => (
                    <div key={idx} className="flex flex-col gap-2 p-3 bg-white border-2 border-black rounded-xl">
                      <span className="font-black">@{reqUser}</span>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleAccept(reqUser)}
                          className="flex-1 px-2 py-1 text-xs font-black text-white transition-transform bg-black border-2 border-black rounded-lg hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none shadow-[2px_2px_0px_0px_#A3E635]"
                        >
                          Accept
                        </button>
                        <button 
                          onClick={() => handleReject(reqUser)}
                          className="flex-1 px-2 py-1 text-xs font-black transition-transform bg-red-400 border-2 border-black rounded-lg hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Friends List Panel */}
            <div className="flex flex-col bg-white border-4 border-black rounded-3xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] p-6 overflow-hidden">
              <h2 className="mb-4 text-xl font-black">Your Network 🔗</h2>
              
              <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto">
                {!userData?.friends || userData.friends.length === 0 ? (
                  <p className="font-bold text-gray-500">No friends yet. Go cast a net in the Buddy Finder!</p>
                ) : (
                  userData.friends.map((friend, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 transition-colors bg-gray-100 border-2 border-black rounded-xl hover:bg-gray-200">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 text-sm bg-pink-300 border-2 border-black rounded-full">👾</div>
                        <span className="font-bold">@{friend}</span>
                      </div>
                      <button 
                        onClick={() => navigate('/chat')}
                        className="px-3 py-1 text-xs font-black text-white bg-black border-2 border-black rounded-lg"
                      >
                        Chat
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}