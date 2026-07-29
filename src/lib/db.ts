import { supabase } from './supabase';
import {
  rowToCampaign,
  rowToCharacter,
  characterToRow,
  rowToMessage,
  messageToRow,
  rowToEvolutionLog,
  evolutionLogToRow,
  rowToResource,
  resourceToRow,
} from './mappers';

const CAMPAIGN_SELECT = '*, campaign_members(user_id, role)';

// ============================================================================
// CAMPAIGNS
// ============================================================================
export async function fetchCampaignsForUser(userId: string) {
  const { data: memberships, error: memErr } = await supabase
    .from('campaign_members')
    .select('campaign_id')
    .eq('user_id', userId);
  if (memErr) throw memErr;

  const ids = (memberships ?? []).map((m: any) => m.campaign_id);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from('campaigns')
    .select(CAMPAIGN_SELECT)
    .in('id', ids)
    .order('created_at', { ascending: false });
  if (error) throw error;

  return (data ?? []).map(rowToCampaign);
}

/** Real-time: campanhas das quais o usuário é membro (equivalente ao onSnapshot com array-contains). */
export function subscribeCampaignsForUser(userId: string, cb: (campaigns: any[]) => void) {
  let cancelled = false;
  const refresh = async () => {
    try {
      const camps = await fetchCampaignsForUser(userId);
      if (!cancelled) cb(camps);
    } catch (err) {
      console.error('Erro ao atualizar campanhas:', err);
    }
  };
  refresh();

  const channel = supabase
    .channel(`campaigns-for-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'campaigns' }, refresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'campaign_members' }, refresh)
    .subscribe();

  return () => {
    cancelled = true;
    supabase.removeChannel(channel);
  };
}

/** Real-time: uma única campanha (equivalente ao onSnapshot(doc(...))). */
export function subscribeCampaign(campaignId: string, cb: (campaign: any | null) => void) {
  const fetchOne = async () => {
    const { data, error } = await supabase
      .from('campaigns')
      .select(CAMPAIGN_SELECT)
      .eq('id', campaignId)
      .maybeSingle();
    if (error) {
      console.error(error);
      return;
    }
    cb(data ? rowToCampaign(data) : null);
  };
  fetchOne();

  const channel = supabase
    .channel(`campaign-${campaignId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'campaigns', filter: `id=eq.${campaignId}` },
      fetchOne
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'campaign_members', filter: `campaign_id=eq.${campaignId}` },
      fetchOne
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}

export async function createCampaign(input: {
  name: string;
  description: string;
  masterId: string;
  era: string;
  inviteCode: string;
  invitePassword: string | null;
}) {
  const { data, error } = await supabase
    .from('campaigns')
    .insert({
      name: input.name,
      description: input.description,
      master_id: input.masterId,
      era: input.era,
      invite_code: input.inviteCode,
      invite_password: input.invitePassword,
    })
    .select()
    .single();
  if (error) throw error;

  const { error: memErr } = await supabase
    .from('campaign_members')
    .insert({ campaign_id: data.id, user_id: input.masterId, role: 'master' });
  if (memErr) throw memErr;

  return data.id as string;
}

export async function findCampaignByInviteCode(code: string) {
  const { data, error } = await supabase
    .from('campaigns')
    .select(CAMPAIGN_SELECT)
    .eq('invite_code', code)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToCampaign(data) : null;
}

export async function joinCampaign(campaignId: string, userId: string) {
  const { error } = await supabase
    .from('campaign_members')
    .upsert({ campaign_id: campaignId, user_id: userId, role: 'player' }, { onConflict: 'campaign_id,user_id' });
  if (error) throw error;
}

export async function toggleArchiveCampaign(campaignId: string, archived: boolean) {
  const { error } = await supabase.from('campaigns').update({ archived }).eq('id', campaignId);
  if (error) throw error;
}

export async function releaseCharactersFromCampaign(campaignId: string) {
  const { error } = await supabase
    .from('characters')
    .update({ campaign_id: null })
    .eq('campaign_id', campaignId);
  if (error) throw error;
}

export async function setCampaignAmbientBg(campaignId: string, url: string | null, name: string | null) {
  const { error } = await supabase
    .from('campaigns')
    .update({ ambient_bg_url: url, ambient_bg_name: name })
    .eq('id', campaignId);
  if (error) throw error;
}

