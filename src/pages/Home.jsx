import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { motion } from 'framer-motion';

export default function Home() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check for the token when the component mounts
  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsAuthenticated(!!token);
  }, []);

  // Animation variants for reusability
  const fadeUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen bg-[#F4F4F0] text-black font-sans selection:bg-black selection:text-white overflow-hidden">
      <Navbar />

      <main className="flex flex-col items-center max-w-5xl px-4 mx-auto mt-16 text-center md:px-6 md:mt-24">
        
        {/* Neobrutalist Pill Tag */}
        <motion.div 
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="inline-block px-4 py-1 mb-6 text-xs font-bold bg-yellow-200 border-2 border-black rounded-full shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] md:text-sm md:mb-8"
        >
          📍 Chitkara University
        </motion.div>

        {/* Hero Heading */}
        <motion.h1 
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-5xl font-black leading-[1.1] tracking-tight sm:text-6xl md:text-8xl"
        >
          Find your <br className="hidden md:block"/>
          <span className="inline-block px-3 py-1 mt-2 md:px-4 bg-[#A3E635] border-4 border-black rounded-xl md:rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] md:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] -rotate-2">
            study rhythm.
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p 
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="max-w-2xl mt-6 text-lg font-medium text-gray-700 md:mt-8 md:text-2xl"
        >
          The one-place site for all your study solutions. Match with study buddies, conquer the syllabus, and lock in with real-time Pomodoro rooms.
        </motion.p>

        {/* Conditional Dashboard Button for Logged-In Users */}
        {isAuthenticated && (
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-8 md:mt-10"
          >
            <button 
              onClick={() => navigate('/dashboard')}
              className="px-8 py-4 text-lg font-black text-white transition-transform bg-black border-4 border-black rounded-2xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] md:text-xl hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
            >
              Enter Headquarters &rarr;
            </button>
          </motion.div>
        )}

        {/* Action Cards */}
        <div className="grid w-full grid-cols-1 gap-6 mt-12 mb-20 md:grid-cols-2 md:gap-8 md:mt-16">
          
          {/* Card 1: Buddy Finder */}
          <motion.div 
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="p-6 text-left transition-transform bg-white border-4 border-black md:p-8 rounded-2xl md:rounded-3xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-2"
          >
            <div className="flex items-center justify-center w-10 h-10 mb-4 text-xl bg-blue-300 border-2 border-black rounded-full md:w-12 h-12 md:mb-6 md:text-2xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
              🤝
            </div>
            <h3 className="mb-2 text-xl font-bold md:text-2xl">Buddy Finder</h3>
            <p className="text-sm font-medium text-gray-600 md:text-base">Find peers prepping for DBMS, Operating Systems, or Optimization Techniques.</p>
          </motion.div>

          {/* Card 2: Pomodoro Rooms */}
          <motion.div 
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="p-6 text-left transition-transform bg-white border-4 border-black md:p-8 rounded-2xl md:rounded-3xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-2"
          >
            <div className="flex items-center justify-center w-10 h-10 mb-4 text-xl bg-red-400 border-2 border-black rounded-full md:w-12 h-12 md:mb-6 md:text-2xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
              🍅
            </div>
            <h3 className="mb-2 text-xl font-bold md:text-2xl">Pomodoro Rooms</h3>
            <p className="text-sm font-medium text-gray-600 md:text-base">Join live study sessions, sync your focus timers, and lock in with your peers.</p>
          </motion.div>

        </div>
      </main>
    </div>
  );
}