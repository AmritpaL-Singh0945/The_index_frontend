import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Headphones,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2
} from 'lucide-react';
import Navbar from '../components/Navbar';
import AvatarBadge from '../components/AvatarBadge';
import UserProfileModal from '../components/UserProfileModal';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { apiFetch, getTokenPayload } from '../utils/auth';

const GLOBAL_ROOM_NAME = 'Global_Focus_Room';
const TOTAL_SECONDS = 25 * 60;
const PRESET_TOPICS = ['DBMS', 'Operating Systems', 'DSA Grind', 'Computer Networks', 'Web Dev', 'Assignment'];

const CONFETTI_PIECES = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  color: ['#A3E635', '#FFE600', '#00E5FF', '#FF90E8', '#FFFFFF'][i % 5],
  x: (Math.sin(i * 1.9) * 180),
  y: -140 - (i % 5) * 28,
  rotate: (i % 2 === 0 ? 1 : -1) * (90 + i * 18)
}));

function playCompletionChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.11 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.11);
      osc.stop(ctx.currentTime + i * 0.11 + 0.48);
    });
  } catch {
    // ignore autoplay errors
  }
}

export default function Pomodoro() {
  const navigate = useNavigate();
  const { socket, isConnected } = useSocket();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const username = useMemo(() => getTokenPayload()?.username || 'Student', []);
  const initialTopic = searchParams.get('topic') || '';
  const [hasJoined, setHasJoined] = useState(false);
  const [studyTopic, setStudyTopic] = useState(initialTopic);

  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [timerRunning, setTimerRunning] = useState(false);
  const [membersInRoom, setMembersInRoom] = useState([]);
  const [showCelebration, setShowCelebration] = useState(false);
  const [lastReward, setLastReward] = useState(null);
  const [liveLoggedMins, setLiveLoggedMins] = useState(0);

  // Zen mode & ambient focus noise (Web Audio brown noise — zero external assets)
  const [zenMode, setZenMode] = useState(false);
  const [ambientOn, setAmbientOn] = useState(false);
  const audioRef = useRef(null);

  // Local sprint task scratchpad
  const [tasks, setTasks] = useState([]);
  const [taskInput, setTaskInput] = useState('');

  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const joinedRef = useRef(false);
  const topicRef = useRef('');

  useEffect(() => {
    joinedRef.current = hasJoined;
    topicRef.current = studyTopic;
  }, [hasJoined, studyTopic]);

  // Clean up ambient noise on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        try {
          audioRef.current.source.stop();
          audioRef.current.ctx.close();
        } catch {
          // ignore
        }
        audioRef.current = null;
      }
    };
  }, []);

  const toggleAmbient = () => {
    if (ambientOn && audioRef.current) {
      try {
        audioRef.current.source.stop();
        audioRef.current.ctx.close();
      } catch {
        // ignore
      }
      audioRef.current = null;
      setAmbientOn(false);
      return;
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 0.65;
      }
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      const gain = ctx.createGain();
      gain.gain.value = 0.28;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      audioRef.current = { ctx, source };
      setAmbientOn(true);
    } catch {
      showToast('Could not start focus audio in this browser.', 'error');
    }
  };

  useEffect(() => {
    if (!socket) return undefined;

    const onTimerUpdate = (payload) => {
      if (typeof payload === 'number') {
        setTimeLeft(payload);
      } else if (payload) {
        setTimeLeft(payload.timeLeft);
        setTimerRunning(Boolean(payload.timerRunning));
      }
    };

    const onPresenceUpdate = (members) => {
      if (Array.isArray(members)) {
        setMembersInRoom(members);
      }
    };

    const onTimerComplete = async (payload) => {
      playCompletionChime();
      setShowCelebration(true);

      // New backend auto-logs every member directly on the server (reliable even on sleeping mobile tabs)
      if (payload?.serverLogged) {
        return;
      }

      const durationMinutes = Number(payload?.durationMinutes) || 25;
      try {
        const res = await apiFetch('/api/pulse/sessions/log', {
          method: 'POST',
          body: JSON.stringify({
            topic: topicRef.current || 'Deep Focus',
            durationMinutes,
            shareToFeed: true
          })
        });
        if (res.ok) {
          const data = await res.json();
          setLastReward(data.stats);
          showToast(
            `Sprint logged. +${data.stats.xpEarned} Karma • Day ${data.stats.streakCount} Streak`,
            'success',
            5500
          );
          return;
        }
      } catch {
        // non-fatal fallback toast
      }
      showToast('Sprint complete. Take a 5 min breather.', 'success', 5000);
    };

    const onSprintLogged = ({ stats } = {}) => {
      if (!stats) return;
      setLastReward(stats);
      showToast(
        `Sprint logged. +${stats.xpEarned} Karma • Day ${stats.streakCount} Streak`,
        'success',
        5500
      );
    };

    const onMinuteLogged = (data = {}) => {
      if (typeof data.sessionMinutes === 'number') {
        setLiveLoggedMins(data.sessionMinutes);
      }
      if (data.addedMinutes) {
        showToast(
          `+${data.addedMinutes}m logged live to Leaderboard (Week: ${data.weeklyFocusMinutes}m)`,
          'info',
          2600
        );
      }
    };

    const onReconnect = () => {
      if (joinedRef.current) {
        socket.emit('join_room', { roomName: GLOBAL_ROOM_NAME, topic: topicRef.current });
      }
    };

    socket.on('timer_update', onTimerUpdate);
    socket.on('presence_update', onPresenceUpdate);
    socket.on('timer_complete', onTimerComplete);
    socket.on('sprint_logged', onSprintLogged);
    socket.on('focus_minute_logged', onMinuteLogged);
    socket.on('connect', onReconnect);

    return () => {
      socket.off('timer_update', onTimerUpdate);
      socket.off('presence_update', onPresenceUpdate);
      socket.off('timer_complete', onTimerComplete);
      socket.off('sprint_logged', onSprintLogged);
      socket.off('focus_minute_logged', onMinuteLogged);
      socket.off('connect', onReconnect);
      if (joinedRef.current) {
        socket.emit('leave_room', GLOBAL_ROOM_NAME);
      }
    };
  }, [socket, showToast]);

  const joinRoom = (e, topicOverride) => {
    e?.preventDefault();
    const chosen = (topicOverride ?? studyTopic).trim();
    if (!socket || !chosen) return;
    setStudyTopic(chosen);
    socket.emit('join_room', { roomName: GLOBAL_ROOM_NAME, topic: chosen });
    setHasJoined(true);
    setShowCelebration(false);
  };

  const leaveRoom = () => {
    if (socket) socket.emit('leave_room', GLOBAL_ROOM_NAME);
    setHasJoined(false);
    setZenMode(false);
    setMembersInRoom([]);
    setTimerRunning(false);
    setShowCelebration(false);
    setLiveLoggedMins(0);
  };

  const startSyncTimer = () => {
    setShowCelebration(false);
    socket?.emit('start_timer', GLOBAL_ROOM_NAME);
  };
  const pauseSyncTimer = () => socket?.emit('pause_timer', GLOBAL_ROOM_NAME);
  const resetSyncTimer = () => {
    setShowCelebration(false);
    socket?.emit('reset_timer', GLOBAL_ROOM_NAME);
  };

  const addTask = (e) => {
    e.preventDefault();
    if (!taskInput.trim()) return;
    setTasks((prev) => [...prev, { id: Date.now(), text: taskInput.trim(), done: false }]);
    setTaskInput('');
  };

  const toggleTask = (id) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const handleProfileClick = async (targetUsername) => {
    setProfileLoading(true);
    setSelectedProfile({ username: targetUsername });

    try {
      const response = await apiFetch(`/api/users/public/${encodeURIComponent(targetUsername)}`);
      if (response.ok) {
        const data = await response.json();
        setSelectedProfile(data);
      } else {
        showToast('Could not load profile.', 'error');
        setSelectedProfile(null);
      }
    } catch {
      showToast('Failed to fetch profile.', 'error');
      setSelectedProfile(null);
    } finally {
      setProfileLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const safe = Math.max(0, Number(seconds) || 0);
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // SVG Circle Ring Math
  const radius = 128;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(1, (TOTAL_SECONDS - timeLeft) / TOTAL_SECONDS));
  const strokeDashoffset = circumference * (1 - progress);
  const ringColor = timerRunning ? '#A3E635' : showCelebration ? '#FF90E8' : '#FFE600';

  return (
    <div className={`flex flex-col min-h-screen transition-colors pb-24 md:pb-12 ${zenMode ? 'bg-dark-grid text-white' : 'bg-canvas text-black'}`}>
      {!zenMode && <Navbar />}

      <main className="flex flex-col items-center flex-grow w-full max-w-7xl px-4 py-6 mx-auto md:px-8 md:py-10">
        {!hasJoined ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl p-7 md:p-10 mt-6 bg-white border-[4px] border-black rounded-[32px] shadow-[10px_10px_0_0_#000] text-center"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1 mb-5 font-mono text-xs font-bold uppercase border-2 border-black rounded-full bg-[#FFE600]">
              <span className={`w-2.5 h-2.5 rounded-full border border-black ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-orange-400'}`} />
              {isConnected ? 'Campus Arena Ready' : 'Connecting...'}
            </div>

            <div className="w-16 h-16 mx-auto mb-4 bg-[#A3E635] border-[3px] border-black rounded-2xl shadow-[4px_4px_0_0_#000] flex items-center justify-center">
              <Timer className="w-8 h-8" strokeWidth={2.5} />
            </div>
            <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Enter Focus Arena.</h1>
            <p className="mt-3 text-base md:text-lg font-medium text-gray-600">
              One tap to lock in with the campus-synced 25:00 timer.
            </p>

            {/* 1-Tap Subject Presets */}
            <div className="flex flex-wrap justify-center gap-2 mt-7 mb-6">
              {PRESET_TOPICS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setStudyTopic(preset)}
                  className={`px-3.5 py-1.5 text-xs md:text-sm font-bold border-2 border-black rounded-full transition-all ${
                    studyTopic === preset
                      ? 'bg-[#A3E635] shadow-none translate-y-[1px]'
                      : 'bg-gray-100 hover:bg-yellow-100 shadow-[2px_2px_0_0_#000]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <form onSubmit={(e) => joinRoom(e)} className="flex flex-col gap-3">
              <input
                type="text"
                autoFocus
                maxLength={40}
                value={studyTopic}
                onChange={(e) => setStudyTopic(e.target.value)}
                placeholder="Or type your focus mission..."
                className="w-full px-5 py-4 text-lg font-bold text-center bg-gray-100 border-[3px] border-black rounded-2xl outline-none focus:bg-white focus:shadow-[4px_4px_0_0_#A3E635]"
              />
              <button
                type="submit"
                disabled={!studyTopic.trim() || !isConnected}
                className="w-full py-4 text-xl font-bold text-white uppercase bg-black rounded-2xl nb-btn-lime disabled:opacity-50"
              >
                Lock In Now →
              </button>
            </form>
          </motion.div>
        ) : (
          <div className="w-full">
            {/* Arena Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`w-2.5 h-2.5 rounded-full ${timerRunning ? 'bg-[#A3E635] animate-pulse' : 'bg-[#FFE600]'}`} />
                  <span className={`font-mono text-xs font-bold uppercase tracking-widest ${zenMode ? 'text-[#A3E635]' : 'text-gray-600'}`}>
                    {timerRunning ? 'LIVE SPRINT IN PROGRESS' : 'STANDBY • READY TO START'}
                  </span>
                </div>
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                  Mission: {studyTopic}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={toggleAmbient}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase rounded-xl border-[3px] border-black transition-all ${
                    ambientOn
                      ? 'bg-[#00E5FF] text-black shadow-none translate-y-[1px]'
                      : 'bg-white text-black shadow-[3px_3px_0_0_#000]'
                  }`}
                >
                  {ambientOn ? <Volume2 className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Headphones className="w-3.5 h-3.5" strokeWidth={2.5} />}
                  <span>{ambientOn ? 'Brown Noise ON' : 'Focus Noise'}</span>
                </button>
                <button
                  onClick={() => setZenMode((z) => !z)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-black uppercase bg-[#FFE600] rounded-xl nb-btn"
                >
                  {zenMode ? <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />}
                  <span>{zenMode ? 'Exit Zen' : 'Zen Mode'}</span>
                </button>
                <button
                  onClick={leaveRoom}
                  className="px-4 py-2 text-xs font-bold text-white uppercase bg-red-500 rounded-xl nb-btn"
                >
                  Leave
                </button>
              </div>
            </div>

            <div className={`grid grid-cols-1 gap-7 ${zenMode ? 'max-w-xl mx-auto' : 'lg:grid-cols-12'}`}>
              {/* CENTER ARENA TIMER RING */}
              <div className={`${zenMode ? 'col-span-1' : 'lg:col-span-6'} p-7 md:p-9 bg-dark-grid text-white border-[4px] border-black rounded-[32px] shadow-[10px_10px_0_0_#000] flex flex-col items-center justify-center relative overflow-hidden`}>
                {/* Confetti Burst on Sprint Complete */}
                <AnimatePresence>
                  {showCelebration && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-20">
                      {CONFETTI_PIECES.map((piece) => (
                        <motion.span
                          key={piece.id}
                          initial={{ x: 0, y: 0, opacity: 1, scale: 0.6, rotate: 0 }}
                          animate={{ x: piece.x, y: piece.y, opacity: 0, scale: 1.2, rotate: piece.rotate }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 1.6, ease: 'easeOut' }}
                          style={{ backgroundColor: piece.color }}
                          className="absolute w-3.5 h-3.5 border border-black rounded-sm"
                        />
                      ))}
                    </div>
                  )}
                </AnimatePresence>

                {/* Circular SVG Progress Clock */}
                <div className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[300px] sm:h-[300px] mb-7">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 300 300">
                    <circle
                      cx="150"
                      cy="150"
                      r={radius}
                      fill="none"
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="18"
                    />
                    <circle
                      cx="150"
                      cy="150"
                      r={radius}
                      fill="none"
                      stroke={ringColor}
                      strokeWidth="18"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      style={{ transition: 'stroke-dashoffset 0.8s linear, stroke 0.3s ease' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">
                      {showCelebration ? 'SPRINT COMPLETE!' : timerRunning ? 'DEEP FOCUS' : 'PAUSED'}
                    </span>
                    <div className="font-mono text-6xl sm:text-7xl font-extrabold tracking-tight tabular-nums leading-none">
                      {formatTime(timeLeft)}
                    </div>
                    {liveLoggedMins > 0 && !showCelebration && (
                      <span className="mt-2 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase bg-[#A3E635] text-black rounded-full">
                        +{liveLoggedMins}m on board
                      </span>
                    )}
                  </div>
                </div>

                {/* Controls */}
                <div className="flex flex-wrap justify-center gap-3 z-10">
                  {!timerRunning ? (
                    <button
                      onClick={startSyncTimer}
                      className="inline-flex items-center gap-2 px-8 py-4 text-lg font-bold text-black uppercase bg-[#A3E635] border-[3px] border-black rounded-2xl shadow-[5px_5px_0_0_#fff] hover:translate-x-[1px] hover:translate-y-[1px] active:translate-y-1 transition-all"
                    >
                      <Play className="w-5 h-5 fill-black" strokeWidth={2.5} />
                      <span>{showCelebration ? 'Next Round' : 'Start Sync'}</span>
                    </button>
                  ) : (
                    <button
                      onClick={pauseSyncTimer}
                      className="inline-flex items-center gap-2 px-8 py-4 text-lg font-bold text-black uppercase bg-[#FFE600] border-[3px] border-black rounded-2xl shadow-[5px_5px_0_0_#fff] hover:translate-x-[1px] hover:translate-y-[1px] transition-all"
                    >
                      <Pause className="w-5 h-5 fill-black" strokeWidth={2.5} />
                      <span>Pause</span>
                    </button>
                  )}
                  <button
                    onClick={resetSyncTimer}
                    className="inline-flex items-center gap-2 px-6 py-4 text-lg font-bold text-white uppercase bg-white/10 border-[3px] border-white/40 rounded-2xl hover:bg-white/20 transition-colors"
                  >
                    <RotateCcw className="w-5 h-5" strokeWidth={2.5} />
                    <span>Reset</span>
                  </button>
                </div>

                {showCelebration && lastReward && (
                  <div className="mt-5 z-10 flex flex-col items-center gap-2 p-4 w-full max-w-sm bg-black/70 border-2 border-[#A3E635] rounded-2xl text-center">
                    <div className="font-mono text-sm font-extrabold text-[#A3E635]">
                      +{lastReward.xpEarned} Karma • Day {lastReward.streakCount} Streak
                    </div>
                    {lastReward.bonusLabel && (
                      <div className="font-mono text-[11px] font-bold text-[#FFE600]">
                        {lastReward.bonusLabel}
                      </div>
                    )}
                    <button
                      onClick={() => navigate('/pulse')}
                      className="mt-1 px-4 py-1.5 text-xs font-bold uppercase bg-[#FFE600] text-black border-2 border-black rounded-xl"
                    >
                      View on Campus Pulse
                    </button>
                  </div>
                )}
              </div>

              {/* RIGHT SIDE: Tasks + Locked-In Squad */}
              {!zenMode && (
                <div className="flex flex-col gap-6 lg:col-span-6">
                  {/* Session Micro-Tasks */}
                  <div className="p-5 bg-white text-black rounded-3xl nb-card">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-lg font-bold">Sprint Checklist ✓</h2>
                      <span className="font-mono text-xs font-bold px-2.5 py-0.5 bg-[#FFE600] border-2 border-black rounded-full">
                        {tasks.filter((t) => t.done).length}/{tasks.length}
                      </span>
                    </div>

                    <form onSubmit={addTask} className="flex gap-2 mb-3">
                      <input
                        type="text"
                        maxLength={80}
                        value={taskInput}
                        onChange={(e) => setTaskInput(e.target.value)}
                        placeholder="Add a quick goal for this 25m..."
                        className="flex-grow min-w-0 px-3.5 py-2.5 text-sm font-medium bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                      />
                      <button
                        type="submit"
                        disabled={!taskInput.trim()}
                        className="px-4 py-2.5 text-xs font-bold uppercase text-black bg-[#A3E635] border-2 border-black rounded-xl shadow-[2px_2px_0_0_#000] disabled:opacity-40"
                      >
                        Add
                      </button>
                    </form>

                    {tasks.length === 0 ? (
                      <p className="text-xs font-medium text-gray-400">
                        Write 1 tiny thing you will finish before the ring hits 00:00.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2 max-h-[140px] overflow-y-auto">
                        {tasks.map((task) => (
                          <button
                            key={task.id}
                            onClick={() => toggleTask(task.id)}
                            className={`flex items-center gap-3 px-3 py-2 text-left text-sm font-bold border-2 border-black rounded-xl transition-all ${
                              task.done ? 'bg-[#A3E635]/40 line-through text-gray-600' : 'bg-[#F4F4F0]'
                            }`}
                          >
                            <span className={`w-5 h-5 flex-shrink-0 flex items-center justify-center border-2 border-black rounded-md ${task.done ? 'bg-[#A3E635]' : 'bg-white'}`}>
                              {task.done && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                            </span>
                            <span className="truncate">{task.text}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Live Squad Grid */}
                  <div className="p-5 bg-white text-black rounded-3xl nb-card flex-grow">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-lg font-bold">Locked In Right Now</h2>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 font-mono text-xs font-bold bg-[#A3E635] border-2 border-black rounded-full">
                        <span className="w-2 h-2 bg-green-700 rounded-full animate-pulse" />
                        {membersInRoom.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-h-[260px] overflow-y-auto pr-1">
                      {membersInRoom.map((member) => {
                        const isMe = member.username === username;
                        return (
                          <div
                            key={member.username}
                            onClick={() => handleProfileClick(member.username)}
                            className={`p-3.5 border-2 border-black rounded-2xl cursor-pointer transition-transform hover:-translate-y-0.5 ${
                              isMe ? 'bg-[#A3E635]' : 'bg-[#F4F4F0]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 mb-2 min-w-0">
                              <div className="relative flex-shrink-0">
                                <AvatarBadge name={member.username} className="w-9 h-9 text-xs rounded-full" />
                                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-black rounded-full animate-pulse" />
                              </div>
                              <span className="font-bold text-sm truncate">
                                @{member.username} {isMe && '(You)'}
                              </span>
                            </div>
                            <div className="px-2.5 py-1 text-[11px] font-bold uppercase bg-white border-2 border-black rounded-lg truncate">
                              {member.topic || 'Studying'}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <UserProfileModal
          profile={selectedProfile}
          loading={profileLoading}
          onClose={() => setSelectedProfile(null)}
          onProfileChange={(updated) => setSelectedProfile(updated)}
        />
      </main>
    </div>
  );
}
