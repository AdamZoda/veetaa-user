
import React, { useState } from 'react';
import { User, Phone, Mail, ArrowRight, Code, Lock } from 'lucide-react';
import { TRANSLATIONS } from '../constants';
import { Language } from '../types';
import { supabase, getEmailRedirectUrl } from '../lib/supabase';

interface SignupProps {
  language: Language;
  onSignup: (name: string, email: string, password: string, phone?: string) => void;
  onGoToLogin: () => void;
}

const Signup: React.FC<SignupProps> = ({ language, onSignup, onGoToLogin }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const t = (key: string) => TRANSLATIONS[language][key] || key;

  const validateAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3) {
      setError(t('enterFullName'));
      return;
    }
    if (!email || !email.includes('@')) {
      setError(t('invalidEmail'));
      return;
    }
    if (password.length < 6) {
      setError(t('passwordTooShort'));
      return;
    }

    // Phone is optional, but validate if provided
    let phoneE164 = '';
    if (phone) {
      const cleanPhone = phone.replace(/\s/g, '');
      if (cleanPhone.length !== 9) {
        setError(t('phoneError9Digits'));
        return;
      }
      phoneE164 = `+212${cleanPhone}`;
    }

    setIsLoading(true);
    setError('');

    // Check if email already exists
    try {
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('email')
        .eq('email', email)
        .single();

      if (existingUser) {
        setIsLoading(false);
        setError(t('emailAlreadyExists'));
        return;
      }
    } catch (emailCheckError: any) {
      // If error is "PGRST116" it means no rows found, which is good
      if (emailCheckError.code !== 'PGRST116') {
        console.error('Error checking email:', emailCheckError);
      }
    }

    // Create user with email and password
    try {
      const { data, error: signupError } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          emailRedirectTo: getEmailRedirectUrl(),
          data: {
            full_name: name,
            phone: phoneE164 || null
          }
        }
      });

      setIsLoading(false);

      if (signupError) {
        setError(signupError.message);
        return;
      }

      if (data?.user) {
        // User created successfully
        onSignup(name, email, password, phoneE164);
      }
    } catch (err: any) {
      setIsLoading(false);
      setError('Erreur lors de la création du compte.');
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 9);
    setPhone(value);
    setError('');
  };

  return (
    <div className="min-h-screen p-8 flex flex-col justify-center animate-in slide-in-from-right duration-500">
      <div className="mb-12">
        <h2 className="text-3xl font-black text-slate-800 mb-2">{t('welcomeSignup')}</h2>
        <p className="text-slate-500">{t('createAccount')}</p>
      </div>

      <form onSubmit={validateAndSubmit} className="space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">{t('fullName')}</label>
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder={t('fullNamePlaceholder')}
              className="w-full bg-slate-100 border-none rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(''); }}
              required
            />
          </div>
        </div>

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
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">{t('phone')} ({t('optional')})</label>
          <div className="flex gap-2">
            <div className="bg-slate-100 px-4 py-4 rounded-2xl font-bold text-slate-600 flex items-center">
              +212
            </div>
            <div className="relative flex-1">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="tel"
                placeholder="6XX XXX XXX"
                className="w-full bg-slate-100 border-none rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold"
                value={phone}
                onChange={handlePhoneChange}
              />
            </div>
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
          {isLoading ? t('loading') : t('createMyAccount')}
          <ArrowRight className="w-5 h-5" />
        </button>
      </form>

      <div className="mt-12 text-center space-y-6">
        <p className="text-slate-500 text-sm">
          {t('alreadyHaveAccount')}{' '}
          <button onClick={onGoToLogin} className="text-orange-600 font-bold hover:underline">
            {t('login')}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Signup;
