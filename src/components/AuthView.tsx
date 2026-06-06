import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, User as UserIcon, Shield, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { User } from '../types';

interface AuthViewProps {
  onAuthSuccess: (user: User) => void;
  isLogin: boolean;
  setIsLogin: (val: boolean) => void;
}

export default function AuthView({ onAuthSuccess, isLogin, setIsLogin }: AuthViewProps) {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Validation States
  const [emailState, setEmailState] = useState<{ isValid: boolean; isInstitutional: boolean; message: string }>({
    isValid: false,
    isInstitutional: false,
    message: ''
  });
  const [passwordStrength, setPasswordStrength] = useState<{ score: number; text: string; color: string }>({
    score: 0,
    text: 'Very Weak',
    color: 'bg-rose-500'
  });
  const [passwordsMatch, setPasswordsMatch] = useState<boolean | null>(null);

  // Email validation effect
  useEffect(() => {
    if (!email) {
      setEmailState({ isValid: false, isInstitutional: false, message: '' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = emailRegex.test(email);

    if (!isValid) {
      setEmailState({ isValid: false, isInstitutional: false, message: 'Invalid email address format' });
      return;
    }

    const institutionalDomains = ['.edu', '.ac', '.univ', '.org', '.school', '.gov'];
    const isInstitutional = institutionalDomains.some(domain => email.toLowerCase().endsWith(domain) || email.toLowerCase().includes(domain + '.'));

    if (isInstitutional) {
      setEmailState({
        isValid: true,
        isInstitutional: true,
        message: 'Institution Domain Verified ✓'
      });
    } else {
      setEmailState({
        isValid: true,
        isInstitutional: false,
        message: 'Non-institutional email format detected ⚠'
      });
    }
  }, [email]);

  // Password strength calculation
  useEffect(() => {
    if (!password) {
      setPasswordStrength({ score: 0, text: 'Very Weak', color: 'bg-rose-500' });
      return;
    }

    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    let text = 'Very Weak';
    let color = 'bg-rose-500';

    if (score === 1) {
      text = 'Weak';
      color = 'bg-rose-500';
    } else if (score === 2) {
      text = 'Fair';
      color = 'bg-amber-400';
    } else if (score === 3) {
      text = 'Good';
      color = 'bg-indigo-400';
    } else if (score >= 4) {
      text = 'Strong / Academic Level';
      color = 'bg-emerald-500';
    }

    setPasswordStrength({ score, text, color });
  }, [password]);

  // Passwords match validation
  useEffect(() => {
    if (!password || !confirmPassword) {
      setPasswordsMatch(null);
      return;
    }
    setPasswordsMatch(password === confirmPassword);
  }, [password, confirmPassword]);

  // Traditional Login action Handler
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe })
      });

      const data = await response.json();
      if (response.ok) {
        onAuthSuccess(data.user);
      } else {
        setErrorMsg(data.error || 'Authentication failure.');
      }
    } catch (err: any) {
      setErrorMsg('Failed communicating with server.');
    } finally {
      setIsLoading(false);
    }
  };

  // Traditional Registration Handler
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    // Initial validations
    if (!acceptTerms) {
      setErrorMsg('You must accept the terms of service to continue.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Provided passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password should be at least 6 characters in length.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fullName,
          email,
          password
        })
      });

      const data = await response.json();
      if (response.ok) {
        setSuccessMsg('Registration completed! Redirecting you into your account...');
        setTimeout(() => {
          onAuthSuccess(data.user);
        }, 1200);
      } else {
        setErrorMsg(data.error || 'Account registration failed.');
      }
    } catch (err) {
      setErrorMsg('Server connection failure during registration.');
    } finally {
      setIsLoading(false);
    }
  };

  // Google Sign-In Handler
  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/auth/google/url');
      if (!resp.ok) {
        throw new Error('Google authorization is currently unavailable.');
      }
      const { url } = await resp.json();

      // Open popup exactly as mandated by OAuth Skill
      const width = 500;
      const height = 600;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      const authWindow = window.open(
        url,
        'google_oauth_popup',
        `width=${width},height=${height},top=${top},left=${left},scrollbars=yes,resizable=yes`
      );

      if (!authWindow) {
        setErrorMsg('Login popup was blocked by your browser. Please allow popups.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to initialize Google login.');
    }
  };

  // Handle cross-document postMessage callback events
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Security: Validate source domains to avoid CSRF or origin attacks
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost')) {
        return;
      }

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        const userPayload = event.data.user as User;
        if (userPayload) {
          onAuthSuccess(userPayload);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onAuthSuccess]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-[#f8fafc] via-[#f1f5f9] to-[#ebdff3]/10 relative overflow-hidden">
      {/* Decorative Blur Backdrops */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-indigo-600 text-white rounded-2xl shadow-lg ring-4 ring-indigo-500/10 mb-4 border border-indigo-500/20">
            <Shield className="w-6 h-6 stroke-[1.8]" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800">EduPredict Analytics</h2>
          <p className="text-xs text-slate-500 font-semibold mt-1">
            Student Academic Forecasting Console & Ingest Portal
          </p>
        </div>

        <AnimatePresence mode="wait">
          {isLogin ? (
            /* ================= LOGIN PANEL ================= */
            <motion.div
              key="login"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="backdrop-blur-md bg-gradient-to-br from-white/80 via-white/70 to-white/50 p-8 rounded-3xl border border-white shadow-xl space-y-6"
            >
              <div>
                <h3 className="text-lg font-bold text-slate-800">Welcome Back</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Please sign in to access predictor models</p>
              </div>

              {/* Status Message center */}
              {errorMsg && (
                <div id="auth-login-error" className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-xl text-xs font-semibold flex items-start gap-2.5 shadow-sm">
                  <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                  <p className="leading-normal">{errorMsg}</p>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {/* Email Address */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-0.5">Academic Email</label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      placeholder="you@institution.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl outline-none placeholder-slate-400 text-slate-800 bg-white transition-all shadow-xs"
                    />
                    <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 stroke-[1.8]" />
                  </div>
                  {email && (
                    <span className={`text-[10px] font-bold mt-1 block px-1 ${emailState.isValid ? (emailState.isInstitutional ? 'text-emerald-600' : 'text-amber-600') : 'text-rose-500'}`}>
                      {emailState.message}
                    </span>
                  )}
                </div>

                {/* Password Input */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center px-0.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Password</label>
                    <a
                      href="#"
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        alert('To reset your credentials, please contact the EduPredict campus site administrator.');
                      }}
                      className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                    >
                      Forgot Password?
                    </a>
                  </div>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl outline-none placeholder-slate-400 text-slate-800 bg-white transition-all shadow-xs"
                    />
                    <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 stroke-[1.8]" />
                  </div>
                </div>

                {/* Remember Me Toggle */}
                <div className="flex items-center gap-2 pl-0.5">
                  <input
                    type="checkbox"
                    id="remember_me"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-3.5 h-3.5 text-indigo-600 border-slate-300 rounded-sm focus:ring-indigo-500 border cursor-pointer"
                  />
                  <label htmlFor="remember_me" className="text-[11px] text-slate-500 font-semibold select-none cursor-pointer">
                    Remember my credentials session
                  </label>
                </div>

                {/* Login Trigger */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold py-2.5 rounded-xl text-xs active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-indigo-500/10 mt-2"
                >
                  {isLoading ? 'Verifying Safe Session...' : 'Sign In To Dashboard'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>

              {/* Social Divider */}
              <div className="relative flex items-center my-4">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink mx-4 text-[10px] text-slate-400 font-bold uppercase tracking-wider bg-transparent">
                  or continue with
                </span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              {/* Branded Google Sign-In Button */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold py-2.5 rounded-xl text-xs transition-all active:scale-98 cursor-pointer shadow-xs"
              >
                {/* Official Google G Icon replica in path vectors */}
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" width="16" height="16" xmlns="http://www.w3.org/2000/svg">
                  <g transform="matrix(1, 0, 0, 1, 0, 0)">
                    <path d="M21.35,11.1H12v2.7h5.38c-0.24,1.28 -0.96,2.37 -2.04,3.1v2.58h3.3c1.93,-1.78 3.04,-4.4 3.04,-7.48c0,-0.61 -0.06,-1.2 -0.16,-1.75Z" fill="#4285F4" />
                    <path d="M12,20.6c2.59,0 4.77,-0.86 6.36,-2.32l-3.3,-2.58c-0.91,0.61 -2.08,0.98 -3.06,0.98c-2.35,0 -4.35,-1.59 -5.06,-3.72H3.48v2.66c1.57,3.12 4.79,5.24 8.52,5.24Z" fill="#34A853" />
                    <path d="M6.94,13.1c-0.18,-0.54 -0.28,-1.11 -0.28,-1.7s0.1,-1.16 0.28,-1.7V7.12H3.48c-0.6,1.2 -0.94,2.56 -0.94,4c0,1.44 0.34,2.8 0.94,4l3.46,-2.9Z" fill="#FBBC05" />
                    <path d="M12,6.42c1.41,0 2.68,0.49 3.68,1.44l2.76,-2.76C16.77,3.52 14.59,2.6 12,2.6c-3.73,0 -6.95,2.12 -8.52,5.24h3.46c0.71,-2.13 2.71,-3.72 5.06,-3.72Z" fill="#EA4335" />
                  </g>
                </svg>
                Sign in with Google
              </button>

              {/* Toggle to Signup */}
              <div className="text-center pt-2">
                <p className="text-[11px] text-slate-500 font-semibold">
                  Don't have an administrative account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(false);
                      setErrorMsg(null);
                    }}
                    className="text-indigo-600 hover:text-indigo-800 font-extrabold hover:underline"
                  >
                    Sign up here
                  </button>
                </p>
              </div>
            </motion.div>
          ) : (
            /* ================= REGISTRATION PANEL ================= */
            <motion.div
              key="register"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="backdrop-blur-md bg-gradient-to-br from-white/80 via-white/70 to-white/50 p-8 rounded-3xl border border-white shadow-xl space-y-5"
            >
              <div>
                <h3 className="text-lg font-bold text-slate-800">Register Account</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Register a verified academic evaluator credential</p>
              </div>

              {/* Status Alerts */}
              {errorMsg && (
                <div id="auth-register-error" className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs font-semibold flex items-start gap-2 shadow-sm">
                  <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                  <p>{errorMsg}</p>
                </div>
              )}
              {successMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs font-semibold flex items-start gap-2 shadow-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <p>{successMsg}</p>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                {/* Full Name */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-0.5">Full Name</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Arthur Pendelton"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl outline-none placeholder-slate-400 text-slate-800 bg-white transition-all shadow-xs"
                    />
                    <UserIcon className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400 stroke-[1.8]" />
                  </div>
                </div>

                {/* Email Address */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-0.5">Institutional Email</label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      placeholder="professor@university.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl outline-none placeholder-slate-400 text-slate-800 bg-white transition-all shadow-xs"
                    />
                    <Mail className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400 stroke-[1.8]" />
                  </div>
                  {email && (
                    <span className={`text-[9.5px] font-bold block px-1 ${emailState.isValid ? (emailState.isInstitutional ? 'text-emerald-600' : 'text-amber-600') : 'text-rose-500'}`}>
                      {emailState.message}
                    </span>
                  )}
                </div>

                {/* Password Grid */}
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-0.5">Password</label>
                    <div className="relative">
                      <input
                        type="password"
                        required
                        placeholder="Min 6 chars"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl outline-none placeholder-slate-400 text-slate-800 bg-white transition-all shadow-xs"
                      />
                      <Lock className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 stroke-[1.8]" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-0.5">Confirm</label>
                    <div className="relative">
                      <input
                        type="password"
                        required
                        placeholder="Repeat pass"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs font-semibold border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl outline-none placeholder-slate-400 text-slate-800 bg-white transition-all shadow-xs"
                      />
                      <Lock className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 stroke-[1.8]" />
                    </div>
                  </div>
                </div>

                {/* Live Real-time Visual Strength Meter */}
                {password && (
                  <div className="space-y-1 p-2 bg-slate-50/50 rounded-xl border border-slate-100">
                    <div className="flex justify-between items-center text-[9px] font-bold text-slate-400 uppercase">
                      <span>Security Grade</span>
                      <span className={`px-1.5 py-0.5 rounded-sm text-white ${passwordStrength.color}`}>
                        {passwordStrength.text}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden mt-1">
                      <div
                        className={`h-full transition-all duration-300 ${passwordStrength.color}`}
                        style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                      />
                    </div>
                    <p className="text-[9.5px] text-slate-400 leading-normal font-semibold">
                      Tips: Use numbers, uppercase letters, and symbols for full strength.
                    </p>
                  </div>
                )}

                {/* Passwords match confirmation check */}
                {passwordsMatch !== null && (
                  <span className={`text-[9.5px] font-bold block px-1 ${passwordsMatch ? 'text-emerald-600' : 'text-rose-500'}`}>
                    {passwordsMatch ? '✓ Passwords match successfully' : '✕ Passwords must match exactly'}
                  </span>
                )}

                {/* Accept Terms of Service */}
                <div className="flex items-start gap-2.5 pl-0.5 mt-1.5">
                  <input
                    type="checkbox"
                    id="accept-terms"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="w-3.5 h-3.5 mt-0.5 text-indigo-600 border-slate-300 rounded-sm focus:ring-indigo-500 border cursor-pointer"
                  />
                  <label htmlFor="accept-terms" className="text-[10px] text-slate-500 font-semibold select-none leading-normal cursor-pointer">
                    I verify and accept the administrative terms of educational metrics storage regulations.
                  </label>
                </div>

                {/* Submitting Account */}
                <button
                  type="submit"
                  disabled={isLoading || passwordsMatch === false || !acceptTerms}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold py-2.5 rounded-xl text-xs active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-2"
                >
                  {isLoading ? 'Creating Core Account...' : 'Register Academic Account'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>

              {/* Social Divider */}
              <div className="relative flex items-center my-3">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink mx-4 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  or continue with
                </span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              {/* Branded Google Sign-In Button */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold py-2 rounded-xl text-xs transition-all active:scale-98 cursor-pointer shadow-xs"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" width="16" height="16" xmlns="http://www.w3.org/2000/svg">
                  <g transform="matrix(1, 0, 0, 1, 0, 0)">
                    <path d="M21.35,11.1H12v2.7h5.38c-0.24,1.28 -0.96,2.37 -2.04,3.1v2.58h3.3c1.93,-1.78 3.04,-4.4 3.04,-7.48c0,-0.61 -0.06,-1.2 -0.16,-1.75Z" fill="#4285F4" />
                    <path d="M12,20.6c2.59,0 4.77,-0.86 6.36,-2.32l-3.3,-2.58c-0.91,0.61 -2.08,0.98 -3.06,0.98c-2.35,0 -4.35,-1.59 -5.06,-3.72H3.48v2.66c1.57,3.12 4.79,5.24 8.52,5.24Z" fill="#34A853" />
                    <path d="M6.94,13.1c-0.18,-0.54 -0.28,-1.11 -0.28,-1.7s0.1,-1.16 0.28,-1.7V7.12H3.48c-0.6,1.2 -0.94,2.56 -0.94,4c0,1.44 0.34,2.8 0.94,4l3.46,-2.9Z" fill="#FBBC05" />
                    <path d="M12,6.42c1.41,0 2.68,0.49 3.68,1.44l2.76,-2.76C16.77,3.52 14.59,2.6 12,2.6c-3.73,0 -6.95,2.12 -8.52,5.24h3.46c0.71,-2.13 2.71,-3.72 5.06,-3.72Z" fill="#EA4335" />
                  </g>
                </svg>
                Sign up with Google
              </button>

              <div className="text-center pt-1.5">
                <p className="text-[11px] text-slate-500 font-semibold">
                  Already have an administrative account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(true);
                      setErrorMsg(null);
                    }}
                    className="text-indigo-600 hover:text-indigo-800 font-extrabold hover:underline"
                  >
                    Log in here
                  </button>
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
