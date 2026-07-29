import { Campaign, Character, Message } from '../types';

// ============================================================================
// CAMPAIGNS
// ============================================================================
export function rowToCampaign(row: any): Campaign & {
  memberUids: string[];
  ambientBgUrl?: string | null;
  ambientBgName?: string | null;
} {
  const members = (row.campaign_members ?? []).map((m: any) => ({
    uid: m.user_id,
    role: m.role,
  }));
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    masterId: row.master_id,
    era: row.era,
    inviteCode: row.invite_code,
    invitePassword: row.invite_password ?? undefined,
    members,
    memberUids: members.map((m: any) => m.uid),
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    archived: row.archived ?? false,
    ambientBgUrl: row.ambient_bg_url ?? null,
    ambientBgName: row.ambient_bg_name ?? null,
  } as any;
}

// ============================================================================
// CHARACTERS
// ============================================================================
export function rowToCharacter(row: any): Character & { currentPV?: number | null } {
  return {
    id: row.id,
    userId: row.user_id,
    campaignId: row.campaign_id ?? undefined,
    name: row.name,
    concept: row.concept ?? '',
    xpTotal: row.xp_total,
    xpAvailable: row.xp_available,
    attributes: { vig: row.vig, agi: row.agi, int: row.int_attr },
    pvComprado: row.pv_comprado,
    percepcaoComprado: row.percepcao_comprado,
    forcaVontadeComprado: row.forca_vontade_comprado,
    virtues: row.virtues ?? [],
    defects: row.defects ?? [],
    skills: row.skills ?? [],
    equipment: row.equipment ?? [],
    money: Number(row.money ?? 0),
    notes: row.notes ?? '',
    avatarUrl: row.avatar_url ?? undefined,
    currentPV: row.current_pv ?? null,
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : Date.now(),
  } as any;
}

// Converte um objeto parcial (camelCase, como o app monta em memória) para uma
// linha pronta para insert/update no Postgres (snake_case).
export function characterToRow(data: any) {
  const row: any = {};
  if (data.userId !== undefined) row.user_id = data.userId;
  if ('campaignId' in data) row.campaign_id = data.campaignId || null;
  if (data.name !== undefined) row.name = data.name;
  if (data.concept !== undefined) row.concept = data.concept;
  if (data.xpTotal !== undefined) row.xp_total = data.xpTotal;
  if (data.xpAvailable !== undefined) row.xp_available = data.xpAvailable;
  if (data.attributes) {
    row.vig = data.attributes.vig;
    row.agi = data.attributes.agi;
    row.int_attr = data.attributes.int;
  }
  if (data.pvComprado !== undefined) row.pv_comprado = data.pvComprado;
  if (data.percepcaoComprado !== undefined) row.percepcao_comprado = data.percepcaoComprado;
  if (data.forcaVontadeComprado !== undefined) row.forca_vontade_comprado = data.forcaVontadeComprado;
  if (data.virtues !== undefined) row.virtues = data.virtues;
  if (data.defects !== undefined) row.defects = data.defects;
  if (data.skills !== undefined) row.skills = data.skills;
  if (data.equipment !== undefined) row.equipment = data.equipment;
  if (data.money !== undefined) row.money = data.money;
  if (data.notes !== undefined) row.notes = data.notes;
  if (data.avatarUrl !== undefined) row.avatar_url = data.avatarUrl;
  if (data.currentPV !== undefined) row.current_pv = data.currentPV;
  row.updated_at = new Date().toISOString();
  return row;
}

// ============================================================================
// MESSAGES
// ============================================================================
export function rowToMessage(row: any): Message & { visibility?: string; recipientUids?: string[] } {
  return {
    id: row.id,
    campaignId: row.campaign_id,
    userId: row.user_id,
    userName: row.user_name,
    userPhoto: row.user_photo ?? undefined,
    type: row.type,
    content: row.content ?? '',
    diceData: row.dice_data ?? undefined,
    fileURL: row.file_url ?? undefined,
    visibility: row.visibility ?? undefined,
    recipientUids: row.recipient_uids ?? undefined,
    timestamp: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
  } as any;
}

export function messageToRow(msg: any) {
  return {
    campaign_id: msg.campaignId,
    user_id: String(msg.userId),
    user_name: msg.userName ?? null,
    user_photo: msg.userPhoto ?? null,
    type: msg.type,
    content: msg.content ?? null,
    dice_data: msg.diceData ?? null,
    file_url: msg.fileURL ?? null,
    visibility: msg.visibility ?? null,
    recipient_uids: msg.recipientUids ?? null,
  };
}

// ============================================================================
// EVOLUTION LOGS
// ============================================================================
export function rowToEvolutionLog(row: any) {
  return {
    id: row.id,
    characterId: row.character_id,
    characterName: row.character_name,
    campaignId: row.campaign_id ?? '',
    campaignName: row.campaign_name ?? '',
    type: row.type,
    description: row.description,
    timestamp: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
  };
}

export function evolutionLogToRow(log: any) {
  return {
    character_id: log.characterId,
    character_name: log.characterName ?? null,
    campaign_id: log.campaignId || null,
    campaign_name: log.campaignName || null,
    type: log.type,
    description: log.description ?? null,
  };
}

// ============================================================================
// CAMPAIGN RESOURCES
// Campos específicos por tipo (monstro/mapa/npc/aventura) variam bastante,
// então guardamos em `data` (jsonb) e "achatamos" de volta ao ler, para o
// resto do app continuar lendo item.hp, item.imageUrl etc. normalmente.
// ============================================================================
export function rowToResource(row: any) {
  return {
    id: row.id,
    campaignId: row.campaign_id,
    type: row.type,
    name: row.name,
    description: row.description ?? '',
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    ...(row.data ?? {}),
  };
}

export function resourceToRow(resource: any) {
  const { campaignId, type, name, description, createdAt, ...rest } = resource;
  return {
    campaign_id: campaignId,
    type,
    name,
    description: description ?? null,
    data: rest,
  };
}
