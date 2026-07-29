-- ============================================================================
-- Tavernacúlos RPG System — Schema Postgres/Supabase
-- Substitui Firestore. Rode isso no SQL Editor do Supabase (ou via `psql`
-- contra o Postgres do docker-compose).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- USERS  (perfil público; auth em si fica em auth.users, gerenciado pelo
-- Supabase Auth — substitui o Firebase Auth)
-- ----------------------------------------------------------------------------
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  photo_url text,
  email text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- Cria automaticamente uma linha em public.users quando alguém se registra
-- (equivalente ao que o front fazia manualmente no Firebase)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, display_name, photo_url, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'photo_url',
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- CAMPAIGNS
-- ----------------------------------------------------------------------------
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  master_id uuid not null references public.users (id) on delete cascade,
  era text,
  invite_code text unique,
  invite_password text,
  archived boolean not null default false,
  -- Usados pelo ResourcesPanel para definir uma imagem de fundo do chat
  ambient_bg_url text,
  ambient_bg_name text,
  created_at timestamptz not null default now()
);

-- Substitui o array `members` do documento Firestore por uma tabela normalizada
create table if not exists public.campaign_members (
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  role text not null check (role in ('master', 'player')),
  joined_at timestamptz not null default now(),
  primary key (campaign_id, user_id)
);

-- ----------------------------------------------------------------------------
-- CHARACTERS
-- ----------------------------------------------------------------------------
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  campaign_id uuid references public.campaigns (id) on delete set null,
  name text not null,
  concept text,
  xp_total int not null default 0,
  xp_available int not null default 0,
  vig int not null default 5,
  agi int not null default 5,
  int_attr int not null default 5,
  pv_comprado int not null default 0,
  percepcao_comprado int not null default 0,
  forca_vontade_comprado int not null default 0,
  -- Mantidos como JSONB: eram listas de sub-objetos livres no Firestore
  -- (virtudes/defeitos/perícias/equipamentos variam de personagem a personagem).
  virtues jsonb not null default '[]',
  defects jsonb not null default '[]',
  skills jsonb not null default '[]',
  equipment jsonb not null default '[]',
  money numeric not null default 0,
  notes text,
  avatar_url text,
  -- PV atual em combate (o PV máximo é calculado a partir de vig/pv_comprado no front)
  current_pv int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- MESSAGES (chat da campanha)
