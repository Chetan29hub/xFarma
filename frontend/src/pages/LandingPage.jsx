import React, { useEffect, useRef, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { LanguageContext } from '../context/LanguageContext';
import LanguageSelector from '../components/LanguageSelector';
import {
  Leaf, Sprout, TrendingUp, CloudSun, Upload, Cpu, BarChart3,
  ArrowRight, Users, Target, Wrench, Clock, ChevronRight,
  Brain, Zap, Satellite, Star, Menu, X,
  Twitter, Instagram, Github, Linkedin, Mail, MapPin, Phone
} from 'lucide-react';

/* ═══════════════════════════════════════════════════════════════════════════
   SCROLL ANIMATION HOOK
   ═══════════════════════════════════════════════════════════════════════════ */
const useScrollAnimation = () => {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );

    const elements = document.querySelectorAll('.scroll-animate');
    elements.forEach((el) => observer.observe(el));
    return () => elements.forEach((el) => observer.unobserve(el));
  }, []);
};

/* ═══════════════════════════════════════════════════════════════════════════
   COUNTER HOOK
   ═══════════════════════════════════════════════════════════════════════════ */
const useCountUp = (end, duration = 2000, startOnView = true) => {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const counted = useRef(false);

  useEffect(() => {
    if (!startOnView) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !counted.current) {
          counted.current = true;
          let start = 0;
          const step = end / (duration / 16);
          const timer = setInterval(() => {
            start += step;
            if (start >= end) {
              setCount(end);
              clearInterval(timer);
            } else {
              setCount(Math.floor(start));
            }
          }, 16);
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => { if (ref.current) observer.unobserve(ref.current); };
  }, [end, duration, startOnView]);

  return [count, ref];
};

/* ═══════════════════════════════════════════════════════════════════════════
   STAT ITEM
   ═══════════════════════════════════════════════════════════════════════════ */
