import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Shield, Sparkles, MessageSquare, BookOpen } from 'lucide-react';

export default function Auth() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isSignUp) {
        const name = displayName || email.split('@')[0];
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: name,
              // seed determinístico só é possível depois de ter o uid; usamos o e-mail aqui
              photo_url: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(email)}`,
            },
          },
        });
        if (signUpError) throw signUpError;
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Ocorreu um erro na autenticação.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (oauthError) throw oauthError;
      // O redirecionamento do OAuth navega a página; nada mais a fazer aqui.
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Ocorreu um erro no login com Google.');
      setLoading(false);
    }
  };

  const handlePasswordRecovery = async () => {
    if (!email) {
      setError('Por favor, digite o e-mail no campo acima para que possamos enviar o link de recuperação.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) throw resetError;
      alert('E-mail de recuperação de senha enviado! Verifique sua caixa de entrada.');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Erro ao enviar e-mail de recuperação de senha.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-[#0b1120] font-serif overflow-y-auto">
      <div className="w-full max-w-md bg-[#1e293b] border border-[#fbbf24]/20 rounded-xl p-8 shadow-2xl space-y-8">
        
        {/* Header Branding */}
        <div className="text-center space-y-3">
          <div className="mx-auto w-12 h-12 bg-[#fbbf24] rounded rotate-45 flex items-center justify-center border-2 border-[#0f172a] shadow-lg">
            <span className="-rotate-45 text-[#0f172a] font-bold text-2xl">T</span>
          </div>
          <h1 className="text-2xl tracking-widest text-[#fbbf24] uppercase font-bold">
            Tavernacúlos <span className="text-slate-400 font-light text-xl">RPG</span>
          </h1>
          <p className="text-slate-400 text-xs italic">
            Seu Companion Digital para o Sistema Épico RPG (2d6)
          </p>
        </div>

        {/* Features Brief */}
        <div className="grid grid-cols-2 gap-2 p-3 bg-slate-900/50 rounded-lg border border-slate-800 text-slate-300 text-[10px] uppercase tracking-tighter">
          <div className="flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#fbbf24]" />
            <span>Fichas Guiadas</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-[#fbbf24]" />
            <span>Chat Real-Time</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#fbbf24]" />
            <span>Oráculo IA</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-[#fbbf24]" />
            <span>Regras Oficiais</span>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-red-900/40 border border-red-500/30 text-red-200 text-xs rounded-lg text-center font-sans">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 font-sans">
          {isSignUp && (
            <div className="space-y-1">
              <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Nome de Jogador</label>
              <input
                type="text"
                placeholder="Ex: Kaelen"
                required
                className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50 transition-colors"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">E-mail</label>
            <input
              type="email"
              placeholder="seu-email@exemplo.com"
              required
              className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50 transition-colors"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Senha</label>
              {!isSignUp && (
                <button
                  type="button"
                  onClick={handlePasswordRecovery}
                  className="text-[10px] text-[#fbbf24] hover:underline font-bold transition-all cursor-pointer font-sans"
                >
                  Esqueceu a senha?
                </button>
              )}
            </div>
            <input
              type="password"
              placeholder="••••••••"
              required
              className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50 transition-colors"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] font-serif font-bold uppercase text-sm tracking-widest rounded-lg transition-all shadow-lg hover:shadow-[#fbbf24]/10 disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Aguarde...' : isSignUp ? 'Criar Conta' : 'Entrar na Taverna'}
          </button>
        </form>

        {/* Divider */}
        <div className="relative flex items-center justify-center font-sans">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-800"></div>
          </div>
          <span className="relative px-3 bg-[#1e293b] text-slate-500 text-xs uppercase">ou</span>
        </div>

        {/* Google Provider Button */}
        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-sans text-xs uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.113-5.136 4.113A5.4 5.4 0 0 1 8.5 13a5.4 5.4 0 0 1 5.491-5.513c2.14 0 3.882.909 5.021 2.038l3.14-3.14C20.13 4.382 17.3 3 13.99 3A9.5 9.5 0 0 0 4.5 12.5a9.5 9.5 0 0 0 9.49 9.5c5.38 0 9.01-3.784 9.01-9.186c0-.58-.045-1.127-.14-1.529z"
            />
          </svg>
          Entrar com Google
        </button>

        {/* Switch mode */}
        <div className="text-center font-sans text-xs text-slate-400">
          <span>{isSignUp ? 'Já possui conta?' : 'Novo por aqui?'} </span>
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-[#fbbf24] hover:underline font-bold transition-all ml-1 cursor-pointer"
          >
            {isSignUp ? 'Fazer Login' : 'Criar uma Conta'}
          </button>
        </div>

      </div>
    </div>
  );
}
