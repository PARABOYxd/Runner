'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store/useStore';
import { playClick, playSweep, playTick } from '../utils/audio';
import dynamic from 'next/dynamic';
import gsap from 'gsap';

// Dynamically load client components
const ThreeBackground = dynamic(() => import('../components/ThreeBackground'), { ssr: false });
const MapWidget = dynamic(() => import('../components/MapWidget'), { ssr: false });

export default function Home() {
  const {
    currentDistrictId,
    districts,
    momentumScore,
    streakCount,
    notifications,
    isSimulating,
    showRewardOverlay,
    rewardXp,
    rewardStreak,
    rewardRank,
    soundEnabled,
    highEnergy,
    setDistrict,
    addNotification,
    removeNotification,
    startSimulation,
    closeRewardOverlay,
    toggleSound,
    toggleHighEnergy,
    incrementStats
  } = useStore();

  const activeDistrict = districts[currentDistrictId];
  const [activeScreen, setActiveScreen] = useState('home');
  const phoneFrameRef = useRef<HTMLDivElement>(null);
  const rewardCanvasRef = useRef<HTMLCanvasElement>(null);
  const [clock, setClock] = useState('18:14');

  // Waitlist & Wishlist Calibration States
  const [email, setEmail] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [selectedGear, setSelectedGear] = useState('Colaba Coastline Node');
  const [areas, setAreas] = useState<string[]>([
    'Andheri East', 'Andheri West', 'Bandra East', 'Bandra West', 'Borivali East', 'Borivali West', 
    'Byculla', 'Chembur', 'Colaba', 'Dadar East', 'Dadar West', 'Dahisar', 'Ghatkopar East', 'Ghatkopar West', 
    'Goregaon East', 'Goregaon West', 'Juhu', 'Kandivali East', 'Kandivali West', 'Kurla', 'Lower Parel', 
    'Malad East', 'Malad West', 'Marine Drive', 'Mulund East', 'Mulund West', 'Nerul', 'Powai', 'Sion', 
    'Thane', 'Vashi', 'Vile Parle East', 'Vile Parle West', 'Worli'
  ]);
  const [isLoadingAreas, setIsLoadingAreas] = useState(true);
  const [waitlistStatus, setWaitlistStatus] = useState<'idle' | 'loading' | 'success'>('idle');

  // Search input & ref for custom area dropdown
  const [areaSearch, setAreaSearch] = useState('');
  const [isAreaDropdownOpen, setIsAreaDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Click outside listener to close custom dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsAreaDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch dynamic areas on load using allorigins proxy to bypass SSL/CORS
  useEffect(() => {
    const defaultMubaiAreas = [
      'Andheri East', 'Andheri West', 'Bandra East', 'Bandra West', 'Borivali East', 'Borivali West', 
      'Byculla', 'Chembur', 'Colaba', 'Dadar East', 'Dadar West', 'Dahisar', 'Ghatkopar East', 'Ghatkopar West', 
      'Goregaon East', 'Goregaon West', 'Juhu', 'Kandivali East', 'Kandivali West', 'Kurla', 'Lower Parel', 
      'Malad East', 'Malad West', 'Marine Drive', 'Mulund East', 'Mulund West', 'Nerul', 'Powai', 'Sion', 
      'Thane', 'Vashi', 'Vile Parle East', 'Vile Parle West', 'Worli'
    ];

    fetch(`https://api.allorigins.win/get?url=${encodeURIComponent('https://api.postalpincode.in/postoffice/Mumbai')}`)
      .then(res => res.json())
      .then(proxyData => {
        try {
          const data = JSON.parse(proxyData.contents);
          if (data && data[0] && data[0].Status === 'Success') {
            const fetchedAreas = Array.from(new Set(data[0].PostOffice.map((po: any) => po.Name))).sort() as string[];
            setAreas(fetchedAreas);
          } else {
            setAreas(defaultMubaiAreas);
          }
        } catch (e) {
          console.error("Failed to parse dynamic areas from proxy: ", e);
          setAreas(defaultMubaiAreas);
        }
      })
      .catch(err => {
        console.error("Error loading dynamic areas: ", err);
        // Fallback to local default areas so the select dropdown works offline/on fetch failures!
        setAreas(defaultMubaiAreas);
      })
      .finally(() => setIsLoadingAreas(false));
  }, []);

  const handleWaitlistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !selectedArea) {
      alert("Please enter your email and select an area beacon.");
      return;
    }
    setWaitlistStatus('loading');
    playClick(soundEnabled);
    setTimeout(() => {
      setWaitlistStatus('success');
      incrementStats(100);
      addNotification(`Beta Linked: Registered inside ${selectedArea}!`, '🛰️');
      playSweep(soundEnabled);
      setAreaSearch('');
    }, 1500);
  };

  const scrollToWaitlist = () => {
    playClick(soundEnabled);
    document.getElementById('wishlist-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Interactive 3D phone tilt hook
  const handlePhoneTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!phoneFrameRef.current) return;
    const el = phoneFrameRef.current;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const midX = rect.width / 2;
    const midY = rect.height / 2;

    const rotateX = -(y - midY) / 12;
    const rotateY = (x - midX) / 12;

    gsap.to(el, {
      rotateX,
      rotateY,
      scale: 1.01,
      duration: 0.3,
      ease: 'power2.out'
    });
  };

  const resetPhoneTilt = () => {
    if (!phoneFrameRef.current) return;
    gsap.to(phoneFrameRef.current, {
      rotateX: 0,
      rotateY: 0,
      scale: 1,
      duration: 0.5,
      ease: 'power2.out'
    });
  };

  // Scroll Synchronization Observer
  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '-30% 0px -40% 0px',
      threshold: 0.1
    };

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const sectionId = entry.target.id;
          if (sectionId === 'hero-section') {
            setActiveScreen('home');
          } else if (sectionId === 'matrix-section') {
            setActiveScreen('area');
          } else if (sectionId === 'leaderboard-section') {
            setActiveScreen('ranks');
          } else if (sectionId === 'streak-section') {
            setActiveScreen('streak');
          } else if (sectionId === 'syndicates-section') {
            setActiveScreen('synd');
          } else if (sectionId === 'profile-section') {
            setActiveScreen('iden');
          } else if (sectionId === 'wishlist-section') {
            setActiveScreen('wishlist');
          }
        }
      });
    };

    const observer = new IntersectionObserver(observerCallback, observerOptions);
    const sections = ['hero-section', 'matrix-section', 'leaderboard-section', 'streak-section', 'syndicates-section', 'profile-section', 'wishlist-section'];
    
    sections.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Clock Ticker
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hrs = String(now.getHours()).padStart(2, '0');
      const mins = String(now.getMinutes()).padStart(2, '0');
      setClock(`${hrs}:${mins}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Post Run Reward shockwave canvas animation
  useEffect(() => {
    if (!showRewardOverlay || !rewardCanvasRef.current) return;
    const canvas = rewardCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.parentElement?.clientWidth || 300;
    canvas.height = canvas.parentElement?.clientHeight || 600;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const particles: any[] = [];

    playSweep(soundEnabled);

    for (let i = 0; i < 80; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5 + 3;
      particles.push({
        x: centerX,
        y: centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 3 + 1.5,
        life: 1.0,
        decay: Math.random() * 0.02 + 0.01,
        color: Math.random() > 0.4 ? '#ff5722' : '#00e5ff'
      });
    }

    let animId: number;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let active = false;

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;

        if (p.life > 0) {
          active = true;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 10;
          ctx.shadowColor = p.color;
          ctx.globalAlpha = p.life;
          ctx.fill();
        }
      });

      ctx.globalAlpha = 1.0;
      if (active) {
        animId = requestAnimationFrame(render);
      }
    };
    render();

    return () => cancelAnimationFrame(animId);
  }, [showRewardOverlay]);

  // Periodic random social alerts simulating interactive environment
  useEffect(() => {
    const alerts = [
      { text: "Your area gained +18 momentum", icon: "⚡" },
      { text: "You reached Rank #2 nearby", icon: "🏆" },
      { text: "7 nearby runners joined your streak", icon: "🔥" },
      { text: "Aryan started a sprint in Powai", icon: "🏃" },
      { text: "Bandra district energy level surging!", icon: "📈" }
    ];

    const timer = setInterval(() => {
      if (Math.random() > 0.4) {
        const sel = alerts[Math.floor(Math.random() * alerts.length)];
        addNotification(sel.text, sel.icon);
        playTick(soundEnabled);
      }
    }, 15000);

    return () => clearInterval(timer);
  }, [soundEnabled]);

  const triggerWalk = () => {
    if (isSimulating) return;
    playClick(soundEnabled);
    startSimulation();
  };

  const toggleScreen = (scr: string) => {
    playClick(soundEnabled);
    setActiveScreen(scr);
  };

  return (
    <div className={`relative flex flex-col items-center justify-start min-h-screen w-screen overflow-x-hidden ${highEnergy ? 'high-energy' : ''}`}>
      
      {/* 3D Background Canvas */}
      <ThreeBackground />

      {/* Main Header */}
      <header className="relative z-10 w-full max-w-[1400px] flex justify-between items-center px-6 py-5 md:px-10">
        <div className="flex items-center gap-3">
          <span className="text-orange font-bold text-2xl drop-shadow-[0_0_10px_rgba(255,87,34,0.6)]">▲</span>
          <span className="font-mono font-bold tracking-[2px] text-lg text-white">RUNERUP</span>
          <span className="font-mono text-xs text-white/40 bg-white/5 px-2 py-0.5 rounded">MUMBAI_NODE v5.15</span>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => {
              toggleSound();
              playClick(!soundEnabled);
            }}
            className={`glass-btn text-xs px-3 py-1.5 rounded-lg font-mono border transition-all duration-300 ${soundEnabled ? 'border-[#ff5722] text-[#ff5722] shadow-[0_0_10px_rgba(255,87,34,0.3)]' : 'border-white/10 text-white/50'}`}
          >
            🔊 SOUND FX: {soundEnabled ? 'ON' : 'OFF'}
          </button>
          <button
            onClick={() => {
              toggleHighEnergy();
              playSweep(soundEnabled);
            }}
            className={`glass-btn text-xs px-3 py-1.5 rounded-lg font-mono border transition-all duration-300 ${highEnergy ? 'border-[#00e5ff] text-[#00e5ff] shadow-[0_0_10px_rgba(0,229,255,0.3)]' : 'border-white/10 text-white/50'}`}
          >
            ⚡ HIGH ENERGY
          </button>
        </div>
      </header>

      <main className="relative z-5 w-full max-w-[1400px] flex flex-col lg:flex-row gap-10 px-4 md:px-8 pb-20 pt-10 md:pt-12">
        
        {/* Left Side: Scrollable Story Content */}
        <div className="w-full lg:w-[58%] flex flex-col gap-10 py-6 text-white/80 font-sans">
          
          {/* SECTION 1: HERO */}
          <section id="hero-section" className="flex flex-col gap-6 justify-center min-h-[60vh]">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="flex flex-col gap-4"
            >
              <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white leading-tight bg-gradient-to-r from-white via-white to-white/40 bg-clip-text text-transparent font-sans">
                Run & Grow Together
              </h1>
              <p className="text-base md:text-lg text-white/60 leading-relaxed max-w-lg font-sans">
                Runerup makes running social. Track your runs, build daily streaks, and watch your Mumbai neighborhood light up!
              </p>
            </motion.div>

            <div className="flex gap-4">
              <button onClick={scrollToWaitlist} className="py-3 px-6 rounded-xl font-mono text-xs font-bold bg-[#ff5722] text-black shadow-[0_0_15px_rgba(255,87,34,0.4)] hover:bg-transparent hover:text-white border border-[#ff5722] transition-all">
                Join Beta Access
              </button>
              <a href="#matrix-section" className="py-3 px-6 rounded-xl font-mono text-xs font-bold border border-white/10 text-white hover:border-[#00e5ff] hover:shadow-[0_0_15px_rgba(0,229,255,0.2)] transition-all flex items-center justify-center">
                Explore Districts
              </a>
            </div>

            {/* Micro dashboard preview - borderless with left neon accent */}
            <div className="flex gap-8 border-l-2 border-[#ff5722] pl-6 py-2 mt-4 font-mono text-xs">
              <div>
                <span className="block text-white/40 mb-1">Total Distance</span>
                <span className="text-[#39ff14] font-bold text-sm">{(momentumScore / 30).toFixed(1)} km</span>
              </div>
              <div>
                <span className="block text-white/40 mb-1">Active Nodes</span>
                <span className="text-[#00e5ff] font-bold text-sm">5 Districts</span>
              </div>
            </div>
          </section>

          {/* Grid of Interactive Sections */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* SECTION 2: HEATMAP MATRIX */}
            <section id="matrix-section" className="glass-panel rounded-2xl p-6 hover:border-white/15 transition-all duration-300 flex flex-col justify-between">
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[10px] text-[#00e5ff] tracking-wider uppercase">01 // Spatial Grid</span>
                <h2 className="text-xl font-bold text-white tracking-tight">Mumbai Heatmap</h2>
                <p className="text-xs text-white/50 leading-relaxed mt-1">
                  Every step you take lights up your neighborhood. Select an area below to see how active it is right now!
                </p>
                <div className="grid grid-cols-2 gap-2 my-4">
                  {Object.keys(districts).map((key) => (
                    <button
                      key={key}
                      onClick={() => {
                        setDistrict(key);
                        playClick(soundEnabled);
                      }}
                      className={`py-2 px-2.5 rounded-lg font-mono text-[11px] text-left transition-all ${currentDistrictId === key ? 'border border-[#00e5ff] text-[#00e5ff] bg-[#00e5ff]/5 shadow-[0_0_10px_rgba(0,229,255,0.2)]' : 'border border-white/5 text-white/60 bg-white/2 hover:border-white/20'}`}
                    >
                      {districts[key].name}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Color Legend status indicator */}
              <div className="flex gap-4 mt-2 pt-3 border-t border-white/5 font-mono text-[9px] text-white/45">
                <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#ff5722]" /> Very Active</span>
                <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#00e5ff]" /> Active</span>
                <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#39ff14]" /> Normal</span>
              </div>
            </section>

            {/* SECTION 3: LEADERBOARD */}
            <section id="leaderboard-section" className="glass-panel rounded-2xl p-6 hover:border-white/15 transition-all duration-300 flex flex-col justify-between">
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[10px] text-[#ff5722] tracking-wider uppercase">02 // Social Reputation</span>
                <h2 className="text-xl font-bold text-white tracking-tight">Area Leaderboard</h2>
                <p className="text-xs text-white/50 leading-relaxed mt-1 mb-3">
                  Compete with other runners in your area. Aryan, Neha, and Kabir are leading the list today!
                </p>
              </div>

              {/* Rich rows with visual distance progress indicators */}
              <div className="flex flex-col gap-3 font-mono text-[11px] border-t border-white/5 pt-4">
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between">
                    <span className="text-white/80">1. Aryan</span>
                    <span className="text-[#ff5722] font-bold">14.2 km</span>
                  </div>
                  <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-[#ff5722]" style={{ width: '90%' }} />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between">
                    <span className="text-white/80">2. Neha</span>
                    <span className="text-[#00e5ff] font-bold">11.6 km</span>
                  </div>
                  <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-[#00e5ff]" style={{ width: '75%' }} />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between">
                    <span className="text-white/80">3. Kabir</span>
                    <span className="text-[#39ff14] font-bold">10.1 km</span>
                  </div>
                  <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-[#39ff14]" style={{ width: '65%' }} />
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 4: STREAKS */}
            <section id="streak-section" className="glass-panel rounded-2xl p-6 hover:border-white/15 transition-all duration-300 flex flex-col justify-between">
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[10px] text-[#39ff14] tracking-wider uppercase">03 // Discipline System</span>
                <h2 className="text-xl font-bold text-white tracking-tight">Daily Run Streaks</h2>
                <p className="text-xs text-white/50 leading-relaxed mt-1">
                  Keep running daily to build your streak and level up from Beginner to Legendary status!
                </p>
                <div className="flex items-center justify-between bg-white/2 border border-white/5 p-3 rounded-xl my-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono text-[8px] text-white/40">YOUR RECORD IN AREA</span>
                    <span className="text-xs font-semibold text-white">Consistent Elite Runner</span>
                  </div>
                  <span className="font-mono text-[11px] font-bold text-[#ff5722] bg-[#ff5722]/5 border border-[#ff5722]/20 px-2 py-0.5 rounded">{streakCount} Days</span>
                </div>
              </div>

              {/* Interactive 7-day consistency calendar track */}
              <div className="flex flex-col gap-1.5 border-t border-white/5 pt-3">
                <span className="font-mono text-[8px] text-white/40 uppercase">Your Weekly Tracker</span>
                <div className="grid grid-cols-7 gap-1">
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-1 bg-white/2 border border-white/5 p-1 rounded-lg">
                      <span className="font-mono text-[8px] text-white/45">{day}</span>
                      <span className={`text-[9px] ${idx < 5 ? 'text-[#39ff14]' : 'text-white/20'}`}>
                        {idx < 5 ? '🔥' : '⬡'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* SECTION 5: SYNDICATES */}
            <section id="syndicates-section" className="glass-panel rounded-2xl p-6 hover:border-white/15 transition-all duration-300 flex flex-col justify-between">
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[10px] text-[#00e5ff] tracking-wider uppercase">04 // Community Challenges</span>
                <h2 className="text-xl font-bold text-white tracking-tight">Active Group Challenges</h2>
                <p className="text-xs text-white/50 leading-relaxed mt-1">
                  Join other runners in your area. Take part in the Bandra Night Run Challenge and complete it together!
                </p>
              </div>

              {/* Rich challenge block with active progress loading */}
              <div className="flex flex-col gap-2 border-t border-white/5 pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-mono border border-[#39ff14] text-[#39ff14] bg-[#39ff14]/5 px-2 py-0.5 rounded">BANDRA NIGHT RUN</span>
                  <span className="font-mono text-[8px] text-white/40">342 / 500 Finished</span>
                </div>
                <p className="text-xs text-white/60 leading-relaxed">Run along the Bandra bandstand to power up the area score.</p>
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden mt-1">
                  <div className="h-full bg-gradient-to-r from-[#00e5ff] to-[#39ff14]" style={{ width: '68%' }} />
                </div>
              </div>
            </section>

            {/* SECTION 6: PROFILE */}
            <section id="profile-section" className="glass-panel rounded-2xl p-6 hover:border-white/15 transition-all duration-300 flex flex-col justify-between">
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[10px] text-white/40 tracking-wider uppercase">05 // Runner Profile</span>
                <h2 className="text-xl font-bold text-white tracking-tight">Your Profile</h2>
                <p className="text-xs text-white/50 leading-relaxed mt-1 mb-3">
                  Your profile displays all your badges, run history, and rank. Keep running to unlock elite levels!
                </p>
              </div>

              {/* Visual Pilot Profile Identity badge card */}
              <div className="flex gap-3 p-3 bg-white/2 border border-white/5 rounded-xl font-mono text-[11px] items-center">
                <div className="w-9 h-9 rounded-lg bg-[#ff5722]/15 border border-[#ff5722]/40 flex items-center justify-center text-base">
                  🛰️
                </div>
                <div className="flex-grow flex flex-col">
                  <span className="text-white font-bold text-xs">Pioneer_09</span>
                  <span className="text-white/40 text-[8px] uppercase">Status: Elite Runner</span>
                </div>
                <div className="text-right">
                  <span className="block text-[#00e5ff] font-bold text-xs">LVL 4</span>
                  <span className="text-white/30 text-[8px] block">RANK: #4</span>
                </div>
              </div>
            </section>

            {/* SECTION 7: WISHLIST & WAITLIST */}
            <section id="wishlist-section" className="glass-panel rounded-2xl p-6 hover:border-white/15 transition-all duration-300 col-span-1 md:col-span-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Wishlist Column */}
                <div className="flex flex-col gap-3 justify-between">
                  <div>
                    <span className="font-mono text-[10px] text-[#00e5ff] tracking-wider uppercase">06 // Gear Rewards</span>
                    <h2 className="text-xl font-bold text-white tracking-tight">Rewards & Gear Wishlist</h2>
                    <p className="text-xs text-white/50 leading-relaxed mt-1">
                      Choose which cool running gear and area rewards you want to unlock next with your points (XP).
                    </p>
                  </div>
                  
                  <div className="flex flex-col gap-2 font-mono text-xs mt-2 border-l border-white/10 pl-4">
                    <div className="flex justify-between py-1.5 border-b border-white/5">
                      <span className="text-white/80">🛰️ Colaba Coastline Badge</span>
                      <span className="text-orange font-bold">Unlocks at 500 XP</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-white/5">
                      <span className="text-white/80">👟 Sub-Zero Running Kicks</span>
                      <span className="text-blue font-bold">Needs 15-Day Streak</span>
                    </div>
                    <div className="flex justify-between py-1.5">
                      <span className="text-white/80">🛡️ Nanotech Air Mask</span>
                      <span className="text-[#39ff14] font-bold">42% Completed</span>
                    </div>
                  </div>
                </div>

                {/* Form Column */}
                <div className="flex flex-col gap-3 justify-center border-t md:border-t-0 md:border-l border-white/5 pt-6 md:pt-0 md:pl-8">
                  <h3 className="text-xs font-bold text-white tracking-tight uppercase font-mono flex items-center gap-2">
                    <span>🛰️</span> Select Area & Join Beta
                  </h3>
                  
                  {waitlistStatus === 'success' ? (
                    <div className="p-4 rounded-xl border border-[#39ff14]/30 bg-[#39ff14]/5 text-[#39ff14] font-mono text-xs leading-relaxed">
                      ✓ CALIBRATION LINK STABLE <br/>
                      ✓ You are registered for the beta waitlist! <br/>
                      ✓ +100 XP added to your profile
                    </div>
                  ) : (
                    <form onSubmit={handleWaitlistSubmit} className="flex flex-col gap-3 font-mono text-xs">
                      <div className="flex flex-col gap-1">
                        <label className="text-white/40 text-[8px]">YOUR EMAIL ADDRESS</label>
                        <input 
                          type="email" 
                          placeholder="Enter your email" 
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="bg-white/2 border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-[#00e5ff]"
                          required
                        />
                      </div>

                      <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-1 relative font-mono text-xs w-full" ref={dropdownRef}>
                          <label className="text-white/40 text-[8px]">CHOOSE YOUR AREA</label>
                          <input 
                            type="text" 
                            placeholder={isLoadingAreas ? "Loading areas..." : "Type to search area..."}
                            value={areaSearch}
                            onFocus={() => setIsAreaDropdownOpen(true)}
                            onChange={(e) => {
                              setAreaSearch(e.target.value);
                              setSelectedArea(''); 
                              setIsAreaDropdownOpen(true);
                            }}
                            className="bg-black border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-[#00e5ff] w-full text-xs font-mono"
                            required
                          />
                          
                          <AnimatePresence>
                            {isAreaDropdownOpen && (
                              <motion.ul 
                                initial={{ opacity: 0, y: -5 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -5 }}
                                transition={{ duration: 0.15 }}
                                className="absolute left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto bg-[#0d0e12] border border-white/10 rounded-lg shadow-2xl z-[99] flex flex-col font-mono text-[10px]"
                              >
                                {areas
                                  .filter(a => a.toLowerCase().includes(areaSearch.toLowerCase()))
                                  .slice(0, 5) 
                                  .map((area) => (
                                    <li 
                                      key={area}
                                      onClick={() => {
                                        setSelectedArea(area);
                                        setAreaSearch(area);
                                        setIsAreaDropdownOpen(false);
                                        playClick(soundEnabled);
                                      }}
                                      className="px-3 py-2 text-white/80 hover:text-white hover:bg-[#ff5722]/10 border-b border-white/5 cursor-pointer last:border-b-0 transition-colors"
                                    >
                                      {area}
                                    </li>
                                  ))}
                                {areas.filter(a => a.toLowerCase().includes(areaSearch.toLowerCase())).length === 0 && (
                                  <li className="px-3 py-2 text-white/40 italic text-center">
                                    No areas found
                                  </li>
                                )}
                              </motion.ul>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>

                      <button 
                        type="submit" 
                        disabled={waitlistStatus === 'loading'}
                        className="mt-2 py-2.5 px-4 rounded-xl font-bold bg-[#00e5ff] text-black shadow-[0_0_15px_rgba(0,229,255,0.3)] hover:bg-transparent hover:text-white border border-[#00e5ff] transition-all flex items-center justify-center gap-2 cursor-pointer text-xs"
                      >
                        {waitlistStatus === 'loading' ? 'LINKING BEACON...' : 'JOIN BETA & UNLOCK GEAR'}
                      </button>
                    </form>
                  )}
                </div>

              </div>
            </section>

          </div>
        </div>

        {/* Right Side: Sticky Device Viewport */}
        <div className="w-full lg:w-[42%] h-[85vh] sticky top-[120px] flex items-center justify-center">
          <div
            ref={phoneFrameRef}
            onMouseMove={handlePhoneTilt}
            onMouseLeave={resetPhoneTilt}
            className="relative w-[375px] h-[780px] rounded-[44px] bg-[#0a0b0d]/90 border border-white/10 shadow-[0_30px_100px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col"
          >
            {/* Notch */}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 w-[130px] h-6 bg-black rounded-b-2xl z-50 pointer-events-none" />
            
            {/* Status Bar */}
            <div className="flex justify-between items-center px-6 py-2 text-xs font-mono text-white/80 absolute top-3 left-0 right-0 z-40 pointer-events-none">
              <span>{clock}</span>
              <div className="flex gap-2">
                <span>📶</span>
                <span>🔋 99%</span>
              </div>
            </div>

            {/* Simulated Header */}
            <header className="flex justify-between items-center pt-10 px-5 pb-3 bg-gradient-to-b from-[#0a0b0d] to-transparent absolute top-0 left-0 right-0 z-30 pointer-events-none">
              <div className="font-mono font-bold text-xs tracking-wider text-white flex items-center gap-1.5">
                <span className="text-orange">▲</span> RUNERUP
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-2 py-0.5 rounded-full text-[10px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#39ff14] animate-pulse" />
                  <span className="text-white/80 font-mono uppercase">{activeDistrict.name}</span>
                </div>
                <div className="relative font-mono text-xs">🔔</div>
              </div>
            </header>

            {/* Screen Viewport wrapper */}
            <div className="flex-grow pt-[84px] pb-[68px] overflow-hidden flex flex-col">
              
              <AnimatePresence mode="wait">
                
                {/* HOME SCREEN */}
                {activeScreen === 'home' && (
                  <motion.div
                    key="home"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="flex-grow flex flex-col gap-4 px-4 overflow-y-auto"
                  >
                    <div className="mt-2">
                      <h2 className="text-xl font-bold tracking-tight text-white leading-tight bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">“Your city is alive tonight.”</h2>
                      <p className="font-mono text-[10px] text-white/40 mt-1">MUMBAI MOVEMENT STATUS: <span className="text-orange font-bold">SURGING</span></p>
                    </div>

                    <div className="flex-grow min-h-[290px]">
                      <MapWidget />
                    </div>

                    <div className="grid grid-cols-2 gap-3 pb-4">
                      <div className="mini-glass rounded-xl p-3.5 flex items-center gap-3">
                        <span className="text-lg">⚡</span>
                        <div className="flex flex-col">
                          <span className="font-mono text-[9px] text-white/40">MOMENTUM</span>
                          <span className="font-mono font-bold text-white text-sm">{momentumScore} XP</span>
                        </div>
                      </div>
                      <div className="mini-glass rounded-xl p-3.5 flex items-center gap-3">
                        <span className="text-lg">🗺️</span>
                        <div className="flex flex-col">
                          <span className="font-mono text-[9px] text-white/40">STREAK</span>
                          <span className="font-mono font-bold text-white text-sm">{streakCount} DAYS</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* DISTRICTS SCREEN */}
                {activeScreen === 'area' && (
                  <motion.div
                    key="area"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="flex-grow flex flex-col gap-4 px-4 overflow-y-auto"
                  >
                    <div className="mt-2">
                      <h3 className="font-mono text-sm font-bold text-white">MUMBAI AREAS</h3>
                      <p className="text-xs text-white/40">Select an area to sync running details.</p>
                    </div>

                    <div className="flex flex-col gap-3 pb-6">
                      {Object.keys(districts).map((key) => {
                        const dist = districts[key];
                        return (
                          <div
                            key={key}
                            onClick={() => setDistrict(key)}
                            className={`p-4 rounded-2xl border transition-all cursor-pointer ${currentDistrictId === key ? 'bg-[#00e5ff]/5 border-[#00e5ff] shadow-[0_0_12px_rgba(0,229,255,0.2)]' : 'bg-white/2 border-white/5 hover:border-white/10'}`}
                          >
                            <div className="flex justify-between items-center mb-3">
                              <h4 className="text-sm font-semibold text-white">{dist.name}</h4>
                              <span className={`font-mono text-[9px] border px-2 py-0.5 rounded ${currentDistrictId === key ? 'border-[#ff5722] text-[#ff5722] bg-[#ff5722]/5 animate-pulse' : 'border-white/10 text-white/40'}`}>
                                {currentDistrictId === key ? 'ACTIVE' : 'STANDBY'}
                              </span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 border-t border-white/5 pt-3 font-mono text-[10px]">
                              <div>
                                <span className="block text-white/40">Energy</span>
                                <span className="text-orange font-bold">{dist.energy.toFixed(1)}%</span>
                              </div>
                              <div>
                                <span className="block text-white/40">Runners</span>
                                <span className="text-blue font-bold">{dist.runners}</span>
                              </div>
                              <div>
                                <span className="block text-white/40">Rank</span>
                                <span className="text-green font-bold">#{dist.rank}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* LEADERBOARD SCREEN */}
                {activeScreen === 'ranks' && (
                  <motion.div
                    key="ranks"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="flex-grow flex flex-col gap-4 px-4 overflow-y-auto"
                  >
                    <div className="mt-2">
                      <h3 className="font-mono text-sm font-bold text-white">LEADERBOARD</h3>
                      <p className="text-xs text-white/40">Top movement engines in <span className="text-orange font-bold">{activeDistrict.name}</span></p>
                    </div>

                    <div className="flex flex-col gap-2 pb-6">
                      {activeDistrict.leaderboard.map((user, idx) => (
                        <div key={user.name} className="flex items-center gap-3 p-3 bg-white/2 border border-white/5 rounded-xl hover:border-white/10 transition-all">
                          <span className="font-mono font-bold text-white w-5 text-center text-xs">{idx + 1}</span>
                          <div className={`w-8 h-8 rounded-full border flex items-center justify-center font-mono font-bold text-xs ${idx === 0 ? 'bg-[#ff5722]/15 border-[#ff5722] text-[#ff5722] shadow-[0_0_8px_rgba(255,87,34,0.3)]' : idx === 1 ? 'bg-[#00e5ff]/15 border-[#00e5ff] text-[#00e5ff] shadow-[0_0_8px_rgba(0,229,255,0.3)]' : 'bg-[#39ff14]/15 border-[#39ff14] text-[#39ff14]'}`}>
                            {user.badge}
                          </div>
                          <div className="flex-grow flex flex-col">
                            <span className="text-xs font-semibold text-white">{user.name}</span>
                            <span className="text-[9px] text-white/40 uppercase tracking-wider">{user.title}</span>
                          </div>
                          <div className="font-mono text-xs font-bold text-white">
                            {user.score.toFixed(1)} <span className="text-[9px] text-white/40">km</span>
                          </div>
                        </div>
                      ))}
                      
                      {/* Current user positioning */}
                      <div className="flex items-center gap-3 p-3 bg-white/5 border border-[#ff5722]/30 rounded-xl mt-4">
                        <span className="font-mono font-bold text-[#ff5722] w-5 text-center text-xs">4</span>
                        <div className="w-8 h-8 rounded-full border border-white/10 bg-white/10 flex items-center justify-center font-mono font-bold text-xs text-white">
                          P
                        </div>
                        <div className="flex-grow flex flex-col">
                          <span className="text-xs font-semibold text-white">Pioneer_09 (You)</span>
                          <span className="text-[9px] text-white/40 uppercase tracking-wider">Sector Racer</span>
                        </div>
                        <div className="font-mono text-xs font-bold text-orange">
                          {((momentumScore / 30) - 4).toFixed(1)} <span className="text-[9px] text-white/40">km</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* STREAK SCREEN */}
                {activeScreen === 'streak' && (
                  <motion.div
                    key="streak"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="flex-grow flex flex-col gap-4 px-4 items-center justify-center"
                  >
                    <div className="text-center">
                      <h3 className="font-mono text-sm font-bold text-white">STREAK PROFILE</h3>
                      <p className="text-xs text-white/40">“Keep up the great work!”</p>
                    </div>

                    <div className="relative w-48 h-48 flex items-center justify-center my-6">
                      <div className="absolute w-24 h-24 bg-[#ff5722]/10 rounded-full blur-[20px] animate-pulse" />
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        <circle className="stroke-white/3 fill-none" cx="50" cy="50" r="42" strokeWidth="6" />
                        <circle
                          className="stroke-[#ff5722] fill-none"
                          cx="50"
                          cy="50"
                          r="42"
                          strokeWidth="6"
                          strokeDasharray="264"
                          strokeDashoffset={264 - (264 * Math.min(100, (streakCount / 30) * 100)) / 100}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center">
                        <span className="font-mono text-3xl font-extrabold text-white text-shadow">{streakCount}</span>
                        <span className="text-[9px] text-white/40 tracking-wider">DAYS ACTIVE</span>
                      </div>
                    </div>

                    <div className="glass-panel w-full p-4 rounded-xl border border-white/5">
                      <div className="flex justify-between items-baseline mb-2">
                        <span className="font-mono text-[9px] text-white/40 uppercase">RUNNER LEVEL</span>
                        <h4 className="font-mono text-xs font-bold text-[#ff5722]">CONSISTENT ELITE RUNNER</h4>
                      </div>
                      <p className="text-[11px] text-white/60 leading-relaxed">You are doing great! Keep running daily to reach the Legendary Runner rank.</p>
                      <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden mt-3">
                        <div className="h-full bg-gradient-to-r from-[#ff5722] to-[#00e5ff] rounded-full" style={{ width: '65%' }} />
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* COMMUNITY SCREEN */}
                {activeScreen === 'synd' && (
                  <motion.div
                    key="synd"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="flex-grow flex flex-col gap-4 px-4 overflow-y-auto"
                  >
                    <div className="mt-2">
                      <h3 className="font-mono text-sm font-bold text-white">NEIGHBORHOOD GROUPS</h3>
                      <p className="text-xs text-white/40">Join active group runs near you.</p>
                    </div>

                    <div className="flex flex-col gap-3 pb-6">
                      <div className="p-4 bg-white/2 border border-white/5 rounded-2xl hover:border-white/10 transition-all flex flex-col gap-2">
                        <span className="text-[9px] font-mono border border-[#39ff14] text-[#39ff14] bg-[#39ff14]/5 px-2 py-0.5 rounded self-start">ACTIVE CHALLENGE</span>
                        <h4 className="text-xs font-semibold text-white">Bandra Night Run Challenge</h4>
                        <p className="text-[11px] text-white/50 leading-relaxed">Run with other group members on Bandra bandstand to increase area points.</p>
                        <div className="flex justify-between text-[9px] font-mono text-white/40 mt-1 border-t border-white/5 pt-2">
                          <span>👥 142 active runners</span>
                          <span className="text-[#ff5722]">+200 Points</span>
                        </div>
                      </div>

                      <div className="p-4 bg-white/2 border border-white/5 rounded-2xl hover:border-white/10 transition-all flex flex-col gap-2">
                        <span className="text-[9px] font-mono border border-[#00e5ff] text-[#00e5ff] bg-[#00e5ff]/5 px-2 py-0.5 rounded self-start">WEEKLY CHALLENGE</span>
                        <h4 className="text-xs font-semibold text-white">Marine Drive Morning Runs</h4>
                        <p className="text-[11px] text-white/50 leading-relaxed">Early morning running group. Meet at Marine Drive to earn group rewards.</p>
                        <div className="flex justify-between text-[9px] font-mono text-white/40 mt-1 border-t border-white/5 pt-2">
                          <span>👥 582 active runners</span>
                          <span className="text-[#00e5ff]">+500 Points</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* PROFILE SCREEN */}
                {activeScreen === 'iden' && (
                  <motion.div
                    key="iden"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="flex-grow flex flex-col gap-4 px-4 overflow-y-auto"
                  >
                    <div className="p-4 bg-white/2 border border-white/5 rounded-2xl flex flex-col gap-4 mt-2">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#ff5722]/30 to-[#00e5ff]/30 border border-white/10 flex items-center justify-center text-xl">
                          ⚡
                        </div>
                        <div className="flex flex-col">
                          <h4 className="text-sm font-semibold text-white">Pioneer_09</h4>
                          <span className="font-mono text-[9px] text-white/40">NODE_ID: #MUM-9941</span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 border-t border-b border-white/5 py-3 font-mono text-[10px]">
                        <div className="flex items-center gap-2 text-orange">
                          <span>👑</span> Top 5 Marine Drive
                        </div>
                        <div className="flex items-center gap-2 text-blue">
                          <span>🔥</span> 12 Day Burn Active
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <h5 className="font-mono text-[9px] text-white/40">YOUR RECENT RUNS</h5>
                        <div className="flex justify-between text-[11px] border-b border-white/5 pb-2">
                          <span className="text-white/80">Marine Drive Sprint</span>
                          <span className="font-mono text-white/40">5.4 km · 24m</span>
                        </div>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-white/80">Bandra Coast Run</span>
                          <span className="font-mono text-white/40">4.2 km · 20m</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* WISHLIST SCREEN */}
                {activeScreen === 'wishlist' && (
                  <motion.div
                    key="wishlist"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="flex-grow flex flex-col gap-4 px-4 overflow-y-auto"
                  >
                    <div className="mt-2">
                      <h3 className="font-mono text-sm font-bold text-white">REWARDS WISHLIST</h3>
                      <p className="text-xs text-white/40">Earn points by running to unlock premium gear.</p>
                    </div>

                    <div className="flex flex-col gap-3 pb-6">
                      <div className="p-4 bg-white/2 border border-white/5 rounded-2xl flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <h4 className="text-xs font-semibold text-white">Colaba Coastline Badge</h4>
                          <span className="font-mono text-[9px] text-[#ff5722] bg-[#ff5722]/5 px-2 py-0.5 rounded border border-[#ff5722]/20">LOCKED</span>
                        </div>
                        <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden mt-1">
                          <div className="h-full bg-[#ff5722]" style={{ width: '40%' }} />
                        </div>
                        <span className="font-mono text-[8px] text-white/40">40% UNLOCKED // 158 XP NEEDED</span>
                      </div>

                      <div className="p-4 bg-white/2 border border-white/5 rounded-2xl flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <h4 className="text-xs font-semibold text-white">Sub-Zero Running Kicks</h4>
                          <span className="font-mono text-[9px] text-[#00e5ff] bg-[#00e5ff]/5 px-2 py-0.5 rounded border border-[#00e5ff]/20">LOCKED</span>
                        </div>
                        <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden mt-1">
                          <div className="h-full bg-[#00e5ff]" style={{ width: '80%' }} />
                        </div>
                        <span className="font-mono text-[8px] text-white/40">80% UNLOCKED // 3 DAYS LEFT</span>
                      </div>
                    </div>
                  </motion.div>
                )}
                
              </AnimatePresence>
            </div>

            {/* Notification popup stack */}
            <div className="absolute top-16 left-3 right-3 z-50 flex flex-col gap-2 pointer-events-none">
              <AnimatePresence>
                {notifications.slice(-3).map((notif) => (
                  <motion.div
                    key={notif.id}
                    initial={{ opacity: 0, y: -10, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.9 }}
                    className="p-3 rounded-xl bg-[#12141a]/95 border border-white/10 shadow-lg flex items-center gap-3 pointer-events-auto"
                  >
                    <span className="text-lg">{notif.icon}</span>
                    <div className="flex flex-col">
                      <span className="text-[11px] font-semibold text-white">{notif.text}</span>
                      <span className="font-mono text-[8px] text-white/40">MUMBAI_NET // JUST NOW</span>
                    </div>
                    <button
                      onClick={() => removeNotification(notif.id)}
                      className="ml-auto text-xs text-white/40 hover:text-white"
                    >
                      ✕
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Simulated Post-Run Reward Overlay Modal */}
            <AnimatePresence>
              {showRewardOverlay && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-[#050508]/95 z-50 flex flex-col items-center justify-center px-6"
                >
                  <div className="absolute inset-0 z-0">
                    <canvas ref={rewardCanvasRef} className="w-full h-full" />
                  </div>
                  
                  <div className="relative z-10 text-center flex flex-col items-center gap-4">
                    <div className="w-20 h-20 bg-gradient-to-tr from-[#ff5722] to-[#00e5ff] rounded-full blur-[20px] opacity-75 animate-pulse" />
                    
                    <div>
                      <span className="font-mono text-[9px] text-[#ff5722] tracking-[2px] block mb-1">SECTOR RECALIBRATION</span>
                      <h1 className="text-lg font-bold text-white tracking-tight leading-tight">
                        {activeDistrict.name} noticed your run today.
                      </h1>
                    </div>

                    <div className="grid grid-cols-3 gap-2 w-full max-w-[280px] my-4">
                      <div className="p-2.5 bg-white/3 border border-white/5 rounded-xl flex flex-col items-center">
                        <span className="font-mono text-[8px] text-white/40">XP SCORE</span>
                        <span className="font-mono text-xs font-bold text-[#ff5722]">+{rewardXp} XP</span>
                      </div>
                      <div className="p-2.5 bg-white/3 border border-white/5 rounded-xl flex flex-col items-center">
                        <span className="font-mono text-[8px] text-white/40">STREAK</span>
                        <span className="font-mono text-xs font-bold text-[#00e5ff]">{rewardStreak} DAYS</span>
                      </div>
                      <div className="p-2.5 bg-white/3 border border-white/5 rounded-xl flex flex-col items-center">
                        <span className="font-mono text-[8px] text-white/40">RANK</span>
                        <span className="font-mono text-xs font-bold text-[#39ff14]">{rewardRank}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        playClick(soundEnabled);
                        closeRewardOverlay();
                      }}
                      className="py-2.5 px-6 rounded-xl font-mono text-xs font-bold bg-[#ff5722] border border-[#ff5722] text-black shadow-[0_0_15px_rgba(255,87,34,0.4)] hover:bg-transparent hover:text-white transition-all"
                    >
                      DISMISS LINK & RETURN
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Bottom Nav Bar */}
            <nav className="absolute bottom-3 left-3 right-3 h-14 bg-[#0a0b0d]/80 backdrop-blur-md border border-white/5 rounded-2xl grid grid-cols-6 items-center justify-items-center z-40">
              <button onClick={() => toggleScreen('home')} className={`flex flex-col items-center ${activeScreen === 'home' ? 'text-[#ff5722]' : 'text-white/45'}`}>
                <span className="text-base">▲</span>
                <span className="font-mono text-[8px]">Core</span>
              </button>
              <button onClick={() => toggleScreen('area')} className={`flex flex-col items-center ${activeScreen === 'area' ? 'text-[#ff5722]' : 'text-white/45'}`}>
                <span className="text-base">🗺️</span>
                <span className="font-mono text-[8px]">Matrix</span>
              </button>
              <button onClick={() => toggleScreen('ranks')} className={`flex flex-col items-center ${activeScreen === 'ranks' ? 'text-[#ff5722]' : 'text-white/45'}`}>
                <span className="text-base">🏆</span>
                <span className="font-mono text-[8px]">Ranks</span>
              </button>
              <button onClick={() => toggleScreen('streak')} className={`flex flex-col items-center ${activeScreen === 'streak' ? 'text-[#ff5722]' : 'text-white/45'}`}>
                <span className="text-base">🔥</span>
                <span className="font-mono text-[8px]">Streak</span>
              </button>
              <button onClick={() => toggleScreen('synd')} className={`flex flex-col items-center ${activeScreen === 'synd' ? 'text-[#ff5722]' : 'text-white/45'}`}>
                <span className="text-base">👥</span>
                <span className="font-mono text-[8px]">Synd</span>
              </button>
              <button onClick={() => toggleScreen('iden')} className={`flex flex-col items-center ${activeScreen === 'iden' ? 'text-[#ff5722]' : 'text-white/45'}`}>
                <span className="text-base">⚡</span>
                <span className="font-mono text-[8px]">Iden</span>
              </button>
            </nav>

          </div>

        </div>

      </main>

    </div>
  );
}
