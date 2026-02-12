
import React, { useState } from 'react';
import { Lock, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { TRANSLATIONS } from '../constants';
import { Language } from '../types';

interface PasswordResetProps {
  language: Language;
  phone: string;
  onSuccess: () => void;
  onBack: () => void;
}

const PasswordReset: React.FC<PasswordResetProps> = ({ language, phone, onSuccess, onBack }) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const t = (key: string) => TRANSLATIONS[language][key] || key;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError(t('passwordTooShort') || 'Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    setIsLoading(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: password
      });

      if (updateError) {
        setError(updateError.message);
        setIsLoading(false);
        return;
      }

      setIsLoading(false);
      alert('Mot de passe modifié avec succès ! Vous pouvez maintenant vous connecter.');
      onSuccess();
    } catch (err: any) {
      setIsLoading(false);
      setError('Erreur lors de la modification du mot de passe');
    }
  };

  return (
    <div className="min-h-screen p-8 flex flex-col justify-center animate-in fade-in duration-500">
      <div className="mb-12">
        <h2 className="text-3xl font-black text-slate-800 mb-2">
          Nouveau mot de passe
        </h2>
        <p className="text-slate-500">
          Choisissez un nouveau mot de passe pour {phone}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">
            {t('password')}
          </label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="password" 
              placeholder="••••••••"
              className="w-full bg-slate-100 border-none rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold"
              value={password}
              onChange={(e) => {setPassword(e.target.value); setError('');}}
              required
              minLength={6}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">
            Confirmer le mot de passe
          </label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="password" 
              placeholder="••••••••"
              className="w-full bg-slate-100 border-none rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold"
              value={confirmPassword}
              onChange={(e) => {setConfirmPassword(e.target.value); setError('');}}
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
          {isLoading ? (t('loading') || 'Chargement...') : 'Modifier le mot de passe'}
          <ArrowRight className="w-5 h-5" />
        </button>
      </form>

      <div className="mt-8 text-center">
        <button 
          onClick={onBack}
          className="text-slate-500 text-sm hover:text-slate-700"
        >
          {t('back') || 'Retour'}
        </button>
      </div>
    </div>
  );
};

export default PasswordReset;
