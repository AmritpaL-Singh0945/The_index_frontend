import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Star } from 'lucide-react';
import Navbar from '../components/Navbar';
import GoogleAuthButton from '../components/GoogleAuthButton';

export default function Register() {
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
          <div className="hidden md:flex md:col-span-5 flex-col justify-between p-8 bg-[#A3E635] text-black border-r-[4px] border-black">
            <div>
              <span className="inline-block px-3 py-1 font-mono text-[10px] font-bold uppercase bg-black text-[#A3E635] rounded-full">
                New Student Pass
              </span>
              <h2 className="mt-5 text-4xl font-bold leading-tight">
                Join the study arena.
              </h2>
              <p className="mt-3 text-sm font-medium text-black/80">
                Sign up with Google using your college email to auto-tag your campus in seconds.
              </p>
            </div>
            <div className="p-4 bg-white border-[3px] border-black rounded-2xl shadow-[4px_4px_0_0_#000]">
              <div className="font-mono text-xs font-bold uppercase text-gray-500">Starter Bonus</div>
              <div className="inline-flex items-center gap-2 text-2xl font-bold mt-1">
                <span>+10 Karma</span>
                <Star className="w-5 h-5 fill-[#FFE600]" strokeWidth={2.5} />
              </div>
              <div className="text-xs font-medium text-gray-600">Instant access to Pulse, Vault & Focus Arena</div>
            </div>
          </div>

          {/* RIGHT GOOGLE-ONLY SIGN UP */}
          <div className="md:col-span-7 p-5 sm:p-10 md:p-12 flex flex-col justify-center">
            <div className="w-12 h-12 mb-5 bg-[#FFE600] border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" strokeWidth={2.5} />
            </div>

            <h2 className="mb-2 text-3xl font-bold tracking-tight md:text-4xl">Join with Google.</h2>
            <p className="mb-7 font-medium text-gray-600">
              No passwords to remember. New students get an instant Student ID pass.
            </p>

            {error && (
              <div className="p-3 mb-5 text-sm font-bold text-red-900 bg-red-200 border-2 border-black rounded-xl">
                {error}
              </div>
            )}

            <div className="p-3 sm:p-5 bg-[#F4F4F0] border-[3px] border-black rounded-2xl flex flex-col items-center overflow-hidden">
              <GoogleAuthButton label="signup_with" onError={setError} />
            </div>

            <p className="mt-6 text-xs font-medium text-gray-500 text-center">
              Only verified Google accounts can join The Index.
            </p>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
