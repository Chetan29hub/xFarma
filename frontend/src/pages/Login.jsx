import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Leaf, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';

const Login = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });

  const { login } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const userName = isLogin ? formData.email.split('@')[0] : formData.name;
      
      const response = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          name: userName
        })
      });

      if (!response.ok) {
        throw new Error('Login failed');
      }

      const data = await response.json();
      
      // Save token and user to global context
      login(data.token, data.user);
      
      // Navigate to dashboard 
      navigate('/dashboard');
    } catch (err) {
      console.error("Login error:", err);
      // In a real app, you would show an error message to the user here
      alert("Failed to authenticate with backend. Please ensure the Flask app is running.");
    }
  };

  return (
    <div className="landing-page min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: '#0a0f0d' }}>

      {/* Background effects */}
      <div className="absolute inset-0 -z-10" style={{
        backgroundImage: 'radial-gradient(rgba(34, 197, 94, 0.04) 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />
      <div className="absolute top-[-200px] right-[-200px] w-[500px] h-[500px] bg-green-500/5 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-200px] left-[-200px] w-[500px] h-[500px] bg-green-500/5 rounded-full blur-[120px]" />

      {/* Login Card */}
      <div className="relative w-full max-w-md mx-4">

        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-10 cursor-pointer" onClick={() => navigate('/')}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center shadow-lg shadow-green-500/20">
            <Leaf size={20} className="text-white" />
          </div>
          <span className="text-2xl font-bold font-poppins text-white tracking-tight">
            X<span className="gradient-text">Farma</span>
          </span>
        </div>

        {/* Card */}
        <div className="bg-white/[0.04] backdrop-blur-xl border border-white/[0.08] rounded-3xl p-8 md:p-10 shadow-2xl shadow-black/40">
          <div className="text-center mb-8">
            <h1 className="text-2xl md:text-3xl font-bold font-poppins text-white mb-2">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-gray-400 text-sm font-inter">
              {isLogin ? 'Sign in to access your dashboard' : 'Start your smart farming journey'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* Name field (signup only) */}
            {!isLogin && (
              <div>
                <label className="block text-sm text-gray-400 font-inter mb-2">Full Name</label>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter your name"
                    className="w-full px-4 py-3.5 pl-11 bg-white/5 border border-white/10 rounded-xl text-white text-sm font-inter placeholder-gray-500 outline-none transition-all duration-300 focus:border-green-500/50 focus:bg-white/[0.07] focus:shadow-[0_0_20px_rgba(34,197,94,0.1)]"
                    required
                  />
                  <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                </div>
              </div>
            )}

            {/* Email */}
            <div>
              <label className="block text-sm text-gray-400 font-inter mb-2">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3.5 pl-11 bg-white/5 border border-white/10 rounded-xl text-white text-sm font-inter placeholder-gray-500 outline-none transition-all duration-300 focus:border-green-500/50 focus:bg-white/[0.07] focus:shadow-[0_0_20px_rgba(34,197,94,0.1)]"
                  required
                />
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm text-gray-400 font-inter mb-2">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-4 py-3.5 pl-11 pr-11 bg-white/5 border border-white/10 rounded-xl text-white text-sm font-inter placeholder-gray-500 outline-none transition-all duration-300 focus:border-green-500/50 focus:bg-white/[0.07] focus:shadow-[0_0_20px_rgba(34,197,94,0.1)]"
                  required
                />
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 bg-transparent border-none cursor-pointer transition-colors duration-200"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Forgot password (login only) */}
            {isLogin && (
              <div className="text-right -mt-2">
                <a href="#" className="text-xs text-green-400 hover:text-green-300 font-inter no-underline transition-colors duration-200">
                  Forgot password?
                </a>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              className="group w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-green-500 hover:bg-green-400 text-black font-bold text-sm rounded-xl transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(34,197,94,0.3)] font-poppins cursor-pointer border-none mt-1"
            >
              {isLogin ? 'Sign In' : 'Create Account'}
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform duration-300" />
            </button>
          </form>

          {/* Toggle */}
          <div className="text-center mt-8 pt-6 border-t border-white/[0.06]">
            <p className="text-gray-400 text-sm font-inter">
              {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="text-green-400 hover:text-green-300 font-semibold bg-transparent border-none cursor-pointer transition-colors duration-200 font-inter text-sm"
              >
                {isLogin ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
          </div>
        </div>

        {/* Back to home */}
        <div className="text-center mt-6">
          <button
            onClick={() => navigate('/')}
            className="text-gray-500 hover:text-gray-300 text-xs font-inter bg-transparent border-none cursor-pointer transition-colors duration-200"
          >
            ← Back to home
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
