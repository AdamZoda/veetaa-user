
import React, { useState } from 'react';
import { Mail, ArrowRight, Code, Lock } from 'lucide-react';
import { TRANSLATIONS } from '../constants';
import { Language } from '../types';
import { supabase } from '../lib/supabase';

interface LoginProps {
  language: Language;
  onLogin: (email: string) => void;
  onGoToSignup: () => void;
  onForgotPassword?: (email: string) => void;
  initialEmail?: string;
  initialPassword?: string;
}

const Login: React.FC<LoginProps> = ({ language, onLogin, onGoToSignup, onForgotPassword, initialEmail = '', initialPassword = '' }) => {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState(initialPassword);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const t = (key: string) => TRANSLATIONS[language][key] || key;

  const validateAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !email.includes('@')) {
      setError(t('invalidEmail'));
      return;
    }

    if (password.length < 6) {
      setError(t('passwordTooShort'));
      return;
    }

    setIsLoading(true);
    setError('');

    // Sign in with email and password
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email,
      password: password
    });

    setIsLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    if (data?.user) {
      onLogin(email);
    }
  };

  return (
    <div className="min-h-screen p-8 flex flex-col justify-center animate-in fade-in duration-500">
      <div className="mb-12">
        <h2 className="text-3xl font-black text-slate-800 mb-2">{t('welcomeBack')}</h2>
        <p className="text-slate-500">{t('enterEmailToContinue')}</p>
      </div>

      <form onSubmit={validateAndSubmit} className="space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">{t('email')}</label>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="email"
              placeholder="exemple@email.com"
              className="w-full bg-slate-100 border-none rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(''); }}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">{t('password')}</label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="password"
              placeholder="••••••••"
              className="w-full bg-slate-100 border-none rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              required
              minLength={6}
            />
          </div>
          {error && <p className="text-red-500 text-xs px-1 font-medium">{error}</p>}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-orange-600 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-orange-200 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60"
        >
          {isLoading ? t('loading') : t('login')}
          <ArrowRight className="w-5 h-5" />
        </button>
      </form>

      <div className="mt-12 text-center space-y-6">
        <p className="text-slate-500 text-sm">
          {t('noAccount')}{' '}
          <button onClick={onGoToSignup} className="text-orange-600 font-bold hover:underline">
            {t('signup')}
          </button>
        </p>

        {onForgotPassword && (
          <p className="text-slate-500 text-sm">
            <button
              onClick={() => {
                if (email && email.includes('@')) {
                  onForgotPassword(email);
                } else {
                  setError(t('invalidEmail'));
                }
              }}
              className="text-orange-600 font-bold hover:underline"
            >
              {t('forgotPassword')}
            </button>
          </p>
        )}
      </div>
    </div>
  );
};

export default Login;
