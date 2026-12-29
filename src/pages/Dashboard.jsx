import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  Flame,
  FolderKanban,
  Inbox,
  Link2,
  MapPin,
  MessageSquare,
  Radio,
  Star,
  Timer,
  Users,
  Zap
} from 'lucide-react';
import Navbar from '../components/Navbar';
import AvatarBadge from '../components/AvatarBadge';
import { apiFetch } from '../utils/auth';
import { useToast } from '../context/ToastContext';
import { useSocket } from '../context/SocketContext';

const QUICK_TOPICS = ['DBMS', 'OS', 'DSA', 'CN', 'React', 'Math'];
const EXAM_STORAGE_KEY = 'the_index_exam_countdown';

function loadSavedExam() {
  try {
    const raw = localStorage.getItem(EXAM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.name && parsed?.date) return parsed;
  } catch {
    // ignore storage errors
  }
  return null;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { socket } = useSocket();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [chatActivity, setChatActivity] = useState({ totalActive: 0, rooms: [] });

  const [exam, setExam] = useState(() => loadSavedExam());
  const [editingExam, setEditingExam] = useState(false);
  const [examDraft, setExamDraft] = useState(() => loadSavedExam() || { name: '', date: '' });
  const [nowTs, setNowTs] = useState(() => Date.now());

  const fetchProfile = useCallback(async () => {
    try {
      const response = await apiFetch('/api/users/profile');
      if (response.ok) {
        const data = await response.json();
        setUserData(data);
        setError('');
      } else {
        const data = await response.json().catch(() => ({}));
        setError(data.message || 'Could not load your profile.');
      }
    } catch {
      setError('Cannot connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      try {
        const response = await apiFetch('/api/users/profile');
        if (!active) return;
        if (response.ok) {
          const data = await response.json();
          setUserData(data);
          setError('');
        } else {
          const data = await response.json().catch(() => ({}));
          setError(data.message || 'Could not load your profile.');
        }
      } catch {
        if (active) setError('Cannot connect to server. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  // Load initial active chatroom count and keep it live via Socket.io
  useEffect(() => {
    let active = true;
    const loadActivity = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/chat-activity`);
        if (active && res.ok) {
          const data = await res.json();
          setChatActivity({
            totalActive: Number(data.totalActive) || 0,
            rooms: Array.isArray(data.rooms) ? data.rooms : []
          });
        }
      } catch {
        // non-fatal
      }
    };
    loadActivity();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!socket) return undefined;
    const onActivityUpdate = (data) => {
      setChatActivity({
        totalActive: Number(data?.totalActive) || 0,
        rooms: Array.isArray(data?.rooms) ? data.rooms : []
      });
    };
    socket.on('chat_activity_update', onActivityUpdate);
    return () => socket.off('chat_activity_update', onActivityUpdate);
  }, [socket]);

  const handleAccept = async (targetUsername) => {
    try {
      const response = await apiFetch('/api/users/accept-friend', {
        method: 'POST',
        body: JSON.stringify({ targetUsername })
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        showToast(`Connected with @${targetUsername}.`, 'success');
        fetchProfile();
      } else {
        showToast(data.message || 'Failed to accept request.', 'error');
      }
    } catch {
      showToast('Server error while accepting request.', 'error');
    }
  };

  const handleReject = async (targetUsername) => {
    try {
      const response = await apiFetch('/api/users/reject-friend', {
        method: 'POST',
        body: JSON.stringify({ targetUsername })
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        showToast(`Declined @${targetUsername}.`, 'info');
        fetchProfile();
      } else {
        showToast(data.message || 'Failed to decline request.', 'error');
      }
    } catch {
      showToast('Server error while declining request.', 'error');
    }
  };

  const saveExam = (e) => {
    e.preventDefault();
    if (!examDraft.name.trim() || !examDraft.date) return;
    const saved = { name: examDraft.name.trim().slice(0, 32), date: examDraft.date };
    localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(saved));
    setExam(saved);
    setNowTs(Date.now());
    setEditingExam(false);
    showToast('Exam countdown pinned! Lock in.', 'success');
  };

  const daysUntilExam = useMemo(() => {
    if (!exam?.date) return null;
    const target = new Date(`${exam.date}T09:00:00`).getTime();
    const diff = target - nowTs;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }, [exam, nowTs]);

  const profileCompletion = useMemo(() => {
    if (!userData) return 0;
    const checks = [
      Boolean(userData.displayName),
      Boolean(userData.degree),
      Boolean(userData.graduationYear),
      Boolean(userData.bio),
      (userData.studyGoals?.length || 0) > 0,
      (userData.techStack?.length || 0) > 0
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [userData]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 bg-canvas">
        <div className="w-16 h-16 bg-[#A3E635] border-[4px] border-black rounded-2xl shadow-[5px_5px_0_0_#000] flex items-center justify-center animate-bounce">
          <Zap className="w-8 h-8" strokeWidth={2.5} />
        </div>
        <p className="font-mono text-sm font-bold uppercase tracking-widest">Loading Headquarters...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-canvas text-black pb-24 md:pb-12">
      <Navbar />

      <main className="flex flex-col flex-grow w-full max-w-7xl px-4 py-6 mx-auto md:px-8 md:py-10">
        {/* TOP HERO STATUS BAR */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-5 md:p-7 mb-7 bg-dark-grid text-white border-[3px] border-black rounded-3xl shadow-[7px_7px_0_0_#A3E635] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5"
        >
          <div className="flex items-center gap-4 min-w-0">
            <AvatarBadge
              name={userData?.displayName || userData?.username}
              avatarUrl={userData?.avatarUrl}
              className="w-16 h-16 md:w-20 md:h-20 text-2xl md:text-3xl rounded-2xl"
              borderClass="border-[3px] border-[#A3E635]"
            />

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#A3E635]">
                  Command HQ
                </span>
                {userData?.campusName && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold bg-[#FFE600] text-black rounded-full">
                    <MapPin className="w-3 h-3" strokeWidth={2.5} />
                    {userData.campusName}
                  </span>
                )}
              </div>
              <h1 className="text-2xl md:text-4xl font-bold tracking-tight truncate">
                Yo, {userData?.displayName || userData?.username}.
              </h1>
              <p className="text-sm font-medium text-gray-400">
                @{userData?.username} • Ready to lock in?
              </p>
            </div>
          </div>

          {/* Live Stat Pills + Instant Action */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2.5 bg-[#A3E635] text-black border-[3px] border-black rounded-2xl">
              <div className="font-mono text-2xl font-extrabold leading-none tabular-nums">
                {userData?.streakCount ?? 0}d
              </div>
              <div className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider mt-0.5">
                <Flame className="w-3 h-3 fill-black" strokeWidth={2.5} />
                Streak
              </div>
            </div>

            <div className="px-4 py-2.5 bg-[#FFE600] text-black border-[3px] border-black rounded-2xl">
              <div className="font-mono text-2xl font-extrabold leading-none tabular-nums">
                {userData?.karma ?? 10}
              </div>
              <div className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider mt-0.5">
                <Star className="w-3 h-3 fill-black" strokeWidth={2.5} />
                Karma
              </div>
            </div>

            <div className="px-4 py-2.5 bg-[#00E5FF] text-black border-[3px] border-black rounded-2xl">
              <div className="font-mono text-2xl font-extrabold leading-none tabular-nums">
                {userData?.friends?.length ?? 0}
              </div>
              <div className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider mt-0.5">
                <Users className="w-3 h-3" strokeWidth={2.5} />
                Buddies
              </div>
            </div>

            <button
              onClick={() => navigate('/pomodoro')}
              className="px-5 py-4 text-sm md:text-base font-bold text-black uppercase bg-[#A3E635] border-[3px] border-black rounded-2xl shadow-[4px_4px_0_0_#fff] hover:translate-x-[1px] hover:translate-y-[1px] transition-transform"
            >
              Lock In Now →
            </button>
          </div>
        </motion.div>

        {error && (
          <div className="p-4 mb-6 font-bold text-red-900 bg-red-200 border-[3px] border-black rounded-2xl shadow-[4px_4px_0_0_#000]">
            {error}
          </div>
        )}

        {/* LIVE CHATROOMS ACTIVITY CONTAINER */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => navigate('/chat')}
          className="mb-7 p-4 md:p-5 bg-white rounded-2xl nb-card nb-card-hover cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 flex-shrink-0 bg-[#FF90E8] border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000] flex items-center justify-center relative">
              <Radio className="w-6 h-6" strokeWidth={2.5} />
              <span
                className={`absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-black ${
                  chatActivity.totalActive > 0 ? 'bg-[#A3E635] animate-pulse' : 'bg-gray-300'
                }`}
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-2xl font-extrabold leading-none tabular-nums">
                  {chatActivity.totalActive}
                </span>
                <span className="text-sm md:text-base font-bold">
                  {chatActivity.totalActive === 1
                    ? 'student active in chatrooms'
                    : 'students active in chatrooms'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                {chatActivity.rooms.length > 0 ? (
                  chatActivity.rooms.map((room) => (
                    <span
                      key={room.name}
                      className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase bg-[#F4F4F0] border-2 border-black rounded-full"
                    >
                      #{room.name}: {room.count}
                    </span>
                  ))
                ) : (
                  <span className="font-mono text-[11px] font-medium text-gray-500">
                    Channels are quiet right now — start a conversation.
                  </span>
                )}
              </div>
            </div>
          </div>

          <span className="flex-shrink-0 px-4 py-2 text-xs font-bold uppercase text-white bg-black rounded-xl border-2 border-black shadow-[3px_3px_0_0_#A3E635] text-center">
            Open Chat →
          </span>
        </motion.div>

        {/* PROFILE COMPLETION NUDGE (XP BAR) */}
        {profileCompletion < 100 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => navigate('/profile')}
            className="mb-7 p-4 md:p-5 bg-white rounded-2xl nb-card nb-card-hover cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex-grow">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-bold">Power up your Student ID for sharper buddy matches</span>
                <span className="font-mono text-xs font-extrabold">{profileCompletion}%</span>
              </div>
              <div className="w-full h-3 bg-gray-200 border-2 border-black rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#A3E635] transition-all duration-500"
                  style={{ width: `${profileCompletion}%` }}
                />
              </div>
            </div>
            <span className="flex-shrink-0 px-4 py-2 text-xs font-bold uppercase bg-[#FFE600] border-2 border-black rounded-xl">
              Complete ID →
            </span>
          </motion.div>
        )}

        {/* MAIN BENTO GRID */}
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
          {/* LEFT 8 COLS: Applications Bento + Exam Countdown */}
          <div className="flex flex-col gap-6 lg:col-span-8">
            {/* BIG HERO TILE: FOCUS ARENA WITH 1-TAP TOPIC LAUNCHERS */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="p-6 md:p-7 bg-[#A3E635] rounded-3xl nb-card relative overflow-hidden"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 mb-3 font-mono text-[10px] font-bold uppercase bg-black text-[#A3E635] rounded-full">
                    <span className="w-2 h-2 bg-[#A3E635] rounded-full animate-pulse" />
                    1-Tap Launch
                  </span>
                  <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Focus Arena.</h2>
                  <p className="mt-1 text-sm md:text-base font-medium text-black/80">
                    Pick a subject pill and drop straight into the synced campus Pomodoro room.
                  </p>
                </div>
                <button
                  onClick={() => navigate('/pomodoro')}
                  className="flex-shrink-0 w-16 h-16 bg-white border-[3px] border-black rounded-2xl shadow-[4px_4px_0_0_#000] flex items-center justify-center hover:-rotate-6 transition-transform"
                >
                  <Timer className="w-8 h-8" strokeWidth={2.5} />
                </button>
              </div>

              {/* 1-Tap Subject Pills */}
              <div className="flex flex-wrap gap-2">
                {QUICK_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    onClick={() => navigate(`/pomodoro?topic=${encodeURIComponent(topic)}`)}
                    className="px-4 py-2 text-xs md:text-sm font-bold bg-white rounded-xl nb-btn"
                  >
                    + {topic}
                  </button>
                ))}
                <button
                  onClick={() => navigate('/pomodoro')}
                  className="px-4 py-2 text-xs md:text-sm font-bold text-white bg-black rounded-xl border-[3px] border-black shadow-[4px_4px_0_0_#fff] hover:translate-x-[1px] hover:translate-y-[1px] transition-transform"
                >
                  Custom Topic →
                </button>
              </div>
            </motion.div>

            {/* 2x2 SECONDARY BENTO TILES */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div
                onClick={() => navigate('/pulse')}
                className="p-6 bg-[#FFE600] rounded-3xl nb-card nb-card-hover cursor-pointer flex flex-col justify-between min-h-[175px]"
              >
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 bg-white border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000] flex items-center justify-center">
                    <Activity className="w-6 h-6" strokeWidth={2.5} />
                  </div>
                  <span className="font-mono text-[10px] font-bold uppercase px-2 py-1 bg-black text-[#A3E635] rounded-full">
                    Live Feed
                  </span>
                </div>
                <div className="mt-5">
                  <h3 className="text-xl font-bold">Campus Pulse</h3>
                  <p className="mt-1 text-sm font-medium text-black/80">
                    Focus wins, quick polls, doubts & weekly league.
                  </p>
                </div>
              </div>

              <div
                onClick={() => navigate('/vault')}
                className="p-6 bg-white rounded-3xl nb-card nb-card-hover cursor-pointer flex flex-col justify-between min-h-[175px]"
              >
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 bg-[#A3E635] border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000] flex items-center justify-center">
                    <FolderKanban className="w-6 h-6" strokeWidth={2.5} />
                  </div>
                  <span className="font-mono text-[10px] font-bold uppercase px-2 py-1 bg-[#A3E635] border-2 border-black rounded-full">
                    Vault
                  </span>
                </div>
                <div className="mt-5">
                  <h3 className="text-xl font-bold">Projects & Notes</h3>
                  <p className="mt-1 text-sm font-medium text-gray-600">
                    Share builds, PYQs, cheat sheets & study guides.
                  </p>
                </div>
              </div>

              <div
                onClick={() => navigate('/buddy-finder')}
                className="p-6 bg-[#00E5FF] rounded-3xl nb-card nb-card-hover cursor-pointer flex flex-col justify-between min-h-[175px]"
              >
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 bg-white border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000] flex items-center justify-center">
                    <Users className="w-6 h-6" strokeWidth={2.5} />
                  </div>
                  <span className="font-mono text-[10px] font-bold uppercase px-2 py-1 bg-white border-2 border-black rounded-full">
                    Radar
                  </span>
                </div>
                <div className="mt-5">
                  <h3 className="text-xl font-bold">Buddy Finder</h3>
                  <p className="mt-1 text-sm font-medium text-black/80">
                    Ranked matches by shared goals, stack & degree.
                  </p>
                </div>
              </div>

              <div
                onClick={() => navigate('/chat')}
                className="p-6 bg-[#FF90E8] rounded-3xl nb-card nb-card-hover cursor-pointer flex flex-col justify-between min-h-[175px]"
              >
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 bg-white border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000] flex items-center justify-center">
                    <MessageSquare className="w-6 h-6" strokeWidth={2.5} />
                  </div>
                  <span className="font-mono text-[10px] font-bold uppercase px-2 py-1 bg-white border-2 border-black rounded-full">
                    Saved
                  </span>
                </div>
                <div className="mt-5">
                  <h3 className="text-xl font-bold">Comms Hub</h3>
                  <p className="mt-1 text-sm font-medium text-black/80">
                    Campus channels & private 1:1 DMs.
                  </p>
                </div>
              </div>
            </div>

            {/* EXAM COUNTDOWN WIDGET (LOSS AVERSION HOOK) */}
            <div className="p-5 md:p-6 bg-[#FFE600] rounded-3xl nb-card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/70">
                    Next Deadline
                  </span>
                  {exam && !editingExam ? (
                    <div className="flex flex-wrap items-baseline gap-3 mt-1">
                      <h3 className="text-2xl font-bold">{exam.name}</h3>
                      <span className="font-mono text-lg font-extrabold px-3 py-0.5 bg-black text-[#FFE600] rounded-lg">
                        {daysUntilExam !== null && daysUntilExam > 0
                          ? `${daysUntilExam}d left`
                            : daysUntilExam === 0
                              ? 'TODAY'
                              : 'Passed'}
                      </span>
                    </div>
                  ) : (
                    <h3 className="text-xl font-bold mt-0.5">Pin your next exam countdown</h3>
                  )}
                </div>

                {!editingExam && (
                  <button
                    onClick={() => {
                      setExamDraft(exam || { name: '', date: '' });
                      setEditingExam(true);
                    }}
                    className="px-4 py-2 text-xs font-bold uppercase bg-white rounded-xl nb-btn"
                  >
                    {exam ? 'Edit' : '+ Set Exam'}
                  </button>
                )}
              </div>

              {editingExam && (
                <form onSubmit={saveExam} className="flex flex-col sm:flex-row gap-3 mt-4">
                  <input
                    type="text"
                    required
                    maxLength={32}
                    value={examDraft.name}
                    onChange={(e) => setExamDraft({ ...examDraft, name: e.target.value })}
                    placeholder="e.g., DBMS Midsem"
                    className="flex-grow px-4 py-2.5 text-sm font-bold bg-white border-[3px] border-black rounded-xl outline-none"
                  />
                  <input
                    type="date"
                    required
                    value={examDraft.date}
                    onChange={(e) => setExamDraft({ ...examDraft, date: e.target.value })}
                    className="px-4 py-2.5 text-sm font-bold bg-white border-[3px] border-black rounded-xl outline-none"
                  />
                  <button type="submit" className="px-5 py-2.5 text-sm font-bold text-white bg-black rounded-xl nb-btn-lime">
                    Pin
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingExam(false)}
                    className="px-4 py-2.5 text-sm font-bold bg-white rounded-xl nb-btn"
                  >
                    Cancel
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* RIGHT 4 COLS: Social Inbox + Network */}
          <div className="flex flex-col gap-6 lg:col-span-4">
            {/* Inbox Panel */}
            <div className="p-5 bg-white rounded-3xl nb-card flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="inline-flex items-center gap-2 text-xl font-bold">
                  <Inbox className="w-5 h-5" strokeWidth={2.5} />
                  Inbox
                </h2>
                <span
                  className={`px-2.5 py-0.5 font-mono text-xs font-extrabold border-2 border-black rounded-full ${
                    userData?.receivedRequests?.length > 0 ? 'bg-[#A3E635]' : 'bg-gray-100'
                  }`}
                >
                  {userData?.receivedRequests?.length || 0}
                </span>
              </div>

              <div className="flex flex-col gap-3 max-h-[240px] overflow-y-auto pr-1">
                {!userData?.receivedRequests || userData.receivedRequests.length === 0 ? (
                  <p className="p-3 text-sm font-medium text-gray-500 bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl text-center">
                    All caught up. No pending requests.
                  </p>
                ) : (
                  userData.receivedRequests.map((reqUser) => (
                    <div key={reqUser} className="p-3 bg-[#F4F4F0] border-2 border-black rounded-2xl flex flex-col gap-2.5">
                      <span className="font-bold text-sm">@{reqUser} wants to link up</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAccept(reqUser)}
                          className="flex-1 py-1.5 text-xs font-bold text-black bg-[#A3E635] border-2 border-black rounded-xl shadow-[2px_2px_0_0_#000] active:translate-y-0.5 active:shadow-none"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleReject(reqUser)}
                          className="flex-1 py-1.5 text-xs font-bold text-black bg-red-300 border-2 border-black rounded-xl shadow-[2px_2px_0_0_#000] active:translate-y-0.5 active:shadow-none"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Network Panel */}
            <div className="p-5 bg-white rounded-3xl nb-card flex flex-col flex-grow">
              <div className="flex items-center justify-between mb-4">
                <h2 className="inline-flex items-center gap-2 text-xl font-bold">
                  <Link2 className="w-5 h-5" strokeWidth={2.5} />
                  Your Squad
                </h2>
                <button
                  onClick={() => navigate('/buddy-finder')}
                  className="font-mono text-[11px] font-bold uppercase underline hover:text-black text-gray-600"
                >
                  + Find
                </button>
              </div>

              <div className="flex flex-col gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                {!userData?.friends || userData.friends.length === 0 ? (
                  <div className="p-4 text-center bg-gray-50 border-2 border-dashed border-gray-300 rounded-2xl">
                    <p className="text-sm font-bold text-gray-600 mb-3">No buddies yet.</p>
                    <button
                      onClick={() => navigate('/buddy-finder')}
                      className="px-4 py-2 text-xs font-bold uppercase bg-[#00E5FF] rounded-xl nb-btn"
                    >
                      Cast a Net →
                    </button>
                  </div>
                ) : (
                  userData.friends.map((friend) => (
                    <div
                      key={friend}
                      className="flex items-center justify-between p-2.5 bg-[#F4F4F0] border-2 border-black rounded-2xl"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative flex-shrink-0">
                          <AvatarBadge name={friend} className="w-9 h-9 text-xs rounded-full" />
                          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-[#A3E635] border-2 border-black rounded-full" />
                        </div>
                        <span className="text-sm font-bold truncate">@{friend}</span>
                      </div>
                      <button
                        onClick={() => navigate(`/chat?dm=${encodeURIComponent(friend)}`)}
                        className="flex-shrink-0 px-3 py-1.5 text-xs font-bold text-white bg-black rounded-xl border-2 border-black shadow-[2px_2px_0_0_#A3E635] active:translate-y-0.5"
                      >
                        DM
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
