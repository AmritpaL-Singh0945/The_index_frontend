import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { motion, AnimatePresence } from 'framer-motion';
import { io } from 'socket.io-client';

const socket = io(`${import.meta.env.VITE_API_URL}`);

export default function Chat() {
  const navigate = useNavigate();
  const [currentRoom, setCurrentRoom] = useState(null);
  const [username, setUsername] = useState("Student");
  const [currentMessage, setCurrentMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);

  // Upgraded Profile Modal State
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.username) setUsername(payload.username);
    } catch (e) {
      console.error("Token decode error");
    }

    socket.on('chat_history', (history) => {
      setMessages(history);
    });

    socket.on('receive_message', (data) => {
      setMessages((prev) => [...prev, data]);
    });

    socket.on('users_update', (users) => {
      setOnlineUsers(users);
    });

    return () => {
      socket.off('chat_history');
      socket.off('receive_message');
      socket.off('users_update');
    };
  }, [navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const joinRoom = (roomName) => {
    socket.emit('join_room', { roomName, username });
    setCurrentRoom(roomName);
  };

  const leaveRoom = () => {
    socket.emit('leave_room');
    setCurrentRoom(null);
    setMessages([]);
    setOnlineUsers([]);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (currentMessage.trim() !== "") {
      const messageData = {
        roomName: currentRoom,
        sender: username,
        text: currentMessage,
        time: new Date(Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      await socket.emit('send_message', messageData);
      setCurrentMessage("");
    }
  };

  // NEW: Fetch Profile Data when a username is clicked
  const handleProfileClick = async (targetUsername) => {
    setProfileLoading(true);
    // Open the modal immediately with just the username so it feels responsive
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

  const channels = [
    { name: 'General Chat', icon: '🌍', color: 'bg-yellow-300' },
    { name: 'CSE Help', icon: '💻', color: 'bg-blue-300' },
    { name: 'BBA Help', icon: '📊', color: 'bg-pink-300' }
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#F4F4F0] text-black font-sans selection:bg-black selection:text-white">
      <Navbar />

      <main className="flex flex-col flex-grow w-full max-w-7xl px-4 py-6 mx-auto h-[calc(100vh-80px)]">

        <div className="flex flex-col h-full overflow-hidden bg-white border-4 border-black md:flex-row rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">

          {/* LEFT: Channels Sidebar */}
          <div className={`flex-col md:w-1/4 lg:w-1/5 border-b-4 md:border-b-0 md:border-r-4 border-black bg-gray-50 p-4 ${currentRoom ? 'hidden md:flex' : 'flex h-full'}`}>
            <h2 className="mb-6 text-xl font-black px-2">Channels</h2>
            <div className="flex flex-col gap-3 overflow-y-auto">
              {channels.map((channel, idx) => (
                <button
                  key={idx}
                  onClick={() => joinRoom(channel.name)}
                  className={`flex items-center gap-3 p-3 text-left transition-transform border-2 border-black rounded-xl ${currentRoom === channel.name
                      ? `${channel.color} shadow-none translate-x-[2px] translate-y-[2px]`
                      : 'bg-white hover:bg-gray-100 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-1'
                    }`}
                >
                  <span className="text-xl">{channel.icon}</span>
                  <span className="font-bold">{channel.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* CENTER: Main Chat Area */}
          <div className={`flex-col flex-grow bg-white ${!currentRoom ? 'hidden md:flex' : 'flex h-full'}`}>
            {!currentRoom ? (
              <div className="flex flex-col items-center justify-center h-full p-10 text-center">
                <span className="mb-4 text-6xl">📡</span>
                <h3 className="text-2xl font-black">Select a channel to join the conversation.</h3>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between px-4 py-3 border-b-4 border-black bg-pink-100 md:px-6">
                  <div className="flex items-center gap-3">
                    <button onClick={leaveRoom} className="px-3 py-1 text-sm font-bold bg-white border-2 border-black rounded-lg md:hidden shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                      &larr; Back
                    </button>
                    <h3 className="text-xl font-black"># {currentRoom}</h3>
                  </div>
                  <button onClick={leaveRoom} className="hidden px-4 py-2 text-sm font-bold text-white bg-red-500 border-2 border-black rounded-lg md:block shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all">
                    Leave
                  </button>
                </div>

                <div className="flex flex-col flex-grow p-4 overflow-y-auto md:p-6 gap-6">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center opacity-50">
                      <p className="text-lg font-bold text-gray-500">Welcome to the beginning of # {currentRoom}.</p>
                    </div>
                  ) : (
                    messages.map((msg, idx) => (
                      <div key={idx} className="flex gap-4 group">
                        <div
                          onClick={() => handleProfileClick(msg.sender)}
                          className="flex items-center justify-center flex-shrink-0 w-10 h-10 text-xl bg-blue-200 border-2 border-black rounded-full cursor-pointer shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:bg-blue-300 transition-colors"
                          title="View Profile"
                        >
                          👾
                        </div>
                        <div className="flex flex-col w-full">
                          <div className="flex items-baseline gap-2 mb-1">
                            <span
                              onClick={() => handleProfileClick(msg.sender)}
                              className="font-black cursor-pointer hover:underline"
                            >
                              {msg.sender}
                            </span>
                            <span className="text-xs font-bold text-gray-400">{msg.time}</span>
                          </div>
                          <p className="font-medium text-gray-800 break-words">{msg.text}</p>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* MODIFIED: Added min-w-0, flex-shrink-0, and responsive padding/gaps */}
                <form onSubmit={sendMessage} className="flex p-3 md:p-4 border-t-4 border-black bg-gray-50 gap-2 md:gap-3">
                  <input
                    type="text"
                    value={currentMessage}
                    onChange={(e) => setCurrentMessage(e.target.value)}
                    placeholder={`Message # ${currentRoom}`}
                    className="flex-grow min-w-0 px-3 py-3 md:px-4 font-medium transition-all bg-white border-2 border-black outline-none rounded-xl focus:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                  />
                  <button
                    type="submit"
                    disabled={!currentMessage.trim()}
                    className="flex-shrink-0 px-4 py-3 md:px-6 font-black text-white transition-transform bg-black border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_#A3E635] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_#A3E635] disabled:opacity-50 disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-[4px_4px_0px_0px_#A3E635]"
                  >
                    SEND
                  </button>
                </form>
              </>
            )}
          </div>

          {/* RIGHT: Online Members */}
          <div className={`hidden lg:flex flex-col w-1/5 border-l-4 border-black bg-gray-50 p-4 ${currentRoom ? 'block' : 'hidden'}`}>
            <h3 className="mb-4 text-sm font-black tracking-widest text-gray-500 uppercase">Online — {onlineUsers.length}</h3>
            <div className="flex flex-col gap-2 overflow-y-auto">
              {onlineUsers.map((user, idx) => (
                <div
                  key={idx}
                  onClick={() => handleProfileClick(user)}
                  className="flex items-center gap-3 p-2 transition-colors rounded-lg cursor-pointer hover:bg-gray-200"
                >
                  <div className="relative">
                    <div className="w-8 h-8 bg-yellow-200 border-2 border-black rounded-full flex items-center justify-center text-sm">👾</div>
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                  </div>
                  <span className="font-bold truncate">{user}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Live Data Profile Modal */}
        <AnimatePresence>
          {selectedProfile && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
              onClick={() => setSelectedProfile(null)}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm p-6 bg-white border-4 border-black rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] text-center relative"
              >
                {profileLoading ? (
                  <div className="py-10 text-xl font-black">Fetching Stats... 📡</div>
                ) : (
                  <>
                    <div className="flex items-center justify-center w-24 h-24 mx-auto mb-4 text-5xl bg-pink-300 border-4 border-black rounded-full shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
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
                      <div className="px-3 py-2 mb-4 text-xs font-bold bg-gray-100 border-2 border-black rounded-xl">
                        {selectedProfile.degree} {selectedProfile.graduationYear ? `• Class of ${selectedProfile.graduationYear}` : ''}
                      </div>
                    )}

                    {selectedProfile.bio && (
                      <p className="mb-4 text-sm font-medium italic text-gray-700">"{selectedProfile.bio}"</p>
                    )}

                    {(selectedProfile.studyGoals?.length > 0 || selectedProfile.techStack?.length > 0) && (
                      <div className="flex flex-wrap justify-center gap-2 mb-6">
                        {selectedProfile.studyGoals?.map((goal, i) => (
                          <span key={`goal-${i}`} className="px-2 py-1 text-xs font-bold bg-pink-200 border-2 border-black rounded-md">
                            {goal}
                          </span>
                        ))}
                        {selectedProfile.techStack?.map((tech, i) => (
                          <span key={`tech-${i}`} className="px-2 py-1 text-xs font-bold bg-yellow-200 border-2 border-black rounded-md">
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={() => setSelectedProfile(null)}
                      className="w-full px-4 py-3 font-black text-white transition-all bg-black border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                    >
                      Close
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