import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { motion } from 'framer-motion';

export default function BuddyFinder() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Local state to track which friend requests have been sent
  const [sentRequests, setSentRequests] = useState([]);

  useEffect(() => {
    const fetchMatchesAndProfile = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        // Fetch BOTH the user's profile (to get their friends list) AND the matches
        const [profileRes, matchesRes] = await Promise.all([
          fetch(`${import.meta.env.VITE_API_URL}/api/users/profile`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(`${import.meta.env.VITE_API_URL}/api/users/find`, {
            headers: { 'Authorization': `Bearer ${token}` }
          })
        ]);

        if (profileRes.ok && matchesRes.ok) {
          const profileData = await profileRes.json();
          const matchesData = await matchesRes.json();

          const friendsList = profileData.friends || [];
          const alreadySent = profileData.sentRequests || [];

          // FILTER: Only keep users who are NOT in your friends array
          const filteredMatches = matchesData.filter(
            (user) => !friendsList.includes(user.username)
          );

          setMatches(filteredMatches);
          setSentRequests(alreadySent); // Persist "Sent" state if you refresh the page
        } else {
          setError('Failed to load matches. Is the backend running?');
        }
      } catch (err) {
        setError('Server error. Could not connect to the database.');
      } finally {
        setLoading(false);
      }
    };

    fetchMatchesAndProfile();
  }, [navigate]);

  // Handle the friend request UI toggle
  const handleAddFriend = async (targetUsername) => {
    // Prevent spam clicking
    if (sentRequests.includes(targetUsername)) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/users/friend-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ targetUsername })
      });

      if (response.ok) {
        const data = await response.json();
        // Update the UI to show the button as "Sent ✓"
        setSentRequests((prev) => [...prev, targetUsername]);
        
        // Optional: Alert the user they earned Karma
        alert(`Request sent to ${targetUsername}! You earned +2 Karma. Total: ${data.newKarma} ⭐`);
      }
    } catch (error) {
      console.error('Failed to send request', error);
    }
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F4F4F0] text-black font-sans selection:bg-black selection:text-white">
      <Navbar />

      <main className="flex-grow w-full max-w-7xl px-4 py-8 mx-auto md:py-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <h1 className="text-4xl font-black tracking-tight md:text-5xl">Buddy Finder.</h1>
          <p className="mt-2 text-lg font-medium text-gray-600 md:text-xl">
            Peers with overlapping goals, ranked by compatibility.
          </p>
        </motion.div>

        {error && (
          <div className="p-4 mb-8 text-lg font-bold text-red-900 bg-red-300 border-4 border-black rounded-2xl">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center w-full h-64 text-2xl font-black">
            Scanning campus network... 📡
          </div>
        ) : matches.length === 0 ? (
          <div className="flex flex-col items-center justify-center w-full p-10 text-center bg-white border-4 border-black h-72 rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
            <span className="mb-4 text-5xl">🏜️</span>
            <h2 className="text-2xl font-black">No matches found yet.</h2>
            <p className="mt-2 font-medium text-gray-600">Try updating your Profile with more Study Goals to cast a wider net.</p>
          </div>
        ) : (
          <motion.div 
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3"
          >
            {matches.map((user) => (
              <motion.div 
                key={user._id} 
                variants={item}
                className="flex flex-col p-6 bg-white border-4 border-black rounded-3xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-1 hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-all"
              >
                {/* Card Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-12 h-12 text-2xl bg-blue-300 border-2 border-black rounded-full shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                      👾
                    </div>
                    <div>
                      <h3 className="text-xl font-black leading-tight">
                        {user.displayName || user.username}
                      </h3>
                      <p className="text-sm font-bold text-gray-500">@{user.username}</p>
                    </div>
                  </div>
                  
                  <div className="px-3 py-1 text-sm font-black bg-[#A3E635] border-2 border-black rounded-xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]" title="Match Score based on shared goals and degree">
                    +{user.matchScore} Pts
                  </div>
                </div>

                {/* Academic Context */}
                <div className="px-3 py-2 mb-4 text-xs font-bold bg-gray-100 border-2 border-black rounded-xl">
                  {user.degree || 'Degree Unknown'} {user.graduationYear ? `• Class of ${user.graduationYear}` : ''}
                </div>

                {/* Bio */}
                {user.bio && (
                  <p className="mb-4 text-sm font-medium italic text-gray-700">
                    "{user.bio}"
                  </p>
                )}

                {/* Study Goals */}
                <div className="flex-grow mb-6">
                  <h4 className="mb-2 text-xs font-black tracking-wider text-gray-400 uppercase">Current Focus</h4>
                  <div className="flex flex-wrap gap-2">
                    {user.studyGoals && user.studyGoals.length > 0 ? (
                      user.studyGoals.map((goal, idx) => (
                        <span key={idx} className="px-2 py-1 text-xs font-bold bg-pink-200 border-2 border-black rounded-md">
                          {goal}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs font-medium text-gray-400">No active goals...</span>
                    )}
                  </div>
                </div>

                {/* Action Button - Now full width with Message removed */}
                <div className="flex mt-auto">
                  <button 
                    onClick={() => handleAddFriend(user.username)}
                    disabled={sentRequests.includes(user.username)}
                    className={`w-full px-4 py-3 text-sm font-black transition-all border-2 border-black rounded-xl ${
                      sentRequests.includes(user.username) 
                      ? 'bg-gray-200 text-gray-500 shadow-none translate-x-[2px] translate-y-[2px]' 
                      : 'bg-[#A3E635] text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                    }`}
                  >
                    {sentRequests.includes(user.username) ? 'Request Sent ✓' : 'Add Friend'}
                  </button>
                </div>

              </motion.div>
            ))}
          </motion.div>
        )}
      </main>
    </div>
  );
}