-- ----------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  -- text (não uuid/FK): mensagens de sistema e do Oráculo IA usam os
  -- pseudo-remetentes 'system' / 'oracle', que não são linhas em public.users.
  user_id text not null,
  user_name text,
  user_photo text,
  type text not null check (type in ('text', 'dice', 'file', 'oracle')),
  content text,
  dice_data jsonb,
  file_url text,
  -- Canal da mensagem: null/'global' = todos veem; 'private'/'solo' = só remetente + destinatários
  visibility text check (visibility in ('global', 'private', 'solo')),
  recipient_uids text[],
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- EVOLUTION LOGS
-- ----------------------------------------------------------------------------
create table if not exists public.evolution_logs (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  character_name text,
  campaign_id uuid references public.campaigns (id) on delete set null,
  campaign_name text,
  type text not null check (type in ('creation', 'xp_reward', 'evolution')),
  description text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- CAMPAIGN RESOURCES
-- ----------------------------------------------------------------------------
create table if not exists public.campaign_resources (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  name text,
  type text,
  data jsonb,
  created_at timestamptz not null default now()
);

-- Índices para as queries mais comuns
create index if not exists idx_characters_user on public.characters (user_id);
create index if not exists idx_characters_campaign on public.characters (campaign_id);
create index if not exists idx_messages_campaign on public.messages (campaign_id, created_at);
create index if not exists idx_evolution_character on public.evolution_logs (character_id);
create index if not exists idx_resources_campaign on public.campaign_resources (campaign_id);
create index if not exists idx_campaign_members_user on public.campaign_members (user_id);

-- ============================================================================
-- ROW LEVEL SECURITY  (equivalente às firestore.rules)
-- ============================================================================
alter table public.users enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_members enable row level security;
alter table public.characters enable row level security;
alter table public.messages enable row level security;
alter table public.evolution_logs enable row level security;
alter table public.campaign_resources enable row level security;

-- USERS: leitura para qualquer autenticado, escrita só do próprio perfil
create policy "users_select" on public.users for select using (auth.uid() is not null);
create policy "users_update_own" on public.users for update using (auth.uid() = id);

-- CAMPAIGNS
create policy "campaigns_select" on public.campaigns for select using (auth.uid() is not null);
create policy "campaigns_insert_own" on public.campaigns for insert with check (auth.uid() = master_id);
create policy "campaigns_update_master_or_member" on public.campaigns for update using (
  auth.uid() = master_id
  or exists (select 1 from public.campaign_members m where m.campaign_id = id and m.user_id = auth.uid())
);
create policy "campaigns_delete_master" on public.campaigns for delete using (auth.uid() = master_id);

-- CAMPAIGN_MEMBERS
create policy "members_select" on public.campaign_members for select using (auth.uid() is not null);
create policy "members_insert" on public.campaign_members for insert with check (
  auth.uid() = user_id
  or exists (select 1 from public.campaigns c where c.id = campaign_id and c.master_id = auth.uid())
);
create policy "members_delete" on public.campaign_members for delete using (
  auth.uid() = user_id
  or exists (select 1 from public.campaigns c where c.id = campaign_id and c.master_id = auth.uid())
);

-- CHARACTERS
create policy "characters_select" on public.characters for select using (auth.uid() is not null);
create policy "characters_insert_own" on public.characters for insert with check (auth.uid() = user_id);
create policy "characters_update_owner_or_master" on public.characters for update using (
  auth.uid() = user_id
  or exists (
    select 1 from public.campaigns c
    where c.id = campaign_id and c.master_id = auth.uid()
  )
);
create policy "characters_delete_own" on public.characters for delete using (auth.uid() = user_id);

-- MESSAGES: só membros da campanha leem; qualquer autenticado cria; só autor edita/apaga
create policy "messages_select_members" on public.messages for select using (
  exists (
    select 1 from public.campaign_members m
    where m.campaign_id = messages.campaign_id and m.user_id = auth.uid()
  )
  or exists (
    select 1 from public.campaigns c
    where c.id = messages.campaign_id and c.master_id = auth.uid()
  )
);
create policy "messages_insert" on public.messages for insert with check (auth.uid() is not null);
create policy "messages_update_own" on public.messages for update using (auth.uid()::text = user_id);
create policy "messages_delete_own" on public.messages for delete using (auth.uid()::text = user_id);

-- EVOLUTION_LOGS: leitura/escrita para autenticados (igual à regra original)
create policy "evolution_select" on public.evolution_logs for select using (auth.uid() is not null);
create policy "evolution_insert" on public.evolution_logs for insert with check (auth.uid() is not null);

-- Índice extra para as novas colunas de messages
create index if not exists idx_messages_visibility on public.messages (campaign_id, visibility);

-- CAMPAIGN_RESOURCES: leitura/escrita para autenticados (igual à regra original)
create policy "resources_all" on public.campaign_resources for select using (auth.uid() is not null);
create policy "resources_insert" on public.campaign_resources for insert with check (auth.uid() is not null);
create policy "resources_update" on public.campaign_resources for update using (auth.uid() is not null);
create policy "resources_delete" on public.campaign_resources for delete using (auth.uid() is not null);

-- ============================================================================
-- REALTIME  (equivalente ao onSnapshot do Firestore)
-- No Supabase, habilite a publicação abaixo para que as tabelas emitam eventos
-- via websocket (supabase-js .channel(...).on('postgres_changes', ...)).
-- ============================================================================
alter publication supabase_realtime add table public.campaigns;
alter publication supabase_realtime add table public.characters;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.campaign_resources;
