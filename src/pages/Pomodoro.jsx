import React, { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import { motion, AnimatePresence } from 'framer-motion';
import { io } from 'socket.io-client';

const socket = io(`${import.meta.env.VITE_API_URL}`);
const GLOBAL_ROOM_NAME = "Global_Focus_Room";

export default function Pomodoro() {
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [hasJoined, setHasJoined] = useState(false);
  const [studyTopic, setStudyTopic] = useState("");

  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [usersInRoom, setUsersInRoom] = useState([]);
  const [username, setUsername] = useState("Student");

  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.username) setUsername(payload.username);
      } catch (e) {
        console.error("Token decode error");
      }
    }

    // FIX: Named function references prevent React from aggressively wiping the listeners
    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);
    const onTimerUpdate = (time) => setTimeLeft(time);
    const onUsersUpdate = (users) => setUsersInRoom(users);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('timer_update', onTimerUpdate);
    socket.on('users_update', onUsersUpdate);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('timer_update', onTimerUpdate);
      socket.off('users_update', onUsersUpdate);
    };
  }, []);

  const joinRoom = (e) => {
    e.preventDefault();
    if (!studyTopic.trim()) return;

    const userPayload = `${username}:::${studyTopic}`;
    socket.emit('join_room', { roomName: GLOBAL_ROOM_NAME, username: userPayload });
    setHasJoined(true);
  };

  const leaveRoom = () => {
    socket.emit('leave_room');
    setHasJoined(false);
    setStudyTopic("");
    setUsersInRoom([]);
  };

  const startSyncTimer = () => {
    socket.emit('start_timer', GLOBAL_ROOM_NAME);
  };

  const handleProfileClick = async (targetUsername) => {
    setProfileLoading(true);
    setSelectedProfile({ username: targetUsername });

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/users/public/${targetUsername}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setSelectedProfile(data);
      }
    } catch (error) {
      console.error("Failed to fetch profile");
    } finally {
      setProfileLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F4F4F0] text-black font-sans selection:bg-black selection:text-white">
      <Navbar />

      <main className="flex flex-col items-center flex-grow w-full max-w-6xl px-4 py-8 mx-auto md:py-12">

        {!hasJoined ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center w-full max-w-xl p-10 mt-10 bg-white border-4 border-black rounded-3xl shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] text-center"
          >
            <div className="mb-6 text-6xl drop-shadow-[4px_4px_0px_rgba(0,0,0,1)]">🍅</div>
            <h1 className="text-4xl font-black tracking-tight uppercase md:text-5xl">Global Focus.</h1>
            <p className="mt-4 text-lg font-bold text-gray-600">
              Join the campus timer. What are you working on?
            </p>

            <form onSubmit={joinRoom} className="flex flex-col w-full gap-4 mt-8">
              <input
                type="text"
                autoFocus
                maxLength={30}
                value={studyTopic}
                onChange={(e) => setStudyTopic(e.target.value)}
                placeholder="e.g., DBMS Notes, OS Assignment..."
                className="w-full px-6 py-4 text-xl font-bold transition-all bg-gray-100 border-4 border-black outline-none rounded-2xl focus:bg-white focus:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] placeholder-gray-400"
              />
              <button
                type="submit"
                disabled={!studyTopic.trim()}
                className="w-full px-8 py-4 text-2xl font-black text-white uppercase transition-transform bg-black border-4 border-black rounded-2xl shadow-[6px_6px_0px_0px_#A3E635] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0px_0px_#A3E635] disabled:opacity-50 disabled:shadow-none disabled:translate-y-0"
              >
                Enter the Zone
              </button>
            </form>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full"
          >
            <div className="flex flex-col items-center justify-between gap-6 mb-10 md:flex-row">
              <div>
                <h1 className="text-4xl font-black uppercase tracking-tighter">Campus Sync Timer.</h1>
                <p className="text-lg font-bold text-gray-500">Everyone here is locked in. Let's go.</p>
              </div>
              <button
                onClick={leaveRoom}
                className="px-6 py-3 font-black text-white uppercase transition-all bg-red-500 border-4 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
              >
                Disconnect
              </button>
            </div>

            <div className="flex flex-col gap-8 lg:flex-row">
              <div className="flex flex-col items-center justify-center w-full p-10 bg-green-200 border-4 border-black lg:w-1/2 rounded-3xl shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]">
                <div className="text-[120px] md:text-[150px] font-black tracking-tighter leading-none mb-8 text-black drop-shadow-[4px_4px_0px_rgba(0,0,0,0.2)]">
                  {formatTime(timeLeft)}
                </div>

                <button
                  onClick={startSyncTimer}
                  className="px-10 py-5 text-2xl font-black text-white uppercase transition-transform bg-black border-4 border-black rounded-2xl shadow-[6px_6px_0px_0px_#FF90E8] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0px_0px_#FF90E8]"
                >
                  START SYNC
                </button>
              </div>

              <div className="flex flex-col w-full lg:w-1/2">
                <h2 className="mb-6 text-2xl font-black uppercase border-b-4 border-black pb-2">Currently Locked In ({usersInRoom.length})</h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 auto-rows-max overflow-y-auto max-h-[400px] p-2">
                  {usersInRoom.map((userString, idx) => {
                    const [uName, uTopic] = userString.split(':::');
                    const isMe = uName === username;

                    return (
                      <div
                        key={idx}
                        className={`flex flex-col p-4 border-4 border-black rounded-2xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] transition-transform hover:-translate-y-1 ${isMe ? 'bg-[#A3E635]' : 'bg-white'}`}
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <div
                            onClick={() => handleProfileClick(uName)}
                            className="relative cursor-pointer hover:scale-105 transition-transform"
                          >
                            <div className="flex items-center justify-center w-10 h-10 text-lg bg-pink-300 border-2 border-black rounded-full">👾</div>
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-black rounded-full animate-pulse"></div>
                          </div>

                          <span
                            onClick={() => handleProfileClick(uName)}
                            className="text-xl font-black truncate cursor-pointer hover:underline"
                          >
                            @{uName} {isMe && '(You)'}
                          </span>
                        </div>

                        <div className="px-3 py-2 text-sm font-black uppercase bg-gray-100 border-2 border-black inline-block rounded-xl truncate">
                          Focus: {uTopic || 'Studying'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </motion.div>
        )}

        <AnimatePresence>
          {selectedProfile && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
              onClick={() => setSelectedProfile(null)}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm p-8 bg-white border-4 border-black shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] text-center relative rounded-none"
              >
                {profileLoading ? (
                  <div className="py-10 text-2xl font-black uppercase">Fetching... 📡</div>
                ) : (
                  <>
                    <div className="flex items-center justify-center w-24 h-24 mx-auto mb-4 text-5xl bg-pink-300 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                      👾
                    </div>
                    <h2 className="text-3xl font-black uppercase">{selectedProfile.displayName || selectedProfile.username}</h2>
                    <p className="font-black text-gray-500 uppercase tracking-widest mb-4">@{selectedProfile.username}</p>

                    {/* NEW: Neo-Brutalist Stats Row */}
                    <div className="flex justify-center gap-4 mb-6">
                      <div className="flex flex-col items-center px-4 py-2 bg-yellow-300 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-1 transition-transform">
                        <span className="text-xl font-black leading-none">{selectedProfile.karma || 0} ⭐</span>
                        <span className="text-[10px] font-black uppercase tracking-widest mt-1">Karma</span>
                      </div>
                      <div className="flex flex-col items-center px-4 py-2 bg-[#00E5FF] border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-1 transition-transform">
                        <span className="text-xl font-black leading-none">{selectedProfile.friendsCount || 0} 🤝</span>
                        <span className="text-[10px] font-black uppercase tracking-widest mt-1">Network</span>
                      </div>
                    </div>

                    <div className="w-full h-1 mb-6 bg-black"></div>

                    {selectedProfile.degree && (
                      <div className="px-3 py-2 mb-4 text-sm font-black uppercase bg-[#FFC900] border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                        {selectedProfile.degree} {selectedProfile.graduationYear ? `// CLASS OF ${selectedProfile.graduationYear}` : ''}
                      </div>
                    )}

                    {selectedProfile.bio && (
                      <p className="mb-6 text-sm font-bold text-gray-800 border-l-4 border-black pl-3 text-left">"{selectedProfile.bio}"</p>
                    )}

                    {(selectedProfile.studyGoals?.length > 0 || selectedProfile.techStack?.length > 0) && (
                      <div className="flex flex-wrap justify-center gap-2 mb-8">
                        {selectedProfile.studyGoals?.map((goal, i) => (
                          <span key={`goal-${i}`} className="px-2 py-1 text-xs font-black uppercase bg-[#A3E635] border-2 border-black">
                            {goal}
                          </span>
                        ))}
                        {selectedProfile.techStack?.map((tech, i) => (
                          <span key={`tech-${i}`} className="px-2 py-1 text-xs font-black uppercase bg-[#00E5FF] border-2 border-black">
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={() => setSelectedProfile(null)}
                      className="w-full px-4 py-4 font-black text-white uppercase transition-all bg-black border-4 border-black shadow-[6px_6px_0px_0px_#FF90E8] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_#FF90E8]"
                    >
                      Close Window
                    </button>
                  </>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </main>
    </div>
  );
}