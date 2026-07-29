import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { getCurrentUser } from '../lib/authState';
import {
  subscribeCampaignsForUser,
  subscribeCharactersForUser,
  createCampaign as createCampaignDb,
  findCampaignByInviteCode,
  joinCampaign,
  deleteCharacter as deleteCharacterDb,
  updateCharacter,
  toggleArchiveCampaign as toggleArchiveCampaignDb,
  releaseCharactersFromCampaign,
  fetchEvolutionLogsForCharacter,
} from '../lib/db';
import { Campaign, Character } from '../types';
import { ERAS, getPVFromVigor, getDanoBonusFromVigor, getAlvoFromAgilidade } from '../data';
import { Plus, Users, ShieldAlert, Key, LogIn, Trash2, Edit2, Play, UserPlus, Download, User, Archive, History, Sparkles, Link2Off } from 'lucide-react';

interface DashboardProps {
  onEnterCampaign: (campaignId: string) => void;
  onCreateCharacter: (char?: Character) => void;
}

export default function Dashboard({ onEnterCampaign, onCreateCharacter }: DashboardProps) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  
  // Archiving and Timeline States
  const [campaignTab, setCampaignTab] = useState<'active' | 'archived'>('active');
  const [showTimelineModal, setShowTimelineModal] = useState(false);
  const [selectedCharForTimeline, setSelectedCharForTimeline] = useState<Character | null>(null);
  const [timelineLogs, setTimelineLogs] = useState<any[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  
  // Modals / Inputs
  const [showCreateCampaign, setShowCreateCampaign] = useState(false);
  const [showJoinCampaign, setShowJoinCampaign] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  
  const [profileName, setProfileName] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');
  
  const [campName, setCampName] = useState('');
  const [campDesc, setCampDesc] = useState('');
  const [campEra, setCampEra] = useState('Medieval');
  const [campPassword, setCampPassword] = useState('');
  
  const [joinCode, setJoinCode] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const user = getCurrentUser();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const inviteParam = params.get('join') || params.get('inviteCode');
    if (inviteParam) {
      setJoinCode(inviteParam.toUpperCase());
      setShowJoinCampaign(true);
      // Clear URL parameter so it doesn't open repeatedly
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    }
  }, []);

  useEffect(() => {
    if (user) {
      setProfileName(user.displayName || '');
      setProfilePhoto(user.photoURL || '');
    }
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        data: { display_name: profileName, photo_url: profilePhoto },
      });
      if (updateError) throw updateError;
      // Mantém a tabela public.users em sincronia com os metadados de auth
      await supabase.from('users').update({ display_name: profileName, photo_url: profilePhoto }).eq('id', user.uid);
      alert('Perfil do jogador atualizado com sucesso! (Pode ser necessário recarregar a página para ver a mudança em todo o app.)');
      setShowEditProfile(false);
    } catch (err: any) {
      console.error(err);
      setError('Erro ao atualizar perfil: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Real-time: campanhas das quais o usuário é membro
  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeCampaignsForUser(user.uid, (camps) => setCampaigns(camps as Campaign[]));
    return () => unsubscribe();
  }, [user]);

  // Real-time: personagens do usuário
  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeCharactersForUser(user.uid, (chars) => setCharacters(chars as Character[]));
    return () => unsubscribe();
  }, [user]);

  // Handle Campaign Creation
  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !campName.trim()) return;

    setLoading(true);
    setError('');

    // Generate random invite code
    const inviteCode = `TAVERNA-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    try {
      await createCampaignDb({
        name: campName.trim(),
        description: campDesc.trim(),
        masterId: user.uid,
        era: campEra,
        inviteCode,
        invitePassword: campPassword.trim() || null,
      });

      // Clear inputs
      setCampName('');
      setCampDesc('');
      setCampPassword('');
      setShowCreateCampaign(false);
    } catch (err: any) {
      console.error(err);
      setError('Erro ao criar campanha: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle Campaign Joining (Using a direct client-side join logic for reliability)
  const handleJoinCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !joinCode.trim()) return;

    setLoading(true);
    setError('');

    try {
      const uppercaseCode = joinCode.trim().toUpperCase();
      const campaignData = await findCampaignByInviteCode(uppercaseCode);

      if (!campaignData) {
        setError('Campanha não encontrada com este código.');
        setLoading(false);
        return;
      }

      const campaignId = campaignData.id;

      // Check password
      if (campaignData.invitePassword && campaignData.invitePassword !== joinPassword.trim()) {
        setError('Senha incorreta para esta sala privada.');
        setLoading(false);
        return;
      }

      // Check if already member
      if (campaignData.memberUids.includes(user.uid)) {
        onEnterCampaign(campaignId);
        setShowJoinCampaign(false);
        return;
      }

      // Join campaign
      await joinCampaign(campaignId, user.uid);

      onEnterCampaign(campaignId);
      setShowJoinCampaign(false);
    } catch (err: any) {
      console.error(err);
      setError('Erro ao entrar na campanha: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCharacter = async (charId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Deseja realmente apagar esta ficha? Essa ação é irreversível.')) return;
    try {
      await deleteCharacterDb(charId);
    } catch (err) {
      console.error(err);
      alert('Erro ao apagar ficha.');
    }
  };

  const handleUnlinkCharacterFromDashboard = async (charId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Deseja realmente desvincular/liberar este personagem para poder usá-lo em qualquer campanha?')) return;
    try {
      await updateCharacter(charId, { campaignId: null });
      alert('Personagem desvinculado e liberado com sucesso!');
    } catch (err) {
      console.error(err);
      alert('Erro ao desvincular personagem.');
    }
  };

  const handleToggleArchiveCampaign = async (campaignId: string, currentArchived: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    const actionText = currentArchived ? 'desarquivar' : 'arquivar';
    if (!window.confirm(`Tem certeza que deseja ${actionText} esta campanha?`)) {
      return;
    }
    try {
      await toggleArchiveCampaignDb(campaignId, !currentArchived);

      // Se a campanha foi arquivada, libera todos os personagens vinculados a ela
      if (!currentArchived) {
        try {
          await releaseCharactersFromCampaign(campaignId);
        } catch (charErr) {
          console.error("Erro ao liberar personagens da campanha arquivada:", charErr);
        }
      }

      alert(`Campanha ${currentArchived ? 'desarquivada' : 'arquivada'} com sucesso!`);
    } catch (err) {
      console.error(err);
      alert(`Erro ao ${actionText} campanha.`);
    }
  };

  const handleOpenTimeline = async (char: Character, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedCharForTimeline(char);
    setShowTimelineModal(true);
    setTimelineLoading(true);
    try {
      const logsList = await fetchEvolutionLogsForCharacter(char.id);
      setTimelineLogs(logsList);
    } catch (err) {
      console.error('Erro ao buscar linha do tempo:', err);
      setTimelineLogs([]);
    } finally {
      setTimelineLoading(false);
    }
  };

  const handleExportTimeline = (char: Character, logs: any[]) => {
    let timelineHtml = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Evolução de Personagem - ${char.name}</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background-color: #0b1120;
      color: #e2e8f0;
      margin: 0;
      padding: 40px 20px;
      display: flex;
      justify-content: center;
    }
    .timeline-container {
      width: 100%;
      max-width: 700px;
      background-color: #0f172a;
      border: 2px solid #fbbf24;
      border-radius: 16px;
      padding: 30px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #1e293b;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .title {
      font-size: 28px;
      font-weight: 800;
      color: #fbbf24;
      margin: 0 0 5px 0;
      font-family: 'Georgia', serif;
      letter-spacing: 1px;
    }
    .concept {
      font-style: italic;
      color: #94a3b8;
      margin: 0;
      font-size: 14px;
    }
    .stats-summary {
      display: flex;
      justify-content: center;
      gap: 20px;
      margin-top: 15px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #64748b;
    }
    .stats-summary span {
      background-color: #1e293b;
      padding: 4px 10px;
      border-radius: 6px;
      border: 1px solid #334155;
    }
    .stats-summary strong {
      color: #fbbf24;
    }
    .timeline {
      position: relative;
      padding-left: 30px;
      border-left: 2px solid #334155;
      margin-left: 10px;
    }
    .timeline-item {
      position: relative;
      margin-bottom: 30px;
    }
    .timeline-item::before {
      content: '';
      position: absolute;
      left: -41px;
      top: 4px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 2px solid #fbbf24;
      box-shadow: 0 0 8px rgba(251, 191, 36, 0.4);
    }
    .timeline-item.creation::before {
      background-color: #10b981;
      border-color: #10b981;
    }
    .timeline-item.xp_reward::before {
      background-color: #fbbf24;
      border-color: #fbbf24;
    }
    .timeline-item.evolution::before {
      background-color: #3b82f6;
      border-color: #3b82f6;
    }
    .item-date {
      font-size: 11px;
      color: #64748b;
      margin-bottom: 4px;
      font-family: monospace;
    }
    .item-campaign {
      display: inline-block;
      font-size: 10px;
      background-color: rgba(251, 191, 36, 0.1);
      color: #fbbf24;
      border: 1px solid rgba(251, 191, 36, 0.2);
      padding: 1px 6px;
      border-radius: 4px;
      font-weight: bold;
      text-transform: uppercase;
      margin-bottom: 8px;
    }
    .item-desc {
      font-size: 14px;
      line-height: 1.6;
      color: #e2e8f0;
      margin: 0;
    }
    .footer {
      text-align: center;
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #1e293b;
      font-size: 11px;
      color: #475569;
    }
    @media print {
      body {
        background-color: #ffffff;
        color: #000000;
        padding: 0;
      }
      .timeline-container {
        border: none;
        box-shadow: none;
        background-color: transparent;
        padding: 0;
      }
      .title {
        color: #000000;
      }
      .stats-summary span {
        background-color: #f1f5f9;
        border: 1px solid #cbd5e1;
        color: #000000;
      }
      .timeline-item::before {
        border-color: #000000 !important;
        background-color: #ffffff !important;
      }
      .item-campaign {
        background-color: #f1f5f9;
        border: 1px solid #cbd5e1;
        color: #000000;
      }
      .item-desc {
        color: #000000;
      }
    }
  </style>
</head>
<body>
  <div class="timeline-container">
    <div class="header">
      <h1 class="title">JORNADA DE LENDAS</h1>
      <p class="concept">Diário de Evolução de <strong>${char.name}</strong></p>
      <p style="color: #64748b; margin: 4px 0 0 0; font-size: 12px;">${char.concept}</p>
      <div class="stats-summary">
        <span>Vig: <strong>+${char.attributes.vig}</strong></span>
        <span>Agi: <strong>+${char.attributes.agi}</strong></span>
        <span>Int: <strong>+${char.attributes.int}</strong></span>
        <span>XP: <strong>${char.xpAvailable}/${char.xpTotal}</strong></span>
      </div>
    </div>

    <div class="timeline">
  `;

    if (logs.length === 0) {
      timelineHtml += `
        <p style="text-align: center; font-style: italic; color: #64748b; padding: 20px;">
          Nenhum registro de evolução ou recompensa encontrado para este personagem.
        </p>
      `;
    } else {
      logs.forEach(log => {
        const formattedDate = new Date(log.timestamp).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        const campaignBadge = log.campaignName ? `<div class="item-campaign">${log.campaignName}</div>` : '';
        
        timelineHtml += `
          <div class="timeline-item ${log.type || 'evolution'}">
            <div class="item-date">${formattedDate}</div>
            ${campaignBadge}
            <p class="item-desc">${log.description}</p>
          </div>
        `;
      });
    }

    timelineHtml += `
    </div>

    <div class="footer">
      Gerado em ${new Date().toLocaleDateString('pt-BR')} por Tavernacúlos RPG - Sistema Épico (2d6)
    </div>
  </div>
</body>
</html>
    `;

    const blob = new Blob([timelineHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jornada_epicorpg_${char.name.toLowerCase().replace(/\s+/g, '_')}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportCharacter = (char: Character, e: React.MouseEvent) => {
    e.stopPropagation();
    
    const basePV = getPVFromVigor(char.attributes.vig);
    const maxPV = basePV + char.pvComprado;
    const alvo = getAlvoFromAgilidade(char.attributes.agi);
    const danoBonus = getDanoBonusFromVigor(char.attributes.vig);
    const velocidade = 5 + char.attributes.agi;

    const htmlContent = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Ficha Épico RPG - ${char.name}</title>
  <style>
    body {
      font-family: 'Georgia', serif;
      background-color: #0f172a;
      color: #f1f5f9;
      margin: 0;
      padding: 40px 20px;
      display: flex;
      justify-content: center;
    }
    .sheet-card {
      background-color: #1e293b;
      border: 2px solid #fbbf24;
      border-radius: 16px;
      width: 100%;
      max-width: 650px;
      padding: 30px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .header {
      display: flex;
      gap: 20px;
      border-bottom: 2px solid #334155;
      padding-bottom: 20px;
      margin-bottom: 20px;
      align-items: center;
    }
    .avatar {
      width: 100px;
      height: 100px;
      border-radius: 12px;
      border: 2px solid #fbbf24;
      background-color: #0f172a;
      object-fit: cover;
    }
    .bio {
      flex: 1;
    }
    .bio h1 {
      margin: 0;
      font-size: 28px;
      color: #fbbf24;
      letter-spacing: 1px;
    }
    .bio p {
      margin: 5px 0 0 0;
      font-style: italic;
      color: #94a3b8;
      font-size: 14px;
    }
    .xp-badge {
      display: inline-block;
      background-color: rgba(251, 191, 36, 0.15);
      border: 1px solid rgba(251, 191, 36, 0.3);
      color: #fbbf24;
      padding: 4px 10px;
      border-radius: 6px;
      font-family: sans-serif;
      font-size: 11px;
      font-weight: bold;
      text-transform: uppercase;
      margin-top: 10px;
    }
    .grid-3 {
      display: grid;
      grid-template-cols: repeat(3, 1fr);
      gap: 15px;
      margin-bottom: 25px;
    }
    .attr-box {
      background-color: #0f172a;
      border: 1px solid #334155;
      border-radius: 10px;
      padding: 12px;
      text-align: center;
    }
    .attr-label {
      font-size: 11px;
      text-transform: uppercase;
      color: #64748b;
      font-weight: bold;
      letter-spacing: 1px;
      margin-bottom: 4px;
    }
    .attr-value {
      font-size: 24px;
      font-weight: bold;
      color: #fbbf24;
    }
    .section-title {
      color: #fbbf24;
      font-size: 16px;
      text-transform: uppercase;
      letter-spacing: 1px;
      border-bottom: 1px solid #334155;
      padding-bottom: 6px;
      margin-bottom: 12px;
      font-weight: bold;
    }
    .secondary-grid {
      display: grid;
      grid-template-cols: repeat(2, 1fr);
      gap: 12px;
      margin-bottom: 25px;
      font-size: 13px;
    }
    .sec-item {
      display: flex;
      justify-content: space-between;
      background-color: rgba(15, 23, 42, 0.3);
      padding: 8px 12px;
      border-radius: 8px;
      border: 1px solid rgba(51, 65, 85, 0.5);
    }
    .sec-item span:first-child {
      color: #94a3b8;
    }
    .sec-item span:last-child {
      font-weight: bold;
      color: #e2e8f0;
    }
    .list-container {
      margin-bottom: 20px;
    }
    .item-row {
      display: flex;
      justify-content: space-between;
      border-bottom: 1px solid rgba(51, 65, 85, 0.4);
      padding: 8px 0;
      font-size: 13px;
    }
    .item-row span:first-child {
      color: #e2e8f0;
    }
    .item-row span:last-child {
      color: #fbbf24;
      font-weight: bold;
    }
    .notes-box {
      background-color: rgba(15, 23, 42, 0.4);
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 15px;
      font-size: 13px;
      line-height: 1.6;
      color: #cbd5e1;
      font-style: italic;
    }
    @media print {
      body { background-color: #ffffff; color: #000000; padding: 0; }
      .sheet-card { border: none; box-shadow: none; max-width: 100%; padding: 0; }
      .attr-box { border-color: #000000; }
      .section-title { border-bottom-color: #000000; color: #000000; }
      .avatar { border-color: #000000; }
    }
  </style>
</head>
<body>
  <div class="sheet-card">
    <div class="header">
      ${char.avatarUrl ? `<img class="avatar" src="${char.avatarUrl}" alt="${char.name}">` : `<div class="avatar" style="display:flex;align-items:center;justify-content:center;color:#64748b;font-size:40px;">⚔️</div>`}
      <div class="bio">
        <h1>${char.name}</h1>
        <p>${char.concept}</p>
        <div class="xp-badge">XP Disponível: ${char.xpAvailable} / ${char.xpTotal}</div>
      </div>
    </div>

    <div class="grid-3">
      <div class="attr-box">
        <div class="attr-label">Vigor</div>
        <div class="attr-value">${char.attributes.vig}</div>
      </div>
      <div class="attr-box">
        <div class="attr-label">Agilidade</div>
        <div class="attr-value">${char.attributes.agi}</div>
      </div>
      <div class="attr-box">
        <div class="attr-label">Inteligência</div>
        <div class="attr-value">${char.attributes.int}</div>
      </div>
    </div>

    <div class="section-title">Valores Secundários</div>
    <div class="secondary-grid">
      <div class="sec-item">
        <span>Pontos de Vida Máximos</span>
        <span>${maxPV} PV</span>
      </div>
      <div class="sec-item">
        <span>Dificuldade-Alvo</span>
        <span>Alvo ${alvo}</span>
      </div>
      <div class="sec-item">
        <span>Bônus de Dano</span>
        <span>${danoBonus}</span>
      </div>
      <div class="sec-item">
        <span>Velocidade</span>
        <span>${velocidade} m/s</span>
      </div>
    </div>

    <div class="section-title">Aptidões e Especialidades</div>
    <div class="list-container">
      ${char.skills.length === 0 ? '<p style="font-size:12px;color:#64748b;font-style:italic;">Nenhuma aptidão treinada.</p>' : 
        char.skills.map(s => `
          <div class="item-row">
            <span>${s.name} ${s.specialty ? `(${s.specialty})` : ''}</span>
            <span>Nível ${s.level} (Esp: ${s.level + 2})</span>
          </div>
        `).join('')
      }
    </div>

    <div class="section-title">Equipamentos</div>
    <div class="list-container">
      ${char.equipment.length === 0 ? '<p style="font-size:12px;color:#64748b;font-style:italic;">Nenhum equipamento carregado.</p>' : 
        char.equipment.map(e => `
          <div class="item-row">
            <span>${e.name}</span>
            <span>${e.stats}</span>
          </div>
        `).join('')
      }
    </div>

    <div class="section-title">Anotações e Biografia</div>
    <div class="notes-box">
      ${char.notes ? char.notes.replace(/\n/g, '<br>') : 'Nenhuma anotação registrada.'}
    </div>
  </div>
</body>
</html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ficha_epicorpg_${char.name.toLowerCase().replace(/\s+/g, '_')}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col p-6 md:p-8 bg-[#0b1120] font-serif overflow-y-auto space-y-8">
      
      {/* Upper header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#fbbf24] tracking-wide font-serif">PAINEL DE AVENTURAS</h1>
          <p className="text-slate-400 text-sm font-sans mt-1">Gerencie suas campanhas e personagens do sistema Épico RPG.</p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3 font-sans">
          <button 
            onClick={() => setShowEditProfile(true)}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
            title="Editar Perfil do Jogador"
          >
            <User className="w-4 h-4 text-[#fbbf24]" />
            Meu Perfil
          </button>
          <button 
            onClick={() => setShowJoinCampaign(true)}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[#fbbf24] font-bold text-xs uppercase tracking-wider rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Inserir Código
          </button>
          <button 
            onClick={() => setShowCreateCampaign(true)}
            className="px-4 py-2 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] font-bold text-xs uppercase tracking-wider rounded-lg transition-all flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nova Campanha
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-900/30 border border-red-500/20 text-red-200 text-sm rounded-lg text-center font-sans">
          {error}
        </div>
      )}

      {/* Grid: Campaigns & Characters */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Campaigns */}
        <div id="dashboard-campaigns-section" className="lg:col-span-2 space-y-4 scroll-mt-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setCampaignTab('active')}
                className={`text-xs uppercase font-extrabold tracking-[0.2em] flex items-center gap-2 pb-2 border-b-2 transition-all cursor-pointer ${
                  campaignTab === 'active' 
                    ? 'text-[#fbbf24] border-[#fbbf24]' 
                    : 'text-slate-500 border-transparent hover:text-slate-300'
                }`}
              >
                <Users className="w-4 h-4" />
                Ativas ({campaigns.filter(c => !c.archived).length})
              </button>
              <button
                type="button"
                onClick={() => setCampaignTab('archived')}
                className={`text-xs uppercase font-extrabold tracking-[0.2em] flex items-center gap-2 pb-2 border-b-2 transition-all cursor-pointer ${
                  campaignTab === 'archived' 
                    ? 'text-[#fbbf24] border-[#fbbf24]' 
                    : 'text-slate-500 border-transparent hover:text-slate-300'
                }`}
              >
                <Archive className="w-4 h-4" />
                Arquivadas ({campaigns.filter(c => c.archived).length})
              </button>
            </div>
          </div>

          {(() => {
            const currentTabCampaigns = campaigns.filter(c => campaignTab === 'active' ? !c.archived : !!c.archived);
            if (currentTabCampaigns.length === 0) {
              return (
                <div className="border border-dashed border-slate-800 rounded-xl p-12 text-center text-slate-500 space-y-4">
                  <p className="text-sm italic">
                    {campaignTab === 'active' 
                      ? 'Nenhuma campanha ativa encontrada. Comece criando uma ou junte-se através de um código de convite!' 
                      : 'Nenhuma campanha arquivada.'}
                  </p>
                  {campaignTab === 'active' && (
                    <div className="flex justify-center gap-4 font-sans text-xs">
                      <button onClick={() => setShowCreateCampaign(true)} className="text-[#fbbf24] hover:underline font-bold">Criar Campanha</button>
                      <span>•</span>
                      <button onClick={() => setShowJoinCampaign(true)} className="text-[#fbbf24] hover:underline font-bold">Entrar por Código</button>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentTabCampaigns.map((camp) => (
                  <div 
                    key={camp.id}
                    className="bg-[#1e293b] border border-slate-800 rounded-xl p-5 hover:border-[#fbbf24]/30 transition-all flex flex-col justify-between group shadow-lg"
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] bg-[#fbbf24]/10 text-[#fbbf24] border border-[#fbbf24]/20 px-2 py-0.5 rounded font-bold uppercase tracking-tight font-sans">
                          Era {camp.era}
                        </span>
                        <div className="flex gap-1.5">
                          {camp.archived && (
                            <span className="text-[10px] bg-slate-800 text-slate-400 border border-slate-700 px-2 py-0.5 rounded font-bold uppercase tracking-tight font-sans">
                              Arquivada
                            </span>
                          )}
                          {camp.masterId === user?.uid && (
                            <span className="text-[10px] bg-red-950/40 text-red-400 border border-red-900/30 px-2 py-0.5 rounded font-bold uppercase tracking-tight font-sans">
                              Mestre
                            </span>
                          )}
                        </div>
                      </div>
                      <h3 className="text-lg font-bold text-white tracking-wide group-hover:text-[#fbbf24] transition-colors">{camp.name}</h3>
                      <p className="text-slate-400 text-xs line-clamp-2 h-8 leading-relaxed font-sans">{camp.description || 'Sem descrição.'}</p>
                      
                      {/* Character linked to this campaign */}
                      {(() => {
                        const linkedChar = characters.find(c => c.campaignId === camp.id);
                        if (!linkedChar) return null;
                        return (
                          <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-800/40 animate-fade-in">
                            <div className="w-5 h-5 rounded-full bg-slate-950 border border-[#fbbf24]/30 overflow-hidden shrink-0 flex items-center justify-center">
                              {linkedChar.avatarUrl ? (
                                <img src={linkedChar.avatarUrl} alt={linkedChar.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <User className="w-3 h-3 text-slate-500" />
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 font-sans">
                              Seu Explorador: <strong className="text-[#fbbf24] font-semibold">{linkedChar.name}</strong>
                            </span>
                          </div>
                        );
                      })()}
                    </div>

                    <div className="border-t border-slate-800 mt-4 pt-4 flex items-center justify-between">
                      <div className="text-[10px] text-slate-500 font-sans space-y-0.5">
                        <p className="font-mono text-[#fbbf24]/70">Cód: {camp.inviteCode}</p>
                        <p>{camp.members?.length || 1} Participantes</p>
                      </div>
                      <div className="flex gap-1.5">
                        {camp.masterId === user?.uid && (
                          <button
                            type="button"
                            onClick={(e) => handleToggleArchiveCampaign(camp.id, !!camp.archived, e)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-[#fbbf24] rounded transition-all cursor-pointer"
                            title={camp.archived ? "Desarquivar Campanha" : "Arquivar Campanha"}
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button 
                          onClick={() => onEnterCampaign(camp.id)}
                          className="px-3.5 py-1.5 bg-slate-800 hover:bg-[#fbbf24] hover:text-[#0f172a] text-slate-300 font-bold text-xs uppercase tracking-wider rounded transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Jogar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>

        {/* Right 1 Col: Characters */}
        <div id="dashboard-characters-section" className="space-y-4 scroll-mt-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xs uppercase font-extrabold tracking-[0.2em] text-[#fbbf24]/80">
              Seus Personagens ({characters.length})
            </h2>
            <button 
              onClick={() => onCreateCharacter()}
              className="text-xs text-[#fbbf24] hover:underline font-bold font-sans flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo
            </button>
          </div>

          {characters.length === 0 ? (
            <div className="border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-500 space-y-4">
              <p className="text-xs italic">Nenhum personagem criado.</p>
              <button 
                onClick={() => onCreateCharacter()}
                className="px-3 py-1.5 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] font-sans text-[10px] uppercase font-bold tracking-wider rounded-lg transition-all cursor-pointer"
              >
                Criar Ficha
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {characters.map((char) => (
                <div 
                  key={char.id}
                  onClick={() => onCreateCharacter(char)}
                  className="bg-[#1e293b] border border-slate-800 hover:border-[#fbbf24]/20 rounded-xl p-4 flex justify-between items-center cursor-pointer group hover:bg-[#1e293b]/70 transition-all shadow-md"
                >
                  <div className="flex gap-3 items-center min-w-0">
                    {/* Avatar thumbnail */}
                    <div className="w-10 h-10 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
                      {char.avatarUrl ? (
                        <img src={char.avatarUrl} alt={char.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <User className="w-5 h-5 text-slate-600" />
                      )}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm font-bold text-white group-hover:text-[#fbbf24] transition-colors truncate">{char.name}</h3>
                      <p className="text-[10px] text-slate-400 italic max-w-[180px] truncate">{char.concept || 'Guerreiro Errante'}</p>
                      
                      {char.campaignId && (
                        <div className="pt-0.5">
                          {(() => {
                            const linkedCamp = campaigns.find(c => c.id === char.campaignId);
                            if (linkedCamp) {
                              return (
                                <span className={`text-[8px] px-1 py-0.5 rounded font-extrabold uppercase tracking-wider font-sans border ${
                                  linkedCamp.archived 
                                    ? 'bg-slate-800/80 text-slate-400 border-slate-700/60' 
                                    : 'bg-[#fbbf24]/10 text-[#fbbf24] border-[#fbbf24]/20'
                                }`}>
                                  {linkedCamp.archived ? 'Campanha Arquivada' : `Mesa: ${linkedCamp.name}`}
                                </span>
                              );
                            } else {
                              return (
                                <span className="text-[8px] bg-slate-850 text-slate-400 border border-slate-800/80 px-1.5 py-0.5 rounded font-extrabold uppercase tracking-wider font-sans">
                                  Vinculado
                                </span>
                              );
                            }
                          })()}
                        </div>
                      )}

                      <div className="flex gap-2 text-[9px] font-mono text-slate-500 pt-1 font-sans">
                        <span>VIG {char.attributes.vig}</span>
                        <span>AGI {char.attributes.agi}</span>
                        <span>INT {char.attributes.int}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button 
                      onClick={(e) => handleOpenTimeline(char, e)}
                      className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-[#fbbf24] rounded transition-all cursor-pointer"
                      title="Ver Linha do Tempo de Recompensas e Evolução"
                    >
                      <History className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={(e) => handleExportCharacter(char, e)}
                      className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-green-400 rounded transition-all cursor-pointer"
                      title="Exportar Ficha (HTML/Imprimir)"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    
                    {char.campaignId && (
                      <button 
                        onClick={(e) => handleUnlinkCharacterFromDashboard(char.id, e)}
                        className="p-1.5 hover:bg-slate-800 text-red-400 hover:text-red-500 rounded transition-all cursor-pointer"
                        title="Liberar/Desvincular Personagem de qualquer campanha"
                      >
                        <Link2Off className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button 
                      onClick={(e) => { e.stopPropagation(); onCreateCharacter(char); }}
                      className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-[#fbbf24] rounded transition-all cursor-pointer"
                      title="Editar Personagem"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={(e) => handleDeleteCharacter(char.id, e)}
                      className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-red-400 rounded transition-all cursor-pointer"
                      title="Apagar Ficha"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* CREATE CAMPAIGN MODAL */}
      {showCreateCampaign && (
        <div className="fixed inset-0 bg-[#0f172a]/90 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in font-sans">
          <div className="bg-[#1e293b] border border-[#fbbf24]/30 rounded-xl w-full max-w-lg p-6 space-y-6 shadow-2xl">
            <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
              <h3 className="text-[#fbbf24] font-serif text-lg font-bold tracking-wider uppercase">Nova Campanha</h3>
              <button onClick={() => setShowCreateCampaign(false)} className="text-slate-400 hover:text-white text-lg">×</button>
            </div>
            <form onSubmit={handleCreateCampaign} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Nome da Campanha</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: A Grande Fronteira"
                  className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50"
                  value={campName}
                  onChange={(e) => setCampName(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Descrição</label>
                <textarea 
                  placeholder="Do que se trata esta jornada épica?"
                  rows={3}
                  className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50 resize-none"
                  value={campDesc}
                  onChange={(e) => setCampDesc(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Era Tecnológica</label>
                  <select 
                    className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50 cursor-pointer"
                    value={campEra}
                    onChange={(e) => setCampEra(e.target.value)}
                  >
                    {ERAS.map((era) => (
                      <option key={era.name} value={era.name}>{era.name} (${era.initialMoney} iniciais)</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs uppercase text-slate-400 font-bold tracking-wider flex items-center gap-1">
                    <Key className="w-3.5 h-3.5 text-[#fbbf24]" />
                    Senha da Sala (Opcional)
                  </label>
                  <input 
                    type="password" 
                    placeholder="Sem senha"
                    className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50"
                    value={campPassword}
                    onChange={(e) => setCampPassword(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 font-serif">
                <button 
                  type="button" 
                  onClick={() => setShowCreateCampaign(false)}
                  className="px-4 py-2 border border-slate-700 text-slate-300 hover:bg-slate-800 rounded font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded font-bold text-xs uppercase tracking-wider transition-all shadow-lg cursor-pointer"
                >
                  {loading ? 'Aguarde...' : 'Criar Campanha'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* JOIN CAMPAIGN MODAL */}
      {showJoinCampaign && (
        <div className="fixed inset-0 bg-[#0f172a]/90 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in font-sans">
          <div className="bg-[#1e293b] border border-[#fbbf24]/30 rounded-xl w-full max-w-md p-6 space-y-6 shadow-2xl">
            <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
              <h3 className="text-[#fbbf24] font-serif text-lg font-bold tracking-wider uppercase">Entrar na Sala</h3>
              <button onClick={() => setShowJoinCampaign(false)} className="text-slate-400 hover:text-white text-lg">×</button>
            </div>
            <form onSubmit={handleJoinCampaign} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Código do Convite</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: TAVERNA-ABC123"
                  className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Senha da Sala (se houver)</label>
                <input 
                  type="password" 
                  placeholder="••••••••"
                  className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50"
                  value={joinPassword}
                  onChange={(e) => setJoinPassword(e.target.value)}
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 font-serif">
                <button 
                  type="button" 
                  onClick={() => setShowJoinCampaign(false)}
                  className="px-4 py-2 border border-slate-700 text-slate-300 hover:bg-slate-800 rounded font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded font-bold text-xs uppercase tracking-wider transition-all shadow-lg cursor-pointer"
                >
                  {loading ? 'Entrando...' : 'Entrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PROFILE MODAL */}
      {showEditProfile && (
        <div className="fixed inset-0 bg-[#0f172a]/90 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in font-sans">
          <div className="bg-[#1e293b] border border-[#fbbf24]/30 rounded-xl w-full max-w-md p-6 space-y-6 shadow-2xl">
            <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
              <h3 className="text-[#fbbf24] font-serif text-lg font-bold tracking-wider uppercase">Perfil do Jogador</h3>
              <button onClick={() => setShowEditProfile(false)} className="text-slate-400 hover:text-white text-lg">×</button>
            </div>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Nome de Jogador</label>
                <input 
                  type="text" 
                  required
                  placeholder="Seu nome ou apelido"
                  className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">URL da Foto de Perfil</label>
                <input 
                  type="text" 
                  placeholder="https://exemplo.com/sua-foto.png"
                  className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-2.5 px-4 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50"
                  value={profilePhoto}
                  onChange={(e) => setProfilePhoto(e.target.value)}
                />
              </div>

              {/* Preset Avatars */}
              <div className="space-y-1">
                <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Ou Escolha um Avatar da Taverna</label>
                <div className="grid grid-cols-5 gap-2 pt-1">
                  {['misty', 'jack', 'luna', 'brian', 'felix', 'zoe', 'clara', 'oliver', 'ruby', 'leo'].map((seed) => {
                    const url = `https://api.dicebear.com/7.x/adventurer/svg?seed=${seed}`;
                    return (
                      <button
                        key={seed}
                        type="button"
                        onClick={() => setProfilePhoto(url)}
                        className={`w-10 h-10 rounded-lg bg-slate-950 border overflow-hidden cursor-pointer transition-all ${
                          profilePhoto === url ? 'border-[#fbbf24] scale-110' : 'border-slate-800 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={url} alt={seed} className="w-full h-full object-cover" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 font-serif">
                <button 
                  type="button" 
                  onClick={() => setShowEditProfile(false)}
                  className="px-4 py-2 border border-slate-700 text-slate-300 hover:bg-slate-800 rounded font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded font-bold text-xs uppercase tracking-wider transition-all shadow-lg cursor-pointer"
                >
                  {loading ? 'Aguarde...' : 'Salvar Perfil'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EVOLUTION TIMELINE MODAL */}
      {showTimelineModal && selectedCharForTimeline && (
        <div className="fixed inset-0 bg-[#0f172a]/95 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in font-sans">
          <div className="bg-[#1e293b] border border-[#fbbf24]/30 rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="border-b border-slate-800 p-5 flex justify-between items-center bg-[#0f172a]/40 shrink-0">
              <div className="flex items-center gap-2.5">
                <History className="w-5 h-5 text-[#fbbf24] animate-pulse" />
                <div>
                  <h3 className="text-[#fbbf24] font-serif text-lg font-bold tracking-wide uppercase">JORNADA DE LENDAS</h3>
                  <p className="text-[10px] text-slate-400 font-sans uppercase tracking-widest font-bold">
                    Linha do Tempo de {selectedCharForTimeline.name}
                  </p>
                </div>
              </div>
              <button onClick={() => setShowTimelineModal(false)} className="text-slate-400 hover:text-white text-2xl font-bold cursor-pointer transition-colors">&times;</button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-[#121b2e]/30">
              {timelineLoading ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-3">
                  <div className="w-8 h-8 border-4 border-[#fbbf24]/20 border-t-[#fbbf24] rounded-full animate-spin"></div>
                  <p className="text-xs text-slate-400 italic">Lendo os pergaminhos da história...</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-[#0f172a]/70 p-4 rounded-xl border border-slate-800/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">Conceito do Explorador</p>
                      <p className="text-sm font-serif italic text-white mt-0.5">{selectedCharForTimeline.concept || 'Guerreiro Errante'}</p>
                    </div>
                    <div className="flex gap-4 text-xs font-mono">
                      <div className="bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
                        <span className="text-slate-500 uppercase font-sans font-bold tracking-wider text-[9px] block">Atributos</span>
                        <span className="text-white">VIG <strong className="text-[#fbbf24] font-semibold">+{selectedCharForTimeline.attributes.vig}</strong></span>
                        <span className="text-slate-600 mx-1">|</span>
                        <span className="text-white">AGI <strong className="text-[#fbbf24] font-semibold">+{selectedCharForTimeline.attributes.agi}</strong></span>
                        <span className="text-slate-600 mx-1">|</span>
                        <span className="text-white">INT <strong className="text-[#fbbf24] font-semibold">+{selectedCharForTimeline.attributes.int}</strong></span>
                      </div>
                      <div className="bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
                        <span className="text-slate-500 uppercase font-sans font-bold tracking-wider text-[9px] block">Experiência</span>
                        <span className="text-white">XP <strong className="text-green-450 font-semibold">{selectedCharForTimeline.xpAvailable}/{selectedCharForTimeline.xpTotal}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="relative border-l-2 border-slate-800 pl-6 ml-3 space-y-8 py-2">
                    {timelineLogs.length === 0 ? (
                      <div className="text-center py-8 text-slate-500 italic text-sm">
                        Nenhum registro de recompensas ou evolução encontrado. Comece a evoluir na taverna ou a receber recompensas do mestre!
                      </div>
                    ) : (
                      timelineLogs.map((log) => {
                        const isCreation = log.type === 'creation';
                        const isXp = log.type === 'xp_reward';
                        const dotColorClass = isCreation 
                          ? 'bg-green-500 ring-green-950/40' 
                          : isXp 
                            ? 'bg-[#fbbf24] ring-amber-950/40' 
                            : 'bg-blue-500 ring-blue-950/40';

                        const logDate = new Date(log.timestamp).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        });

                        return (
                          <div key={log.id} className="relative group">
                            {/* Timeline dot */}
                            <div className={`absolute -left-[31px] top-1.5 w-4 h-4 rounded-full ring-4 ${dotColorClass} transition-transform group-hover:scale-110 flex items-center justify-center`}>
                              <div className="w-1.5 h-1.5 bg-[#0f172a] rounded-full"></div>
                            </div>

                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] text-slate-500 font-mono">{logDate}</span>
                                {log.campaignName && (
                                  <span className="text-[9px] uppercase font-extrabold tracking-wider bg-slate-950 border border-slate-800 text-[#fbbf24]/90 px-1.5 py-0.5 rounded">
                                    {log.campaignName}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-slate-200 leading-relaxed font-sans">{log.description}</p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-800 p-4 bg-[#0f172a]/40 flex justify-between items-center shrink-0">
              <span className="text-[10px] text-slate-500 italic font-sans">
                A Taverna registra cada passo de sua glória.
              </span>
              <div className="flex gap-2.5 font-serif">
                <button 
                  type="button" 
                  onClick={() => setShowTimelineModal(false)}
                  className="px-4 py-2 border border-slate-700 text-slate-300 hover:bg-slate-800 rounded font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Fechar
                </button>
                {timelineLogs.length > 0 && (
                  <button 
                    type="button"
                    onClick={() => handleExportTimeline(selectedCharForTimeline, timelineLogs)}
                    className="px-4 py-2 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Exportar Jornada (HTML)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
