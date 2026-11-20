import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, User, Sparkles, Loader2, AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import heroBg from '../assets/auth-hero.jpg';

export default function AuthPage({ defaultMode = 'login' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, login, register, authError } = useAuth();

  const isRegisterRoute = location.pathname.includes('/register') || location.pathname.includes('/signup');
  const [mode, setMode] = useState(isRegisterRoute ? 'register' : defaultMode);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (isRegisterRoute) {
      setMode('register');
    } else {
      setMode('login');
    }
  }, [location.pathname, isRegisterRoute]);

  useEffect(() => {
    if (user) {
      const returnTo = location.state?.from?.pathname || '/';
      navigate(returnTo, { replace: true });
    }
  }, [user, navigate, location.state]);

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    displayName: '',
  });

  const [clientErrors, setClientErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (clientErrors[name]) {
      setClientErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formData.email.trim()) {
      errors.email = 'Email address is required';
    } else if (!emailRegex.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (mode === 'register') {
      if (formData.password.length < 8) {
        errors.password = 'Password must be at least 8 characters';
      } else if (!/[a-zA-Z]/.test(formData.password) || !/[0-9]/.test(formData.password)) {
        errors.password = 'Password must contain at least one letter and one number';
      }
    }

    if (mode === 'register') {
      if (!formData.username.trim()) {
        errors.username = 'Username is required';
      } else if (formData.username.trim().length < 3) {
        errors.username = 'Username must be at least 3 characters';
      } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username.trim())) {
        errors.username = 'Username can only contain letters, numbers, and underscores';
      }
    }

    setClientErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    setSuccessMessage('');

    try {
      if (mode === 'login') {
        const res = await login(formData.email.trim(), formData.password);
        if (res.success) {
          setSuccessMessage('Welcome back! Entering the library...');
          setTimeout(() => {
            const returnTo = location.state?.from?.pathname || '/';
            navigate(returnTo, { replace: true });
          }, 500);
        }
      } else {
        const res = await register({
          username: formData.username.trim(),
          email: formData.email.trim(),
          password: formData.password,
          displayName: formData.displayName.trim() || undefined,
        });
        if (res.success) {
          setSuccessMessage('Account created! Welcome to BookHive!');
          setTimeout(() => {
            const returnTo = location.state?.from?.pathname || '/';
            navigate(returnTo, { replace: true });
          }, 500);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (role) => {
    if (role === 'author') {
      setFormData({
        username: 'alex_author',
        email: 'alex@bookhive.com',
        password: 'Password123!',
        displayName: 'Alex Sterling',
      });
    } else {
      setFormData({
        username: 'jane_reader',
        email: 'jane@example.com',
        password: 'Password123!',
        displayName: 'Jane Doe',
      });
    }
    setMode('login');
    setClientErrors({});
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] text-[#3B2029] font-sans flex flex-col justify-between selection:bg-[#641E35] selection:text-white relative overflow-hidden">
      
      {/* Background ambient lighting effects in Burgundy, Dusty Pink & Cream */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 -left-40 w-[38rem] h-[38rem] bg-[#D9A0AD]/25 rounded-full blur-[140px]" />
        <div className="absolute top-1/2 -right-40 w-[36rem] h-[36rem] bg-[#F0D6DC]/40 rounded-full blur-[160px]" />
        <div className="absolute -bottom-40 left-1/3 w-[34rem] h-[34rem] bg-[#641E35]/10 rounded-full blur-[140px]" />
      </div>

      {/* Main Center Container */}
      <div className="relative z-10 flex-1 flex flex-col max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-10 my-auto justify-center">
        
        {/* Sculpted Claymorphic Container */}
        <div className="rounded-[2.5rem] overflow-hidden border border-[#E5CAD1] shadow-clay-card-floating flex flex-col lg:flex-row w-full bg-[#FFFDFB]">
          
          {/* Left Column: Visual Hero Section with Burgundy & Wine Overlay */}
          <div 
            className="lg:w-1/2 relative min-h-[460px] lg:min-h-[660px] flex flex-col justify-between p-8 sm:p-12 overflow-hidden bg-cover bg-center"
            style={{ backgroundImage: `url(${heroBg})` }}
          >
            {/* Cinematic rich burgundy overlays */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#421324]/95 via-[#641E35]/65 to-[#421324]/75" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#421324]/70 via-transparent to-[#421324]/90" />
            <div className="absolute inset-0 bg-[#7D2946]/20 mix-blend-color" />

            {/* Glowing Clay Subtle Accent Streaks */}
            <div className="absolute top-16 right-12 w-36 h-[2px] bg-gradient-to-r from-transparent via-[#F0D6DC] to-white -rotate-45 shadow-[0_0_12px_#D9A0AD] pointer-events-none" />
            <div className="absolute top-1/2 left-8 w-24 h-[1.5px] bg-gradient-to-r from-transparent via-[#D9A0AD] to-white -rotate-45 shadow-[0_0_8px_#D9A0AD] pointer-events-none" />

            {/* Top Bar Branding */}
            <div className="relative z-10 flex items-center justify-between">
              <Link to="/" className="flex items-center space-x-3 group">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#7D2946] to-[#641E35] flex items-center justify-center text-white shadow-clay-btn group-hover:scale-105 transition-transform border border-pink-rose/40">
                  <span className="text-xl">🐝</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-serif font-black text-2xl tracking-tight text-[#FFF8F0] group-hover:text-pink-blush transition-colors leading-none">
                    BookHive
                  </span>
                  <span className="text-[10px] font-sans font-medium text-[#D9A0AD] tracking-widest uppercase mt-1">
                    Digital Stories & Community
                  </span>
                </div>
              </Link>

              <Link
                to="/"
                className="text-xs font-semibold text-[#FFF8F0] hover:text-white flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#641E35]/50 hover:bg-[#641E35]/80 border border-[#D9A0AD]/40 backdrop-blur-md transition-all shadow-sm"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#D9A0AD]" />
                <span>Explore Library</span>
              </Link>
            </div>

            {/* Bottom Hero Typography */}
            <div className="relative z-10 pt-20">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#641E35]/70 border border-[#D9A0AD]/40 backdrop-blur-sm text-[11px] font-medium text-[#F0D6DC] mb-4 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-[#D9A0AD]" />
                <span>The Literary Haven</span>
              </div>
              
              <h1 className="font-serif font-black text-3xl sm:text-4xl lg:text-5xl tracking-tight text-[#FFF8F0] leading-tight">
                {mode === 'login' ? 'SIGN IN TO YOUR' : 'CREATE YOUR'}
              </h1>
              
              <div className="mt-2 font-serif font-black text-3xl sm:text-4xl lg:text-5xl tracking-tight bg-gradient-to-r from-[#F0D6DC] via-[#D9A0AD] to-[#FFF8F0] bg-clip-text text-transparent drop-shadow-sm">
                ADVENTURE!
              </div>

              <p className="mt-4 text-xs sm:text-sm text-[#F0D6DC]/90 max-w-sm font-sans leading-relaxed">
                Step inside the modern library of stories, serialize original books, and share thoughts with thousands of readers.
              </p>
            </div>
          </div>

          {/* Right Column: Sculpted Claymorphic Form Card */}
          <div className="lg:w-1/2 bg-[#FFFDFB] p-8 sm:p-12 lg:p-14 flex flex-col justify-center relative">
            
            {/* Header */}
            <div className="mb-7">
              <h2 className="font-serif font-black text-3xl sm:text-4xl tracking-tight text-[#3B2029]">
                {mode === 'login' ? 'Sign In' : 'Sign Up'}
              </h2>
              <p className="text-xs sm:text-sm text-[#795D65] font-sans tracking-wide mt-2">
                {mode === 'login' ? 'Welcome back! Sign in with your email address' : 'Create your credentials to join BookHive'}
              </p>
            </div>

            {/* Feedback Alerts */}
            {authError && (
              <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800 shadow-sm animate-in fade-in duration-200">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {successMessage && (
              <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs text-emerald-800 shadow-sm animate-in fade-in duration-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Register extra fields: Username & Display Name */}
              {mode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#B9788B]">
                        <User className="w-5 h-5" />
                      </div>
                      <input
                        type="text"
                        name="username"
                        value={formData.username}
                        onChange={handleInputChange}
                        placeholder="Username"
                        className={`w-full pl-12 pr-4 py-3.5 bg-[#FFFDFB] border rounded-2xl text-sm text-[#3B2029] placeholder-[#795D65]/50 shadow-clay-input focus:outline-none transition-all ${
                          clientErrors.username
                            ? 'border-rose-400 focus:ring-2 focus:ring-rose-200'
                            : 'border-[#E5CAD1] focus:border-[#641E35] focus:ring-2 focus:ring-[#D9A0AD]/30'
                        }`}
                      />
                    </div>
                    {clientErrors.username && (
                      <p className="mt-1 text-[11px] text-rose-600">{clientErrors.username}</p>
                    )}
                  </div>

                  <div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#B9788B]">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <input
                        type="text"
                        name="displayName"
                        value={formData.displayName}
                        onChange={handleInputChange}
                        placeholder="Display Name"
                        className="w-full pl-12 pr-4 py-3.5 bg-[#FFFDFB] border border-[#E5CAD1] focus:border-[#641E35] focus:ring-2 focus:ring-[#D9A0AD]/30 rounded-2xl text-sm text-[#3B2029] placeholder-[#795D65]/50 shadow-clay-input focus:outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Email Address */}
              <div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#B9788B]">
                    <Mail className="w-5 h-5" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Yourname@gmail.com"
                    autoComplete="email"
                    className={`w-full pl-12 pr-4 py-3.5 bg-[#FFFDFB] border rounded-2xl text-sm text-[#3B2029] placeholder-[#795D65]/50 shadow-clay-input focus:outline-none transition-all ${
                      clientErrors.email
                        ? 'border-rose-400 focus:ring-2 focus:ring-rose-200'
                        : 'border-[#E5CAD1] focus:border-[#641E35] focus:ring-2 focus:ring-[#D9A0AD]/30'
                    }`}
                  />
                </div>
                {clientErrors.email && (
                  <p className="mt-1.5 text-[11px] text-rose-600 pl-1">{clientErrors.email}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#B9788B]">
                    <Lock className="w-5 h-5" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Password"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className={`w-full pl-12 pr-12 py-3.5 bg-[#FFFDFB] border rounded-2xl text-sm text-[#3B2029] placeholder-[#795D65]/50 shadow-clay-input focus:outline-none transition-all ${
                      clientErrors.password
                        ? 'border-rose-400 focus:ring-2 focus:ring-rose-200'
                        : 'border-[#E5CAD1] focus:border-[#641E35] focus:ring-2 focus:ring-[#D9A0AD]/30'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-[#795D65] hover:text-[#641E35] transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {clientErrors.password && (
                  <p className="mt-1.5 text-[11px] text-rose-600 pl-1">{clientErrors.password}</p>
                )}
              </div>

              {/* Primary Burgundy Clay Button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 py-4 rounded-2xl clay-btn-primary active:scale-[0.99] text-white font-bold text-sm tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>{mode === 'login' ? 'Signing in...' : 'Signing up...'}</span>
                  </>
                ) : (
                  <span>{mode === 'login' ? 'Sign In to BookHive' : 'Create Account'}</span>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-6 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E5CAD1]" />
              </div>
              <span className="relative px-4 bg-[#FFFDFB] text-[11px] font-semibold text-[#795D65] uppercase tracking-widest">
                Or continue with
              </span>
            </div>

            {/* Social Clay Pill Buttons */}
            <div className="grid grid-cols-2 gap-3.5">
              <button
                type="button"
                className="py-3 px-4 bg-[#FFFDFB] hover:bg-[#F5EBDD] border border-[#E5CAD1] hover:border-[#D9A0AD] rounded-2xl text-xs font-semibold text-[#3B2029] transition-all flex items-center justify-center gap-2.5 shadow-clay-card hover:shadow-clay-card-hover"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.36 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.36 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>
                <span>Google</span>
              </button>

              <button
                type="button"
                className="py-3 px-4 bg-[#FFFDFB] hover:bg-[#F5EBDD] border border-[#E5CAD1] hover:border-[#D9A0AD] rounded-2xl text-xs font-semibold text-[#3B2029] transition-all flex items-center justify-center gap-2.5 shadow-clay-card hover:shadow-clay-card-hover"
              >
                <svg className="w-4 h-4 fill-[#1877F2]" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                <span>Facebook</span>
              </button>
            </div>

            {/* Quick Demo Test Chips in Clay Style */}
            <div className="flex items-center justify-center gap-2 mt-4 pt-1">
              <span className="text-[11px] text-[#795D65] font-medium">Quick test:</span>
              <button
                type="button"
                onClick={() => fillDemoAccount('reader')}
                className="px-3 py-1 rounded-full bg-[#F5EBDD] hover:bg-[#F0D6DC] border border-[#E5CAD1] text-[11px] font-semibold text-[#641E35] transition-colors shadow-sm"
                title="Jane Doe (Reader)"
              >
                Demo Reader
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('author')}
                className="px-3 py-1 rounded-full bg-[#F5EBDD] hover:bg-[#F0D6DC] border border-[#E5CAD1] text-[11px] font-semibold text-[#641E35] transition-colors shadow-sm"
                title="Alex Sterling (Author)"
              >
                Demo Author
              </button>
            </div>

            {/* Footnote */}
            <div className="mt-7 text-center space-y-2">
              <p className="text-[11px] text-[#795D65]">
                By registering you agree to our{' '}
                <span className="text-[#641E35] font-semibold hover:underline cursor-pointer">
                  Terms and Conditions
                </span>
              </p>

              <p className="text-xs text-[#3B2029] pt-1">
                {mode === 'login' ? (
                  <>
                    Don't have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        navigate('/register');
                      }}
                      className="text-[#641E35] hover:text-[#421324] font-bold underline ml-1 cursor-pointer transition-colors"
                    >
                      Sign up
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        navigate('/login');
                      }}
                      className="text-[#641E35] hover:text-[#421324] font-bold underline ml-1 cursor-pointer transition-colors"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </p>
            </div>

          </div>

        </div>

      </div>

      {/* Subtle Bottom Footer */}
      <footer className="relative z-10 py-4 text-center text-[11px] text-[#795D65] border-t border-[#E5CAD1]/60">
        BookHive Digital Library & Community Platform &copy; 2026. All rights reserved.
      </footer>
    </div>
  );
}
