import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { getCurrentUser } from '../lib/authState';
import { User, Mail, Shield, Award, Edit3, ArrowLeft, Check, Lock } from 'lucide-react';

interface UserProfileProps {
  onBack: (target?: 'campaigns' | 'characters') => void;
}

export default function UserProfile({ onBack }: UserProfileProps) {
  const user = getCurrentUser();
  
  const [profileName, setProfileName] = useState(user?.displayName || '');
  const [profilePhoto, setProfilePhoto] = useState(user?.photoURL || '');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  
  // Password change states
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState(false);
  const [pwdError, setPwdError] = useState('');
  
  // Stats states
  const [charCount, setCharCount] = useState(0);
  const [campaignCount, setCampaignCount] = useState(0);

  useEffect(() => {
    if (!user) return;

    // Fetch character count
    const fetchStats = async () => {
      try {
        const { count: charTotal, error: charErr } = await supabase
          .from('characters')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.uid);
        if (charErr) throw charErr;
        setCharCount(charTotal ?? 0);

        const { count: campTotal, error: campErr } = await supabase
          .from('campaign_members')
          .select('campaign_id', { count: 'exact', head: true })
          .eq('user_id', user.uid);
        if (campErr) throw campErr;
        setCampaignCount(campTotal ?? 0);
      } catch (err) {
        console.error("Error fetching user stats:", err);
      }
    };

    fetchStats();
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profileName.trim()) return;

    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        data: { display_name: profileName.trim(), photo_url: profilePhoto.trim() || null },
      });
      if (updateError) throw updateError;
      await supabase
        .from('users')
        .update({ display_name: profileName.trim(), photo_url: profilePhoto.trim() || null })
        .eq('id', user.uid);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error(err);
      setError('Erro ao atualizar perfil: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!newPassword) {
      setPwdError('Por favor, digite a nova senha.');
      return;
    }
    if (newPassword.length < 6) {
      setPwdError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('As senhas não coincidem.');
      return;
    }

    setPwdLoading(true);
    setPwdError('');
    setPwdSuccess(false);

    try {
      const { error: pwdUpdateError } = await supabase.auth.updateUser({ password: newPassword });
      if (pwdUpdateError) throw pwdUpdateError;
      setPwdSuccess(true);
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPwdSuccess(false), 4000);
    } catch (err: any) {
      console.error(err);
      if (err.message?.toLowerCase().includes('session')) {
        setPwdError('Por segurança, alteração de senha exige login recente. Por favor, deslogue da taverna e entre novamente para realizar esta ação.');
      } else {
        setPwdError('Erro ao alterar senha: ' + err.message);
      }
    } finally {
      setPwdLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="p-8 text-center text-slate-400 font-sans">
        Usuário não autenticado. Por favor, faça login.
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b1120] p-6 font-sans flex items-center justify-center">
      <div className="w-full max-w-xl bg-[#1e293b] border border-[#fbbf24]/20 rounded-2xl p-6 md:p-8 shadow-2xl space-y-6">
        
        {/* Header with back button */}
        <div className="flex justify-between items-center border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={onBack}
              className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-400 hover:text-[#fbbf24] transition-all cursor-pointer"
              title="Voltar ao Painel"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-xl font-serif font-bold text-white tracking-wide">Perfil do Explorador</h2>
              <p className="text-[10px] text-slate-400 uppercase font-extrabold tracking-widest mt-0.5">Mantenha seu grimório atualizado</p>
            </div>
          </div>
          <Shield className="w-6 h-6 text-[#fbbf24] opacity-50 shrink-0" />
        </div>

        {/* User Stats Summary */}
        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onBack('characters')}
            className="bg-[#0f172a] hover:bg-slate-900/60 p-4 rounded-xl border border-slate-800 hover:border-[#fbbf24]/40 text-left flex items-center gap-3 transition-all cursor-pointer group w-full text-slate-300"
            title="Clique para ir para suas Fichas Criadas"
          >
            <Award className="w-8 h-8 text-[#fbbf24] shrink-0 opacity-80 group-hover:scale-110 transition-transform" />
            <div>
              <p className="text-lg font-extrabold text-white group-hover:text-[#fbbf24] transition-colors">{charCount}</p>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Fichas Criadas</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onBack('campaigns')}
            className="bg-[#0f172a] hover:bg-slate-900/60 p-4 rounded-xl border border-slate-800 hover:border-blue-400/40 text-left flex items-center gap-3 transition-all cursor-pointer group w-full text-slate-300"
            title="Clique para ir para suas Salas e Campanhas"
          >
            <Shield className="w-8 h-8 text-blue-400 shrink-0 opacity-80 group-hover:scale-110 transition-transform" />
            <div>
              <p className="text-lg font-extrabold text-white group-hover:text-blue-400 transition-colors">{campaignCount}</p>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Salas / Campanhas</p>
            </div>
          </button>
        </div>

        {/* Profile Edit Form */}
        <form onSubmit={handleUpdateProfile} className="space-y-5">
          
          <div className="flex flex-col items-center gap-3 pb-3 border-b border-slate-800/60">
            <div className="w-20 h-20 rounded-full border-2 border-[#fbbf24] bg-slate-950 overflow-hidden relative group shrink-0">
              {profilePhoto ? (
                <img 
                  src={profilePhoto} 
                  alt="Avatar Preview" 
                  className="w-full h-full object-cover" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-600">
                  <User className="w-8 h-8" />
                </div>
              )}
            </div>
            <p className="text-[10px] text-slate-500 italic">Avatar na Taverna</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Nome de Jogador</label>
            <div className="relative">
              <input 
                type="text" 
                required
                className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50 font-sans"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Seu nome de aventureiro"
              />
              <Edit3 className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs uppercase text-slate-400 font-bold tracking-wider flex items-center gap-1">
              <Mail className="w-3.5 h-3.5" />
              Endereço de E-mail (Somente Leitura)
            </label>
            <input 
              type="text" 
              disabled
              className="w-full bg-[#0f172a]/40 border border-slate-800 rounded-lg py-2.5 px-4 text-sm text-slate-500 font-mono"
              value={user.email || ''}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">URL da Imagem de Perfil (Opcional)</label>
            <input 
              type="text" 
              className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50 font-sans"
              value={profilePhoto}
              onChange={(e) => setProfilePhoto(e.target.value)}
              placeholder="https://exemplo.com/sua-foto.png"
            />
          </div>

          {/* Preset Avatars Selection */}
          <div className="space-y-2">
            <label className="text-xs uppercase text-slate-400 font-bold tracking-wider block">Ou selecione um avatar aventureiro:</label>
            <div className="grid grid-cols-5 gap-2.5 p-2 bg-[#0f172a]/60 rounded-xl border border-slate-800">
              {['misty', 'jack', 'luna', 'brian', 'felix', 'zoe', 'clara', 'oliver', 'ruby', 'leo'].map((seed) => {
                const url = `https://api.dicebear.com/7.x/adventurer/svg?seed=${seed}`;
                return (
                  <button
                    key={seed}
                    type="button"
                    onClick={() => setProfilePhoto(url)}
                    className={`w-11 h-11 rounded-lg bg-slate-950 border overflow-hidden cursor-pointer transition-all ${
                      profilePhoto === url ? 'border-[#fbbf24] scale-110 shadow-lg shadow-[#fbbf24]/20' : 'border-slate-800 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt={seed} className="w-full h-full object-cover" />
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-400 bg-red-950/20 border border-red-900/30 p-2.5 rounded-lg font-sans">
              ⚠️ {error}
            </p>
          )}

          {success && (
            <p className="text-xs text-green-400 bg-green-950/20 border border-green-900/30 p-2.5 rounded-lg flex items-center gap-1.5 font-sans">
              <Check className="w-4 h-4 text-green-400" /> Perfil atualizado com sucesso!
            </p>
          )}

          <div className="flex gap-3 justify-end pt-2 font-serif">
            <button 
              type="button" 
              onClick={() => onBack()}
              className="px-5 py-2.5 border border-slate-750 text-slate-300 hover:bg-slate-800 rounded-lg font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
            >
              Cancelar
            </button>
            <button 
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded-lg font-bold text-xs uppercase tracking-wider transition-all shadow-lg cursor-pointer"
            >
              {loading ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>

        {/* Change Password Form Section */}
        <div className="border-t border-slate-800 pt-6 mt-6">
          <div className="flex items-center gap-2 mb-4">
            <Lock className="w-5 h-5 text-[#fbbf24] opacity-80" />
            <h3 className="text-md font-serif font-bold text-white tracking-wide">Alterar Senha do Grimório</h3>
          </div>

          <form onSubmit={handleUpdatePassword} className="space-y-4 font-sans">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Nova Senha</label>
                <input 
                  type="password" 
                  required
                  placeholder="Mínimo 6 caracteres"
                  className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50 font-sans"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Confirmar Senha</label>
                <input 
                  type="password" 
                  required
                  placeholder="Repita a nova senha"
                  className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50 font-sans"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            {pwdError && (
              <p className="text-xs text-red-400 bg-red-950/20 border border-red-900/30 p-2.5 rounded-lg font-sans">
                ⚠️ {pwdError}
              </p>
            )}

            {pwdSuccess && (
              <p className="text-xs text-green-400 bg-green-950/20 border border-green-900/30 p-2.5 rounded-lg flex items-center gap-1.5 font-sans">
                <Check className="w-4 h-4 text-green-400" /> Senha atualizada com sucesso!
              </p>
            )}

            <div className="flex justify-end font-serif">
              <button 
                type="submit"
                disabled={pwdLoading}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[#fbbf24] rounded-lg font-bold text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer"
              >
                {pwdLoading ? 'Atualizando...' : 'Alterar Senha'}
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
}
