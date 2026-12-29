import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  MessageSquare,
  Timer,
  Users
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { isTokenValid } from '../utils/auth';

const TICKER_ITEMS = [
  'LIVE AT CHITKARA UNIVERSITY',
  'SYNC POMODORO ARENA',
  'REAL 1:1 STUDY DMS',
  'SMART BUDDY RADAR',
  'ZERO DISTRACTIONS',
  'MULTI-COLLEGE ROLLOUT SOON',
  'LOCK IN • FLEX LATER'
];

const PREVIEW_INITIALS = [
  { letter: 'A', bg: '#00E5FF' },
  { letter: 'R', bg: '#FF90E8' },
  { letter: 'K', bg: '#FFE600' },
  { letter: 'N', bg: '#A3E635' }
];

export default function Home() {
  const navigate = useNavigate();
  const isAuthenticated = isTokenValid();
  const [demoSeconds, setDemoSeconds] = useState(24 * 60 + 37);

  useEffect(() => {
    const id = setInterval(() => {
      setDemoSeconds((prev) => (prev > 0 ? prev - 1 : 25 * 60));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const mins = String(Math.floor(demoSeconds / 60)).padStart(2, '0');
  const secs = String(demoSeconds % 60).padStart(2, '0');
  const progress = (25 * 60 - demoSeconds) / (25 * 60);

  return (
    <div className="min-h-screen bg-canvas text-black selection:bg-black selection:text-[#A3E635] overflow-hidden pb-16 md:pb-0">
      <Navbar />

      {/* HERO SECTION */}
      <section className="max-w-7xl px-4 pt-12 pb-14 mx-auto md:px-8 md:pt-20 md:pb-20">
        <div className="grid items-center grid-cols-1 gap-10 lg:grid-cols-12">
          {/* LEFT: Punchy Copy + Instant CTA */}
          <div className="lg:col-span-7 text-left">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="text-5xl font-bold leading-[0.98] tracking-tight sm:text-6xl md:text-7xl xl:text-[84px]"
            >
              Stop scrolling.
              <br />
              Start{' '}
              <span className="inline-block px-3 py-0.5 mt-1 bg-[#A3E635] border-[4px] border-black rounded-2xl shadow-[6px_6px_0_0_#000] -rotate-2">
                locking in.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="max-w-xl mt-6 text-lg font-medium text-gray-700 md:text-xl leading-relaxed"
            >
              The campus study arena built to feel as engaging as your feed — live synced focus rooms, matched study buddies, and persistent 1:1 DMs.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.18 }}
              className="flex flex-wrap items-center gap-4 mt-8"
            >
              <button
                onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
                className="inline-flex items-center gap-2 px-7 py-4 text-lg font-bold text-white bg-black rounded-2xl nb-btn-lime"
              >
                <span>{isAuthenticated ? 'Enter Headquarters' : 'Start Locking In Free'}</span>
                <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
              </button>
              <button
                onClick={() => navigate(isAuthenticated ? '/pomodoro' : '/login')}
                className="inline-flex items-center gap-2 px-6 py-4 text-base font-bold text-black bg-white rounded-2xl nb-btn"
              >
                {isAuthenticated && <Timer className="w-4 h-4" strokeWidth={2.5} />}
                <span>{isAuthenticated ? 'Open Focus Room' : 'I Have an Account'}</span>
              </button>
            </motion.div>
          </div>

          {/* RIGHT: Interactive Live Arena Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, rotate: 2 }}
            animate={{ opacity: 1, scale: 1, rotate: 1.5 }}
            transition={{ duration: 0.55, delay: 0.15 }}
            whileHover={{ rotate: 0, scale: 1.01 }}
            className="lg:col-span-5"
          >
            <div className="p-6 bg-dark-grid text-white border-[4px] border-black rounded-[32px] shadow-[10px_10px_0_0_#A3E635] relative">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-[#A3E635] rounded-full animate-pulse" />
                  <span className="font-mono text-xs font-bold tracking-widest uppercase text-[#A3E635]">
                    Campus Focus Room
                  </span>
                </div>
                <span className="px-2.5 py-1 text-[10px] font-bold uppercase bg-[#FF90E8] text-black border-2 border-black rounded-full">
                  Live Preview
                </span>
              </div>

              <div className="flex flex-col items-center justify-center py-6 bg-black/50 border-2 border-white/15 rounded-2xl mb-5">
                <span className="font-mono text-xs text-gray-400 uppercase tracking-widest mb-2">
                  DBMS • Unit 3 Normalization
                </span>
                <div className="font-mono text-6xl font-extrabold tracking-tight tabular-nums text-[#A3E635] sm:text-7xl">
                  {mins}:{secs}
                </div>
                <div className="w-4/5 h-2.5 mt-4 bg-white/10 rounded-full overflow-hidden border border-white/20">
                  <div
                    className="h-full bg-[#A3E635] transition-all duration-700"
                    style={{ width: `${Math.max(4, progress * 100)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center">
                  {PREVIEW_INITIALS.map(({ letter, bg }, i) => (
                    <div
                      key={letter}
                      style={{ backgroundColor: bg }}
                      className={`w-9 h-9 rounded-full border-2 border-black text-black font-mono text-xs font-extrabold flex items-center justify-center ${
                        i > 0 ? '-ml-2.5' : ''
                      }`}
                    >
                      {letter}
                    </div>
                  ))}
                  <span className="ml-3 text-xs font-bold text-gray-300">
                    Sync with your peers
                  </span>
                </div>
                <button
                  onClick={() => navigate(isAuthenticated ? '/pomodoro' : '/register')}
                  className="inline-flex items-center gap-1 px-4 py-2 text-xs font-bold text-black uppercase bg-[#A3E635] border-2 border-black rounded-xl shadow-[3px_3px_0_0_#fff] hover:translate-x-[1px] hover:translate-y-[1px] transition-transform"
                >
                  <span>Enter</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* DIAGONAL MARQUEE TICKER */}
      <div className="py-3.5 bg-black text-[#A3E635] border-y-[3px] border-black -rotate-1 scale-[1.02] overflow-hidden select-none">
        <div className="animate-marquee">
          {[...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span
              key={idx}
              className="mx-6 font-mono text-sm font-bold tracking-widest uppercase whitespace-nowrap flex items-center gap-6"
            >
              <span>{item}</span>
              <span className="text-[#FF90E8]">/</span>
            </span>
          ))}
        </div>
      </div>

      {/* BENTO FEATURE SHOWCASE */}
      <section className="max-w-7xl px-4 py-16 mx-auto md:px-8 md:py-24">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-10 gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">
              The Toolkit
            </p>
            <h2 className="text-4xl font-bold tracking-tight md:text-5xl">
              Built like a game. <span className="underline decoration-[#A3E635] decoration-[6px] underline-offset-4">Made to pass exams.</span>
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div
            onClick={() => navigate(isAuthenticated ? '/pomodoro' : '/register')}
            className="p-7 bg-[#A3E635] rounded-3xl nb-card nb-card-hover cursor-pointer flex flex-col justify-between min-h-[260px]"
          >
            <div>
              <div className="flex items-center justify-center w-12 h-12 mb-5 bg-white border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000]">
                <Timer className="w-6 h-6" strokeWidth={2.5} />
              </div>
              <h3 className="text-2xl font-bold mb-2">Focus Arena</h3>
              <p className="font-medium text-black/80">
                Real-time synced Pomodoro timer with ambient brown noise, mini task checklist, and completion chime.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider">
              Launch Arena <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </span>
          </div>

          <div
            onClick={() => navigate(isAuthenticated ? '/buddy-finder' : '/register')}
            className="p-7 bg-[#00E5FF] rounded-3xl nb-card nb-card-hover cursor-pointer flex flex-col justify-between min-h-[260px]"
          >
            <div>
              <div className="flex items-center justify-center w-12 h-12 mb-5 bg-white border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000]">
                <Users className="w-6 h-6" strokeWidth={2.5} />
              </div>
              <h3 className="text-2xl font-bold mb-2">Buddy Radar</h3>
              <p className="font-medium text-black/80">
                Ranked compatibility matching by study goals, tech stack, degree, and grad year. Stop grinding solo.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider">
              Scan Campus <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </span>
          </div>

          <div
            onClick={() => navigate(isAuthenticated ? '/chat' : '/register')}
            className="p-7 bg-[#FF90E8] rounded-3xl nb-card nb-card-hover cursor-pointer flex flex-col justify-between min-h-[260px]"
          >
            <div>
              <div className="flex items-center justify-center w-12 h-12 mb-5 bg-white border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000]">
                <MessageSquare className="w-6 h-6" strokeWidth={2.5} />
              </div>
              <h3 className="text-2xl font-bold mb-2">Comms & DMs</h3>
              <p className="font-medium text-black/80">
                Fast, persisted campus channels and private 1:1 DMs with your study buddies. Zero wiped messages.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider">
              Open Comms <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </span>
          </div>
        </div>

        {/* Multi-College Expansion Callout */}
        <div className="mt-8 p-6 md:p-8 bg-white rounded-3xl nb-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <span className="inline-block px-3 py-1 mb-3 font-mono text-[11px] font-bold uppercase bg-black text-[#A3E635] rounded-full">
              Campus Rollout
            </span>
            <h3 className="text-2xl font-bold md:text-3xl">Starting at Chitkara. Built for every college.</h3>
            <p className="mt-1 font-medium text-gray-600">
              Sign in with your college email to auto-detect your campus and connect with peers prepping the same syllabus.
            </p>
          </div>
          <button
            onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
            className="flex-shrink-0 inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-black uppercase bg-[#FFE600] rounded-2xl nb-btn"
          >
            <span>Claim Your Spot</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>
      </section>
    </div>
  );
}
