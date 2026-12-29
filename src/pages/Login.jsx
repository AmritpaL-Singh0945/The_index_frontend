import { useState } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, ShieldCheck, Timer, Users } from 'lucide-react';
import Navbar from '../components/Navbar';
import GoogleAuthButton from '../components/GoogleAuthButton';

export default function Login() {
  const [error, setError] = useState('');

  return (
    <div className="flex flex-col min-h-screen bg-canvas text-black">
      <Navbar />

      <main className="flex items-center justify-center flex-grow px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid w-full max-w-4xl grid-cols-1 overflow-hidden bg-white border-[4px] border-black md:grid-cols-12 rounded-[32px] shadow-[10px_10px_0_0_#000]"
        >
          {/* LEFT POSTER PANEL */}
          <div className="hidden md:flex md:col-span-5 flex-col justify-between p-8 bg-dark-grid text-white border-r-[4px] border-black">
            <div>
              <span className="inline-block px-3 py-1 font-mono text-[10px] font-bold uppercase bg-[#A3E635] text-black rounded-full">
                Verified Access
              </span>
              <h2 className="mt-5 text-4xl font-bold leading-tight">
                Your squad is already <span className="text-[#A3E635]">locked in.</span>
              </h2>
              <p className="mt-3 text-sm text-gray-400">
                Real Google accounts keep the community authentic, spam-free, and college-verified.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold bg-[#FFE600] text-black rounded-full">
                <Timer className="w-3.5 h-3.5" strokeWidth={2.5} /> Focus Arena
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold bg-[#00E5FF] text-black rounded-full">
                <Users className="w-3.5 h-3.5" strokeWidth={2.5} /> Radar
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold bg-[#FF90E8] text-black rounded-full">
                <MessageSquare className="w-3.5 h-3.5" strokeWidth={2.5} /> DMs
              </span>
            </div>
          </div>

          {/* RIGHT GOOGLE-ONLY SIGN IN */}
          <div className="md:col-span-7 p-5 sm:p-10 md:p-12 flex flex-col justify-center">
            <div className="w-12 h-12 mb-5 bg-[#A3E635] border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" strokeWidth={2.5} />
            </div>

            <h2 className="mb-2 text-3xl font-bold tracking-tight md:text-4xl">Sign in with Google.</h2>
            <p className="mb-7 font-medium text-gray-600">
              One tap to enter The Index. Use your college email to auto-tag your campus.
            </p>

            {error && (
              <div className="p-3 mb-5 text-sm font-bold text-red-900 bg-red-200 border-2 border-black rounded-xl">
                {error}
              </div>
            )}

            <div className="p-3 sm:p-5 bg-[#F4F4F0] border-[3px] border-black rounded-2xl flex flex-col items-center overflow-hidden">
              <GoogleAuthButton label="continue_with" onError={setError} />
            </div>

            <p className="mt-6 text-xs font-medium text-gray-500 text-center">
              Password login has been removed to prevent fake accounts and keep campus communities verified.
            </p>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
