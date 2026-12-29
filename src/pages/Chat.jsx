import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Code2,
  CornerUpLeft,
  Flag,
  Globe,
  Hash,
  Lock,
  MessageSquare,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import Navbar from '../components/Navbar';
import AvatarBadge from '../components/AvatarBadge';
import UserProfileModal from '../components/UserProfileModal';
import ReportModal from '../components/ReportModal';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { apiFetch, getDmRoomName, getTokenPayload } from '../utils/auth';

function getChannelIcon(channel) {
  if (channel.department === 'CSE') return Code2;
  if (channel.department === 'BBA') return BarChart3;
  if (channel.name === 'General Chat') return Globe;
  return Hash;
}

// Format timestamps in the viewer's own local timezone (fixes UTC vs IST mismatch)
function formatMessageTime(msg) {
  if (msg?.createdAt) {
    const parsed = new Date(msg.createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  }
  return msg?.time || '';
}

function formatTypingLabel(users) {
  if (!users || users.length === 0) return '';
  if (users.length === 1) return `@${users[0]} is typing`;
  if (users.length === 2) return `@${users[0]} and @${users[1]} are typing`;
  return `${users.length} students are typing`;
}

export default function Chat() {
  const { socket, isConnected } = useSocket();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const username = useMemo(() => getTokenPayload()?.username || 'Student', []);
  const [channels, setChannels] = useState([]);
  const [friends, setFriends] = useState([]);
  const [activeTarget, setActiveTarget] = useState(null);
  const [currentMessage, setCurrentMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);

  // Typing indicators & reply-to-message state
  const [typingUsers, setTypingUsers] = useState([]);
  const [replyingTo, setReplyingTo] = useState(null); // { id, sender, text }
  const [highlightedId, setHighlightedId] = useState(null);

  const [showRequestModal, setShowRequestModal] = useState(false);
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [reqForm, setReqForm] = useState({ name: '', description: '', department: '' });

  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);

  const messagesEndRef = useRef(null);
  const activeRoomRef = useRef(null);
  const inputRef = useRef(null);
  const isTypingRef = useRef(false);
  const typingTimeoutRef = useRef(null);
  const highlightTimeoutRef = useRef(null);

  useEffect(() => {
    activeRoomRef.current = activeTarget?.roomName || null;
  }, [activeTarget]);

  const stopTypingEmit = useCallback((roomName = activeRoomRef.current) => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (isTypingRef.current && socket && roomName) {
      socket.emit('typing_stop', { roomName });
    }
    isTypingRef.current = false;
  }, [socket]);

  useEffect(() => {
    return () => {
      stopTypingEmit();
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    };
  }, [stopTypingEmit]);

  const loadChannels = useCallback(async () => {
    try {
      const res = await apiFetch('/api/channels');
      if (res.ok) {
        const data = await res.json();
        setChannels(data.channels || []);
      }
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    const loadInitial = async () => {
      await loadChannels();
      try {
        const res = await apiFetch('/api/users/profile');
        if (res.ok) {
          const data = await res.json();
          setFriends(data.friends || []);
        }
      } catch {
        // non-fatal
      }
    };
    loadInitial();
  }, [loadChannels]);

  const joinRoom = useCallback((target) => {
    if (!socket || !target?.roomName) return;
    stopTypingEmit();
    setMessages([]);
    setOnlineUsers([]);
    setTypingUsers([]);
    setReplyingTo(null);
    setActiveTarget(target);
    socket.emit('join_room', { roomName: target.roomName, leavePrevious: true });
  }, [socket, stopTypingEmit]);

  const dmQuery = searchParams.get('dm');
  useEffect(() => {
    if (!socket || !dmQuery || dmQuery === username) return;
    const roomName = getDmRoomName(username, dmQuery);
    if (activeRoomRef.current === roomName) return;
    joinRoom({ roomName, label: `@${dmQuery}`, type: 'dm', peer: dmQuery });
  }, [socket, dmQuery, username, joinRoom]);

  useEffect(() => {
    if (!socket) return undefined;

    const onHistory = (payload) => {
      const roomName = payload?.roomName;
      const history = Array.isArray(payload) ? payload : (payload?.messages || []);
      if (!roomName || roomName === activeRoomRef.current) {
        setMessages(history);
      }
    };

    const onMessage = (data) => {
      if (data?.roomName === activeRoomRef.current) {
        setMessages((prev) => [...prev, data]);
        if (data?.sender) {
          setTypingUsers((prev) => prev.filter((u) => u !== data.sender));
        }
      }
    };

    const onMessageDeleted = ({ roomName, messageId }) => {
      if (roomName === activeRoomRef.current) {
        setMessages((prev) => prev.filter((m) => String(m.id) !== String(messageId)));
        setReplyingTo((prev) => (prev && String(prev.id) === String(messageId) ? null : prev));
      }
    };

    const onUserTyping = ({ roomName, username: typingName }) => {
      if (roomName !== activeRoomRef.current || !typingName || typingName === username) return;
      setTypingUsers((prev) => (prev.includes(typingName) ? prev : [...prev, typingName]));
    };

    const onUserStopTyping = ({ roomName, username: typingName }) => {
      if (roomName !== activeRoomRef.current || !typingName) return;
      setTypingUsers((prev) => prev.filter((u) => u !== typingName));
    };

    const onUsers = (users) => {
      setOnlineUsers(Array.isArray(users) ? users : []);
    };

    const onRoomError = (err) => {
      showToast(err?.message || 'Could not access that room.', 'error');
    };

    const onChannelsUpdated = () => {
      loadChannels();
    };

    const onReconnect = () => {
      if (activeRoomRef.current) {
        socket.emit('join_room', { roomName: activeRoomRef.current, leavePrevious: true });
      }
    };

    socket.on('chat_history', onHistory);
    socket.on('receive_message', onMessage);
    socket.on('message_deleted', onMessageDeleted);
    socket.on('user_typing', onUserTyping);
    socket.on('user_stop_typing', onUserStopTyping);
    socket.on('users_update', onUsers);
    socket.on('room_error', onRoomError);
    socket.on('channels_updated', onChannelsUpdated);
    socket.on('connect', onReconnect);

    return () => {
      socket.off('chat_history', onHistory);
      socket.off('receive_message', onMessage);
      socket.off('message_deleted', onMessageDeleted);
      socket.off('user_typing', onUserTyping);
      socket.off('user_stop_typing', onUserStopTyping);
      socket.off('users_update', onUsers);
      socket.off('room_error', onRoomError);
      socket.off('channels_updated', onChannelsUpdated);
      socket.off('connect', onReconnect);
      if (activeRoomRef.current) {
        socket.emit('leave_room', activeRoomRef.current);
      }
    };
  }, [socket, showToast, loadChannels, username]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  const leaveRoom = () => {
    stopTypingEmit();
    if (socket && activeTarget?.roomName) {
      socket.emit('leave_room', activeTarget.roomName);
    }
    setActiveTarget(null);
    setMessages([]);
    setOnlineUsers([]);
    setTypingUsers([]);
    setReplyingTo(null);
    if (dmQuery) setSearchParams({}, { replace: true });
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setCurrentMessage(value);

    const roomName = activeTarget?.roomName;
    if (!socket || !roomName) return;

    if (!value.trim()) {
      stopTypingEmit(roomName);
      return;
    }

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit('typing_start', { roomName });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      stopTypingEmit(roomName);
    }, 1800);
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!socket || !activeTarget?.roomName || !currentMessage.trim()) return;

    socket.emit('send_message', {
      roomName: activeTarget.roomName,
      text: currentMessage.trim(),
      replyTo: replyingTo
        ? {
            id: String(replyingTo.id),
            sender: replyingTo.sender,
            text: replyingTo.text.slice(0, 140)
          }
        : null
    });

    stopTypingEmit(activeTarget.roomName);
    setCurrentMessage('');
    setReplyingTo(null);
  };

  const handleStartReply = (msg) => {
    if (!msg?.id) return;
    setReplyingTo({
      id: String(msg.id),
      sender: msg.sender,
      text: msg.text
    });
    inputRef.current?.focus();
  };

  const scrollToMessage = (messageId) => {
    if (!messageId) return;
    const el = document.getElementById(`msg-${messageId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedId(String(messageId));
    if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    highlightTimeoutRef.current = setTimeout(() => setHighlightedId(null), 1500);
  };

  const handleUnsend = (msg) => {
    if (!socket || !activeTarget?.roomName || !msg?.id) return;
    socket.emit('delete_message', {
      roomName: activeTarget.roomName,
      messageId: msg.id
    });
  };

  const handleChannelClick = (channel) => {
    if (!channel.canAccess) {
      showToast(
        `Only ${channel.department} students can join #${channel.name}. Set your Degree in Profile to unlock.`,
        'error',
        4500
      );
      return;
    }
    if (dmQuery) setSearchParams({}, { replace: true });
    joinRoom({ roomName: channel.name, label: `# ${channel.name}`, type: 'channel' });
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (reqSubmitting) return;
    setReqSubmitting(true);
    try {
      const res = await apiFetch('/api/channels/request', {
        method: 'POST',
        body: JSON.stringify(reqForm)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(data.message || 'Channel requested.', 'success', 4500);
        setReqForm({ name: '', description: '', department: '' });
        setShowRequestModal(false);
        loadChannels();
      } else {
        showToast(data.message || 'Could not request channel.', 'error');
      }
    } catch {
      showToast('Server error submitting request.', 'error');
    } finally {
      setReqSubmitting(false);
    }
  };

  const handleProfileClick = async (targetUsername) => {
    setProfileLoading(true);
    setSelectedProfile({ username: targetUsername });
    try {
      const response = await apiFetch(`/api/users/public/${encodeURIComponent(targetUsername)}`);
      if (response.ok) {
        setSelectedProfile(await response.json());
      } else {
        showToast('Could not load user profile.', 'error');
        setSelectedProfile(null);
      }
    } catch {
      showToast('Network error loading profile.', 'error');
      setSelectedProfile(null);
    } finally {
      setProfileLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-canvas text-black pb-20 md:pb-0">
      <Navbar />

      <main className="flex flex-col flex-grow w-full max-w-7xl px-3 py-4 mx-auto md:px-6 md:py-5 h-[calc(100vh-140px)] md:h-[calc(100vh-76px)]">
        <div className="flex flex-col h-full overflow-hidden bg-white border-[4px] border-black md:flex-row rounded-3xl shadow-[8px_8px_0_0_#000]">
          {/* LEFT: Channels & DMs */}
          <div className={`flex-col md:w-1/4 border-b-[3px] md:border-b-0 md:border-r-[3px] border-black bg-[#F4F4F0] p-4 overflow-y-auto ${activeTarget ? 'hidden md:flex' : 'flex h-full'}`}>
            <div className="flex items-center justify-between mb-5 px-1">
              <h2 className="text-xl font-bold">Comms Hub</h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase border-2 border-black rounded-full ${
                  isConnected ? 'bg-[#A3E635]' : 'bg-[#FFE600]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-700' : 'bg-yellow-700 animate-pulse'}`} />
                {isConnected ? 'Live' : 'Sync'}
              </span>
            </div>

            <div className="flex items-center justify-between mb-2 px-1">
              <p className="font-mono text-[10px] font-bold tracking-widest text-gray-500 uppercase">
                Campus Channels
              </p>
              <button
                onClick={() => setShowRequestModal(true)}
                className="inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-bold uppercase bg-white border-2 border-black rounded-full hover:bg-[#FFE600] transition-colors"
                title="Request a new channel"
              >
                <Plus className="w-3 h-3" strokeWidth={2.5} />
                Request
              </button>
            </div>

            <div className="flex flex-col gap-2.5 mb-6">
              {channels.map((ch) => {
                const Icon = getChannelIcon(ch);
                const isActive = activeTarget?.roomName === ch.name;
                return (
                  <button
                    key={ch._id || ch.name}
                    onClick={() => handleChannelClick(ch)}
                    className={`flex items-center justify-between gap-2 p-3 text-left transition-all border-2 border-black rounded-2xl ${
                      !ch.canAccess
                        ? 'bg-gray-200 text-gray-500 opacity-80'
                        : isActive
                          ? `${ch.color} shadow-none translate-x-[2px] translate-y-[2px]`
                          : 'bg-white hover:bg-gray-100 shadow-[3px_3px_0_0_#000]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-5 h-5 flex-shrink-0" strokeWidth={2.5} />
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">{ch.name}</div>
                        <div className="text-[11px] font-medium text-black/60 truncate">
                          {ch.description || (ch.department ? `${ch.department} only` : 'Open channel')}
                        </div>
                      </div>
                    </div>
                    {!ch.canAccess && (
                      <Lock className="w-4 h-4 flex-shrink-0 text-gray-600" strokeWidth={2.5} />
                    )}
                  </button>
                );
              })}
            </div>

            <p className="mb-2 px-1 font-mono text-[10px] font-bold tracking-widest text-gray-500 uppercase">
              Direct Messages ({friends.length})
            </p>
            <div className="flex flex-col gap-2">
              {friends.length === 0 ? (
                <p className="p-3 text-xs font-medium text-gray-500 bg-white border-2 border-dashed border-gray-300 rounded-xl">
                  Add buddies in Buddy Finder to unlock private DMs.
                </p>
              ) : (
                friends.map((friend) => {
                  const roomName = getDmRoomName(username, friend);
                  const isActive = activeTarget?.roomName === roomName;
                  return (
                    <button
                      key={friend}
                      onClick={() => {
                        setSearchParams({ dm: friend }, { replace: true });
                        joinRoom({ roomName, label: `@${friend}`, type: 'dm', peer: friend });
                      }}
                      className={`flex items-center gap-2.5 p-2.5 text-left transition-all border-2 border-black rounded-2xl ${
                        isActive
                          ? 'bg-[#00E5FF] shadow-none translate-x-[2px] translate-y-[2px]'
                          : 'bg-white hover:bg-gray-100 shadow-[3px_3px_0_0_#000]'
                      }`}
                    >
                      <AvatarBadge name={friend} className="w-8 h-8 text-xs rounded-full" />
                      <span className="text-sm font-bold truncate">@{friend}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* CENTER: Conversation Stream */}
          <div className={`flex-col flex-grow bg-white min-w-0 ${!activeTarget ? 'hidden md:flex' : 'flex h-full'}`}>
            {!activeTarget ? (
              <div className="flex flex-col items-center justify-center h-full p-10 text-center bg-canvas">
                <div className="w-20 h-20 mb-4 bg-[#FF90E8] border-[3px] border-black rounded-3xl shadow-[5px_5px_0_0_#000] flex items-center justify-center">
                  <MessageSquare className="w-9 h-9" strokeWidth={2.5} />
                </div>
                <h3 className="text-2xl font-bold">Pick a channel or DM</h3>
                <p className="mt-1 text-sm font-medium text-gray-600">
                  Reply to specific messages, see live typing, and unsend anytime.
                </p>
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b-[3px] border-black bg-[#FFE600] md:px-6">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={leaveRoom}
                      className="px-3 py-1 text-xs font-bold bg-white border-2 border-black rounded-lg md:hidden shadow-[2px_2px_0_0_#000]"
                    >
                      ← Back
                    </button>
                    <h3
                      onClick={() => activeTarget.type === 'dm' && handleProfileClick(activeTarget.peer)}
                      className={`text-lg md:text-xl font-bold truncate ${activeTarget.type === 'dm' ? 'cursor-pointer hover:underline' : ''}`}
                    >
                      {activeTarget.label}
                    </h3>
                    <span className="hidden sm:inline-block px-2 py-0.5 font-mono text-[10px] font-bold uppercase bg-white border-2 border-black rounded-full">
                      {onlineUsers.length} online
                    </span>
                  </div>
                  <button
                    onClick={leaveRoom}
                    className="hidden px-3.5 py-1.5 text-xs font-bold uppercase text-white bg-black rounded-xl md:block nb-btn-lime"
                  >
                    Leave
                  </button>
                </div>

                {/* Messages */}
                <div className="flex flex-col flex-grow p-4 overflow-y-auto md:p-6 gap-3.5 bg-[#FAFAF7]">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center opacity-60">
                      <p className="text-base font-bold text-gray-500">
                        Start the conversation in {activeTarget.label}.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg, idx) => {
                      const isMine = msg.sender === username;
                      const isHighlighted = msg.id && String(msg.id) === highlightedId;
                      return (
                        <motion.div
                          key={msg.id || idx}
                          id={msg.id ? `msg-${msg.id}` : undefined}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`group flex gap-2.5 max-w-[88%] md:max-w-[74%] rounded-2xl transition-colors ${
                            isMine ? 'self-end flex-row-reverse' : 'self-start'
                          } ${isHighlighted ? 'ring-4 ring-[#FFE600] bg-[#FFE600]/20 p-1' : ''}`}
                        >
                          {!isMine && (
                            <button
                              onClick={() => handleProfileClick(msg.sender)}
                              className="self-end flex-shrink-0"
                              title={`View @${msg.sender}`}
                            >
                              <AvatarBadge name={msg.sender} className="w-9 h-9 text-xs rounded-full shadow-[2px_2px_0_0_#000]" />
                            </button>
                          )}
                          <div className={`flex flex-col min-w-0 ${isMine ? 'items-end' : 'items-start'}`}>
                            <div className="flex items-center gap-2 mb-0.5 px-1">
                              {!isMine && (
                                <button
                                  onClick={() => handleProfileClick(msg.sender)}
                                  className="text-xs font-bold hover:underline"
                                >
                                  @{msg.sender}
                                </button>
                              )}
                              <span className="font-mono text-[10px] font-medium text-gray-400">
                                {formatMessageTime(msg)}
                              </span>
                              {msg.id && (
                                <button
                                  onClick={() => handleStartReply(msg)}
                                  title="Reply to message"
                                  className="opacity-70 group-hover:opacity-100 text-gray-500 hover:text-black transition-opacity"
                                >
                                  <CornerUpLeft className="w-3 h-3" strokeWidth={2.5} />
                                </button>
                              )}
                              {isMine && msg.id && (
                                <button
                                  onClick={() => handleUnsend(msg)}
                                  title="Unsend message"
                                  className="opacity-70 group-hover:opacity-100 text-gray-500 hover:text-red-600 transition-opacity"
                                >
                                  <Trash2 className="w-3 h-3" strokeWidth={2.5} />
                                </button>
                              )}
                              {!isMine && activeTarget.type === 'channel' && msg.id && (
                                <button
                                  onClick={() => setReportTarget({
                                    targetType: 'message',
                                    targetId: msg.id,
                                    preview: msg.text
                                  })}
                                  title="Report message"
                                  className="text-gray-400 hover:text-red-600 transition-colors"
                                >
                                  <Flag className="w-3 h-3" strokeWidth={2.5} />
                                </button>
                              )}
                            </div>

                            <div
                              className={`px-4 py-2.5 text-sm font-medium border-2 border-black rounded-2xl break-words shadow-[3px_3px_0_0_#000] max-w-full ${
                                isMine ? 'bg-[#A3E635] rounded-br-sm' : 'bg-white rounded-bl-sm'
                              }`}
                            >
                              {msg.replyTo && (
                                <button
                                  type="button"
                                  onClick={() => scrollToMessage(msg.replyTo.id)}
                                  className={`w-full text-left mb-2 px-2.5 py-1.5 rounded-xl border-l-4 border-black text-xs transition-opacity hover:opacity-80 ${
                                    isMine ? 'bg-black/10' : 'bg-[#F4F4F0]'
                                  }`}
                                >
                                  <div className="font-bold text-[10px] uppercase tracking-wider">
                                    @{msg.replyTo.sender}
                                  </div>
                                  <div className="truncate opacity-80">{msg.replyTo.text}</div>
                                </button>
                              )}
                              <div>{msg.text}</div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}

                  {/* WhatsApp-style Live Typing Indicator */}
                  <AnimatePresence>
                    {typingUsers.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        className="self-start inline-flex items-center gap-2.5 px-3.5 py-2 bg-white border-2 border-black rounded-2xl rounded-bl-sm shadow-[2px_2px_0_0_#000]"
                      >
                        <div className="flex items-center gap-1">
                          {[0, 1, 2].map((dot) => (
                            <motion.span
                              key={dot}
                              animate={{ y: [0, -4, 0] }}
                              transition={{
                                duration: 0.65,
                                repeat: Infinity,
                                delay: dot * 0.14
                              }}
                              className="w-1.5 h-1.5 bg-black rounded-full"
                            />
                          ))}
                        </div>
                        <span className="font-mono text-[11px] font-bold text-gray-700">
                          {formatTypingLabel(typingUsers)}
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div ref={messagesEndRef} />
                </div>

                {/* Quoted Reply Bar Above Composer */}
                <AnimatePresence>
                  {replyingTo && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden border-t-[3px] border-black bg-[#FFE600]/60"
                    >
                      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CornerUpLeft className="w-4 h-4 flex-shrink-0" strokeWidth={2.5} />
                          <div className="min-w-0">
                            <div className="font-mono text-[10px] font-extrabold uppercase">
                              Replying to @{replyingTo.sender}
                            </div>
                            <div className="text-xs font-medium text-black/80 truncate">
                              {replyingTo.text}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReplyingTo(null)}
                          className="p-1 bg-white border-2 border-black rounded-lg flex-shrink-0"
                          title="Cancel reply"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Composer */}
                <form onSubmit={sendMessage} className="flex p-3 md:p-4 border-t-[3px] border-black bg-[#F4F4F0] gap-2.5">
                  <input
                    ref={inputRef}
                    type="text"
                    maxLength={1000}
                    value={currentMessage}
                    onChange={handleInputChange}
                    placeholder={replyingTo ? `Reply to @${replyingTo.sender}...` : `Message ${activeTarget.label}...`}
                    className="flex-grow min-w-0 px-4 py-3 text-sm font-medium bg-white border-[3px] border-black outline-none rounded-2xl focus:shadow-[3px_3px_0_0_#A3E635]"
                  />
                  <button
                    type="submit"
                    disabled={!currentMessage.trim() || !isConnected}
                    className="flex-shrink-0 px-5 py-3 text-sm font-bold uppercase text-white bg-black rounded-2xl nb-btn-lime disabled:opacity-50"
                  >
                    Send
                  </button>
                </form>
              </>
            )}
          </div>

          {/* RIGHT: Online Members */}
          <div className={`hidden lg:flex flex-col w-1/5 border-l-[3px] border-black bg-[#F4F4F0] p-4 ${activeTarget ? 'block' : 'hidden'}`}>
            <h3 className="mb-4 font-mono text-[11px] font-bold tracking-widest text-gray-500 uppercase">
              Online — {onlineUsers.length}
            </h3>
            <div className="flex flex-col gap-2 overflow-y-auto">
              {onlineUsers.map((user) => (
                <button
                  key={user}
                  onClick={() => handleProfileClick(user)}
                  className="flex items-center gap-2.5 p-2 text-left transition-colors rounded-xl hover:bg-white border-2 border-transparent hover:border-black"
                >
                  <div className="relative flex-shrink-0">
                    <AvatarBadge name={user} className="w-8 h-8 text-xs rounded-full" />
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full" />
                  </div>
                  <span className="text-sm font-bold truncate">@{user}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Request Channel Modal */}
        <AnimatePresence>
          {showRequestModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRequestModal(false)}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            >
              <motion.div
                initial={{ scale: 0.94, y: 14 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.94, y: 14 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md p-6 bg-white border-4 border-black rounded-3xl shadow-[10px_10px_0_0_#000]"
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold">Request a Channel</h2>
                  <button
                    onClick={() => setShowRequestModal(false)}
                    className="p-1.5 border-2 border-black rounded-xl hover:bg-gray-100"
                  >
                    <X className="w-4 h-4" strokeWidth={2.5} />
                  </button>
                </div>

                <form onSubmit={handleRequestSubmit} className="flex flex-col gap-3.5">
                  <div>
                    <label className="block mb-1 text-xs font-bold uppercase tracking-wider">Channel Name</label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={reqForm.name}
                      onChange={(e) => setReqForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="e.g., AI ML Lab or Placement Prep"
                      className="w-full px-4 py-2.5 text-sm font-medium bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block mb-1 text-xs font-bold uppercase tracking-wider">Description</label>
                    <input
                      type="text"
                      maxLength={120}
                      value={reqForm.description}
                      onChange={(e) => setReqForm((f) => ({ ...f, description: e.target.value }))}
                      placeholder="What will students discuss here?"
                      className="w-full px-4 py-2.5 text-sm font-medium bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block mb-1 text-xs font-bold uppercase tracking-wider">Who Can Access?</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: 'Everyone', value: '' },
                        { label: 'CSE Only', value: 'CSE' },
                        { label: 'BBA Only', value: 'BBA' }
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setReqForm((f) => ({ ...f, department: opt.value }))}
                          className={`py-2 text-xs font-bold uppercase border-2 border-black rounded-xl ${
                            reqForm.department === opt.value
                              ? 'bg-[#A3E635] shadow-none translate-y-[1px]'
                              : 'bg-white shadow-[2px_2px_0_0_#000]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="text-[11px] font-medium text-gray-500">
                    Requests go to the Admin Panel for approval before appearing in Chat.
                  </p>

                  <button
                    type="submit"
                    disabled={reqSubmitting}
                    className="w-full py-3 text-sm font-bold uppercase text-white bg-black rounded-2xl nb-btn-lime disabled:opacity-60"
                  >
                    {reqSubmitting ? 'Submitting...' : 'Submit Request'}
                  </button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <UserProfileModal
          profile={selectedProfile}
          loading={profileLoading}
          onClose={() => setSelectedProfile(null)}
          onProfileChange={(updated) => setSelectedProfile(updated)}
        />

        <ReportModal
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onReported={(data) => {
            if (data?.autoHidden && reportTarget?.targetId) {
              setMessages((prev) => prev.filter((m) => String(m.id) !== String(reportTarget.targetId)));
            }
          }}
        />
      </main>
    </div>
  );
}
