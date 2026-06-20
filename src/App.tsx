/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { onAuthStateChanged, signOut, User as FirebaseUser } from "firebase/auth";
import { auth } from "./firebase";
import { ToastMessage } from "./types";
import AuthView from "./components/AuthView";
import DashboardView from "./components/DashboardView";
import { TreeDeciduous, LogOut, CheckCircle2, AlertCircle, Info, ShieldAlert } from "lucide-react";

export default function App() {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [formattedDate, setFormattedDate] = useState("");

  // Setup actual current local date and Firebase Auth listener subscription
  useEffect(() => {
    // Current date representation
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    setFormattedDate(`${yyyy}-${mm}-${dd}`);

    // Firebase Auth login state monitoring
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthChecked(true);
    });

    return () => unsubscribe();
  }, []);

  // Toast alert launcher state
  const showToast = (text: string, type: 'success' | 'danger' | 'info' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: ToastMessage = { id, text, type };
    setToasts((prev) => [...prev, newToast]);

    // Autoclose after 3.2 seconds
    setTimeout(() => {
      dismissToast(id);
    }, 3200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Perform safe user disconnect
  const handleLogout = async () => {
    try {
      await signOut(auth);
      showToast("Logged out successfully.", "info");
    } catch (err) {
      showToast("Could not disconnect authentication.", "danger");
    }
  };

  // Loading indicator for Firebase handshakes
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#0a0e17] text-[#f9fafb] flex flex-col items-center justify-center gap-4 font-mono">
        <div className="relative flex items-center justify-center">
          <div className="w-10 h-10 border-2 border-[#22c55e]/20 border-t-[#22c55e] rounded-full animate-spin"></div>
          <div className="absolute text-xs text-[#22c55e]">⚡</div>
        </div>
        <p className="text-[10px] text-[#9ca3af] tracking-widest uppercase font-bold">ECOTRACK_INIT // SYST_BOOT</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#03080e] text-[#f9fafb] antialiased select-none font-sans">
        <AuthView showToast={showToast} />
        
        {/* Grid Alert Center */}
        <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 max-w-[320px] w-full px-4 sm:px-0">
          {toasts.map((toast) => {
            let icon = <CheckCircle2 size={14} className="text-[#22c55e]" />;
            let borderStyle = "border-[#22c55e]/30";

            if (toast.type === "danger") {
              icon = <AlertCircle size={14} className="text-rose-400" />;
              borderStyle = "border-rose-400/30";
            } else if (toast.type === "info") {
              icon = <Info size={14} className="text-sky-400" />;
              borderStyle = "border-sky-400/30";
            }

            return (
              <div
                key={toast.id}
                onClick={() => dismissToast(toast.id)}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-lg border bg-[#111827] text-white shadow-lg cursor-pointer hover:border-white/20 transition-all duration-200 animate-slide-in ${borderStyle}`}
              >
                <div className="flex-shrink-0">{icon}</div>
                <p className="text-[11px] font-mono leading-tight flex-1 select-none text-white/90">
                  {toast.text}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#03080e] text-[#f9fafb] p-4 font-sans select-none antialiased">
      <div className="max-w-[1280px] w-full mx-auto flex flex-col gap-4 flex-1">
        
        {/* Tight Header System Bar */}
        <header className="flex flex-row items-center justify-between bg-[#0a111a]/80 backdrop-blur-md border border-[#1e2d3e] h-14 px-5 rounded-xl shadow-md gap-4">
          <div className="flex items-center gap-2.5">
            <svg className="text-[#22c55e] hover:rotate-12 transition-transform duration-300" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 3.5 1 9.8a7 7 0 0 1-9 8.2z"></path>
            </svg>
            <span className="text-sm font-semibold tracking-tight text-white leading-none font-mono uppercase">
              ECOTRACK
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-mono text-[#9ca3af]">
              <span className="w-2 h-2 rounded-full bg-[#22c55e] animate-pulse shadow-[0_0_8px_#22c55e]"></span>
              <span className="hidden sm:inline">system_active •</span>
              <span>{formattedDate || "--"}</span>
              {currentUser && (
                <>
                  <span className="text-white/30">•</span>
                  <span className="text-white font-bold max-w-[120px] truncate">
                    {currentUser.displayName || currentUser.email?.split('@')[0] || "guest_uid"}
                  </span>
                </>
              )}
            </div>

            {currentUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="py-1 px-2.5 rounded border border-[#1e2d3e] bg-[#0a111a] hover:bg-rose-500/10 hover:text-rose-400 hover:border-rose-500/30 transition-all cursor-pointer font-mono text-[10px] uppercase font-bold"
                title="Disconnect telemetry link"
              >
                Logout
              </button>
            )}
          </div>
        </header>

        {/* Dynamic Telemetry views */}
        <main className="flex-1 w-full flex flex-col justify-start">
          <DashboardView 
            currentUser={currentUser} 
            showToast={showToast} 
            onLogout={handleLogout} 
          />
        </main>

        {/* Diagnostics Footer */}
        <footer className="h-14 border-t border-[#1e2d3e] flex items-center justify-between px-4 mt-8 bg-[#0a111a] rounded-xl font-mono text-[10px] text-[#9ca3af]">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#22c55e]">ECO_ADVISORY:</span>
            <span className="hidden md:inline text-white/50 animate-pulse">// Tracking operational carbon footprint variables</span>
          </div>
          <div className="text-right text-white/40">
            v4.2.0-STABLE | WORKSPACE_ALPHA
          </div>
        </footer>

      </div>

      {/* Grid Alert Center */}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 max-w-[320px] w-full px-4 sm:px-0">
        {toasts.map((toast) => {
          let icon = <CheckCircle2 size={14} className="text-[#22c55e]" />;
          let borderStyle = "border-[#22c55e]/30";

          if (toast.type === "danger") {
            icon = <AlertCircle size={14} className="text-rose-400" />;
            borderStyle = "border-rose-400/30";
          } else if (toast.type === "info") {
            icon = <Info size={14} className="text-sky-400" />;
            borderStyle = "border-sky-400/30";
          }

          return (
            <div
              key={toast.id}
              onClick={() => dismissToast(toast.id)}
              className={`flex items-center gap-3 px-3.5 py-3 rounded-lg border bg-[#111827] text-white shadow-lg cursor-pointer hover:border-white/20 transition-all duration-200 animate-slide-in ${borderStyle}`}
            >
              <div className="flex-shrink-0">{icon}</div>
              <p className="text-[11px] font-mono leading-tight flex-1 select-none text-white/90">
                {toast.text}
              </p>
            </div>
          );
        })}
      </div>

    </div>
  );
}

