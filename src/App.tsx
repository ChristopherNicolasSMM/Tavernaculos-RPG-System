import React, { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { Character } from './types';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import CharacterCreator from './components/CharacterCreator';
import CampaignRoom from './components/CampaignRoom';
import UserProfile from './components/UserProfile';
import { Shield, LogOut, User, Activity } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [view, setView] = useState<'dashboard' | 'creator' | 'profile'>('dashboard');
  const [editingChar, setEditingChar] = useState<Character | undefined>(undefined);
  const [ping, setPing] = useState(24);

  // Auth State Listener
  // Normalizamos o objeto de sessão do Supabase para o mesmo "shape" que o
  // resto do app já usava com o Firebase (user.uid, user.displayName, user.photoURL),
  // para não precisar tocar em todo componente que consome `user`.
  useEffect(() => {
    const normalize = (supaUser: any) =>
      supaUser
        ? {
            uid: supaUser.id,
            email: supaUser.email,
            displayName: supaUser.user_metadata?.display_name ?? supaUser.email?.split('@')[0],
            photoURL: supaUser.user_metadata?.photo_url ?? supaUser.user_metadata?.avatar_url ?? null,
          }
        : null;

    supabase.auth.getSession().then(({ data }) => {
      setUser(normalize(data.session?.user));
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(normalize(session?.user));
      setAuthLoading(false);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  // Sync latent pings
  useEffect(() => {
    const interval = setInterval(() => {
      setPing(Math.floor(Math.random() * 15) + 15);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0f172a] text-slate-200 flex flex-col items-center justify-center font-serif">
        <div className="w-10 h-10 bg-[#fbbf24] rounded rotate-45 flex items-center justify-center border-2 border-[#0f172a] animate-spin">
          <span className="text-[#0f172a] font-bold text-xl">-</span>
        </div>
        <p className="mt-4 text-xs text-slate-400 tracking-widest uppercase">Carregando Grimório...</p>
      </div>
    );
  }

  return (
    <div className="h-screen max-h-screen bg-[#0f172a] text-slate-200 flex flex-col font-serif overflow-hidden select-none">
      
      {/* Header Navigation */}
      <header className="h-16 bg-[#1e293b] border-b border-[#fbbf24]/30 flex items-center justify-between px-6 shadow-lg z-10 shrink-0">
        <div className="flex items-center gap-4">
          <div 
            onClick={() => {
              if (campaignId) {
                if (!window.confirm("Você está em uma sessão de RPG ativa. Deseja realmente sair da sala e voltar ao menu principal?")) {
                  return;
                }
              }
              setCampaignId(null);
              setView('dashboard');
            }}
            className="w-10 h-10 bg-[#fbbf24] rounded rotate-45 flex items-center justify-center border-2 border-[#0f172a] shadow-md cursor-pointer hover:scale-105 transition-transform"
          >
            <span className="-rotate-45 text-[#0f172a] font-bold text-xl">T</span>
          </div>
          <h1 
            onClick={() => {
              if (campaignId) {
                if (!window.confirm("Você está em uma sessão de RPG ativa. Deseja realmente sair da sala e voltar ao menu principal?")) {
                  return;
                }
              }
              setCampaignId(null);
              setView('dashboard');
            }}
            className="text-lg md:text-xl tracking-widest text-[#fbbf24] uppercase font-bold cursor-pointer hover:opacity-90 transition-opacity"
          >
            Tavernacúlos <span className="text-slate-400 font-light">RPG</span>
          </h1>
        </div>

        {user && (
          <div className="flex items-center gap-4">
            <button 
              type="button"
              onClick={() => {
                if (campaignId) {
                  if (!window.confirm("Você está em uma sessão de RPG ativa. Deseja realmente sair da sala para gerenciar seu perfil?")) {
                    return;
                  }
                }
                setCampaignId(null);
                setView('profile');
              }}
              className="flex items-center gap-3 bg-[#1e293b] hover:bg-slate-800 border border-transparent hover:border-[#fbbf24]/20 py-1.5 px-3.5 rounded-xl transition-all text-left cursor-pointer"
              title="Ver meu perfil"
            >
              <div className="hidden md:block text-right font-sans">
                <p className="text-xs text-[#fbbf24] font-bold leading-tight">{user.displayName || user.email?.split('@')[0]}</p>
                <p className="text-[9px] text-slate-400 tracking-tight leading-none mt-0.5">{user.email}</p>
              </div>
              {user.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt="Profile" 
                  className="w-9 h-9 rounded-full border border-[#fbbf24]/50 object-cover shrink-0" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-9 h-9 rounded-full border border-[#fbbf24]/50 bg-slate-700 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-slate-300" />
                </div>
              )}
            </button>
            <button 
              onClick={() => {
                if (campaignId) {
                  if (!window.confirm("Você está em uma sessão de RPG ativa. Deseja realmente sair da sala e deslogar?")) {
                    return;
                  }
                }
                supabase.auth.signOut();
                setCampaignId(null);
                setView('dashboard');
              }}
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-red-400 transition-all border border-slate-700 cursor-pointer"
              title="Sair da Taverna"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </header>

      {/* Main Content Split Frame */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {!user ? (
          <Auth />
        ) : view === 'creator' ? (
          <CharacterCreator 
            editingChar={editingChar} 
            onClose={() => {
              setView('dashboard');
              setEditingChar(undefined);
            }} 
          />
        ) : view === 'profile' ? (
          <UserProfile 
            onBack={(target?: 'campaigns' | 'characters') => {
              setView('dashboard');
              if (target) {
                setTimeout(() => {
                  const element = document.getElementById(
                    target === 'campaigns' ? 'dashboard-campaigns-section' : 'dashboard-characters-section'
                  );
                  if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                  }
                }, 150);
              }
            }} 
          />
        ) : campaignId ? (
          <CampaignRoom 
            campaignId={campaignId} 
            onLeave={() => {
              if (window.confirm("Deseja realmente sair desta sessão de RPG?")) {
                setCampaignId(null);
              }
            }} 
          />
        ) : (
          <Dashboard 
            onEnterCampaign={(id) => setCampaignId(id)}
            onCreateCharacter={(char) => {
              setEditingChar(char);
              setView('creator');
            }}
          />
        )}
      </main>

      {/* Bottom Status Bar */}
      <footer className="h-8 bg-slate-900 border-t border-slate-800 flex items-center justify-between px-4 text-[10px] text-slate-500 shrink-0 font-sans">
        <div className="flex gap-4">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
            Supabase: <span className="text-green-500 font-bold">Ativo</span>
          </span>
          <span>Latência: {ping}ms</span>
        </div>
        <div className="flex gap-4">
          <span>Tavernacúlos RPG Companion v1.0.0</span>
          <span className="text-[#fbbf24] uppercase font-bold tracking-wider font-serif">SISTEMA ÉPICO RPG (2d6)</span>
        </div>
      </footer>

    </div>
  );
}
