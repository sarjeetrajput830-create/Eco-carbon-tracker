/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider, 
  updateProfile,
  sendPasswordResetEmail
} from "firebase/auth";
import { auth } from "../firebase";
import { Eye, EyeOff, Lock, User, Mail, Sparkles } from "lucide-react";

interface AuthViewProps {
  showToast: (message: string, type?: 'success' | 'danger' | 'info') => void;
}

export default function AuthView({ showToast }: AuthViewProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullname, setFullname] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [formattedDate, setFormattedDate] = useState("");
  const [isIframe, setIsIframe] = useState(false);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  useEffect(() => {
    // Dynamic elegant date formatting
    const today = new Date();
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric' 
    };
    setFormattedDate(today.toLocaleDateString('en-US', options));

    // Check if running in iframe cross-origin context
    setIsIframe(window.self !== window.top);
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    if (!email.trim() || !password) {
      showToast("Please fill in all email and password fields.", "danger");
      return;
    }

    setIsLoading(true);

    try {
      if (activeTab === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        showToast("Logged in successfully!", "success");
      } else {
        if (!fullname.trim()) {
          showToast("Please enter your full name.", "danger");
          setIsLoading(false);
          return;
        }
        if (password.length < 6) {
          showToast("Password must be at least 6 characters.", "danger");
          setIsLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          showToast("Passwords do not match.", "danger");
          setIsLoading(false);
          return;
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(userCredential.user, {
          displayName: fullname.trim()
        });
        showToast(`Welcome, ${fullname.trim()}! Account created successfully.`, "success");
      }
    } catch (err: any) {
      console.error("Auth helper error: ", err);
      let errMsg = "Authentication error. Please try again.";
      if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        errMsg = "Incorrect email address or password.";
      } else if (err.code === "auth/email-already-in-use") {
        errMsg = "This email is already in use by another account.";
      } else if (err.code === "auth/weak-password") {
        errMsg = "Password is too weak. Choose at least 6 characters.";
      } else if (err.code === "auth/invalid-email") {
        errMsg = "Please enter a valid email address.";
      } else if (err.code === "auth/too-many-requests") {
        errMsg = "Too many failed attempts. Please try again later.";
      }
      showToast(errMsg, "danger");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      showToast("Signed in via Google successfully!", "success");
    } catch (err: any) {
      console.error("Google sign in failed: ", err);
      if (err.code === "auth/unauthorized-domain") {
        setUnauthorizedDomain(window.location.hostname);
        showToast("Unauthorized domain! Please white-list this URL in Firebase console.", "danger");
      } else if (err.code !== "auth/popup-closed-by-user") {
        showToast("Google login failed inside sandbox iframe. Please click the 'Open in New Tab' link above first!", "danger");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      showToast("Please enter your email address first, then click reset.", "info");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      showToast("Reset password link sent! Please check your email inbox.", "success");
    } catch (err: any) {
      showToast("Could not send reset link. Double-check your email address.", "danger");
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#03080e] relative text-[#f9fafb] flex flex-col justify-between overflow-x-hidden" id="authView">
      
      {/* Planetary ambient atmospheric glow matching bottom-left corner */}
      <div className="absolute bottom-[-15%] left-[-15%] w-[80vw] h-[80vw] max-w-[800px] max-h-[800px] rounded-full pointer-events-none select-none z-0 overflow-hidden">
        {/* Soft green cosmic auroral glow */}
        <div className="absolute inset-0 bg-gradient-to-tr from-[#166534]/15 via-[#14532d]/5 to-transparent blur-[120px] rounded-full"></div>
        {/* Earth sphere radial light gradient */}
        <div className="absolute bottom-0 left-0 w-[80%] h-[80%] rounded-full bg-radial from-[#15803d]/20 via-[#166534]/5 to-transparent blur-[60px]"></div>
      </div>

      {/* Decorative planet circle grid layout matching the earth graphic */}
      <div className="absolute bottom-[-10%] left-[-10%] w-[65vw] h-[65vw] max-w-[650px] max-h-[650px] rounded-full border border-emerald-500/10 pointer-events-none select-none z-0">
        <div className="absolute inset-10 rounded-full border border-emerald-500/5"></div>
        <div className="absolute inset-24 rounded-full border border-emerald-500/5"></div>
      </div>

      {/* Primary Header overlay */}
      <header className="w-full max-w-7xl mx-auto px-6 sm:px-12 py-6 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-2.5">
          {/* EcoTrack Logo with Leaf Outline */}
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 3.5 1 9.8a7 7 0 0 1-9 8.2z"></path>
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-white font-sans">
            EcoTrack
          </span>
        </div>

        {/* Dynamic Date Pill display */}
        <div className="flex items-center gap-2 bg-[#0a111a]/80 backdrop-blur-md border border-[#1e2d3e] rounded-full px-4 py-1.5 shadow-md text-xs text-gray-300 font-sans">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3.5 h-3.5 text-emerald-400">
            <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 3.5 1 9.8a7 7 0 0 1-9 8.2z"></path>
          </svg>
          <span>{formattedDate || "Wednesday, June 17, 2026"}</span>
        </div>
      </header>

      {/* Main split screens container */}
      <main className="w-full max-w-7xl mx-auto px-6 sm:px-12 py-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
        
        {/* Left Side: Editorial introduction + highlights */}
        <section className="lg:col-span-7 flex flex-col justify-center gap-8 text-left max-w-xl mx-auto lg:mx-0 animate-fade-in">
          
          <div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white font-sans leading-[1.15]">
              Track Today, <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-green-500">
                Protect Tomorrow.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-gray-400 mt-4 leading-relaxed font-sans font-light">
              EcoTrack helps you monitor your carbon footprint, make smarter choices, and build a sustainable future.
            </p>
          </div>

          {/* Core Feature highlight points */}
          <div className="flex flex-col gap-6">
            
            {/* Track Emissions */}
            <div className="flex gap-4 items-start group">
              <div className="w-11 h-11 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/20 transition-all duration-300">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 3.5 1 9.8a7 7 0 0 1-9 8.2z"></path>
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide font-sans mb-1 uppercase">Track Emissions</h3>
                <p className="text-xs text-gray-400 leading-relaxed font-sans">
                  Monitor your daily activities and their impact on our planetary workspace.
                </p>
              </div>
            </div>

            {/* Smart Insights */}
            <div className="flex gap-4 items-start group">
              <div className="w-11 h-11 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/20 transition-all duration-300">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
                  <line x1="18" y1="20" x2="18" y2="10"></line>
                  <line x1="12" y1="20" x2="12" y2="4"></line>
                  <line x1="6" y1="20" x2="6" y2="14"></line>
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide font-sans mb-1 uppercase">Smart Insights</h3>
                <p className="text-xs text-gray-400 leading-relaxed font-sans">
                  Get personalized tips to reduce your footprint systematically over time.
                </p>
              </div>
            </div>

            {/* Make a Difference */}
            <div className="flex gap-4 items-start group">
              <div className="w-11 h-11 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/20 transition-all duration-300">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide font-sans mb-1 uppercase">Make a Difference</h3>
                <p className="text-xs text-gray-400 leading-relaxed font-sans">
                  Small steps today build an incredibly robust, healthy, and green tomorrow.
                </p>
              </div>
            </div>

          </div>
        </section>

        {/* Right Side: Floating credentials cardboard auth system */}
        <section className="lg:col-span-5 w-full flex justify-center lg:justify-end animate-fade-in">
          
          <div className="w-full max-w-[450px] bg-[#070d14]/90 backdrop-blur-xl border border-[#1e2d3e] rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col gap-6">
            
            {/* Header: Greeting */}
            <div className="text-center mt-2">
              <h2 className="text-2xl font-extrabold tracking-tight text-white flex items-center justify-center gap-1.5 font-sans">
                Welcome <span className="text-emerald-400">Back</span>
                {/* Custom Inline Leaf Logo Decorator */}
                <svg viewBox="0 0 24 24" className="w-6 h-6 text-emerald-400 inline-block animate-pulse" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 3.5 1 9.8a7 7 0 0 1-9 8.2z"></path>
                </svg>
              </h2>
              <p className="text-xs text-gray-400 mt-1 pb-1 font-sans">
                Log in to continue your sustainability journey
              </p>
            </div>

            {/* Segmented control select bar */}
            <div className="flex bg-[#03080e] border border-[#131d2a] p-1 rounded-xl gap-1">
              <button
                type="button"
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold font-sans transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'login'
                    ? "bg-[#131d2a] text-emerald-400 border border-emerald-500/20 shadow-sm"
                    : "text-gray-400 hover:text-white"
                }`}
                onClick={() => {
                  setActiveTab('login');
                  setPassword('');
                  setConfirmPassword('');
                }}
              >
                Log In
              </button>
              <button
                type="button"
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold font-sans transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'signup'
                    ? "bg-[#131d2a] text-emerald-400 border border-emerald-500/20 shadow-sm"
                    : "text-gray-400 hover:text-white"
                }`}
                onClick={() => {
                  setActiveTab('signup');
                  setPassword('');
                  setConfirmPassword('');
                }}
              >
                Sign Up
              </button>
            </div>

            {/* Firebase auth/unauthorized-domain alert callout */}
            {unauthorizedDomain && (
              <div className="bg-rose-500/10 border border-rose-500/25 rounded-xl p-3.5 text-left flex flex-col gap-2">
                <p className="text-[11px] font-bold text-rose-400 leading-normal font-sans tracking-wide uppercase">
                  🔒 Unauthorized Domain detected
                </p>
                <p className="text-[10px] text-[#f9fafb]/90 leading-normal font-sans">
                  Firebase requires your app domain to be authorized under Project Settings:
                </p>
                <div className="bg-[#03080e] rounded p-1.5 border border-[#1e2d3e] font-mono text-[9px] text-emerald-400 break-all select-all flex items-center justify-between">
                  <span>{unauthorizedDomain}</span>
                  <button 
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(unauthorizedDomain);
                      showToast("Domain copied!", "success");
                    }}
                    className="text-[9px] uppercase font-bold text-gray-400 hover:text-white underline cursor-pointer ml-1"
                  >
                    Copy
                  </button>
                </div>
                <p className="text-[9px] text-gray-400 leading-normal font-sans font-light">
                  <strong>How to Fix:</strong> In your screenshot, do not use the <em>Settings gear on the far-left dark sidebar</em>. Instead, click the horizontal <strong>Settings</strong> tab located at the top-center of the Authentication page (right next to <em>Usage</em> and <em>Templates</em>). In the left sidebar of that section, click <strong>Authorized domains</strong>, and add <strong>{unauthorizedDomain}</strong>.
                </p>
              </div>
            )}

            {/* Browser Sandbox Iframe Warning */}
            {isIframe && !unauthorizedDomain && (
              <div className="bg-amber-500/10 border border-amber-500/25 rounded-xl p-3.5 text-left flex flex-col gap-1.5">
                <p className="text-[11px] font-medium text-amber-300 leading-normal font-sans">
                  ⚠️ <strong>IFrame Restrictions:</strong> Google Sign-In popups are blocked by standard browser security policies inside cross-origin sandboxes.
                </p>
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-400 hover:text-emerald-300 transition-colors uppercase font-sans cursor-pointer hover:underline"
                >
                  Open in New Tab for Google Auth ↗
                </a>
              </div>
            )}

            {/* Core Authenticator form */}
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              
              {/* Fullname input (Only on Sign Up mode) */}
              {activeTab === 'signup' && (
                <div className="space-y-1.5 text-left">
                  <label htmlFor="fullname-input" className="block text-xs font-medium text-gray-300 font-sans">
                    Username
                  </label>
                  <div className="bg-[#03080e] border border-[#1e2d3e] focus-within:border-emerald-500/50 rounded-xl p-3 flex items-center gap-3 transition-colors">
                    <User size={16} className="text-gray-500 flex-shrink-0" />
                    <input
                      id="fullname-input"
                      type="text"
                      placeholder="e.g. eco_warrior"
                      required
                      value={fullname}
                      onChange={(e) => setFullname(e.target.value)}
                      className="w-full bg-transparent border-none text-white text-xs outline-none font-sans"
                    />
                  </div>
                </div>
              )}

              {/* Email Address input */}
              <div className="space-y-1.5 text-left">
                <label htmlFor="email-input" className="block text-xs font-medium text-gray-300 font-sans">
                  Email Address
                </label>
                <div className="bg-[#03080e] border border-[#1e2d3e] focus-within:border-emerald-500/50 rounded-xl p-3 flex items-center gap-3 transition-colors">
                  <Mail size={16} className="text-gray-500 flex-shrink-0" />
                  <input
                    id="email-input"
                    type="email"
                    placeholder="e.g. user@ecotrack.org"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent border-none text-white text-xs outline-none font-sans"
                  />
                </div>
              </div>

              {/* Secure Password input */}
              <div className="space-y-1.5 text-left">
                <label htmlFor="password-input" className="block text-xs font-medium text-gray-300 font-sans">
                  Password
                </label>
                <div className="bg-[#03080e] border border-[#1e2d3e] focus-within:border-emerald-500/50 rounded-xl p-3 flex items-center gap-3 transition-colors relative">
                  <Lock size={16} className="text-gray-500 flex-shrink-0" />
                  <input
                    id="password-input"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent border-none text-white text-xs outline-none pr-8 font-sans"
                  />
                  <button
                    type="button"
                    className="absolute right-3.5 text-gray-500 hover:text-white transition-colors cursor-pointer"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password (Only on signup mode) */}
              {activeTab === 'signup' && (
                <div className="space-y-1.5 text-left">
                  <label htmlFor="confirm-password-input" className="block text-xs font-medium text-gray-300 font-sans">
                    Confirm Password
                  </label>
                  <div className="bg-[#03080e] border border-[#1e2d3e] focus-within:border-emerald-500/50 rounded-xl p-3 flex items-center gap-3 transition-colors relative">
                    <Lock size={16} className="text-gray-500 flex-shrink-0" />
                    <input
                      id="confirm-password-input"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-transparent border-none text-white text-xs outline-none pr-8 font-sans"
                    />
                  </div>
                </div>
              )}

              {/* Option checkboxes line (Only on Log In layout) */}
              {activeTab === 'login' && (
                <div className="flex items-center justify-between text-xs font-sans select-none pt-0.5">
                  <label htmlFor="remember-me-checkbox" className="flex items-center gap-2 text-gray-300 cursor-pointer">
                    <input
                      id="remember-me-checkbox"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-[#1e2d3e] text-emerald-500 focus:ring-0 bg-[#03080e] w-4 h-4 cursor-pointer accent-emerald-500"
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-emerald-400 hover:text-emerald-300 font-medium hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {/* Action trigger submit btn */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white py-3 px-4 rounded-xl font-bold font-sans text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 mt-4 cursor-pointer disabled:opacity-50 relative overflow-hidden group shadow-[0_4px_14px_rgba(16,185,129,0.3)] hover:shadow-[0_6px_20px_rgba(16,185,129,0.4)]"
              >
                {isLoading ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span>{activeTab === 'login' ? "Log In" : "Register Node"}</span>
                    {/* Tiny inline leaf icon */}
                    <svg viewBox="0 0 24 24" className="w-4 h-4 text-white opacity-80" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 3.5 1 9.8a7 7 0 0 1-9 8.2z"></path>
                    </svg>
                  </>
                )}
              </button>
            </form>

            {/* Quick social logins separator */}
            <div className="relative text-center mt-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#131d2a]"></div>
              </div>
              <span className="relative bg-[#070d14] px-3.5 text-[10px] font-sans font-bold text-gray-500 uppercase tracking-widest">
                or continue with
              </span>
            </div>

            {/* Google Integration Trigger - Beautiful full-width professional bar */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border border-[#1e2d3e] bg-[#03080e]/60 hover:bg-[#131d2a] hover:border-emerald-500/30 text-white font-sans text-xs font-semibold transition-all duration-300 cursor-pointer disabled:opacity-50 hover:shadow-[0_4px_12px_rgba(3,8,14,0.5)] select-none"
              title="Single Sign On using Google"
            >
              <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5.04c1.62 0 3.08.56 4.22 1.65l3.15-3.15C17.45 1.77 14.93 1 12 1 7.37 1 3.39 3.66 1.39 7.56l3.86 3c.92-2.73 3.47-4.52 6.75-4.52z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.46c-.28 1.48-1.12 2.73-2.38 3.58l3.7 2.87c2.16-1.99 3.41-4.91 3.41-8.6z"
                />
                <path
                  fill="#34A853"
                  d="M5.25 14.56c-.24-.72-.38-1.5-.38-2.31s.14-1.59.38-2.31L1.39 7.56A11.967 11.967 0 001 12c0 1.62.32 3.17.9 4.59l3.35-2.03z"
                />
                <path
                  fill="#FBBC05"
                  d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.7-2.87c-.92.61-2.11.98-3.51.98-2.97 0-5.49-2.01-6.39-4.72L1.9 16.51C3.9 20.34 7.88 23 12 23z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

          </div>
        </section>

      </main>

      {/* Styled Footer overlays matching reference exact labels */}
      <footer className="w-full max-w-7xl mx-auto px-6 sm:px-12 py-6 flex flex-col sm:flex-row items-center justify-between border-t border-[#131d2a]/60 text-[10px] text-gray-500 gap-4 relative z-10 font-sans">
        <div>
          &copy; 2026 EcoTrack. All rights reserved.
        </div>
        <div className="flex gap-4">
          <a href="#privacy" className="hover:text-gray-300 transition-colors">Privacy Policy</a>
          <span className="text-[#131d2a]">|</span>
          <a href="#terms" className="hover:text-gray-300 transition-colors">Terms of Service</a>
        </div>
      </footer>

    </div>
  );
}
