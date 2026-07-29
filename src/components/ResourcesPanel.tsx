import React, { useState, useEffect } from 'react';
import { subscribeCampaign, setCampaignAmbientBg, subscribeResources, saveResource, deleteResource } from '../lib/db';
import { 
  Skull, 
  Map as MapIcon, 
  UserCheck, 
  BookOpen, 
  Plus, 
  Trash2, 
  Edit, 
  Search, 
  ChevronRight, 
  Image, 
  ExternalLink,
  ChevronLeft,
  Compass
} from 'lucide-react';
import { Character } from '../types';

interface ResourcesPanelProps {
  campaignId: string;
  isMaster: boolean;
}

export default function ResourcesPanel({ campaignId, isMaster }: ResourcesPanelProps) {
  const [activeTab, setActiveTab] = useState<'monsters' | 'maps' | 'npcs' | 'adventures'>('monsters');
  const [resources, setResources] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Create / Edit states
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Common Form Fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  
  // Monster Specific Fields
  const [monsterHP, setMonsterHP] = useState('15');
  const [monsterForce, setMonsterForce] = useState('3');
  const [monsterAgility, setMonsterAgility] = useState('2');
  const [monsterIntelligence, setMonsterIntelligence] = useState('1');
  const [monsterAbilities, setMonsterAbilities] = useState('');

  // NPC Specific Fields
  const [npcFaction, setNpcFaction] = useState('');
  const [npcPersonality, setNpcPersonality] = useState('');
  const [npcRole, setNpcRole] = useState('');

  // Adventure Specific Fields
  const [advStatus, setAdvStatus] = useState('Ativa'); // Ativa, Concluída, Planejada
  const [advSynopsis, setAdvSynopsis] = useState('');

  // Map Specific Fields
  const [parentMapId, setParentMapId] = useState<string>(''); // For nested submaps
  const [focusedMapId, setFocusedMapId] = useState<string | null>(null); // For map zoom/view

  // Chat Ambient Background Tracking
  const [activeBgUrl, setActiveBgUrl] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribeCampaign = subscribeCampaign(campaignId, (camp) => {
      setActiveBgUrl(camp?.ambientBgUrl || null);
    });
    return () => unsubscribeCampaign();
  }, [campaignId]);

  const handleSetChatBackground = async (url: string, nameStr: string) => {
    try {
      await setCampaignAmbientBg(campaignId, url, nameStr);
    } catch (err) {
      console.error(err);
      alert('Erro ao definir plano de fundo.');
    }
  };

  const handleClearChatBackground = async () => {
    try {
      await setCampaignAmbientBg(campaignId, null, null);
    } catch (err) {
      console.error(err);
      alert('Erro ao limpar plano de fundo.');
    }
  };

  // Fetch Resources (real-time)
  useEffect(() => {
    const unsubscribe = subscribeResources(campaignId, (items) => setResources(items));
    return () => unsubscribe();
  }, [campaignId]);

  // Handle Save
  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const resourceData: any = {
      campaignId,
      type: activeTab,
      name: name.trim(),
      description: description.trim(),
      imageUrl: imageUrl.trim() || null,
    };

    if (activeTab === 'monsters') {
      resourceData.hp = parseInt(monsterHP) || 10;
      resourceData.force = parseInt(monsterForce) || 0;
      resourceData.agility = parseInt(monsterAgility) || 0;
      resourceData.intelligence = parseInt(monsterIntelligence) || 0;
      resourceData.abilities = monsterAbilities.trim();
    } else if (activeTab === 'npcs') {
      resourceData.faction = npcFaction.trim();
      resourceData.personality = npcPersonality.trim();
      resourceData.role = npcRole.trim();
    } else if (activeTab === 'adventures') {
      resourceData.status = advStatus;
      resourceData.synopsis = advSynopsis.trim();
    } else if (activeTab === 'maps') {
      resourceData.parentMapId = parentMapId || null;
    }

    try {
      await saveResource(resourceData, editingId);
      resetForm();
    } catch (err) {
      console.error("Error saving resource:", err);
      alert("Erro ao salvar recurso.");
    }
  };

  const handleDeleteResource = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Deseja realmente apagar este recurso permanentemente?")) return;
    try {
      await deleteResource(id);
      if (focusedMapId === id) setFocusedMapId(null);
    } catch (err) {
      console.error(err);
      alert("Erro ao excluir recurso.");
    }
  };

  const handleEditResource = (item: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(item.id);
    setName(item.name || '');
    setDescription(item.description || '');
    setImageUrl(item.imageUrl || '');

    if (item.type === 'monsters') {
      setMonsterHP(String(item.hp || '15'));
      setMonsterForce(String(item.force || '3'));
      setMonsterAgility(String(item.agility || '2'));
      setMonsterIntelligence(String(item.intelligence || '1'));
      setMonsterAbilities(item.abilities || '');
    } else if (item.type === 'npcs') {
      setNpcFaction(item.faction || '');
      setNpcPersonality(item.personality || '');
      setNpcRole(item.role || '');
    } else if (item.type === 'adventures') {
      setAdvStatus(item.status || 'Ativa');
      setAdvSynopsis(item.synopsis || '');
    } else if (item.type === 'maps') {
      setParentMapId(item.parentMapId || '');
    }

    setShowForm(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setImageUrl('');
    setMonsterHP('15');
    setMonsterForce('3');
    setMonsterAgility('2');
    setMonsterIntelligence('1');
    setMonsterAbilities('');
    setNpcFaction('');
    setNpcPersonality('');
    setNpcRole('');
    setAdvStatus('Ativa');
    setAdvSynopsis('');
    setParentMapId('');
    setShowForm(false);
  };

  // Filters resources by search term and type
  const filteredResources = resources.filter(res => {
    if (res.type !== activeTab) return false;
    const matchesSearch = res.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          res.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (activeTab === 'maps' && focusedMapId) {
      // If we are focused on a map, we only show its direct submaps in the listing
      return matchesSearch && res.parentMapId === focusedMapId;
    }
    
    // Default: show top-level maps (maps with no parentMapId) if no map is focused
    if (activeTab === 'maps' && !focusedMapId) {
      return matchesSearch && !res.parentMapId;
    }

    return matchesSearch;
  });

  const mapsList = resources.filter(res => res.type === 'maps');

  const getBreadcrumb = () => {
    if (activeTab !== 'maps' || !focusedMapId) return null;
    const path: any[] = [];
    let currentId: string | null = focusedMapId;
    while (currentId) {
      const mapItem = resources.find(r => r.id === currentId);
      if (mapItem) {
        path.unshift(mapItem);
        currentId = mapItem.parentMapId;
      } else {
        currentId = null;
      }
    }
    return (
      <div className="flex items-center gap-1 text-[10px] text-slate-400 font-sans mb-3 flex-wrap">
        <button 
          onClick={() => setFocusedMapId(null)}
          className="hover:text-[#fbbf24] transition-colors font-semibold"
        >
          Mapas Raiz
        </button>
        {path.map((map, index) => (
          <React.Fragment key={map.id}>
            <span className="text-slate-600">/</span>
            <button 
              onClick={() => setFocusedMapId(map.id)}
              className={`hover:text-[#fbbf24] transition-colors ${index === path.length - 1 ? 'text-[#fbbf24] font-bold' : ''}`}
            >
              {map.name}
            </button>
          </React.Fragment>
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[#1e293b]/20 text-slate-200">
      
      {/* Search and Tabs */}
      {!showForm && (
        <div className="p-3 bg-slate-900/60 border-b border-slate-800 space-y-2 font-sans shrink-0">
          
          {/* Subheader tabs */}
          <div className="grid grid-cols-4 gap-1">
            <button 
              onClick={() => { setActiveTab('monsters'); setFocusedMapId(null); }}
              className={`py-1.5 px-1 rounded flex flex-col items-center justify-center text-[9px] font-bold transition-all border ${activeTab === 'monsters' ? 'bg-[#fbbf24] text-[#0f172a] border-[#fbbf24]' : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400'}`}
            >
              <Skull className="w-3.5 h-3.5 mb-0.5" />
              <span>Monstros</span>
            </button>
            <button 
              onClick={() => { setActiveTab('maps'); setFocusedMapId(null); }}
              className={`py-1.5 px-1 rounded flex flex-col items-center justify-center text-[9px] font-bold transition-all border ${activeTab === 'maps' ? 'bg-[#fbbf24] text-[#0f172a] border-[#fbbf24]' : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400'}`}
            >
              <MapIcon className="w-3.5 h-3.5 mb-0.5" />
              <span>Mapas</span>
            </button>
            <button 
              onClick={() => { setActiveTab('npcs'); setFocusedMapId(null); }}
              className={`py-1.5 px-1 rounded flex flex-col items-center justify-center text-[9px] font-bold transition-all border ${activeTab === 'npcs' ? 'bg-[#fbbf24] text-[#0f172a] border-[#fbbf24]' : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400'}`}
            >
              <UserCheck className="w-3.5 h-3.5 mb-0.5" />
              <span>NPCs</span>
            </button>
            <button 
              onClick={() => { setActiveTab('adventures'); setFocusedMapId(null); }}
              className={`py-1.5 px-1 rounded flex flex-col items-center justify-center text-[9px] font-bold transition-all border ${activeTab === 'adventures' ? 'bg-[#fbbf24] text-[#0f172a] border-[#fbbf24]' : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400'}`}
            >
              <BookOpen className="w-3.5 h-3.5 mb-0.5" />
              <span>Aventuras</span>
            </button>
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <input 
                type="text" 
                placeholder="Buscar recursos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#0f172a] border border-slate-800 rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-[#fbbf24]/50 pl-8 font-sans"
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
            </div>
            {isMaster && (
              <button 
                type="button"
                onClick={() => { setShowForm(true); setEditingId(null); }}
                className="px-2 py-1 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition-colors"
                title="Cadastrar Novo Recurso"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Panel Content Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* Active Ambient Background Status and Control */}
        {isMaster && activeBgUrl && (
          <div className="bg-blue-950/40 border border-blue-500/20 p-2.5 rounded-lg flex items-center justify-between text-[10px] font-sans animate-fade-in shadow-inner">
            <span className="text-blue-300 font-medium flex items-center gap-1.5">
              <span>🖼️</span>
              <span>Fundo do Chat Ativo: <strong className="text-white font-bold">{resources.find(r => r.imageUrl === activeBgUrl)?.name || "Imagem"}</strong></span>
            </span>
            <button 
              type="button"
              onClick={handleClearChatBackground}
              className="px-2 py-0.5 bg-red-900/30 hover:bg-red-800 text-red-300 border border-red-800/20 rounded font-bold uppercase text-[9px] tracking-wide transition-colors cursor-pointer"
            >
              Remover
            </button>
          </div>
        )}

        {getBreadcrumb()}

        {showForm ? (
          /* GM CREATION FORM */
          <form onSubmit={handleSaveResource} className="space-y-4 font-sans text-xs max-w-full">
            <div className="border-b border-slate-800 pb-2 flex justify-between items-center">
              <h4 className="text-sm font-serif font-bold text-[#fbbf24] uppercase tracking-wide">
                {editingId ? 'Editar Recurso' : 'Novo Recurso'}
              </h4>
              <button 
                type="button" 
                onClick={resetForm}
                className="text-slate-400 hover:text-white"
              >
                Voltar
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Nome / Título</label>
              <input 
                type="text" 
                required
                className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white focus:outline-none focus:border-[#fbbf24]/50"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Dragão de Pedra, Taverna do Javali..."
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Descrição / Notas</label>
              <textarea 
                rows={4}
                className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white focus:outline-none focus:border-[#fbbf24]/50 resize-none"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Histórico, notas secretas do mestre, características..."
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">URL da Imagem / Ilustração (Opcional)</label>
              <input 
                type="text" 
                className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white focus:outline-none focus:border-[#fbbf24]/50"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://exemplo.com/imagem.png"
              />
            </div>

            {/* Monsters fields */}
            {activeTab === 'monsters' && (
              <div className="space-y-3 pt-2 border-t border-slate-800/60">
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-bold block mb-1">PV Inicial</label>
                    <input 
                      type="number" 
                      className="w-full bg-slate-950 border border-slate-800 rounded p-1 text-center font-bold text-red-400"
                      value={monsterHP}
                      onChange={(e) => setMonsterHP(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-bold block mb-1">Vig (Força)</label>
                    <input 
                      type="number" 
                      className="w-full bg-slate-950 border border-slate-800 rounded p-1 text-center font-bold text-[#fbbf24]"
                      value={monsterForce}
                      onChange={(e) => setMonsterForce(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-bold block mb-1">Agi (Destreza)</label>
                    <input 
                      type="number" 
                      className="w-full bg-slate-950 border border-slate-800 rounded p-1 text-center font-bold text-[#fbbf24]"
                      value={monsterAgility}
                      onChange={(e) => setMonsterAgility(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-bold block mb-1">Int (Mente)</label>
                    <input 
                      type="number" 
                      className="w-full bg-slate-950 border border-slate-800 rounded p-1 text-center font-bold text-[#fbbf24]"
                      value={monsterIntelligence}
                      onChange={(e) => setMonsterIntelligence(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Ataques e Habilidades</label>
                  <textarea 
                    rows={2}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white focus:outline-none focus:border-[#fbbf24]/50 resize-none"
                    value={monsterAbilities}
                    onChange={(e) => setMonsterAbilities(e.target.value)}
                    placeholder="Ex: Mordida +4 (1d6+3), Sopro de Fogo..."
                  />
                </div>
              </div>
            )}

            {/* NPCs fields */}
            {activeTab === 'npcs' && (
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/60">
                <div className="space-y-1">
                  <label className="text-[9px] text-slate-400 uppercase font-bold block">Facção / Clã</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5"
                    value={npcFaction}
                    onChange={(e) => setNpcFaction(e.target.value)}
                    placeholder="Ex: Guarda Real"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] text-slate-400 uppercase font-bold block">Personalidade</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5"
                    value={npcPersonality}
                    onChange={(e) => setNpcPersonality(e.target.value)}
                    placeholder="Ex: Ganancioso, Leal"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] text-slate-400 uppercase font-bold block">Função / Cargo</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5"
                    value={npcRole}
                    onChange={(e) => setNpcRole(e.target.value)}
                    placeholder="Ex: Mercador de Armas"
                  />
                </div>
              </div>
            )}

            {/* Adventures fields */}
            {activeTab === 'adventures' && (
              <div className="space-y-3 pt-2 border-t border-slate-800/60">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase font-bold block">Status da Aventura</label>
                  <select 
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white"
                    value={advStatus}
                    onChange={(e) => setAdvStatus(e.target.value)}
                  >
                    <option value="Planejada">⏳ Planejada</option>
                    <option value="Ativa">⚔️ Em Andamento (Ativa)</option>
                    <option value="Concluída">🏆 Concluída</option>
                    <option value="Falhada">💀 Falhada</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase font-bold block">Sinopse da História</label>
                  <textarea 
                    rows={3}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white focus:outline-none focus:border-[#fbbf24]/50 resize-none"
                    value={advSynopsis}
                    onChange={(e) => setAdvSynopsis(e.target.value)}
                    placeholder="Resumo rápido para a mesa se orientar..."
                  />
                </div>
              </div>
            )}

            {/* Maps fields - Dynamic nested list */}
            {activeTab === 'maps' && (
              <div className="space-y-1 pt-2 border-t border-slate-800/60">
                <label className="text-[10px] text-slate-400 uppercase font-bold block">Mapa / Local Pai (Atrelar Submapa)</label>
                <select 
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white"
                  value={parentMapId}
                  onChange={(e) => setParentMapId(e.target.value)}
                >
                  <option value="">Nenhum (Este é um mapa principal/raiz)</option>
                  {mapsList.filter(m => m.id !== editingId).map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
                <p className="text-[9px] text-slate-500 italic">Isso permite estruturar locais internos. Ex: Masmorra do Castelo atrelada ao Castelo.</p>
              </div>
            )}

            <div className="flex gap-2 justify-end pt-3">
              <button 
                type="button" 
                onClick={resetForm}
                className="px-3.5 py-1.5 border border-slate-800 hover:bg-slate-900 rounded font-bold uppercase text-[10px] tracking-wider text-slate-400 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button 
                type="submit"
                className="px-4 py-1.5 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded font-bold uppercase text-[10px] tracking-wider transition-colors cursor-pointer"
              >
                Salvar Recurso
              </button>
            </div>
          </form>
        ) : (
          /* RESOURCES LIST VIEW */
          <div className="space-y-3">
            {/* Focused Map View Banner */}
            {activeTab === 'maps' && focusedMapId && (() => {
              const currentMap = resources.find(r => r.id === focusedMapId);
              if (!currentMap) return null;
              return (
                <div className="bg-[#0f172a] rounded-lg border border-[#fbbf24]/30 p-3.5 space-y-3 animate-fade-in font-sans">
                  <div className="flex justify-between items-start">
                    <div>
                      <h5 className="text-xs font-bold text-white uppercase tracking-wider">{currentMap.name}</h5>
                      <p className="text-[10px] text-slate-400 mt-1">{currentMap.description || 'Nenhuma descrição detalhada.'}</p>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => setFocusedMapId(currentMap.parentMapId || null)}
                      className="text-[9px] text-[#fbbf24] hover:underline uppercase font-bold flex items-center"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Voltar
                    </button>
                  </div>
                  {currentMap.imageUrl && (
                    <div className="w-full h-36 rounded border border-slate-800 overflow-hidden relative group">
                      <img 
                        src={currentMap.imageUrl} 
                        alt={currentMap.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                        referrerPolicy="no-referrer"
                      />
                      <a 
                        href={currentMap.imageUrl} 
                        target="_blank" 
                        rel="noreferrer"
                        className="absolute right-2 top-2 p-1.5 bg-[#0f172a]/80 hover:bg-[#fbbf24] text-white hover:text-slate-900 rounded"
                        title="Ver imagem completa"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                  
                  {/* Internal Submaps list */}
                  <div className="border-t border-slate-800/80 pt-2.5">
                    <p className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Submapas e Locais Internos:</p>
                    {resources.filter(r => r.parentMapId === currentMap.id).length === 0 ? (
                      <p className="text-[10px] text-slate-500 italic mt-1">Nenhum submapa neste local.</p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 mt-1.5">
                        {resources.filter(r => r.parentMapId === currentMap.id).map(sub => (
                          <div 
                            key={sub.id}
                            onClick={() => setFocusedMapId(sub.id)}
                            className="bg-slate-950 hover:bg-slate-900 p-2 rounded border border-slate-800 flex items-center justify-between cursor-pointer transition-colors group"
                          >
                            <span className="text-[10px] font-semibold text-slate-300 group-hover:text-[#fbbf24] truncate max-w-[100px]">
                              📍 {sub.name}
                            </span>
                            <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-[#fbbf24]" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* General list cards */}
            <div className="space-y-3">
              {filteredResources.map((item) => (
                <div 
                  key={item.id}
                  onClick={() => {
                    if (item.type === 'maps') {
                      setFocusedMapId(item.id);
                    }
                  }}
                  className={`bg-slate-900/60 hover:bg-slate-900 border border-slate-850 rounded-xl p-3 flex flex-col gap-2 transition-all border-l-2 ${
                    activeTab === 'monsters' 
                      ? 'border-l-red-500 hover:border-red-500/40' 
                      : activeTab === 'maps'
                        ? 'border-l-blue-400 hover:border-blue-400/40 cursor-pointer'
                        : activeTab === 'npcs'
                          ? 'border-l-green-400 hover:border-green-400/40'
                          : 'border-l-purple-500 hover:border-purple-500/40'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-serif font-bold text-white tracking-wide uppercase">{item.name}</span>
                        {item.type === 'monsters' && (
                          <span className="text-[9px] bg-red-950/40 text-red-400 border border-red-900/30 font-bold px-1.5 py-0.5 rounded">
                            {item.hp} PV
                          </span>
                        )}
                        {item.type === 'npcs' && item.role && (
                          <span className="text-[9px] bg-green-950/40 text-green-400 border border-green-900/30 font-bold px-1.5 py-0.5 rounded">
                            {item.role}
                          </span>
                        )}
                        {item.type === 'adventures' && (
                          <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded border uppercase ${
                            item.status === 'Ativa' 
                              ? 'bg-blue-950/20 text-blue-400 border-blue-500/30' 
                              : item.status === 'Concluída' 
                                ? 'bg-green-950/20 text-green-400 border-green-500/30' 
                                : 'bg-slate-950 text-slate-400 border-slate-800'
                          }`}>
                            {item.status}
                          </span>
                        )}
                      </div>

                      {/* Map info about submaps */}
                      {item.type === 'maps' && (
                        <div className="flex gap-2 items-center mt-0.5 text-[9px] text-slate-400 font-sans">
                          <span>📍 Mapa / Localização</span>
                          {resources.filter(r => r.parentMapId === item.id).length > 0 && (
                            <span className="text-[#fbbf24] font-semibold">
                              ({resources.filter(r => r.parentMapId === item.id).length} sublocais)
                            </span>
                          )}
                        </div>
                      )}

                      {/* NPC additional tags */}
                      {item.type === 'npcs' && (item.faction || item.personality) && (
                        <p className="text-[9px] text-slate-400 font-sans mt-0.5">
                          {item.faction && <span>Facção: <strong className="text-slate-300 font-semibold">{item.faction}</strong></span>}
                          {item.faction && item.personality && <span className="mx-1">|</span>}
                          {item.personality && <span>Perfil: <strong className="text-slate-300 font-semibold">{item.personality}</strong></span>}
                        </p>
                      )}
                    </div>

                    {/* Edit/Delete Actions */}
                    {isMaster && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button 
                          type="button"
                          onClick={(e) => handleEditResource(item, e)}
                          className="p-1 hover:bg-slate-850 rounded text-slate-400 hover:text-[#fbbf24] transition-colors"
                          title="Editar"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          type="button"
                          onClick={(e) => handleDeleteResource(item.id, e)}
                          className="p-1 hover:bg-slate-850 rounded text-slate-400 hover:text-red-400 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {item.imageUrl && !focusedMapId && (
                    <div className="space-y-1.5 mt-1">
                      <div className="w-full h-24 rounded border border-slate-800 overflow-hidden relative">
                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                      {isMaster && (
                        <div className="flex gap-1.5">
                          {activeBgUrl === item.imageUrl ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleClearChatBackground();
                              }}
                              className="flex-1 py-1 px-2 bg-red-950/50 hover:bg-red-900 border border-red-900/40 text-red-400 font-extrabold text-[8px] rounded uppercase tracking-wider transition-all cursor-pointer text-center"
                              title="Remover como Plano de Fundo do Chat"
                            >
                              🌟 Fundo Ativo (Remover)
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSetChatBackground(item.imageUrl, item.name);
                              }}
                              className="flex-1 py-1 px-2 bg-blue-950/50 hover:bg-blue-900 border border-blue-900/40 text-blue-400 font-bold text-[8px] rounded uppercase tracking-wider transition-all cursor-pointer text-center"
                              title="Definir esta imagem como Plano de Fundo do Chat"
                            >
                              🖼️ Definir no Fundo
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Body description */}
                  {item.description && (
                    <p className="text-[10px] text-slate-400 leading-relaxed font-sans line-clamp-3 white-space-pre-wrap">{item.description}</p>
                  )}

                  {/* Monster specific tags (Force, Agility, intelligence) */}
                  {item.type === 'monsters' && (
                    <div className="mt-1.5 pt-1.5 border-t border-slate-800/50 flex justify-between items-center text-[10px] font-sans text-slate-500">
                      <div className="flex gap-3">
                        <span>Vig: <strong className="text-[#fbbf24] font-semibold">{item.force}</strong></span>
                        <span>Agi: <strong className="text-[#fbbf24] font-semibold">{item.agility}</strong></span>
                        <span>Int: <strong className="text-[#fbbf24] font-semibold">{item.intelligence}</strong></span>
                      </div>
                      {item.abilities && (
                        <span className="truncate max-w-[140px] italic text-[9px]" title={item.abilities}>
                          ⚔️ {item.abilities}
                        </span>
                      )}
                    </div>
                  )}

                  {item.type === 'adventures' && item.synopsis && (
                    <div className="bg-[#0f172a]/40 p-2 rounded border border-slate-850 text-[10px] text-slate-400 font-sans italic mt-1.5">
                      Sinopse: {item.synopsis}
                    </div>
                  )}
                </div>
              ))}

              {filteredResources.length === 0 && (
                <div className="p-8 text-center text-slate-500 text-xs italic font-sans">
                  {searchTerm ? 'Nenhum recurso encontrado.' : `Nenhum recurso de ${activeTab === 'monsters' ? 'monstros' : activeTab === 'maps' ? 'mapas' : activeTab === 'npcs' ? 'NPCs' : 'aventuras'} cadastrado nesta campanha ainda.`}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