const StatItem = ({ end, suffix, label }) => {
  const [count, ref] = useCountUp(end, 2000);

  return (
    <div ref={ref} className="text-center px-6 py-4">
      <div className="text-3xl md:text-4xl font-bold font-poppins counter-text text-white">
        {count}{suffix}
      </div>
      <div className="text-sm md:text-base text-gray-400 mt-1 font-inter">{label}</div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   FEATURE CARD
   ═══════════════════════════════════════════════════════════════════════════ */
const FeatureCard = ({ icon: Icon, title, description, delay, learnMoreText }) => (
  <div className={`glass-card scroll-animate ${delay} bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-8 cursor-pointer group`}>
    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-green-500/20 to-green-600/10 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
      <Icon size={28} className="text-green-400" />
    </div>
    <h3 className="text-xl font-semibold font-poppins text-white mb-3">{title}</h3>
    <p className="text-gray-400 text-sm leading-relaxed font-inter">{description}</p>
    <div className="flex items-center gap-2 mt-5 text-green-400 text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
      {learnMoreText} <ChevronRight size={16} />
    </div>
  </div>
);

/* ═══════════════════════════════════════════════════════════════════════════
   STEP CARD
   ═══════════════════════════════════════════════════════════════════════════ */
const StepCard = ({ number, icon: Icon, title, description, isLast, delay }) => (
  <div className={`scroll-animate ${delay} relative flex flex-col items-center text-center ${!isLast ? 'step-connector' : ''}`}>
    <div className="relative mb-6">
      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-green-500/20 to-green-600/5 border border-green-500/20 flex items-center justify-center group hover:scale-105 transition-all duration-300 hover:border-green-500/40 hover:shadow-[0_0_30px_rgba(34,197,94,0.15)]">
        <Icon size={32} className="text-green-400" />
      </div>
      <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-green-500 flex items-center justify-center text-xs font-bold text-black font-poppins">
        {number}
      </div>
    </div>
    <h3 className="text-lg font-semibold font-poppins text-white mb-2">{title}</h3>
    <p className="text-gray-400 text-sm font-inter max-w-[200px]">{description}</p>
  </div>
);

/* ═══════════════════════════════════════════════════════════════════════════
   TECH CARD
   ═══════════════════════════════════════════════════════════════════════════ */
const TechCard = ({ icon: Icon, title, description, delay }) => (
  <div className={`scroll-animate ${delay} glass-card bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-2xl p-7 hover:bg-white/[0.06] transition-all duration-400`}>
    <div className="flex items-start gap-4">
      <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center flex-shrink-0">
        <Icon size={24} className="text-green-400" />
      </div>
      <div>
        <h3 className="text-lg font-semibold font-poppins text-white mb-1">{title}</h3>
        <p className="text-gray-400 text-sm leading-relaxed font-inter">{description}</p>
      </div>
    </div>
  </div>
);

/* ═══════════════════════════════════════════════════════════════════════════
   TESTIMONIAL CARD
   ═══════════════════════════════════════════════════════════════════════════ */
const TestimonialCard = ({ name, role, quote, delay }) => (
  <div className={`scroll-animate ${delay} testimonial-card relative bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-8`}>
    <div className="flex gap-1 mb-4">
      {[...Array(5)].map((_, i) => (
        <Star key={i} size={16} className="text-yellow-400 fill-yellow-400" />
      ))}
    </div>
    <p className="text-gray-300 text-sm leading-relaxed font-inter mb-6 italic">"{quote}"</p>
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center text-white font-bold text-sm font-poppins">
        {name.charAt(0)}
      </div>
      <div>
        <div className="text-white text-sm font-semibold font-poppins">{name}</div>
        <div className="text-gray-400 text-xs font-inter">{role}</div>
      </div>
    </div>
  </div>
);

/* ═══════════════════════════════════════════════════════════════════════════
   NAVBAR
   ═══════════════════════════════════════════════════════════════════════════ */
const Navbar = ({ navigate, isAuthenticated }) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useContext(LanguageContext);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: t('nav_home'), href: '#hero' },
    { label: t('nav_about'), href: '#about' },
    { label: t('nav_features'), href: '#features' },
  ];

  const scrollTo = (href) => {
    setMobileOpen(false);
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled ? 'bg-black/70 backdrop-blur-xl border-b border-white/[0.06] shadow-lg shadow-black/20' : 'bg-white/5 backdrop-blur-md'}`}>
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <a href="#hero" onClick={(e) => { e.preventDefault(); scrollTo('#hero'); }} className="flex items-center gap-2.5 no-underline group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center shadow-lg shadow-green-500/20 group-hover:shadow-green-500/40 transition-shadow duration-300">
              <Leaf size={18} className="text-white" />
            </div>
            <span className="text-xl font-bold font-poppins text-white tracking-tight">
              X<span className="gradient-text">Farma</span>
            </span>
          </a>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => { e.preventDefault(); scrollTo(link.href); }}
                className="text-gray-300 hover:text-white text-sm font-medium font-inter transition-colors duration-300 no-underline relative group"
              >
                {link.label}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-green-500 group-hover:w-full transition-all duration-300 rounded-full" />
              </a>
            ))}
            <button
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
              className="px-5 py-2.5 bg-green-500 hover:bg-green-600 text-black font-semibold text-sm rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-green-500/25 font-inter cursor-pointer border-none"
            >
              {isAuthenticated ? t('nav_dashboard') : t('nav_signin')}
            </button>
            <LanguageSelector />
          </div>

          {/* Mobile Hamburger */}
          <div className="md:hidden flex items-center gap-4">
            <LanguageSelector />
            <button
              className="text-white bg-transparent border-none cursor-pointer p-2"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        <div className={`md:hidden overflow-hidden transition-all duration-500 ease-in-out ${mobileOpen ? 'max-h-72 opacity-100 pb-6' : 'max-h-0 opacity-0'}`}>
          <div className="flex flex-col gap-3 pt-2">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => { e.preventDefault(); scrollTo(link.href); }}
                className="text-gray-300 hover:text-white text-sm font-medium font-inter py-2 no-underline transition-colors duration-300"
              >
                {link.label}
              </a>
            ))}
            <button
              onClick={() => { setMobileOpen(false); navigate(isAuthenticated ? '/dashboard' : '/login'); }}
              className="mt-2 px-5 py-2.5 bg-green-500 hover:bg-green-600 text-black font-semibold text-sm rounded-xl transition-all duration-300 font-inter cursor-pointer border-none w-full"
            >
              {isAuthenticated ? 'Dashboard' : 'Sign In'}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   LANDING PAGE
   ═══════════════════════════════════════════════════════════════════════════ */
const LandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useContext(AuthContext);
  const [heroVisible, setHeroVisible] = useState(false);
  const { t } = useContext(LanguageContext);
  useScrollAnimation();

  useEffect(() => {
    // Trigger hero animations after mount
    const timer = setTimeout(() => setHeroVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const features = [
    { icon: Leaf, title: t('feat_1_title'), description: t('feat_1_desc') },
    { icon: Sprout, title: t('feat_2_title'), description: t('feat_2_desc') },
    { icon: TrendingUp, title: t('feat_3_title'), description: t('feat_3_desc') },
    { icon: CloudSun, title: t('feat_4_title'), description: t('feat_4_desc') },
  ];

  const steps = [
    { icon: Upload, title: t('step_1_title'), description: t('step_1_desc') },
    { icon: Cpu, title: t('step_2_title'), description: t('step_2_desc') },
    { icon: BarChart3, title: t('step_3_title'), description: t('step_3_desc') },
  ];

  const techStack = [
    { icon: Brain, title: t('tech_1_title'), description: t('tech_1_desc') },
    { icon: Zap, title: t('tech_2_title'), description: t('tech_2_desc') },
    { icon: Satellite, title: t('tech_3_title'), description: t('tech_3_desc') },
  ];

  const testimonials = [
    { name: 'Rajesh Kumar', role: 'Wheat Farmer, Punjab', quote: 'XFarma detected blight on my wheat crop 3 days before it became visible. Saved my entire harvest that season. This tool is a game changer.' },
    { name: 'Priya Sharma', role: 'Organic Farmer, Maharashtra', quote: 'The fertilizer recommendations are spot-on. I reduced my input costs by 30% while increasing yield. Highly recommend to every farmer.' },
    { name: 'Suresh Patel', role: 'Rice Farmer, Gujarat', quote: 'Market price predictions helped me time my sales perfectly. I earned 20% more this season compared to last year. Amazing technology.' },
  ];

  return (
    <div className="landing-page min-h-screen" style={{ background: 'transparent' }}>
      <Navbar navigate={navigate} isAuthenticated={isAuthenticated} />

      {/* ══════════ HERO SECTION ══════════ */}
      <section id="hero" className="relative h-screen flex items-center justify-center overflow-hidden">
        {/* Background Video */}
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover -z-10"
        >
          <source src="https://res.cloudinary.com/dhox2ocnr/video/upload/v1754655028/Farm_q8a6p4.mp4" type="video/mp4" />
        </video>

        {/* Dark overlay for text readability */}
        <div className="absolute inset-0 bg-black/60 -z-[5]" />

        {/* Subtle grid pattern */}
        <div className="absolute inset-0 -z-[4]" style={{
          backgroundImage: 'radial-gradient(rgba(34, 197, 94, 0.06) 1px, transparent 1px)',
          backgroundSize: '40px 40px'
        }} />

        {/* Hero Content */}
        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold font-poppins text-white leading-tight mb-6" style={{ opacity: heroVisible ? 1 : 0, transform: heroVisible ? 'translateY(0)' : 'translateY(30px)', transition: 'all 0.8s ease-out 0.2s' }}>
            {t('hero_title_1')} <span className="gradient-text">{t('hero_title_ai')}</span> {t('hero_title_2')}<br />
          </h1>

          <p className="text-base md:text-lg lg:text-xl text-gray-300 font-inter max-w-2xl mx-auto mb-10 leading-relaxed" style={{ opacity: heroVisible ? 1 : 0, transform: heroVisible ? 'translateY(0)' : 'translateY(30px)', transition: 'all 0.8s ease-out 0.4s' }}>
            {t('hero_desc')}
          </p>

          <div style={{ opacity: heroVisible ? 1 : 0, transform: heroVisible ? 'translateY(0)' : 'translateY(30px)', transition: 'all 0.8s ease-out 0.6s' }}>
            <button
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
              className="group inline-flex items-center gap-3 px-8 py-4 bg-green-500 hover:bg-green-400 text-black font-bold text-base md:text-lg rounded-2xl transition-all duration-300 hover:scale-105 hover:shadow-[0_0_40px_rgba(34,197,94,0.4)] animate-glow-pulse font-poppins cursor-pointer border-none"
            >
              {isAuthenticated ? t('btn_dashboard') : t('btn_started')}
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform duration-300" />
            </button>
          </div>

          {/* Scroll indicator */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2" style={{ opacity: heroVisible ? 1 : 0, transition: 'opacity 0.6s ease-out 1s' }}>
            <div className="w-6 h-10 rounded-full border-2 border-white/20 flex justify-center pt-2">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-bounce" />
            </div>
          </div>
        </div>
      </section>

      {/* ══════════ STATS SECTION ══════════ */}
      <section id="about" className="relative py-8 md:py-12">
        <div className="max-w-6xl mx-auto px-6">
          <div className="scroll-animate bg-white/[0.03] backdrop-blur-lg border border-white/[0.06] rounded-2xl p-4 md:p-6">
            <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-white/[0.06]">
              <StatItem end={10} suffix="K+" label={t('stat_farmers')} />
              <StatItem end={95} suffix="%" label={t('stat_accuracy')} />
              <StatItem end={6} suffix="+" label={t('stat_tools')} />
              <StatItem end={24} suffix="/7" label={t('stat_support')} />
            </div>
          </div>
        </div>
      </section>

      {/* ══════════ FEATURES SECTION ══════════ */}
      <section id="features" className="py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="scroll-animate">
              <span className="inline-block px-4 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-semibold font-inter uppercase tracking-wider mb-4">
                {t('features_pill')}
              </span>
            </div>
            <h2 className="scroll-animate text-3xl md:text-4xl lg:text-5xl font-bold font-poppins text-white mb-4">
              {t('features_title_1')}<br /><span className="gradient-text">{t('features_title_highlight')}</span>
            </h2>
            <p className="scroll-animate text-gray-400 max-w-2xl mx-auto font-inter">
              {t('features_desc')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, i) => (
              <FeatureCard key={feature.title} {...feature} delay={`delay-${(i + 1) * 100}`} learnMoreText={t('learn_more')} />
            ))}
          </div>
        </div>
      </section>

      {/* ══════════ HOW IT WORKS ══════════ */}
      <section className="py-20 md:py-28">
        <div className="max-w-5xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="scroll-animate">
              <span className="inline-block px-4 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-semibold font-inter uppercase tracking-wider mb-4">
                {t('steps_pill')}
              </span>
            </div>
            <h2 className="scroll-animate text-3xl md:text-4xl lg:text-5xl font-bold font-poppins text-white mb-4">
              {t('steps_title_1')} <span className="gradient-text">{t('steps_title_highlight')}</span>
            </h2>
            <p className="scroll-animate text-gray-400 max-w-xl mx-auto font-inter">
              {t('steps_desc')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8">
            {steps.map((step, i) => (
              <StepCard
                key={step.title}
                number={i + 1}
                {...step}
                isLast={i === steps.length - 1}
                delay={`delay-${(i + 1) * 200}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ══════════ AI TECHNOLOGY ══════════ */}
      <section className="py-20 md:py-28">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Left – Text */}
            <div>
              <div className="scroll-animate">
                <span className="inline-block px-4 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-semibold font-inter uppercase tracking-wider mb-4">
                  {t('tech_pill')}
                </span>
              </div>
              <h2 className="scroll-animate text-3xl md:text-4xl font-bold font-poppins text-white mb-4">
                {t('tech_title_1')} <span className="gradient-text">{t('tech_title_highlight')}</span>
              </h2>
              <p className="scroll-animate text-gray-400 font-inter mb-8 leading-relaxed">
                {t('tech_desc')}
              </p>

              <div className="space-y-5">
                {techStack.map((tech, i) => (
                  <TechCard key={tech.title} {...tech} delay={`delay-${(i + 1) * 200}`} />
                ))}
              </div>
            </div>

            {/* Right – Visual */}
            <div className="scroll-animate delay-300 hidden lg:flex items-center justify-center">
              <div className="relative">
                {/* Glow background */}
                <div className="absolute inset-0 bg-green-500/10 rounded-full blur-[80px]" />
                
                {/* Main visual card */}
                <div className="relative w-80 h-80 rounded-3xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-xl flex flex-col items-center justify-center gap-6 p-8">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-green-500/30 to-green-600/10 flex items-center justify-center">
                    <Brain size={40} className="text-green-400" />
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold font-poppins text-white mb-1">{t('tech_vis_main')}</div>
                    <div className="text-sm text-gray-400 font-inter">{t('tech_vis_sub')}</div>
                  </div>

                  {/* Floating stat badges */}
                  <div className="absolute -top-4 -right-4 px-4 py-2 rounded-xl bg-green-500/10 border border-green-500/20 backdrop-blur-md">
                    <div className="text-green-400 text-xs font-semibold font-inter">{t('tech_vis_badge1')}</div>
                  </div>
                  <div className="absolute -bottom-4 -left-4 px-4 py-2 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md">
                    <div className="text-gray-300 text-xs font-semibold font-inter">{t('tech_vis_badge2')}</div>
                  </div>

                  {/* Orbiting dots */}
                  <div className="absolute top-1/2 left-1/2 w-[120%] h-[120%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/[0.06]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>



      {/* ══════════ CTA SECTION ══════════ */}
      <section className="py-20 md:py-28">
        <div className="max-w-4xl mx-auto px-6 lg:px-8">
          <div className="scroll-animate relative rounded-3xl overflow-hidden">
            {/* Background glow */}
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 via-transparent to-green-600/5" />
            <div className="absolute top-0 right-0 w-64 h-64 bg-green-500/10 rounded-full blur-[100px]" />

            <div className="relative bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] rounded-3xl p-10 md:p-16 text-center">
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold font-poppins text-white mb-4">
                {t('cta_title_1')} <span className="gradient-text">{t('cta_title_highlight')}</span> {t('cta_title_2')}
              </h2>
              <p className="text-gray-400 font-inter max-w-xl mx-auto mb-10 text-base md:text-lg">
                {t('cta_desc')}
              </p>
              <button
                onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
                className="group inline-flex items-center gap-3 px-10 py-4 bg-green-500 hover:bg-green-400 text-black font-bold text-lg rounded-2xl transition-all duration-300 hover:scale-105 hover:shadow-[0_0_50px_rgba(34,197,94,0.35)] font-poppins cursor-pointer border-none"
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Get Started'}
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform duration-300" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════ ENHANCED FOOTER ══════════ */}
      <footer className="relative border-t border-white/[0.06] pt-16 pb-8 overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-px bg-gradient-to-r from-transparent via-green-500/50 to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-32 bg-green-500/5 blur-[100px]" />

        <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
            {/* Column 1: Brand & About */}
            <div className="col-span-1 lg:col-span-1 ml-0">
              <div className="flex items-center gap-2.5 mb-6">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center shadow-lg shadow-green-500/20">
                  <Leaf size={20} className="text-white" />
                </div>
                <span className="text-2xl font-bold font-poppins text-white tracking-tight">
                  X<span className="gradient-text">Farma</span>
                </span>
              </div>
              <p className="text-gray-400 text-sm font-inter leading-relaxed tracking-wide mb-6 pr-4">
                {t('footer_desc')}
              </p>
              <div className="flex items-center gap-3">
                {[Twitter, Instagram, Github, Linkedin].map((Icon, idx) => (
                  <a key={idx} href="#" className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-green-400 hover:bg-green-500/10 hover:border-green-500/30 transition-all duration-300">
                    <Icon size={16} />
                  </a>
                ))}
              </div>
            </div>

            {/* Column 2: Quick Links */}
            <div>
              <h3 className="text-white font-semibold font-poppins mb-6 text-lg">{t('footer_quick_links')}</h3>
              <ul className="space-y-3 m-0 p-0 list-none">
                {[{key: 'nav_home', href: '#hero'}, {key: 'link_about_us', href: '#about'}, {key: 'nav_features', href: '#features'}, {key: 'link_pricing', href: '#'}].map(link => (
                  <li key={link.key}>
                    <a href={link.href} className="text-gray-400 hover:text-green-400 text-sm font-inter transition-colors duration-300 flex items-center gap-2 group no-underline">
                      <ChevronRight size={14} className="opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300 text-green-500" />
                      {t(link.key)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Features */}
            <div>
              <h3 className="text-white font-semibold font-poppins mb-6 text-lg">{t('footer_features')}</h3>
              <ul className="space-y-3 m-0 p-0 list-none">
                {[{key: 'feat_1_title', href: '#'}, {key: 'feat_2_title', href: '#'}, {key: 'feat_3_title', href: '#'}, {key: 'link_weather', href: '#'}, {key: 'link_soil', href: '#'}].map(link => (
                  <li key={link.key}>
                    <a href={link.href} className="text-gray-400 hover:text-green-400 text-sm font-inter transition-colors duration-300 flex items-center gap-2 group no-underline">
                      <ChevronRight size={14} className="opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300 text-green-500" />
                      {t(link.key)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: Contact */}
            <div>
              <h3 className="text-white font-semibold font-poppins mb-6 text-lg">{t('footer_contact')}</h3>
              <ul className="space-y-4 m-0 p-0 list-none">
                <li className="flex items-start gap-3 text-gray-400 text-sm font-inter">
                  <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin size={16} className="text-green-400" />
                  </div>
                  <span>{t('footer_address')}</span>
                </li>
                <li className="flex items-center gap-3 text-gray-400 text-sm font-inter">
                  <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center shrink-0">
                    <Mail size={16} className="text-green-400" />
                  </div>
                  <span>support@xfarma.ai</span>
                </li>
                <li className="flex items-center gap-3 text-gray-400 text-sm font-inter">
                  <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center shrink-0">
                    <Phone size={16} className="text-green-400" />
                  </div>
                  <span>+91 1800-123-4567</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom copyright line */}
          <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-gray-500 text-xs font-inter m-0">
              © {new Date().getFullYear()} {t('footer_rights')}
            </p>
            <div className="flex items-center gap-4 text-xs font-inter text-gray-500">
              <a href="#" className="hover:text-gray-300 transition-colors no-underline text-gray-500">{t('footer_privacy')}</a>
              <span className="w-1 h-1 rounded-full bg-gray-700"></span>
              <a href="#" className="hover:text-gray-300 transition-colors no-underline text-gray-500">{t('footer_terms')}</a>
              <span className="w-1 h-1 rounded-full bg-gray-700"></span>
              <a href="#" className="hover:text-gray-300 transition-colors no-underline text-gray-500">{t('footer_cookie')}</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
