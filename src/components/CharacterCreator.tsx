import React, { useState, useEffect } from 'react';
import { getCurrentUser } from '../lib/authState';
import { createCharacter, updateCharacter, addEvolutionLog } from '../lib/db';
import { Character, Virtue, Defect, Aptitude } from '../types';
import { 
  VIRTUES, 
  DEFECTS, 
  APTITUDES, 
  EQUIPMENT, 
  ERAS, 
  getPVFromVigor, 
  getDanoBonusFromVigor, 
  getAlvoFromAgilidade, 
  getSkillCost,
  Equipment
} from '../data';
import { BookOpen, ShieldAlert, Sparkles, User, ArrowRight, ArrowLeft, Plus, Minus, Check, Search, DollarSign } from 'lucide-react';

interface CharacterCreatorProps {
  editingChar?: Character;
  onClose: () => void;
}

export default function CharacterCreator({ editingChar, onClose }: CharacterCreatorProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 1: Bio & Base XP
  const [name, setName] = useState(editingChar?.name || '');
  const [concept, setConcept] = useState(editingChar?.concept || '');
  const [xpTotal, setXpTotal] = useState(editingChar?.xpTotal || 30);
  const [notes, setNotes] = useState(editingChar?.notes || '');
  const [avatarUrl, setAvatarUrl] = useState(editingChar?.avatarUrl || '');

  // Step 2: Attributes
  const [vig, setVig] = useState(editingChar?.attributes.vig ?? 5);
  const [agi, setAgi] = useState(editingChar?.attributes.agi ?? 5);
  const [int, setInt] = useState(editingChar?.attributes.int ?? 5);

  // Step 3: Purchased Independent Stats
  const [pvComprado, setPvComprado] = useState(editingChar?.pvComprado ?? 0);
  const [percepcaoComprado, setPercepcaoComprado] = useState(editingChar?.percepcaoComprado ?? 0);
  const [forcaVontadeComprado, setForcaVontadeComprado] = useState(editingChar?.forcaVontadeComprado ?? 0);

  // Step 4: Virtues & Defects
  const [selectedVirtues, setSelectedVirtues] = useState<Virtue[]>(
    editingChar?.virtues.map(v => VIRTUES.find(item => item.id === v.id)!).filter(Boolean) || []
  );
  const [selectedDefects, setSelectedDefects] = useState<Defect[]>(
    editingChar?.defects.map(d => DEFECTS.find(item => item.id === d.id)!).filter(Boolean) || []
  );

  const [virtueFilter, setVirtueFilter] = useState('');
  const [defectFilter, setDefectFilter] = useState('');

  // Step 5: Aptitudes (Skills)
  const [charSkills, setCharSkills] = useState<{ id: string; level: number; specialty: string }[]>(
    editingChar?.skills.map(s => ({ id: s.id, level: s.level, specialty: s.specialty })) || []
  );
  const [skillSearch, setSkillSearch] = useState('');

  // Step 6: Equipment & Initial Money
  const [selectedEquip, setSelectedEquipment] = useState<Equipment[]>(
    editingChar?.equipment.map(e => EQUIPMENT.find(item => item.name === e.name)!).filter(Boolean) || []
  );
  const [equipSearch, setEquipSearch] = useState('');
  const [eraChoice, setEraChoice] = useState('Medieval');
  const [money, setMoney] = useState(editingChar?.money ?? 1000);

  // Sync initial money based on eraChoice if creating new
  useEffect(() => {
    if (!editingChar) {
      const era = ERAS.find(e => e.name === eraChoice);
      setMoney(era ? era.initialMoney : 1000);
    }
  }, [eraChoice, editingChar]);

  // Real-time XP Calculator
  const [xpSpent, setXpSpent] = useState(0);
  const [xpRemaining, setXpRemaining] = useState(30);

  useEffect(() => {
    // 1. Calculate Attributes Cost (base 5, cost 5 XP per level above 5; returns 5 XP below 5)
    const vigCost = (vig - 5) * 5;
    const agiCost = (agi - 5) * 5;
    const intCost = (int - 5) * 5;
    const attrCost = vigCost + agiCost + intCost;

    // 2. Secondary bought stats
    const pvCost = pvComprado * 2; // +3 to -3, cost 2 XP per level
    const perCost = percepcaoComprado * 2; // +2 to -2, cost 2 XP per level
    const fvCost = forcaVontadeComprado * 2; // +2 to -2, cost 2 XP per level
    const secondaryCost = pvCost + perCost + fvCost;

    // 3. Virtues Cost
    const virtuesCost = selectedVirtues.reduce((sum, v) => sum + v.cost, 0);

    // 4. Defects Refund (Returns XP, limited to 1/3 of xpTotal)
    const defectsRefundTotal = selectedDefects.reduce((sum, d) => sum + d.refund, 0);
    const maxDefectRefund = Math.floor(xpTotal / 3);
    const defectsRefund = Math.min(defectsRefundTotal, maxDefectRefund);

    // 5. Skills Cost (Based on relative base attribute)
    const skillsCost = charSkills.reduce((sum, skill) => {
      const apt = APTITUDES.find(a => a.id === skill.id);
      if (!apt) return sum;
      
      // Determine attribute base value
      let baseValue = 5;
      if (apt.attributeBase === 'vig') baseValue = vig;
      else if (apt.attributeBase === 'agi') baseValue = agi;
      else if (apt.attributeBase === 'int') baseValue = int;
      else if (apt.attributeBase === 'per') baseValue = int + percepcaoComprado; // Percepção base is Int + purch
      
      return sum + getSkillCost(baseValue, skill.level);
    }, 0);

    const totalSpent = attrCost + secondaryCost + virtuesCost + skillsCost - defectsRefund;
    setXpSpent(totalSpent);
    setXpRemaining(xpTotal - totalSpent);
  }, [vig, agi, int, pvComprado, percepcaoComprado, forcaVontadeComprado, selectedVirtues, selectedDefects, charSkills, xpTotal]);

  // Derived Secondary Attributes for Display
  const basePV = getPVFromVigor(vig);
  const pvMax = basePV + pvComprado;
  const danoBonus = getDanoBonusFromVigor(vig);
  const cargaPesada = vig * 5;
  const cargaMaximaMin = cargaPesada * 3;
  const cargaMaximaMax = cargaPesada * 4;
  const alvo = getAlvoFromAgilidade(agi);
  const velocidade = Math.min(vig, agi);
  const percepcao = int + percepcaoComprado;
  const forcaVontade = int + forcaVontadeComprado;

  // Toggle Virtues
  const handleToggleVirtue = (virtue: Virtue) => {
    if (selectedVirtues.some(v => v.id === virtue.id)) {
      setSelectedVirtues(selectedVirtues.filter(v => v.id !== virtue.id));
    } else {
      setSelectedVirtues([...selectedVirtues, virtue]);
    }
  };

  // Toggle Defects
  const handleToggleDefect = (defect: Defect) => {
    if (selectedDefects.some(d => d.id === defect.id)) {
      setSelectedDefects(selectedDefects.filter(d => d.id !== defect.id));
    } else {
      setSelectedDefects([...selectedDefects, defect]);
    }
  };

  // Skill Handling
  const handleAddSkill = (aptId: string) => {
    const apt = APTITUDES.find(a => a.id === aptId);
    if (!apt) return;

    // Initial default level equals attribute base
    let defaultLevel = 5;
    if (apt.attributeBase === 'vig') defaultLevel = vig;
    else if (apt.attributeBase === 'agi') defaultLevel = agi;
    else if (apt.attributeBase === 'int') defaultLevel = int;
    else if (apt.attributeBase === 'per') defaultLevel = percepcao;

    setCharSkills([...charSkills, { id: aptId, level: defaultLevel, specialty: '' }]);
  };

  const handleRemoveSkill = (aptId: string) => {
    setCharSkills(charSkills.filter(s => s.id !== aptId));
  };

  const handleUpdateSkill = (aptId: string, level: number, specialty: string) => {
    setCharSkills(charSkills.map(s => s.id === aptId ? { ...s, level, specialty } : s));
  };

  // Toggle Equipment
  const handleToggleEquip = (equip: Equipment) => {
    if (selectedEquip.some(e => e.id === equip.id)) {
      setSelectedEquipment(selectedEquip.filter(e => e.id !== equip.id));
      setMoney(prev => prev + equip.price);
    } else {
      if (money < equip.price) {
        alert('Dinheiro insuficiente para comprar este equipamento.');
        return;
      }
      setSelectedEquipment([...selectedEquip, equip]);
      setMoney(prev => prev - equip.price);
    }
  };

  // Save Character Sheet
  const handleSave = async () => {
    const user = getCurrentUser();
    if (!user) return;

    setLoading(true);
    setError('');

    try {
      const charData = {
        userId: user.uid,
        name: name.trim() || 'Aventureiro Sem Nome',
        concept: concept.trim() || 'Viajante Errante',
        xpTotal,
        xpAvailable: xpRemaining,
        attributes: { vig, agi, int },
        pvComprado,
        percepcaoComprado,
        forcaVontadeComprado,
        virtues: selectedVirtues.map(v => ({ id: v.id, name: v.name, cost: v.cost })),
        defects: selectedDefects.map(d => ({ id: d.id, name: d.name, refund: d.refund })),
        skills: charSkills.map(s => {
          const apt = APTITUDES.find(item => item.id === s.id)!;
          return {
            id: s.id,
            name: apt.name,
            level: s.level,
            specialty: s.specialty,
            attributeBase: apt.attributeBase
          };
        }),
        equipment: selectedEquip.map(e => ({ name: e.name, type: e.type, cost: e.price, weight: e.weight, stats: e.stats })),
        money,
        notes,
        avatarUrl,
        createdAt: editingChar?.createdAt || Date.now(),
        updatedAt: Date.now()
      };

      if (editingChar?.id) {
        // Compare values to see what changed
        const changes: string[] = [];
        
        // Compare attributes
        if (vig > (editingChar.attributes?.vig ?? 0)) {
          changes.push(`Vigor aumentado para +${vig}`);
        }
        if (agi > (editingChar.attributes?.agi ?? 0)) {
          changes.push(`Agilidade aumentada para +${agi}`);
        }
        if (int > (editingChar.attributes?.int ?? 0)) {
          changes.push(`Inteligência aumentada para +${int}`);
        }
        
        // Compare PV Comprado
        if (pvComprado !== (editingChar.pvComprado ?? 0)) {
          const diff = pvComprado - (editingChar.pvComprado ?? 0);
          changes.push(`${diff > 0 ? 'Comprou' : 'Removeu'} ${Math.abs(diff)} PV adicional(is)`);
        }

        // Compare Skills (Aptidões)
        charSkills.forEach(newSkill => {
          const oldSkill = editingChar.skills?.find(s => s.id === newSkill.id);
          const oldLevel = oldSkill ? oldSkill.level : 0;
          if (newSkill.level > oldLevel) {
            const aptName = APTITUDES.find(item => item.id === newSkill.id)?.name || newSkill.id;
            changes.push(`Treinou Aptidão [${aptName}] para o Nível ${newSkill.level}`);
          }
        });

        if (changes.length > 0) {
          await addEvolutionLog({
            characterId: editingChar.id,
            characterName: name.trim() || 'Aventureiro',
            campaignId: editingChar.campaignId || '',
            type: 'evolution',
            description: changes.join(', '),
          });
        }

        await updateCharacter(editingChar.id, charData);
      } else {
        const newCharId = await createCharacter(charData);
        await addEvolutionLog({
          characterId: newCharId,
          characterName: name.trim() || 'Aventureiro',
          campaignId: '',
          type: 'creation',
          description: `Personagem criado com o conceito "${concept.trim() || 'Viajante Errante'}". Atributos iniciais: Vig +${vig}, Agi +${agi}, Int +${int}.`,
        });
      }

      onClose();
    } catch (err: any) {
      console.error(err);
      setError('Erro ao salvar ficha: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#0b1120] font-serif overflow-hidden">
      
      {/* Stepper Header Status Bar */}
      <div className="bg-[#1e293b] border-b border-[#fbbf24]/20 p-4 flex justify-between items-center z-10 shadow-md shrink-0">
        <div className="flex items-center gap-3">
          <BookOpen className="w-5 h-5 text-[#fbbf24]" />
          <h2 className="text-[#fbbf24] font-bold text-sm md:text-base uppercase tracking-wider">
            {editingChar ? 'EDITAR PERSONAGEM' : 'CONSTRUTOR DE FICHA'}
          </h2>
        </div>

        {/* Real-time XP tracking bubble */}
        <div className="flex items-center gap-3 font-sans">
          <div className="text-right">
            <p className="text-[10px] text-slate-400 uppercase tracking-tighter">XP Restante</p>
            <p className={`text-sm font-extrabold ${xpRemaining < 0 ? 'text-red-400' : 'text-[#fbbf24]'}`}>
              {xpRemaining} / {xpTotal}
            </p>
          </div>
          <button 
            onClick={onClose}
            className="px-3 py-1.5 border border-slate-700 hover:bg-slate-800 text-xs text-slate-300 rounded uppercase font-bold tracking-wider cursor-pointer"
          >
            Sair
          </button>
        </div>
      </div>

      {/* Stepper Step Numbers */}
      <div className="bg-slate-900 border-b border-slate-800 py-2.5 px-6 flex justify-between overflow-x-auto text-[10px] uppercase font-bold tracking-widest text-slate-400 font-sans shrink-0 gap-4">
        {[
          '1. Conceito',
          '2. Atributos',
          '3. Secundários',
          '4. Virtudes & Defeitos',
          '5. Aptidões',
          '6. Equipamento',
          '7. Finalização'
        ].map((title, idx) => (
          <span 
            key={idx} 
            className={`whitespace-nowrap ${step === idx + 1 ? 'text-[#fbbf24] border-b border-[#fbbf24] pb-0.5' : 'text-slate-500'}`}
          >
            {title}
          </span>
        ))}
      </div>

      {error && (
        <div className="p-3 bg-red-900/30 border border-red-500/20 text-red-200 text-xs text-center font-sans">
          {error}
        </div>
      )}

      {/* Main Form Stepper Body */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
        
        {/* STEP 1: CONCEITO */}
        {step === 1 && (
          <div className="max-w-2xl mx-auto space-y-6 animate-fade-in font-sans">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-lg font-serif text-white uppercase tracking-wider font-bold">1. Conceito do Personagem</h3>
              <p className="text-xs text-slate-400 leading-relaxed mt-1">
                Imagine o papel que deseja desempenhar. Qual o nome de seu explorador, sua origem e sua motivação primária?
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Nome do Personagem</label>
                <input 
                  type="text" 
                  placeholder="Ex: Jean (JJ)"
                  className="w-full bg-[#1e293b] border border-slate-700 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Conceito principal</label>
                <input 
                  type="text" 
                  placeholder="Ex: Ex-policial investigador particular"
                  className="w-full bg-[#1e293b] border border-slate-700 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50"
                  value={concept}
                  onChange={(e) => setConcept(e.target.value)}
                />
              </div>
            </div>

            {/* Avatar Selection */}
            <div className="space-y-3 bg-[#1e293b]/60 p-4 rounded-xl border border-slate-800">
              <label className="text-xs uppercase text-[#fbbf24] font-bold tracking-wider block">Foto / Avatar do Personagem</label>
              <div className="flex flex-col md:flex-row gap-4">
                {/* Current Avatar preview */}
                <div className="w-16 h-16 bg-slate-900 rounded-lg border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <User className="w-7 h-7 text-slate-600" />
                  )}
                </div>
                {/* Custom URL Input & Preset Grid */}
                <div className="flex-1 space-y-2">
                  <input 
                    type="text" 
                    placeholder="Cole o link de uma imagem da internet para ser a foto do personagem..."
                    className="w-full bg-[#1e293b]/80 border border-slate-700 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-[#fbbf24]/50"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                  />
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block">Ou selecione um avatar medieval clássico:</span>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { name: 'Guerreiro', seed: 'Guerreiro' },
                        { name: 'Maga', seed: 'Maga' },
                        { name: 'Arqueiro', seed: 'Arqueiro' },
                        { name: 'Clériga', seed: 'Cleriga' },
                        { name: 'Bárbaro', seed: 'Barbaro' },
                        { name: 'Ladina', seed: 'Ladina' },
                        { name: 'Cavaleiro', seed: 'Cavaleiro' },
                        { name: 'Xamã', seed: 'Xama' },
                      ].map((preset) => {
                        const url = `https://api.dicebear.com/7.x/adventurer/svg?seed=${preset.seed}`;
                        const isSelected = avatarUrl === url;
                        return (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => setAvatarUrl(url)}
                            className={`w-10 h-10 bg-slate-900 rounded border hover:border-[#fbbf24]/50 transition-all overflow-hidden flex items-center justify-center p-0.5 cursor-pointer ${
                              isSelected ? 'border-[#fbbf24] bg-[#fbbf24]/10' : 'border-slate-800'
                            }`}
                            title={preset.name}
                          >
                            <img src={url} alt={preset.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">
                {editingChar 
                  ? 'Nível de Poder da Campanha (XP Inicial - Bloqueado em Edição)' 
                  : 'Nível de Poder da Campanha (XP Inicial)'}
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { name: 'Hábil', xp: 30 },
                  { name: 'Prodígio', xp: 45 },
                  { name: 'Herói Local', xp: 60 },
                  { name: 'Herói Nacional', xp: 90 },
                  { name: 'Super', xp: 150 },
                  { name: 'Divindade', xp: 666 }
                ].map((tier) => (
                  <button
                    key={tier.name}
                    type="button"
                    disabled={!!editingChar}
                    onClick={() => setXpTotal(tier.xp)}
                    className={`p-3 text-center border rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer ${
                      editingChar
                        ? (xpTotal === tier.xp 
                          ? 'bg-[#fbbf24]/5 border-[#fbbf24]/20 text-[#fbbf24]/60 cursor-not-allowed' 
                          : 'bg-slate-900 border-slate-800 opacity-40 text-slate-500 cursor-not-allowed')
                        : xpTotal === tier.xp 
                          ? 'bg-[#fbbf24]/10 border-[#fbbf24] text-[#fbbf24]' 
                          : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <span className="text-xs font-bold font-serif">{tier.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono mt-0.5">{tier.xp} XP</span>
                  </button>
                ))}
              </div>
              {editingChar && (
                <p className="text-[10px] text-slate-500 italic mt-1 font-sans">
                  Sua ficha possui **{xpTotal} XP total** (incluindo pontos concedidos pelo Mestre). Gaste seu saldo restante de **{xpRemaining} XP** livremente!
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs uppercase text-slate-400 font-bold tracking-wider">Anotações Biográficas</label>
              <textarea 
                placeholder="Escreva mais sobre as fraquezas, cicatrizes, passados polêmicos..."
                rows={4}
                className="w-full bg-[#1e293b] border border-slate-700 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-[#fbbf24]/50 resize-none"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* STEP 2: ATRIBUTOS */}
        {step === 2 && (
          <div className="max-w-xl mx-auto space-y-6 animate-fade-in font-sans">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-lg font-serif text-white uppercase tracking-wider font-bold">2. Atributos Básicos</h3>
              <p className="text-xs text-slate-400 leading-relaxed mt-1">
                Seu explorador começa com nível 5 em todos os atributos (média humana). Cada nível acima de 5 custa 5 XP. Níveis abaixo de 5 devolvem 5 XP.
              </p>
            </div>

            <div className="space-y-6">
              {/* Vigor */}
              <div className="bg-[#1e293b] border border-slate-800 rounded-xl p-5 flex items-center justify-between shadow-lg">
                <div className="space-y-1 max-w-[60%]">
                  <h4 className="text-[#fbbf24] font-serif font-bold text-base uppercase tracking-wider">Vigor (Vig)</h4>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    Representa força física, vigor muscular, vitalidade, resistência a toxinas e fôlego. Afeta PV, bônus de dano e capacidade de carga.
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => vig > 1 && setVig(vig - 1)}
                    className="w-8 h-8 rounded bg-slate-800 border border-slate-700 text-white flex items-center justify-center font-bold text-sm hover:bg-slate-700"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-serif font-extrabold text-2xl text-white w-8 text-center">{vig}</span>
                  <button 
                    onClick={() => setVig(vig + 1)}
                    className="w-8 h-8 rounded bg-[#fbbf24] text-[#0f172a] flex items-center justify-center font-bold text-sm hover:bg-[#d97706]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Agilidade */}
              <div className="bg-[#1e293b] border border-slate-800 rounded-xl p-5 flex items-center justify-between shadow-lg">
                <div className="space-y-1 max-w-[60%]">
                  <h4 className="text-[#fbbf24] font-serif font-bold text-base uppercase tracking-wider">Agilidade (Agi)</h4>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    Representa destreza manual, coordenação motora, reflexos rápidos e flexibilidade corporal. Determina a sua Dificuldade-Alvo.
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => agi > 1 && setAgi(agi - 1)}
                    className="w-8 h-8 rounded bg-slate-800 border border-slate-700 text-white flex items-center justify-center font-bold text-sm hover:bg-slate-700"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-serif font-extrabold text-2xl text-white w-8 text-center">{agi}</span>
                  <button 
                    onClick={() => setAgi(agi + 1)}
                    className="w-8 h-8 rounded bg-[#fbbf24] text-[#0f172a] flex items-center justify-center font-bold text-sm hover:bg-[#d97706]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Inteligência */}
              <div className="bg-[#1e293b] border border-slate-800 rounded-xl p-5 flex items-center justify-between shadow-lg">
                <div className="space-y-1 max-w-[60%]">
                  <h4 className="text-[#fbbf24] font-serif font-bold text-base uppercase tracking-wider">Inteligência (Int)</h4>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    Representa raciocínio lógico, capacidade mental, dedução e compreensão. Determina a Percepção e a Força de Vontade.
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => int > 1 && setInt(int - 1)}
                    className="w-8 h-8 rounded bg-slate-800 border border-slate-700 text-white flex items-center justify-center font-bold text-sm hover:bg-slate-700"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-serif font-extrabold text-2xl text-white w-8 text-center">{int}</span>
                  <button 
                    onClick={() => setInt(int + 1)}
                    className="w-8 h-8 rounded bg-[#fbbf24] text-[#0f172a] flex items-center justify-center font-bold text-sm hover:bg-[#d97706]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: SECUNDÁRIOS */}
        {step === 3 && (
          <div className="max-w-2xl mx-auto space-y-6 animate-fade-in font-sans">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-lg font-serif text-white uppercase tracking-wider font-bold">3. Atributos Secundários e Derivados</h3>
              <p className="text-xs text-slate-400 leading-relaxed mt-1">
                Calculados automaticamente a partir de seus atributos básicos. Você pode investir XP adicional para personalizar alguns deles.
              </p>
            </div>

            {/* Calculations Read-Only */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Dificuldade-Alvo</p>
                <p className="text-lg font-bold text-[#fbbf24] mt-1">Alvo {alvo}</p>
                <p className="text-[9px] text-slate-500 mt-0.5">Dificuldade para lhe acertar</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Bônus de Dano</p>
                <p className="text-lg font-bold text-[#fbbf24] mt-1">{danoBonus}</p>
                <p className="text-[9px] text-slate-500 mt-0.5">Adicionado a ataques corporais</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Velocidade</p>
                <p className="text-lg font-bold text-[#fbbf24] mt-1">{velocidade} m/s</p>
                <p className="text-[9px] text-slate-500 mt-0.5">Menor entre Vig e Agi</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Carga Pesada</p>
                <p className="text-lg font-bold text-[#fbbf24] mt-1">{cargaPesada} kg</p>
                <p className="text-[9px] text-slate-500 mt-0.5">Máx: {cargaMaximaMin}-{cargaMaximaMax} kg</p>
              </div>
            </div>

            {/* Customizer Stats */}
            <div className="space-y-4">
              {/* Extra PV */}
              <div className="bg-[#1e293b] border border-slate-800 rounded-xl p-4 flex justify-between items-center">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider">Pontos de Vida Extras (Vig Base: {basePV})</h4>
                  <p className="text-[10px] text-slate-400">Pode comprar/vender até 3 PV extras ao custo de 2 XP cada.</p>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    disabled={pvComprado <= -3}
                    onClick={() => setPvComprado(pvComprado - 1)}
                    className="w-7 h-7 bg-slate-800 border border-slate-700 text-white flex items-center justify-center rounded disabled:opacity-30 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <div className="text-center w-16">
                    <p className="font-extrabold text-base text-white">{pvMax} PV</p>
                    <p className="text-[8px] text-[#fbbf24] font-mono">
                      {pvComprado > 0 ? `+${pvComprado} comprados` : pvComprado < 0 ? `${pvComprado} vendidos` : 'Padrão'}
                    </p>
                  </div>
                  <button 
                    disabled={pvComprado >= 3}
                    onClick={() => setPvComprado(pvComprado + 1)}
                    className="w-7 h-7 bg-[#fbbf24] text-[#0f172a] flex items-center justify-center rounded disabled:opacity-30 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Extra Percepção */}
              <div className="bg-[#1e293b] border border-slate-800 rounded-xl p-4 flex justify-between items-center">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider">Percepção Extra (Int Base: {int})</h4>
                  <p className="text-[10px] text-slate-400">Pode comprar/vender até 2 níveis ao custo de 2 XP cada.</p>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    disabled={percepcaoComprado <= -2}
                    onClick={() => setPercepcaoComprado(percepcaoComprado - 1)}
                    className="w-7 h-7 bg-slate-800 border border-slate-700 text-white flex items-center justify-center rounded disabled:opacity-30 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <div className="text-center w-16">
                    <p className="font-extrabold text-base text-white">Nível {percepcao}</p>
                    <p className="text-[8px] text-[#fbbf24] font-mono">
                      {percepcaoComprado > 0 ? `+${percepcaoComprado} comprados` : percepcaoComprado < 0 ? `${percepcaoComprado} vendidos` : 'Padrão'}
                    </p>
                  </div>
                  <button 
                    disabled={percepcaoComprado >= 2}
                    onClick={() => setPercepcaoComprado(percepcaoComprado + 1)}
                    className="w-7 h-7 bg-[#fbbf24] text-[#0f172a] flex items-center justify-center rounded disabled:opacity-30 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Extra Força de Vontade */}
              <div className="bg-[#1e293b] border border-slate-800 rounded-xl p-4 flex justify-between items-center">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider">Força de Vontade Extra (Int Base: {int})</h4>
                  <p className="text-[10px] text-slate-400">Pode comprar/vender até 2 níveis ao custo de 2 XP cada.</p>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    disabled={forcaVontadeComprado <= -2}
                    onClick={() => setForcaVontadeComprado(forcaVontadeComprado - 1)}
                    className="w-7 h-7 bg-slate-800 border border-slate-700 text-white flex items-center justify-center rounded disabled:opacity-30 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <div className="text-center w-16">
                    <p className="font-extrabold text-base text-white">Nível {forcaVontade}</p>
                    <p className="text-[8px] text-[#fbbf24] font-mono">
                      {forcaVontadeComprado > 0 ? `+${forcaVontadeComprado} comprados` : forcaVontadeComprado < 0 ? `${forcaVontadeComprado} vendidos` : 'Padrão'}
                    </p>
                  </div>
                  <button 
                    disabled={forcaVontadeComprado >= 2}
                    onClick={() => setForcaVontadeComprado(forcaVontadeComprado + 1)}
                    className="w-7 h-7 bg-[#fbbf24] text-[#0f172a] flex items-center justify-center rounded disabled:opacity-30 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: VIRTUDES E DEFEITOS */}
        {step === 4 && (
          <div className="max-w-5xl mx-auto space-y-6 animate-fade-in font-sans">
            <div className="border-b border-slate-800 pb-3 flex flex-col md:flex-row md:justify-between items-start md:items-center gap-2">
              <div>
                <h3 className="text-lg font-serif text-white uppercase tracking-wider font-bold">4. Escolha Virtudes e Defeitos</h3>
                <p className="text-xs text-slate-400 leading-relaxed mt-1">
                  Virtudes custam XP. Defeitos devolvem XP, mas o total reembolsado por defeitos é limitado a 1/3 do XP Inicial (Máximo: {Math.floor(xpTotal / 3)} XP).
                </p>
              </div>
              <div className="px-3 py-1.5 bg-[#fbbf24]/10 border border-[#fbbf24]/30 rounded text-[#fbbf24] text-xs font-bold font-mono">
                Defeitos Atuais: {selectedDefects.reduce((sum, d) => sum + d.refund, 0)} XP / {Math.floor(xpTotal / 3)} XP (Máximo)
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Virtues Section */}
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <h4 className="text-[#fbbf24] font-serif font-bold uppercase tracking-wider text-sm">Virtudes</h4>
                  <div className="relative w-48 text-xs">
                    <input 
                      type="text" 
                      placeholder="Buscar Virtudes..."
                      className="w-full bg-[#1e293b] border border-slate-700 rounded-lg py-1 px-3.5 pr-8 text-white focus:outline-none focus:border-[#fbbf24]/50"
                      value={virtueFilter}
                      onChange={(e) => setVirtueFilter(e.target.value)}
                    />
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-2" />
                  </div>
                </div>

                <div className="space-y-2.5 h-[320px] overflow-y-auto pr-2">
                  {VIRTUES.filter(v => v.name.toLowerCase().includes(virtueFilter.toLowerCase()) || v.description.toLowerCase().includes(virtueFilter.toLowerCase()))
                    .map((v) => {
                      const isSelected = selectedVirtues.some(item => item.id === v.id);
                      return (
                        <div 
                          key={v.id}
                          onClick={() => handleToggleVirtue(v)}
                          className={`p-3 border rounded-xl flex justify-between items-center cursor-pointer transition-all ${
                            isSelected 
                              ? 'bg-[#fbbf24]/10 border-[#fbbf24]' 
                              : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="max-w-[80%]">
                            <p className="text-xs font-bold text-white flex items-center gap-1.5">
                              {v.name}
                              {v.isExtraordinary && <span className="text-purple-400 font-bold text-[9px] uppercase tracking-tighter">[Sobrenatural]</span>}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1 leading-normal font-sans">{v.description}</p>
                          </div>
                          <span className="text-xs font-bold font-mono text-[#fbbf24] shrink-0">
                            {v.cost} XP
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Defects Section */}
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <h4 className="text-[#fbbf24] font-serif font-bold uppercase tracking-wider text-sm">Defeitos</h4>
                  <div className="relative w-48 text-xs">
                    <input 
                      type="text" 
                      placeholder="Buscar Defeitos..."
                      className="w-full bg-[#1e293b] border border-slate-700 rounded-lg py-1 px-3.5 pr-8 text-white focus:outline-none focus:border-[#fbbf24]/50"
                      value={defectFilter}
                      onChange={(e) => setDefectFilter(e.target.value)}
                    />
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-2" />
                  </div>
                </div>

                <div className="space-y-2.5 h-[320px] overflow-y-auto pr-2">
                  {DEFECTS.filter(d => d.name.toLowerCase().includes(defectFilter.toLowerCase()) || d.description.toLowerCase().includes(defectFilter.toLowerCase()))
                    .map((d) => {
                      const isSelected = selectedDefects.some(item => item.id === d.id);
                      return (
                        <div 
                          key={d.id}
                          onClick={() => handleToggleDefect(d)}
                          className={`p-3 border rounded-xl flex justify-between items-center cursor-pointer transition-all ${
                            isSelected 
                              ? 'bg-[#fbbf24]/10 border-red-500/50' 
                              : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="max-w-[80%]">
                            <p className="text-xs font-bold text-white flex items-center gap-1.5">
                              {d.name}
                              {d.isExtraordinary && <span className="text-purple-400 font-bold text-[9px] uppercase tracking-tighter">[Sobrenatural]</span>}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1 leading-normal font-sans">{d.description}</p>
                          </div>
                          <span className="text-xs font-bold font-mono text-green-400 shrink-0">
                            -{d.refund} XP
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: APTIDÕES (SKILLS) */}
        {step === 5 && (
          <div className="max-w-4xl mx-auto space-y-6 animate-fade-in font-sans">
            <div className="border-b border-slate-800 pb-3 flex flex-col md:flex-row md:justify-between items-start md:items-center gap-2">
              <div>
                <h3 className="text-lg font-serif text-white uppercase tracking-wider font-bold">5. Aptidões e Especialidades</h3>
                <p className="text-xs text-slate-400 leading-relaxed mt-1">
                  Adquira aptidões e atribua uma especialização. O nível é medido relativamente ao atributo base de cada habilidade.
                </p>
              </div>
              <div className="relative w-64 text-xs shrink-0">
                <input 
                  type="text" 
                  placeholder="Buscar Aptidões..."
                  className="w-full bg-[#1e293b] border border-slate-700 rounded-lg py-1.5 px-3.5 pr-8 text-white focus:outline-none focus:border-[#fbbf24]/50"
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                />
                <Search className="w-4 h-4 text-slate-500 absolute right-2.5 top-2" />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: List of Unpurchased skills */}
              <div className="bg-[#1e293b] border border-slate-800 rounded-xl p-4 lg:col-span-1 space-y-3">
                <h4 className="text-xs text-[#fbbf24] font-bold uppercase tracking-wider border-b border-slate-800 pb-2">Aptidões Disponíveis</h4>
                <div className="space-y-2 h-[340px] overflow-y-auto pr-1">
                  {APTITUDES.filter(a => !charSkills.some(cs => cs.id === a.id) && a.name.toLowerCase().includes(skillSearch.toLowerCase()))
                    .map((apt) => (
                      <div 
                        key={apt.id}
                        onClick={() => handleAddSkill(apt.id)}
                        className="p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg flex items-center justify-between text-xs cursor-pointer group"
                      >
                        <div>
                          <p className="font-bold text-slate-200 group-hover:text-[#fbbf24] transition-colors">{apt.name}</p>
                          <span className="text-[9px] text-slate-500 uppercase font-mono">Atributo Base: {apt.attributeBase.toUpperCase()}</span>
                        </div>
                        <Plus className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#fbbf24]" />
                      </div>
                    ))}
                </div>
              </div>

              {/* Right Columns: Purchased Skills Editor */}
              <div className="lg:col-span-2 space-y-3">
                <h4 className="text-xs text-[#fbbf24] font-bold uppercase tracking-wider border-b border-slate-800 pb-2">Aptidões Compradas ({charSkills.length})</h4>
                <div className="space-y-3 h-[340px] overflow-y-auto pr-1">
                  {charSkills.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 italic text-xs border border-dashed border-slate-800 rounded-xl">
                      Nenhuma habilidade selecionada. Clique no menu lateral esquerdo para adicionar habilidades treinadas.
                    </div>
                  ) : (
                    charSkills.map((skill) => {
                      const apt = APTITUDES.find(item => item.id === skill.id)!;
                      // Base value calculation
                      let baseValue = 5;
                      if (apt.attributeBase === 'vig') baseValue = vig;
                      else if (apt.attributeBase === 'agi') baseValue = agi;
                      else if (apt.attributeBase === 'int') baseValue = int;
                      else if (apt.attributeBase === 'per') baseValue = percepcao;

                      const xpCost = getSkillCost(baseValue, skill.level);

                      return (
                        <div 
                          key={skill.id}
                          className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-inner"
                        >
                          <div className="space-y-1 md:max-w-[45%]">
                            <p className="text-xs font-bold text-white">{apt.name}</p>
                            <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-mono uppercase">
                              Base ({apt.attributeBase.toUpperCase()}): {baseValue}
                            </span>
                            <div className="flex items-center gap-1.5 pt-1">
                              <span className="text-[9px] text-slate-500">Especialidade (+2):</span>
                              <input 
                                type="text"
                                placeholder="Cena do Crime, Espadas..."
                                className="bg-[#1e293b] border border-slate-800 rounded py-0.5 px-2 text-[10px] text-white focus:outline-none focus:border-[#fbbf24]/50 w-full"
                                value={skill.specialty}
                                onChange={(e) => handleUpdateSkill(skill.id, skill.level, e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-4 shrink-0 font-sans justify-between">
                            <div className="flex items-center gap-2">
                              <button 
                                type="button"
                                disabled={skill.level <= 1}
                                onClick={() => handleUpdateSkill(skill.id, skill.level - 1, skill.specialty)}
                                className="w-6 h-6 rounded bg-slate-800 text-white flex items-center justify-center font-bold text-xs hover:bg-slate-700 cursor-pointer"
                              >
                                -
                              </button>
                              <div className="text-center w-14">
                                <p className="text-xs font-bold text-white">Nível {skill.level}</p>
                                <p className="text-[8px] text-[#fbbf24]">Esp: {skill.level + 2}</p>
                              </div>
                              <button 
                                type="button"
                                onClick={() => handleUpdateSkill(skill.id, skill.level + 1, skill.specialty)}
                                className="w-6 h-6 rounded bg-[#fbbf24] text-[#0f172a] flex items-center justify-center font-bold text-xs hover:bg-[#d97706] cursor-pointer"
                              >
                                +
                              </button>
                            </div>

                            <div className="text-right font-mono text-xs w-16 text-slate-300">
                              <span>{xpCost} XP</span>
                            </div>

                            <button 
                              onClick={() => handleRemoveSkill(skill.id)}
                              className="text-red-400 hover:text-red-300 text-xs font-bold tracking-tighter"
                            >
                              Remover
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* STEP 6: EQUIPAMENTOS E DINHEIRO */}
        {step === 6 && (
          <div className="max-w-5xl mx-auto space-y-6 animate-fade-in font-sans">
            <div className="border-b border-slate-800 pb-3 flex flex-col md:flex-row md:justify-between items-start md:items-center gap-2">
              <div>
                <h3 className="text-lg font-serif text-white uppercase tracking-wider font-bold">6. Equipamentos e Recursos</h3>
                <p className="text-xs text-slate-400 leading-relaxed mt-1">
                  Compre itens, armas e proteções com base no seu dinheiro de inicial.
                </p>
              </div>

              <div className="flex gap-4 items-center shrink-0">
                <div className="text-xs">
                  <span className="text-slate-500 uppercase font-bold tracking-wider mr-1">Filtrar Era:</span>
                  <select 
                    className="bg-[#1e293b] border border-slate-700 rounded py-1 px-2 text-white"
                    value={eraChoice}
                    onChange={(e) => setEraChoice(e.target.value)}
                  >
                    <option value="Bronze">Era Bronze ($700)</option>
                    <option value="Medieval">Era Medieval ($1000)</option>
                    <option value="Digital">Era Digital ($5000)</option>
                  </select>
                </div>
                <div className="px-3 py-1.5 bg-[#fbbf24]/10 border border-[#fbbf24]/30 rounded text-[#fbbf24] text-xs font-bold font-mono flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5" />
                  {money} restantes
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Left Column: Equipment catalog */}
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-slate-800 pb-1">
                  <h4 className="text-[#fbbf24] font-serif font-bold uppercase tracking-wider text-sm">Catálogo de Armas & Proteções</h4>
                  <input 
                    type="text" 
                    placeholder="Filtrar catálogo..."
                    className="bg-[#1e293b] border border-slate-700 rounded py-0.5 px-2 text-xs text-white focus:outline-none w-36"
                    value={equipSearch}
                    onChange={(e) => setEquipSearch(e.target.value)}
                  />
                </div>

                <div className="space-y-2 h-[320px] overflow-y-auto pr-2">
                  {EQUIPMENT.filter(e => 
                    (e.era === eraChoice || e.era === 'Qualquer') &&
                    e.name.toLowerCase().includes(equipSearch.toLowerCase())
                  ).map((eq) => {
                    const isPurchased = selectedEquip.some(item => item.id === eq.id);
                    return (
                      <div 
                        key={eq.id}
                        onClick={() => handleToggleEquip(eq)}
                        className={`p-3 border rounded-xl flex justify-between items-center cursor-pointer transition-all ${
                          isPurchased 
                            ? 'bg-[#fbbf24]/10 border-[#fbbf24]' 
                            : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="max-w-[70%]">
                          <p className="text-xs font-bold text-white flex items-center gap-1">
                            {eq.name}
                            <span className="text-[9px] text-slate-500 font-mono font-normal">({eq.weight} kg)</span>
                          </p>
                          <p className="text-[9px] text-slate-400 mt-1 leading-normal font-sans italic">{eq.stats}</p>
                        </div>
                        <span className="text-xs font-bold font-mono text-[#fbbf24] shrink-0">
                          ${eq.price}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Purchased list summary */}
              <div className="bg-[#1e293b] border border-slate-800 rounded-xl p-5 space-y-4">
                <h4 className="text-xs text-[#fbbf24] font-bold uppercase tracking-wider border-b border-slate-800 pb-2">Itens Comprados ({selectedEquip.length})</h4>
                <div className="space-y-2 h-[260px] overflow-y-auto pr-1">
                  {selectedEquip.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 italic text-xs">Nenhum equipamento adquirido. Clique na lista para comprar itens para sua jornada.</div>
                  ) : (
                    selectedEquip.map((eq) => (
                      <div key={eq.id} className="p-2 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between text-xs">
                        <div>
                          <p className="font-bold text-white">{eq.name}</p>
                          <span className="text-[9px] text-slate-500 font-mono font-normal">{eq.weight} kg • {eq.type.toUpperCase()}</span>
                        </div>
                        <button 
                          onClick={() => handleToggleEquip(eq)}
                          className="text-red-400 hover:text-red-300 font-bold"
                        >
                          Devolver
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-slate-800 pt-3 flex justify-between text-xs text-slate-400">
                  <span>Peso Total Carregado:</span>
                  <span className={`font-mono font-bold ${selectedEquip.reduce((sum, e) => sum + e.weight, 0) > cargaPesada ? 'text-red-400' : 'text-slate-300'}`}>
                    {selectedEquip.reduce((sum, e) => sum + e.weight, 0).toFixed(1)} kg / {cargaPesada} kg
                  </span>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* STEP 7: FINALIZAÇÃO */}
        {step === 7 && (
          <div className="max-w-2xl mx-auto space-y-6 animate-fade-in text-slate-300 font-sans">
            <div className="border-b border-slate-800 pb-3 text-center">
              <Sparkles className="w-8 h-8 text-[#fbbf24] mx-auto mb-2" />
              <h3 className="text-xl font-serif text-white uppercase tracking-wider font-bold">7. Finalizar e Gravar Ficha</h3>
              <p className="text-xs text-slate-400 leading-relaxed mt-1">
                Revise os detalhes de seu explorador Épico antes de gravar a ficha permanentemente na Taverna.
              </p>
            </div>

            {/* Visual Sheet Preview (Structured similarly to printed paper sheet) */}
            <div className="bg-[#1e293b] border border-[#fbbf24]/30 rounded-xl p-6 space-y-6 shadow-xl">
              {/* Profile Card header */}
              <div className="flex justify-between items-start border-b border-slate-800 pb-4">
                <div>
                  <h4 className="text-lg font-serif font-bold text-white">{name || 'Sem Nome'}</h4>
                  <p className="text-xs italic text-slate-400 mt-1">{concept || 'Sem Conceito'}</p>
                </div>
                <div className="px-2.5 py-1 bg-[#fbbf24]/20 text-[#fbbf24] border border-[#fbbf24]/30 rounded text-xs font-mono font-bold uppercase">
                  XP Sobrando: {xpRemaining} / {xpTotal}
                </div>
              </div>

              {/* Attributes block */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-900/50 p-2.5 border border-slate-800 rounded-lg text-center">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Vigor</span>
                  <p className="text-xl font-bold text-[#fbbf24] mt-0.5">{vig}</p>
                </div>
                <div className="bg-slate-900/50 p-2.5 border border-slate-800 rounded-lg text-center">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Agilidade</span>
                  <p className="text-xl font-bold text-[#fbbf24] mt-0.5">{agi}</p>
                </div>
                <div className="bg-slate-900/50 p-2.5 border border-slate-800 rounded-lg text-center">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Inteligência</span>
                  <p className="text-xl font-bold text-[#fbbf24] mt-0.5">{int}</p>
                </div>
              </div>

              {/* Secondary calculations */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Pontos de Vida</span>
                  <p className="text-sm font-bold text-slate-200 mt-0.5">{pvMax} PV</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Alvo</span>
                  <p className="text-sm font-bold text-slate-200 mt-0.5">Alvo {alvo}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Dano Bônus</span>
                  <p className="text-sm font-bold text-slate-200 mt-0.5">{danoBonus}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Velocidade</span>
                  <p className="text-sm font-bold text-slate-200 mt-0.5">{velocidade} m/s</p>
                </div>
              </div>

              {/* Virtues and Defects listings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs border-t border-slate-800 pt-4">
                <div className="space-y-2">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Virtudes ({selectedVirtues.length})</span>
                  <ul className="list-disc pl-4 space-y-1 text-slate-300">
                    {selectedVirtues.map(v => <li key={v.id}>{v.name} ({v.cost} XP)</li>)}
                    {selectedVirtues.length === 0 && <li className="text-slate-500 italic list-none">Nenhuma selecionada.</li>}
                  </ul>
                </div>
                <div className="space-y-2">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Defeitos ({selectedDefects.length})</span>
                  <ul className="list-disc pl-4 space-y-1 text-slate-300">
                    {selectedDefects.map(d => <li key={d.id}>{d.name} (-{d.refund} XP)</li>)}
                    {selectedDefects.length === 0 && <li className="text-slate-500 italic list-none">Nenhum selecionado.</li>}
                  </ul>
                </div>
              </div>

              {/* Skills summary */}
              <div className="border-t border-slate-800 pt-4 space-y-2 text-xs">
                <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Aptidões e Especialidades ({charSkills.length})</span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-slate-300">
                  {charSkills.map(cs => {
                    const apt = APTITUDES.find(item => item.id === cs.id)!;
                    return (
                      <div key={cs.id} className="flex justify-between border-b border-slate-800/50 pb-1">
                        <span>{apt.name} {cs.specialty ? `(${cs.specialty})` : ''}</span>
                        <span className="text-[#fbbf24] font-bold font-mono">Nível {cs.level} (Esp: {cs.level + 2})</span>
                      </div>
                    );
                  })}
                  {charSkills.length === 0 && <p className="text-slate-500 italic">Nenhuma treinada.</p>}
                </div>
              </div>
            </div>

            {/* Validation and warning for XP below 0 */}
            {xpRemaining < 0 && (
              <div className="p-3.5 bg-red-900/30 border border-red-500/20 text-red-200 text-xs rounded-xl flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-400 shrink-0" />
                <span>
                  <strong>Aviso:</strong> Você ultrapassou os pontos de XP disponíveis ({xpRemaining} XP). Ajuste seus Atributos, Virtudes ou Aptidões antes de salvar.
                </span>
              </div>
            )}
          </div>
        )}

      </div>

      {/* Stepper Footer Controls */}
      <div className="bg-slate-900 border-t border-slate-800 p-4 px-6 flex justify-between shrink-0">
        <button 
          type="button"
          disabled={step === 1}
          onClick={() => setStep(step - 1)}
          className="px-4 py-2 border border-slate-700 text-slate-300 disabled:opacity-30 rounded font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Anterior
        </button>

        {step < 7 ? (
          <button 
            type="button"
            onClick={() => setStep(step + 1)}
            className="px-4 py-2 bg-[#fbbf24] hover:bg-[#d97706] text-[#0f172a] rounded font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            Avançar
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button 
            type="button"
            disabled={loading || xpRemaining < 0}
            onClick={handleSave}
            className="px-5 py-2 bg-green-500 hover:bg-green-600 disabled:opacity-40 text-[#0f172a] rounded font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            {loading ? 'Salvando...' : 'Gravar Ficha'}
            <Check className="w-4 h-4" />
          </button>
        )}
      </div>

    </div>
  );
}
