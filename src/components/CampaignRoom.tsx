import React, { useState, useEffect, useRef } from 'react';
import { getCurrentUser } from '../lib/authState';
import {
  subscribeCampaign,
  subscribeMessages,
  subscribeCharactersForCampaign,
  fetchAvailableCharactersForUser,
  updateCharacter,
  sendMessage,
  addEvolutionLog,
} from '../lib/db';
import { Campaign, Character, Message } from '../types';
import { getPVFromVigor, getDanoBonusFromVigor, getAlvoFromAgilidade } from '../data';
import { Shield, Sparkles, Send, Dices, Image, User, Users, ChevronRight, HelpCircle, Heart, UserPlus, Download, Video, VideoOff, Copy, Check, Link } from 'lucide-react';
import ResourcesPanel from './ResourcesPanel';
import JitsiCall from './JitsiCall';

interface CampaignRoomProps {
  campaignId: string;
  onLeave: () => void;
}

export default function CampaignRoom({ campaignId, onLeave }: CampaignRoomProps) {
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeTab, setActiveTab] = useState<'chat' | 'characters' | 'oracle-help'>('chat');
  
  // Characters & Players
  const [campaignCharacters, setCampaignCharacters] = useState<Character[]>([]);
  const [userCharacters, setUserCharacters] = useState<Character[]>([]);
  const [linkedCharacter, setLinkedCharacter] = useState<Character | null>(null);
  const [showLinkCharModal, setShowLinkCharModal] = useState(false);
  const [showJitsiCall, setShowJitsiCall] = useState(false);

  // Clipboard & Toast States
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [toastNotification, setToastNotification] = useState<{title: string, body: string, code: string, link: string} | null>(null);

  const handleCopyInviteCode = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!campaign?.inviteCode) return;
    const code = campaign.inviteCode;
    const directLink = `${window.location.origin}?join=${code}`;

    navigator.clipboard.writeText(code).then(() => {
      setCopiedCode(true);
      setToastNotification({
        title: 'Código da Sala Copiado! 🗝️',
        body: 'O código de convite foi copiado com sucesso para a área de transferência.',
        code,
        link: directLink
      });
      setTimeout(() => setCopiedCode(false), 2000);
    }).catch(err => {
      console.error('Failed to copy code: ', err);
    });
  };

  const handleCopyDirectLink = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!campaign?.inviteCode) return;
    const code = campaign.inviteCode;
    const directLink = `${window.location.origin}?join=${code}`;

    navigator.clipboard.writeText(directLink).then(() => {
      setCopiedLink(true);
      setToastNotification({
        title: 'Link Direto Copiado! 🔗',
        body: 'O link de acesso direto para entrar nesta campanha foi copiado com sucesso.',
        code,
        link: directLink
      });
      setTimeout(() => setCopiedLink(false), 2000);
    }).catch(err => {
      console.error('Failed to copy link: ', err);
    });
  };

  // Form Inputs
  const [inputText, setInputText] = useState('');
  const [rollMode, setRollMode] = useState<'normal' | 'advantage' | 'disadvantage'>('normal');
  const [chatLevel, setChatLevel] = useState<'global' | 'private' | 'solo'>('global');
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [oracleLoading, setOracleLoading] = useState(false);
  const [error, setError] = useState('');
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const user = getCurrentUser();

  const isMaster = campaign?.masterId === user?.uid;
  const [rightPanelTab, setRightPanelTab] = useState<'sheet' | 'resources'>('sheet');
  const [mobileTab, setMobileTab] = useState<'chat' | 'players' | 'sheet'>('chat');

  // Set default tab on campaign load
  useEffect(() => {
    if (campaign) {
      setRightPanelTab(campaign.masterId === user?.uid ? 'resources' : 'sheet');
    }
  }, [campaign]);

  const handleExportCharacter = (char: Character) => {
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

    <div class="section-title font-serif">Anotações Secretas</div>
    <div class="notes-box">
      ${char.notes ? char.notes.replace(/\n/g, '<br>') : 'Nenhuma anotação registrada pelo jogador.'}
    </div>
  </div>
</body>
</html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ficha_${char.name.toLowerCase().replace(/\s+/g, '_')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Filter messages based on chat level and visibility rules
  const visibleMessages = messages.filter((msg) => {
    if (!msg.visibility || msg.visibility === 'global') {
      return true;
    }
    if (msg.visibility === 'private') {
      return msg.userId === user?.uid || msg.recipientUids?.includes(user?.uid || '');
    }
    if (msg.visibility === 'solo') {
      return msg.userId === user?.uid || msg.recipientUids?.includes(user?.uid || '');
    }
    return true;
  });

  // 1. Fetch Campaign Details (real-time)
  useEffect(() => {
    const unsubscribe = subscribeCampaign(campaignId, (camp) => {
      if (camp) setCampaign(camp as Campaign);
    });
    return () => unsubscribe();
  }, [campaignId]);

  // 2. Fetch Chat Messages (Real-time)
  useEffect(() => {
    const unsubscribe = subscribeMessages(campaignId, (msgs) => {
      setMessages(msgs as Message[]);
      setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    });
    return () => unsubscribe();
  }, [campaignId]);

  // 3. Fetch Linked Characters in this campaign (real-time)
  useEffect(() => {
    const unsubscribe = subscribeCharactersForCampaign(campaignId, (chars) => {
      setCampaignCharacters(chars as Character[]);

      // Find if current user has a linked character
      if (user) {
        const myLinked = chars.find((c: Character) => c.userId === user.uid);
        setLinkedCharacter(myLinked || null);
      }
    });
    return () => unsubscribe();
  }, [campaignId, user]);

  // 4. Fetch User's unlinked characters (for linking option)
  useEffect(() => {
    if (!user) return;
    fetchAvailableCharactersForUser(user.uid)
      .then(setUserCharacters)
      .catch(err => console.error("Erro ao verificar status da campanha do personagem:", err));
  }, [user, campaignCharacters]);

  // Link Character to campaign
  const handleLinkCharacter = async (charId: string) => {
    try {
      await updateCharacter(charId, { campaignId });
      setShowLinkCharModal(false);
    } catch (err) {
      console.error(err);
      alert('Erro ao vincular personagem.');
    }
  };

  // Unlink character
  const handleUnlinkCharacter = async (charId: string) => {
    if (!confirm('Deseja realmente desvincular seu personagem desta campanha?')) return;
    try {
      await updateCharacter(charId, { campaignId: null });
      setLinkedCharacter(null);
    } catch (err) {
      console.error(err);
      alert('Erro ao desvincular.');
    }
  };

  // Modify Character Health Point (PV) on the fly
  const handleModifyPV = async (char: Character, delta: number) => {
    // PV limits
    const basePV = getPVFromVigor(char.attributes.vig);
    const pvMax = basePV + char.pvComprado;
    const currentPV = (char as any).currentPV !== undefined && (char as any).currentPV !== null
      ? (char as any).currentPV
      : pvMax;
    const newPV = Math.max(0, Math.min(pvMax, currentPV + delta));

    try {
      await updateCharacter(char.id, { currentPV: newPV });
    } catch (err) {
      console.error(err);
    }
  };

  // Real-time Chat Commands Parser: Dice roll & Oracle AI
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user || !inputText.trim()) return;

    const content = inputText.trim();
    setInputText('');

    if (chatLevel === 'solo') {
      // In Solo mode, if it's a dice roll command, roll it privately
      if (content.startsWith('/r ')) {
        const formula = content.substring(3).trim();
        executeDiceRoll(formula, rollMode);
      } else {
        // Otherwise, any standard message acts as a direct query to the Oracle
        const prompt = content.startsWith('/oraculo ') ? content.substring(9).trim() : content;
        executeOracle(prompt, 'solo');
      }
    } else {
      // Normal/Private channels
      if (content.startsWith('/r ')) {
        // Dice Roll command: /r 2d6+5 or /r 1d20-2
        const formula = content.substring(3).trim();
        executeDiceRoll(formula, rollMode);
      } else if (content.startsWith('/oraculo ')) {
        // Oracle AI command: /oraculo Como funciona o combate?
        const prompt = content.substring(9).trim();
        executeOracle(prompt, chatLevel, selectedRecipients);
      } else {
        // Standard Text message
        try {
          const msgObj: any = {
            campaignId,
            userId: user.uid,
            userName: user.displayName || user.email?.split('@')[0] || 'Aventureiro',
            userPhoto: user.photoURL || '',
            type: 'text',
            content,
          };
          if (chatLevel !== 'global') {
            msgObj.visibility = chatLevel;
            msgObj.recipientUids = [user.uid, ...selectedRecipients];
          }
          await sendMessage(msgObj);
        } catch (err) {
          console.error(err);
        }
      }
    }
  };

  // Dice roll command executor
  const executeDiceRoll = async (
    formula: string, 
    rollType: 'normal' | 'advantage' | 'disadvantage' = 'normal', 
    label?: string
  ) => {
    if (!user) return;

    let numDice = 2;
    let numFaces = 6;
    let modifier = 0;
    let sign = '+';

    // Standard regex match: /r XdY + Z
    const diceRegex = /^(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$/i;
    const match = formula.replace(/\s+/g, '').match(diceRegex);

    if (match) {
      numDice = parseInt(match[1]);
      numFaces = parseInt(match[2]);
      if (match[3]) {
        sign = match[3];
        modifier = parseInt(match[4]);
      }
    } else {
      // Fallback simple validation if doesn't match clean regex
      formula = '2d6'; // default
    }

    let rolls: number[] = [];
    let total = 0;
    let isCriticalSuccess = false;
    let isCriticalFailure = false;

    if (rollType === 'advantage' && numDice === 2 && numFaces === 6) {
      // Advantage: Roll 3d6, keep 2 best
      const r1 = Math.floor(Math.random() * 6) + 1;
      const r2 = Math.floor(Math.random() * 6) + 1;
      const r3 = Math.floor(Math.random() * 6) + 1;
      rolls = [r1, r2, r3];
      const sorted = [...rolls].sort((a, b) => a - b);
      total = sorted[1] + sorted[2]; // Two best
      isCriticalSuccess = sorted[1] === 6 && sorted[2] === 6;
      isCriticalFailure = sorted[1] === 1 && sorted[2] === 1; // all three must be 1
    } else if (rollType === 'disadvantage' && numDice === 2 && numFaces === 6) {
      // Disadvantage: Roll only 1d6
      const r1 = Math.floor(Math.random() * 6) + 1;
      rolls = [r1];
      total = r1;
      isCriticalFailure = r1 === 1; // 1 is instant critical failure
      isCriticalSuccess = false;
    } else {
      // Standard roll
      for (let i = 0; i < numDice; i++) {
        const roll = Math.floor(Math.random() * numFaces) + 1;
        rolls.push(roll);
        total += roll;
      }
      isCriticalSuccess = numDice === 2 && rolls[0] === 6 && rolls[1] === 6;
      isCriticalFailure = numDice === 2 && rolls[0] === 1 && rolls[1] === 1;
    }

    const finalModifier = sign === '-' ? -modifier : modifier;
    const finalTotal = total + finalModifier;

    let content = '';
    const displayName = user.displayName || user.email?.split('@')[0] || 'Jogador';
    const rollDesc = label ? `**[${label}]**` : `rola **${formula}**`;
    const advantageText = rollType === 'advantage' ? ' (em VANTAGEM 3d6)' : rollType === 'disadvantage' ? ' (em DESVANTAGEM 1d6)' : '';

    if (isCriticalSuccess) {
      content = `${displayName} ${rollDesc}${advantageText}: **SUCESSO CRÍTICO** ⚅⚅ (Dados: [${rolls.join(', ')}] -> Total: ${finalTotal})`;
    } else if (isCriticalFailure) {
      content = `${displayName} ${rollDesc}${advantageText}: **FALHA CRÍTICA** ⚀⚀ (Dados: [${rolls.join(', ')}] -> Total: ${finalTotal})`;
    } else {
      content = `${displayName} ${rollDesc}${advantageText}: Rolou [${rolls.join(', ')}] ${sign} ${modifier} = **${finalTotal}**`;
    }

    try {
      const msgObj: any = {
        campaignId,
        userId: user.uid,
        userName: displayName,
        userPhoto: user.photoURL || '',
        type: 'dice',
        content,
        diceData: {
          formula,
          rolls,
          total: finalTotal,
          modifier: finalModifier
        },
      };
      if (chatLevel !== 'global') {
        msgObj.visibility = chatLevel;
        msgObj.recipientUids = [user.uid, ...selectedRecipients];
      }
      await sendMessage(msgObj);
    } catch (err) {
      console.error(err);
    }
  };

  // Oracle AI rules analyzer (Proxied server-side via our API)
  const executeOracle = async (
    prompt: string, 
    visibility: 'global' | 'private' | 'solo' = 'global', 
    recipients: string[] = []
  ) => {
    if (!user) return;

    setOracleLoading(true);

    // Insert user prompt into chat first so users know the Oracle is answering
    try {
      const userMsgObj: any = {
        campaignId,
        userId: user.uid,
        userName: user.displayName || 'Jogador',
        userPhoto: user.photoURL || '',
        type: 'text',
        content: visibility === 'solo' ? prompt : `/oraculo ${prompt}`,
      };
      if (visibility !== 'global') {
        userMsgObj.visibility = visibility;
        userMsgObj.recipientUids = [user.uid, ...recipients];
      }
      await sendMessage(userMsgObj);
    } catch (err) {
      console.error(err);
    }

    try {
      // Query the last 5 messages of the active channel to send as context for the AI
      const filteredHistory = visibleMessages
        .filter(m => {
          if (visibility === 'solo') return m.visibility === 'solo';
          if (visibility === 'private') return m.visibility === 'private';
          return !m.visibility || m.visibility === 'global';
        })
        .slice(-5)
        .map(m => ({
          sender: m.userName,
          type: m.type,
          content: m.content
        }));

      const res = await fetch('/api/oracle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          campaignId,
          history: filteredHistory
        })
      });

      if (!res.ok) {
        throw new Error('Erro na resposta do servidor do Oráculo.');
      }

      const data = await res.json();
      
      // Save Oracle's response in chat
      const replyMsgObj: any = {
        campaignId,
        userId: 'oracle',
        userName: 'ORÁCULO (IA)',
        userPhoto: 'https://api.dicebear.com/7.x/bottts/svg?seed=oracle',
        type: 'oracle',
        content: data.reply,
      };
      if (visibility !== 'global') {
        replyMsgObj.visibility = visibility;
        replyMsgObj.recipientUids = [user.uid, ...recipients];
      }
      await sendMessage(replyMsgObj);

    } catch (err: any) {
      console.error(err);
      // Save error message as Oracle response
      const errMsgObj: any = {
        campaignId,
        userId: 'oracle',
        userName: 'ORÁCULO (IA)',
        type: 'text',
        content: 'Desculpe, viajante. Minhas forças espirituais falharam no momento: ' + err.message,
      };
      if (visibility !== 'global') {
        errMsgObj.visibility = visibility;
        errMsgObj.recipientUids = [user.uid, ...recipients];
      }
      await sendMessage(errMsgObj);
    } finally {
      setOracleLoading(false);
    }
  };

  // Quick dice buttons
  const rollQuickDice = (mod: number = 0) => {
    const modStr = mod > 0 ? `+${mod}` : mod < 0 ? `${mod}` : '';
    executeDiceRoll(`2d6${modStr}`, rollMode);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#0b1120] font-serif overflow-hidden">
      
      {/* Responsive Tabs for Mobile View */}
      <div className="md:hidden flex bg-[#0f172a] border-b border-slate-800/80 shrink-0 select-none font-sans text-xs">
        <button 
          type="button"
          onClick={() => setMobileTab('chat')}
          className={`flex-1 py-3 text-center font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${mobileTab === 'chat' ? 'text-[#fbbf24] border-[#fbbf24] bg-slate-900/40' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
        >
          💬 Chat
        </button>
        <button 
          type="button"
          onClick={() => setMobileTab('players')}
          className={`flex-1 py-3 text-center font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${mobileTab === 'players' ? 'text-[#fbbf24] border-[#fbbf24] bg-slate-900/40' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
        >
          👥 Mesa ({campaignCharacters.length})
        </button>
        <button 
          type="button"
          onClick={() => setMobileTab('sheet')}
          className={`flex-1 py-3 text-center font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${mobileTab === 'sheet' ? 'text-[#fbbf24] border-[#fbbf24] bg-slate-900/40' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
        >
          👤 Ficha
        </button>
      </div>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        
        {/* 1. LEFT SIDEBAR: Campaign members & link sheet */}
        <aside className={`w-full md:w-64 bg-[#0f172a] border-b md:border-b-0 md:border-r border-slate-800 flex flex-col shrink-0 ${mobileTab === 'players' ? 'flex flex-1 h-full' : 'hidden md:flex'}`}>
        
        {/* Campaign Info */}
        <div className="p-4 bg-slate-900 border-b border-slate-800">
          <div className="flex justify-between items-start">
            <h3 className="text-[#fbbf24] font-bold text-sm tracking-wide uppercase truncate max-w-[150px]">
              {campaign?.name || 'Sessão RPG'}
            </h3>
            <button 
              onClick={onLeave}
              className="text-[10px] text-slate-400 hover:text-red-400 transition-colors uppercase font-bold"
            >
              Voltar
            </button>
          </div>
          <div className="mt-2 space-y-1.5">
            <button
              onClick={() => handleCopyInviteCode()}
              className="w-full text-left flex items-center justify-between gap-1.5 p-1.5 bg-slate-950/80 hover:bg-slate-950 hover:border-[#fbbf24]/50 border border-slate-800 rounded transition-all group cursor-pointer"
              title="Clique para copiar o código da sala"
            >
              <div className="min-w-0 flex-1">
                <span className="text-[9px] text-slate-500 block uppercase font-extrabold tracking-wider font-sans">Código de Convite</span>
                <span className="font-mono text-xs text-[#fbbf24] font-bold block truncate">{campaign?.inviteCode}</span>
              </div>
              <div className="shrink-0 p-1 bg-slate-900 border border-slate-800 rounded group-hover:border-[#fbbf24]/30 group-hover:bg-[#fbbf24]/10 transition-all">
                {copiedCode ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3 text-slate-400 group-hover:text-[#fbbf24]" />}
              </div>
            </button>

            <button
              onClick={() => handleCopyDirectLink()}
              className="w-full flex items-center justify-center gap-1.5 py-1 px-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700/80 rounded text-[9px] text-slate-400 hover:text-[#fbbf24] font-bold uppercase tracking-wider transition-all cursor-pointer"
              title="Copiar link de acesso direto"
            >
              {copiedLink ? <Check className="w-3 h-3 text-green-400" /> : <Link className="w-3 h-3" />}
              <span>{copiedLink ? 'Link Copiado!' : 'Copiar Link Direto'}</span>
            </button>
          </div>

          {/* Video Call Trigger Button */}
          <div className="mt-3 pt-3 border-t border-slate-800/50">
            {showJitsiCall ? (
              <button
                type="button"
                onClick={() => setShowJitsiCall(false)}
                className="w-full py-2 px-3 bg-red-950/40 hover:bg-red-900 text-red-400 border border-red-900/30 rounded text-[10px] font-extrabold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-inner"
              >
                <VideoOff className="w-3.5 h-3.5" />
                Sair da Chamada
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowJitsiCall(true)}
                className="w-full py-2 px-3 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded text-[10px] font-extrabold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:shadow-[#fbbf24]/10"
              >
                <Video className="w-3.5 h-3.5" />
                Chamada de Vídeo/Áudio
              </button>
            )}
          </div>
        </div>

        {/* Linked Characters list */}
        <div className="p-4 flex-1 max-h-[350px] md:max-h-[calc(100vh-220px)] overflow-y-auto space-y-4 border-t border-slate-800/40">
          <div className="flex justify-between items-center">
            <h4 className="text-[10px] uppercase tracking-widest text-[#fbbf24]/70 font-bold flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              Exploradores ({campaignCharacters.length})
            </h4>
          </div>

          <div className="space-y-3 font-sans">
            {campaignCharacters.map((char) => {
              const basePV = getPVFromVigor(char.attributes.vig);
              const maxPV = basePV + char.pvComprado;
              const currentPV = (char as any).currentPV !== undefined ? (char as any).currentPV : maxPV;

              return (
                <div 
                  key={char.id}
                  className="bg-slate-900/60 p-3 rounded-lg border border-slate-850 space-y-2 border-l-2 border-l-[#fbbf24]"
                >
                  <div className="flex gap-2 items-center min-w-0">
                    <div className="w-8 h-8 rounded bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                      {char.avatarUrl ? (
                        <img src={char.avatarUrl} alt={char.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <User className="w-4 h-4 text-slate-600" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-100 truncate">{char.name}</p>
                      <p className="text-[9px] text-slate-500 italic truncate max-w-[140px]">{char.concept}</p>
                    </div>
                  </div>

                  {/* Health point manager */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[9px] text-slate-400">
                      <span>Pontos de Vida</span>
                      <span className="font-bold text-red-400">{currentPV} / {maxPV} PV</span>
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-red-500 h-full transition-all"
                        style={{ width: `${(currentPV / maxPV) * 100}%` }}
                      ></div>
                    </div>

                    {/* Heal/damage controls with custom input for owners & campaign master */}
                    {(char.userId === user?.uid || campaign?.masterId === user?.uid) && (
                      <div className="flex items-center gap-1.5 pt-1.5 justify-between border-t border-slate-800/40">
                        <input 
                          type="number" 
                          placeholder="Qtd" 
                          min="1"
                          id={`pv-amount-${char.id}`}
                          className="w-10 bg-slate-950 border border-slate-800 text-[9px] font-bold text-center text-white rounded py-0.5 px-1 focus:outline-none focus:border-[#fbbf24]/50 font-sans"
                          defaultValue="1"
                        />
                        <div className="flex gap-1 font-sans">
                          <button 
                            type="button"
                            onClick={() => {
                              const input = document.getElementById(`pv-amount-${char.id}`) as HTMLInputElement;
                              const amount = parseInt(input?.value || '1');
                              handleModifyPV(char, -amount);
                            }}
                            className="px-2 py-0.5 bg-red-950/40 hover:bg-red-900 text-[8px] text-red-400 border border-red-900/30 rounded font-bold cursor-pointer transition-colors uppercase tracking-tight"
                            title="Descontar Dano"
                          >
                            Dano
                          </button>
                          <button 
                            type="button"
                            onClick={() => {
                              const input = document.getElementById(`pv-amount-${char.id}`) as HTMLInputElement;
                              const amount = parseInt(input?.value || '1');
                              handleModifyPV(char, amount);
                            }}
                            className="px-2 py-0.5 bg-green-950/40 hover:bg-green-900 text-[8px] text-green-400 border border-green-900/30 rounded font-bold cursor-pointer transition-colors uppercase tracking-tight"
                            title="Aplicar Cura"
                          >
                            Cura
                          </button>
                        </div>
                      </div>
                    )}

                    {/* XP reward controls for campaign master */}
                    {campaign?.masterId === user?.uid && (
                      <div className="flex items-center gap-1.5 pt-1.5 justify-between border-t border-slate-800/40">
                        <input 
                          type="number" 
                          placeholder="XP" 
                          min="1"
                          id={`xp-amount-${char.id}`}
                          className="w-10 bg-slate-950 border border-slate-800 text-[9px] font-bold text-center text-white rounded py-0.5 px-1 focus:outline-none focus:border-[#fbbf24]/50 font-sans"
                          defaultValue="10"
                        />
                        <button 
                          type="button"
                          onClick={async () => {
                            const input = document.getElementById(`xp-amount-${char.id}`) as HTMLInputElement;
                            const amount = parseInt(input?.value || '10');
                            if (isNaN(amount) || amount <= 0) return;

                            if (!window.confirm(`Deseja realmente conceder +${amount} XP para o personagem ${char.name}?`)) {
                              return;
                            }

                            try {
                              const currentXpTotal = char.xpTotal || 0;
                              const currentXpAvailable = char.xpAvailable || 0;
                              await updateCharacter(char.id, {
                                xpTotal: currentXpTotal + amount,
                                xpAvailable: currentXpAvailable + amount
                              });

                              // Log to evolution timeline
                              await addEvolutionLog({
                                characterId: char.id,
                                characterName: char.name,
                                campaignId,
                                campaignName: campaign?.name || 'Campanha',
                                type: 'xp_reward',
                                description: `Recebeu +${amount} XP do Mestre.`,
                              });

                              // Send a system message to the chat
                              await sendMessage({
                                campaignId,
                                userId: 'system',
                                userName: 'SISTEMA',
                                userPhoto: 'https://api.dicebear.com/7.x/bottts/svg?seed=system',
                                type: 'text',
                                content: `⚔️ O Mestre concedeu **+${amount} XP** para o personagem **${char.name}**!`,
                              });
                              alert(`Concedido +${amount} XP para ${char.name}!`);
                              if (input) input.value = "10";
                            } catch (err) {
                              console.error(err);
                              alert('Erro ao conceder XP.');
                            }
                          }}
                          className="px-2.5 py-0.5 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] text-[8px] rounded font-bold uppercase tracking-tight cursor-pointer transition-colors font-sans"
                        >
                          Conceder XP
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {campaignCharacters.length === 0 && (
              <p className="text-[10px] text-slate-600 italic text-center p-4">
                Nenhum personagem vinculado a esta sessão.
              </p>
            )}
          </div>
        </div>

        {/* Link sheet action bottom */}
        <div className="p-4 bg-slate-900 border-t border-slate-800">
          {linkedCharacter ? (
            <div className="flex flex-col gap-2 text-center">
              <p className="text-[10px] text-slate-400 font-sans">
                Vinculado com: <span className="font-bold text-[#fbbf24]">{linkedCharacter.name}</span>
              </p>
              <button 
                onClick={() => handleUnlinkCharacter(linkedCharacter.id)}
                className="w-full py-1.5 bg-slate-800 hover:bg-red-950/40 text-red-400 border border-red-900/30 rounded text-[9px] uppercase font-bold tracking-wider transition-all cursor-pointer"
              >
                Desvincular
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setShowLinkCharModal(true)}
              className="w-full py-2 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded text-[10px] uppercase font-extrabold tracking-widest transition-all cursor-pointer flex items-center justify-center gap-1"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Vincular Personagem
            </button>
          )}
        </div>

      </aside>

      {/* 2. CENTER: Chat & Dice Log Area */}
      <section className={`flex-1 flex flex-col bg-[#0b1120] border-r border-slate-800 overflow-hidden ${mobileTab === 'chat' ? 'flex h-full' : 'hidden md:flex'}`}>
        
        {showJitsiCall && (
          <div className="p-4 bg-[#0f172a]/80 border-b border-slate-800/80 shrink-0">
            <JitsiCall 
              campaignId={campaignId}
              campaignName={campaign?.name || 'Campanha'}
              userDisplayName={user?.displayName || 'Explorador da Taverna'}
              onClose={() => setShowJitsiCall(false)}
            />
          </div>
        )}

        {/* Messages scroller container */}
        <div className="flex-1 p-6 space-y-5 overflow-y-auto relative">
          
          {/* Ambient Background Image (controlled by Master) */}
          {campaign?.ambientBgUrl && (
            <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden flex items-center justify-center bg-black/45">
              <img 
                src={campaign.ambientBgUrl} 
                alt="Ambient Chat Background" 
                className="w-full h-full object-cover opacity-15 mix-blend-lighten blur-[1px] select-none animate-fade-in"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120] via-transparent to-[#0b1120] opacity-85" />
            </div>
          )}
          
          <div className="relative z-10 space-y-5">
            {visibleMessages.map((msg) => {
              const isOracle = msg.type === 'oracle';
              const isDice = msg.type === 'dice';
              const isMine = msg.userId === user?.uid;

              return (
                <div 
                  key={msg.id} 
                  className={`flex flex-col gap-1 max-w-[85%] ${
                    isMine ? 'ml-auto items-end' : 'mr-auto items-start'
                  }`}
                >
                  {/* Meta details */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-bold ${
                      isOracle ? 'text-purple-400' : isMine ? 'text-slate-200' : 'text-[#fbbf24]'
                    }`}>
                      {msg.userName}
                    </span>
                    {msg.visibility === 'private' && (
                      <span className="text-[8px] bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 px-1.5 py-0.5 rounded font-extrabold uppercase tracking-tight">
                        Privado
                      </span>
                    )}
                    {msg.visibility === 'solo' && (
                      <span className="text-[8px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-1.5 py-0.5 rounded font-extrabold uppercase tracking-tight">
                        Solo / IA
                      </span>
                    )}
                    <span className="text-[9px] text-slate-600">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {/* Content Bubble container */}
                  <div className={`p-3.5 rounded-xl border text-sm leading-relaxed ${
                    isOracle 
                      ? 'bg-purple-900/10 border-purple-500/20 text-purple-200 italic'
                      : isDice
                        ? 'bg-slate-900/90 border-[#fbbf24]/20 text-[#fbbf24] shadow-inner font-mono'
                        : isMine
                          ? 'bg-slate-800 border-slate-700 text-slate-100'
                          : 'bg-[#1e293b] border-slate-800 text-slate-200'
                  }`}>
                    <p>{msg.content}</p>
                  </div>
                </div>
              );
            })}

            {oracleLoading && (
              <div className="flex items-center gap-2 text-xs text-purple-400 italic animate-pulse">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span>O Oráculo está decifrando o manual de Épico RPG...</span>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>
        </div>

        {/* Quick Roller Dashboard Panel */}
        <div className="px-4 py-2 bg-slate-900 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 font-sans">
          
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
            <span className="text-[9px] text-slate-500 uppercase font-extrabold tracking-wider flex items-center gap-1 shrink-0">
              <Dices className="w-3.5 h-3.5 text-[#fbbf24]" />
              Atalhos (2d6):
            </span>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((mod) => (
              <button
                key={mod}
                onClick={() => rollQuickDice(mod)}
                className="px-2.5 py-1 bg-[#1e293b] hover:bg-[#fbbf24] hover:text-[#0f172a] text-slate-300 font-bold text-[10px] rounded border border-slate-700 transition-all shrink-0 cursor-pointer animate-fade-in"
              >
                2d6{mod > 0 ? `+${mod}` : ''}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 shrink-0 bg-slate-950 p-1 rounded-lg border border-slate-800/60">
            <span className="text-[9px] text-slate-500 uppercase font-extrabold tracking-wider mr-1.5 ml-1 font-sans">Modo:</span>
            <button 
              type="button"
              onClick={() => setRollMode('normal')}
              className={`px-2 py-0.5 rounded text-[9px] font-extrabold border transition-all cursor-pointer ${rollMode === 'normal' ? 'bg-[#fbbf24] text-[#0f172a] border-[#fbbf24]' : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200'}`}
            >
              Normal
            </button>
            <button 
              type="button"
              onClick={() => setRollMode('advantage')}
              className={`px-2 py-0.5 rounded text-[9px] font-extrabold border transition-all cursor-pointer ${rollMode === 'advantage' ? 'bg-green-600 text-white border-green-500 shadow-md shadow-green-900/20' : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200'}`}
              title="Vantagem: Rola 3d6 e descarta o menor resultado"
            >
              Vantagem (3d6)
            </button>
            <button 
              type="button"
              onClick={() => setRollMode('disadvantage')}
              className={`px-2 py-0.5 rounded text-[9px] font-extrabold border transition-all cursor-pointer ${rollMode === 'disadvantage' ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-900/20' : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200'}`}
              title="Desvantagem: Rola apenas 1d6"
            >
              Desvantagem (1d6)
            </button>
          </div>
          
        </div>

        {/* Input Message box area */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 shrink-0 space-y-3">
          
          {/* Chat Level / Channel Selector */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 font-sans">
            <span className="text-[10px] text-slate-500 uppercase font-extrabold tracking-wider">Canal de Chat:</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setChatLevel('global')}
                className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                  chatLevel === 'global' 
                    ? 'bg-slate-800 text-[#fbbf24] border-[#fbbf24]/30' 
                    : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200'
                }`}
                title="Sua mensagem será visível para todos os jogadores na sala."
              >
                🌐 Global (Sala)
              </button>
              <button
                type="button"
                onClick={() => setChatLevel('private')}
                className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                  chatLevel === 'private' 
                    ? 'bg-yellow-950/20 text-yellow-500 border-yellow-500/30' 
                    : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200'
                }`}
                title="Sua mensagem será visível apenas para os jogadores selecionados (Até 4 pessoas)."
              >
                🔒 Privado (Até 4)
              </button>
              <button
                type="button"
                onClick={() => setChatLevel('solo')}
                className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                  chatLevel === 'solo' 
                    ? 'bg-purple-950/20 text-purple-400 border-purple-400/30' 
                    : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200'
                }`}
                title="Fale diretamente com a I.A. de forma 100% solo."
              >
                👤 Solo (Mestre / I.A.)
              </button>
            </div>
          </div>

          {/* Conditional Recipient selection for Private mode */}
          {chatLevel === 'private' && (
            <div className="bg-[#0f172a] p-2.5 rounded-lg border border-slate-800 flex flex-col gap-1.5 animate-fade-in font-sans">
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                Destinatários (Selecione até 3 outros jogadores):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {campaignCharacters.filter(c => c.userId !== user?.uid).map((char) => {
                  const isSelected = selectedRecipients.includes(char.userId);
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          setSelectedRecipients(selectedRecipients.filter(id => id !== char.userId));
                        } else {
                          if (selectedRecipients.length >= 3) {
                            alert('Você pode selecionar no máximo 3 outros jogadores para o chat privado.');
                            return;
                          }
                          setSelectedRecipients([...selectedRecipients, char.userId]);
                        }
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-semibold transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-[#fbbf24] text-[#0f172a] border-[#fbbf24]' 
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-3.5 h-3.5 rounded-full bg-slate-950 overflow-hidden shrink-0">
                        {char.avatarUrl ? (
                          <img src={char.avatarUrl} alt={char.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <User className="w-2.5 h-2.5 text-slate-500" />
                        )}
                      </div>
                      <span>{char.name}</span>
                    </button>
                  );
                })}
                {campaignCharacters.filter(c => c.userId !== user?.uid).length === 0 && (
                  <p className="text-[9px] text-slate-500 italic">Não há outros jogadores nesta sala no momento.</p>
                )}
              </div>
            </div>
          )}

          {/* Conditional banner for Solo mode */}
          {chatLevel === 'solo' && (
            <div className="bg-purple-950/20 p-2.5 rounded-lg border border-purple-500/20 text-[10px] text-purple-300 italic flex items-center gap-1.5 font-sans animate-fade-in">
              <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
              <span>Qualquer mensagem ou teste neste modo será respondido pelo Oráculo (IA) em ambiente isolado e privado.</span>
            </div>
          )}

          <form onSubmit={handleSendMessage} className="relative font-sans">
            <input 
              type="text" 
              placeholder={
                chatLevel === 'solo'
                  ? "Converse de forma 100% privada com a I.A. (Oráculo)..."
                  : chatLevel === 'private'
                    ? "Mensagem privada para os jogadores selecionados..."
                    : "Fale algo com a sala, ou use /r para dados ou /oraculo para I.A...."
              }
              className="w-full bg-[#0f172a] border border-slate-700 rounded-lg py-3.5 pl-4 pr-32 text-xs md:text-sm text-white focus:outline-none focus:border-[#fbbf24]/50 transition-colors"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <div className="absolute right-2 top-2 flex gap-1.5">
              <button 
                type="button"
                onClick={() => setInputText('/oraculo ')}
                className="px-3 py-1.5 bg-purple-900/40 hover:bg-purple-800 text-purple-300 border border-purple-800/30 rounded text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Oráculo
              </button>
              <button 
                type="submit"
                className="px-3.5 py-1.5 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded text-[10px] font-extrabold uppercase tracking-widest transition-colors cursor-pointer"
              >
                Enviar
              </button>
            </div>
          </form>
        </div>

      </section>

      {/* 3. RIGHT PANEL: Tab selector & Quick stats sheet or Resources panel */}
      <aside className={`w-full md:w-80 bg-[#1e293b] border-t md:border-t-0 md:border-l border-[#fbbf24]/20 p-5 flex flex-col shrink-0 overflow-y-auto ${mobileTab === 'sheet' ? 'flex flex-1 h-full' : 'hidden md:flex'}`}>
        
        {/* Tab switcher header */}
        <div className="flex border-b border-slate-800 mb-4 shrink-0 font-sans text-[10px]">
          <button 
            type="button"
            onClick={() => setRightPanelTab('sheet')}
            className={`flex-1 pb-2 font-bold uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer ${rightPanelTab === 'sheet' ? 'text-[#fbbf24] border-[#fbbf24]' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
          >
            👤 Ficha
          </button>
          <button 
            type="button"
            onClick={() => setRightPanelTab('resources')}
            className={`flex-1 pb-2 font-bold uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer ${rightPanelTab === 'resources' ? 'text-[#fbbf24] border-[#fbbf24]' : 'text-slate-500 border-transparent hover:text-slate-300'}`}
          >
            📚 Recursos
          </button>
        </div>

        {rightPanelTab === 'resources' ? (
          <div className="flex-1 min-h-0">
            <ResourcesPanel campaignId={campaignId} isMaster={campaign?.masterId === user?.uid} />
          </div>
        ) : linkedCharacter ? (
          <div className="space-y-6">
            <div className="flex gap-3 items-center border-b border-slate-800 pb-4">
              {/* Avatar Photo */}
              <div className="w-12 h-12 rounded-xl bg-slate-950 border-2 border-[#fbbf24]/40 flex items-center justify-center overflow-hidden shrink-0">
                {linkedCharacter.avatarUrl ? (
                  <img src={linkedCharacter.avatarUrl} alt={linkedCharacter.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <User className="w-6 h-6 text-slate-500" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between items-start">
                  <h3 className="text-base font-serif font-bold text-white truncate mr-1">{linkedCharacter.name}</h3>
                  <span className="text-[8px] bg-[#fbbf24]/20 text-[#fbbf24] border border-[#fbbf24]/30 px-1.5 py-0.5 rounded font-bold tracking-tight shrink-0">
                    XP: {linkedCharacter.xpAvailable}
                  </span>
                </div>
                
                <div className="flex justify-between items-center mt-1.5">
                  <p className="text-[10px] italic text-slate-400 truncate max-w-[120px]">{linkedCharacter.concept}</p>
                  <button
                    type="button"
                    onClick={() => handleExportCharacter(linkedCharacter)}
                    className="text-[8px] bg-slate-950 hover:bg-[#fbbf24] hover:text-[#0f172a] text-[#fbbf24] border border-[#fbbf24]/40 px-2 py-0.5 rounded font-bold tracking-wider uppercase transition-all cursor-pointer flex items-center gap-1 shrink-0"
                    title="Exportar Ficha para HTML / Imprimir"
                  >
                    <Download className="w-2.5 h-2.5" /> Exportar
                  </button>
                </div>
              </div>
            </div>

            {/* Attrs grid (Click to roll) */}
            <div>
              <p className="text-[9px] font-bold text-[#fbbf24]/70 uppercase tracking-widest mb-2 font-sans flex justify-between items-center">
                <span>Atributos</span>
                <span className="text-[8px] text-slate-500 uppercase tracking-normal">
                  Modo atual: <strong className={rollMode === 'advantage' ? 'text-green-400' : rollMode === 'disadvantage' ? 'text-red-400' : 'text-slate-400'}>
                    {rollMode === 'advantage' ? 'Vantagem' : rollMode === 'disadvantage' ? 'Desvantagem' : 'Normal'}
                  </strong>
                </span>
              </p>
              <div className="grid grid-cols-3 gap-2.5 font-sans">
                <div 
                  onClick={() => executeDiceRoll(`2d6+${linkedCharacter.attributes.vig}`, rollMode, `Teste de Vigor (+${linkedCharacter.attributes.vig})`)}
                  className="bg-[#0f172a] hover:bg-[#fbbf24]/10 hover:border-[#fbbf24]/50 cursor-pointer p-2.5 rounded border border-slate-800 text-center transition-all group"
                  title={`Clique para rolar teste de Vigor (${rollMode === 'advantage' ? '3d6, manter 2 melhores' : rollMode === 'disadvantage' ? '1d6' : '2d6'} + VIG)`}
                >
                  <p className="text-[9px] text-slate-500 group-hover:text-[#fbbf24] uppercase font-bold tracking-wider">Vig</p>
                  <p className="text-lg font-extrabold text-[#fbbf24] mt-0.5">{linkedCharacter.attributes.vig}</p>
                  <span className={`text-[7px] block mt-0.5 font-bold uppercase ${rollMode === 'advantage' ? 'text-green-400' : rollMode === 'disadvantage' ? 'text-red-400' : 'text-slate-500 group-hover:text-slate-400'}`}>
                    {rollMode === 'advantage' ? 'Vantagem' : rollMode === 'disadvantage' ? 'Desvantagem' : 'Rolar'}
                  </span>
                </div>
                <div 
                  onClick={() => executeDiceRoll(`2d6+${linkedCharacter.attributes.agi}`, rollMode, `Teste de Agilidade (+${linkedCharacter.attributes.agi})`)}
                  className="bg-[#0f172a] hover:bg-[#fbbf24]/10 hover:border-[#fbbf24]/50 cursor-pointer p-2.5 rounded border border-slate-800 text-center transition-all group"
                  title={`Clique para rolar teste de Agilidade (${rollMode === 'advantage' ? '3d6, manter 2 melhores' : rollMode === 'disadvantage' ? '1d6' : '2d6'} + AGI)`}
                >
                  <p className="text-[9px] text-slate-500 group-hover:text-[#fbbf24] uppercase font-bold tracking-wider">Agi</p>
                  <p className="text-lg font-extrabold text-[#fbbf24] mt-0.5">{linkedCharacter.attributes.agi}</p>
                  <span className={`text-[7px] block mt-0.5 font-bold uppercase ${rollMode === 'advantage' ? 'text-green-400' : rollMode === 'disadvantage' ? 'text-red-400' : 'text-slate-500 group-hover:text-slate-400'}`}>
                    {rollMode === 'advantage' ? 'Vantagem' : rollMode === 'disadvantage' ? 'Desvantagem' : 'Rolar'}
                  </span>
                </div>
                <div 
                  onClick={() => executeDiceRoll(`2d6+${linkedCharacter.attributes.int}`, rollMode, `Teste de Inteligência (+${linkedCharacter.attributes.int})`)}
                  className="bg-[#0f172a] hover:bg-[#fbbf24]/10 hover:border-[#fbbf24]/50 cursor-pointer p-2.5 rounded border border-slate-800 text-center transition-all group"
                  title={`Clique para rolar teste de Inteligência (${rollMode === 'advantage' ? '3d6, manter 2 melhores' : rollMode === 'disadvantage' ? '1d6' : '2d6'} + INT)`}
                >
                  <p className="text-[9px] text-slate-500 group-hover:text-[#fbbf24] uppercase font-bold tracking-wider">Int</p>
                  <p className="text-lg font-extrabold text-[#fbbf24] mt-0.5">{linkedCharacter.attributes.int}</p>
                  <span className={`text-[7px] block mt-0.5 font-bold uppercase ${rollMode === 'advantage' ? 'text-green-400' : rollMode === 'disadvantage' ? 'text-red-400' : 'text-slate-500 group-hover:text-slate-400'}`}>
                    {rollMode === 'advantage' ? 'Vantagem' : rollMode === 'disadvantage' ? 'Desvantagem' : 'Rolar'}
                  </span>
                </div>
              </div>
            </div>

            {/* Derived values list */}
            <div className="space-y-4 font-sans text-xs">
              <div className="bg-[#0f172a]/50 p-3 rounded border border-slate-800">
                <div className="flex justify-between text-slate-400 mb-1.5">
                  <span>Dificuldade-Alvo</span>
                  <span className="text-white font-bold">Alvo {getAlvoFromAgilidade(linkedCharacter.attributes.agi)}</span>
                </div>
                <div className="flex justify-between text-slate-400 border-t border-slate-800/60 pt-1.5">
                  <span>Bônus de Dano</span>
                  <span className="text-white font-bold">{getDanoBonusFromVigor(linkedCharacter.attributes.vig)}</span>
                </div>
              </div>

              {/* Skills */}
              {linkedCharacter.skills.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[10px] font-bold text-[#fbbf24]/70 uppercase tracking-widest flex justify-between items-center">
                    <span>Aptidões (Clique p/ Rolar)</span>
                  </h4>
                  <ul className="text-xs space-y-1.5 text-slate-300">
                    {linkedCharacter.skills.map((s, idx) => (
                      <li 
                        key={idx} 
                        onClick={() => executeDiceRoll(`2d6+${s.level}`, rollMode, `Teste de ${s.name} (+${s.level})`)}
                        className="flex justify-between border-b border-slate-800/80 pb-1.5 hover:border-[#fbbf24]/40 hover:text-[#fbbf24] cursor-pointer transition-all group"
                        title={`Rolar teste de ${s.name} (${rollMode === 'advantage' ? '3d6, manter 2 melhores' : rollMode === 'disadvantage' ? '1d6' : '2d6'} + ${s.level})`}
                      >
                        <span className="truncate max-w-[160px] group-hover:text-[#fbbf24]">{s.name} {s.specialty ? `(${s.specialty})` : ''}</span>
                        <span className={`font-mono text-[10px] font-bold group-hover:underline ${rollMode === 'advantage' ? 'text-green-400' : rollMode === 'disadvantage' ? 'text-red-400' : 'text-[#fbbf24]'}`}>
                          Nív {s.level} {rollMode === 'advantage' ? '(VANT)' : rollMode === 'disadvantage' ? '(DESV)' : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Equipment */}
              {linkedCharacter.equipment.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[10px] font-bold text-[#fbbf24]/70 uppercase tracking-widest">Equipamentos</h4>
                  <ul className="text-xs space-y-1 text-slate-400">
                    {linkedCharacter.equipment.map((e, idx) => (
                      <li key={idx} className="flex justify-between border-b border-slate-800/50 pb-0.5 truncate">
                        <span>{e.name}</span>
                        <span className="font-mono text-[10px] text-slate-500">{e.stats}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Desvincular button right inside the sheet at the bottom */}
              <div className="pt-4 border-t border-slate-800 flex flex-col gap-2">
                <button 
                  type="button"
                  onClick={() => handleUnlinkCharacter(linkedCharacter.id)}
                  className="w-full py-2 bg-slate-800 hover:bg-red-950/40 text-red-400 border border-red-900/30 rounded text-[10px] uppercase font-bold tracking-wider transition-all cursor-pointer text-center"
                >
                  Desvincular Personagem
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4 space-y-4 text-slate-500 font-sans">
            <User className="w-10 h-10 text-slate-600" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-300">Nenhum Personagem Vinculado</p>
              <p className="text-xs leading-relaxed max-w-[180px] mx-auto text-slate-500">
                Vincule um de seus personagens para exibir e gerenciar suas estatísticas em tempo real aqui!
              </p>
            </div>
            <button 
              type="button"
              onClick={() => setShowLinkCharModal(true)}
              className="px-3.5 py-1.5 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded text-xs font-bold uppercase transition-all shadow-md cursor-pointer"
            >
              Vincular Ficha
            </button>
          </div>
        )}
      </aside>

      </div> {/* Closes the flex-1 flex flex-col md:flex-row overflow-hidden relative wrapper */}

      {/* LINK CHARACTER MODAL */}
      {showLinkCharModal && (
        <div className="fixed inset-0 bg-[#0f172a]/95 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in font-sans">
          <div className="bg-[#1e293b] border border-[#fbbf24]/30 rounded-xl w-full max-w-md p-6 space-y-6 shadow-2xl">
            <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
              <h3 className="text-[#fbbf24] font-serif text-base font-bold tracking-wider uppercase">Selecione seu explorador</h3>
              <button onClick={() => setShowLinkCharModal(false)} className="text-slate-400 hover:text-white text-lg">×</button>
            </div>

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {userCharacters.map((char) => (
                <div 
                  key={char.id}
                  onClick={() => handleLinkCharacter(char.id)}
                  className="p-3 bg-slate-900 border border-slate-800 hover:border-[#fbbf24]/40 rounded-xl cursor-pointer flex justify-between items-center transition-all group"
                >
                  <div>
                    <p className="text-xs font-bold text-white group-hover:text-[#fbbf24] transition-colors">{char.name}</p>
                    <p className="text-[10px] text-slate-400 italic mt-0.5">{char.concept}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </div>
              ))}

              {userCharacters.length === 0 && (
                <div className="p-8 text-center text-slate-500 text-xs italic">
                  Você não tem nenhum personagem não vinculado disponível. Crie uma nova ficha no menu principal!
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button 
                onClick={() => setShowLinkCharModal(false)}
                className="px-4 py-2 border border-slate-700 text-slate-300 hover:bg-slate-800 rounded font-serif font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BEAUTIFUL COPY CODE & LINK DIALOG POPUP */}
      {toastNotification && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] animate-fade-in font-sans">
          <div className="bg-[#1e293b] border-2 border-[#fbbf24] rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#fbbf24] to-[#d97706]"></div>
            
            <div className="flex justify-between items-start pt-2">
              <h4 className="text-[#fbbf24] font-serif text-lg font-bold tracking-wider uppercase flex items-center gap-2">
                {toastNotification.title}
              </h4>
              <button 
                onClick={() => setToastNotification(null)} 
                className="text-slate-400 hover:text-white text-2xl leading-none cursor-pointer p-1"
              >
                ×
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {toastNotification.body} Compartilhe estes dados com seus amigos para que eles entrem diretamente na campanha!
            </p>

            <div className="space-y-4 pt-2">
              {/* Box 1: Invite Code */}
              <div className="space-y-1.5">
                <span className="text-[9px] text-slate-500 uppercase font-extrabold tracking-wider block">Código da Sala (Apenas o Código)</span>
                <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 p-2.5 rounded-xl group">
                  <code className="text-sm font-mono text-[#fbbf24] font-bold flex-1 select-all truncate">{toastNotification.code}</code>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(toastNotification.code);
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 2000);
                    }}
                    className="shrink-0 p-1.5 bg-slate-900 border border-slate-800 hover:border-[#fbbf24]/50 hover:bg-[#fbbf24]/10 rounded-lg text-slate-400 hover:text-[#fbbf24] transition-all cursor-pointer flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? 'Copiado!' : 'Copiar'}</span>
                  </button>
                </div>
              </div>

              {/* Box 2: Direct Link */}
              <div className="space-y-1.5">
                <span className="text-[9px] text-slate-500 uppercase font-extrabold tracking-wider block">Link de Entrada Direta (Preenche automático)</span>
                <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 p-2.5 rounded-xl group">
                  <code className="text-xs font-mono text-slate-300 flex-1 select-all truncate">{toastNotification.link}</code>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(toastNotification.link);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2000);
                    }}
                    className="shrink-0 p-1.5 bg-slate-900 border border-slate-800 hover:border-[#fbbf24]/50 hover:bg-[#fbbf24]/10 rounded-lg text-slate-400 hover:text-[#fbbf24] transition-all cursor-pointer flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Link className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Copiado!' : 'Copiar'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3">
              <button
                onClick={() => setToastNotification(null)}
                className="w-full sm:w-auto px-5 py-2.5 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded-xl font-serif font-bold text-xs uppercase tracking-wider cursor-pointer shadow-lg hover:shadow-[#fbbf24]/10 transition-all text-center"
              >
                Pronto, Entendido!
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
