import React, { useState } from 'react';
import { X, Mail, Lock, LogOut, CheckCircle2, Loader2, ShieldCheck, User } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useFarm } from '../../context/FarmContext';

export const AuthModal = ({ isOpen, onClose }) => {
  const { user, syncStatus, profile } = useFarm();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setError('');
    setMessage('');

    try {
      if (mode === 'signup') {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpErr) throw signUpErr;
        if (data?.user && !data?.session) {
          setMessage('Account created! Check your email to confirm your account, then sign in.');
        } else {
          setMessage('Account created and signed in! Your farm data is now synced.');
          setTimeout(() => onClose(), 900);
        }
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
        setMessage('Signed in! Syncing your farm profile and scans...');
        setTimeout(() => onClose(), 700);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    setLoading(true);
    await supabase.auth.signOut();
    setLoading(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] bg-forest-dark/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-paper-card rounded-3xl p-6 sm:p-7 max-w-md w-full border border-paper-dark shadow-elevated-farm space-y-5 relative">
        <button
          onClick={onClose}
          aria-label="Close account modal"
          className="absolute top-4 right-4 p-2 rounded-xl text-charcoal-muted hover:text-forest hover:bg-paper-muted transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {!isSupabaseConfigured ? (
          <div className="space-y-3 text-center py-4">
            <ShieldCheck className="w-10 h-10 text-harvest mx-auto" />
            <h3 className="text-lg font-black text-forest">Local Offline Mode</h3>
            <p className="text-xs text-charcoal-muted leading-relaxed">
              Cloud sync is not configured yet. Your farm profile and scan history are safely saved on this device.
            </p>
          </div>
        ) : user ? (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-forest text-harvest-amber flex items-center justify-center shrink-0">
                <User className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-black text-forest truncate">Farmer Account</h3>
                <p className="text-xs text-charcoal-muted truncate">{user.email}</p>
              </div>
            </div>

            <div className="bg-paper rounded-2xl p-4 border border-paper-dark space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-charcoal-muted">Cloud Sync Status</span>
                <span className="inline-flex items-center gap-1 font-black text-leaf">
                  <CheckCircle2 className="w-4 h-4" />
                  {syncStatus === 'syncing' ? 'Syncing...' : 'Synced'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-charcoal-muted">Saved District</span>
                <span className="font-extrabold text-forest">{profile.district}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-charcoal-muted">Primary Crop</span>
                <span className="font-extrabold text-forest">{profile.crop}</span>
              </div>
            </div>

            <button
              onClick={handleSignOut}
              disabled={loading}
              className="w-full py-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" />
              <span>{loading ? 'Signing out...' : 'Sign Out'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1 pr-6">
              <span className="text-[11px] font-black uppercase tracking-wider text-harvest bg-harvest-pale px-2.5 py-0.5 rounded-full">
                Cloud Farm Sync
              </span>
              <h3 className="text-2xl font-black text-forest mt-1">
                {mode === 'signin' ? 'Sign In to ADISETU' : 'Create Farmer Account'}
              </h3>
              <p className="text-xs text-charcoal-muted">
                Keep your farm profile, crop scans, and journal synced across all your phones.
              </p>
            </div>

            {/* Mode switcher */}
            <div className="grid grid-cols-2 gap-1 bg-paper-muted p-1 rounded-xl border border-paper-dark">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                  setMessage('');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-all ${
                  mode === 'signin' ? 'bg-paper-card text-forest shadow-xs' : 'text-charcoal-muted'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                  setMessage('');
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-all ${
                  mode === 'signup' ? 'bg-paper-card text-forest shadow-xs' : 'text-charcoal-muted'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-forest uppercase block mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="farmer@example.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-paper border border-paper-dark text-sm font-medium focus:outline-none focus:border-forest"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-forest uppercase block mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-paper border border-paper-dark text-sm font-medium focus:outline-none focus:border-forest"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {error}
                </div>
              )}

              {message && (
                <div className="p-3 rounded-xl bg-leaf-pale border border-leaf/40 text-forest text-xs font-semibold">
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-forest hover:bg-forest-light text-paper font-bold text-sm shadow-soft-natural flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{mode === 'signin' ? 'Sign In & Sync' : 'Create Account'}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