// ============================================================================
// CHARACTERS
// ============================================================================
export async function fetchCharactersForUser(userId: string) {
  const { data, error } = await supabase
    .from('characters')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(rowToCharacter);
}

export function subscribeCharactersForUser(userId: string, cb: (chars: any[]) => void) {
  const refresh = async () => {
    try {
      cb(await fetchCharactersForUser(userId));
    } catch (err) {
      console.error('Erro ao atualizar personagens:', err);
    }
  };
  refresh();

  const channel = supabase
    .channel(`characters-user-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'characters', filter: `user_id=eq.${userId}` },
      refresh
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}

export function subscribeCharactersForCampaign(campaignId: string, cb: (chars: any[]) => void) {
  const refresh = async () => {
    const { data, error } = await supabase.from('characters').select('*').eq('campaign_id', campaignId);
    if (error) {
      console.error(error);
      return;
    }
    cb((data ?? []).map(rowToCharacter));
  };
  refresh();

  const channel = supabase
    .channel(`characters-campaign-${campaignId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'characters', filter: `campaign_id=eq.${campaignId}` },
      refresh
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}

export async function fetchAvailableCharactersForUser(userId: string) {
  const { data, error } = await supabase.from('characters').select('*').eq('user_id', userId);
  if (error) throw error;
  const chars = (data ?? []).map(rowToCharacter);

  const available: any[] = [];
  for (const char of chars) {
    if (!char.campaignId) {
      available.push(char);
      continue;
    }
    const { data: camp } = await supabase
      .from('campaigns')
      .select('archived')
      .eq('id', char.campaignId)
      .maybeSingle();
    // Se a campanha não existe mais ou está arquivada, o personagem está livre para uso
    if (!camp || camp.archived) available.push(char);
  }
  return available;
}

export async function deleteCharacter(charId: string) {
  const { error } = await supabase.from('characters').delete().eq('id', charId);
  if (error) throw error;
}

export async function updateCharacter(charId: string, patch: any) {
  const { error } = await supabase.from('characters').update(characterToRow(patch)).eq('id', charId);
  if (error) throw error;
}

export async function createCharacter(charData: any) {
  const row = characterToRow(charData);
  const { data, error } = await supabase.from('characters').insert(row).select().single();
  if (error) throw error;
  return data.id as string;
}

// ============================================================================
// MESSAGES
// ============================================================================
export function subscribeMessages(campaignId: string, cb: (msgs: any[]) => void) {
  const fetchAll = async () => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('created_at', { ascending: true });
    if (error) {
      console.error(error);
      return;
    }
    cb((data ?? []).map(rowToMessage));
  };
  fetchAll();

  const channel = supabase
    .channel(`messages-${campaignId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'messages', filter: `campaign_id=eq.${campaignId}` },
      fetchAll
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}

export async function sendMessage(msg: any) {
  const { error } = await supabase.from('messages').insert(messageToRow(msg));
  if (error) throw error;
}

// ============================================================================
// EVOLUTION LOGS
// ============================================================================
export async function addEvolutionLog(log: any) {
  const { error } = await supabase.from('evolution_logs').insert(evolutionLogToRow(log));
  if (error) throw error;
}

export async function fetchEvolutionLogsForCharacter(characterId: string) {
  const { data, error } = await supabase
    .from('evolution_logs')
    .select('*')
    .eq('character_id', characterId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(rowToEvolutionLog);
}

// ============================================================================
// CAMPAIGN RESOURCES
// ============================================================================
export function subscribeResources(campaignId: string, cb: (items: any[]) => void) {
  const fetchAll = async () => {
    const { data, error } = await supabase.from('campaign_resources').select('*').eq('campaign_id', campaignId);
    if (error) {
      console.error(error);
      return;
    }
    cb((data ?? []).map(rowToResource));
  };
  fetchAll();

  const channel = supabase
    .channel(`resources-${campaignId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'campaign_resources', filter: `campaign_id=eq.${campaignId}` },
      fetchAll
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}

export async function saveResource(resource: any, editingId: string | null) {
  const row = resourceToRow(resource);
  if (editingId) {
    const { error } = await supabase.from('campaign_resources').update(row).eq('id', editingId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('campaign_resources').insert(row);
    if (error) throw error;
  }
}

export async function deleteResource(id: string) {
  const { error } = await supabase.from('campaign_resources').delete().eq('id', id);
  if (error) throw error;
}
