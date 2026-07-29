# 🛠️ MANUAL TÉCNICO - TAVERNACÚLOS RPG

Este manual documenta os aspectos técnicos, a arquitetura de dados, os fluxos de navegação e os casos de uso do ecossistema do **Tavernacúlos RPG**, servindo como referência para expansões, auditoria de código e manutenção.

---

## 🧭 1. Fluxo de Telas (Navegação do Usuário)

O fluxo de navegação foi projetado para ser intuitivo, com layouts responsivos de alta fidelidade e transições rápidas orientadas por abas adaptativas para dispositivos móveis.

```mermaid
flowchart TD
    A[Tela de Autenticação / Portão da Taverna] -->|Login / Cadastro Bem-sucedido| B[Painel de Aventuras / Dashboard]
    
    %% Dashboard Options
    B -->|Meu Perfil| C[Perfil do Jogador]
    B -->|Criar Campanha / Ficha| D[Modal de Criação]
    B -->|Entrar por Código| E[Mesa da Campanha]
    
    %% Profile Actions
    C -->|Mudar Nome / Senha| C
    C -->|Voltar e Rolar para Campanhas| B
    C -->|Voltar e Rolar para Fichas| B
    
    %% Active Room Flow
    E -->|Mestre de Jogo| F[Sala da Campanha: Visão DM]
    E -->|Jogador| G[Sala da Campanha: Visão Player]
    
    %% Room Components
    F --> H[Painel do Mestre: Lista, Dano, Cura, Conceder XP]
    F --> I[Recursos: Adicionar Monstros, Mapas Hierárquicos, NPCs e Aventuras]
    I -->|Alterar Cenário| J[Definir Imagem de Fundo do Chat para Todos]
    
    G --> K[Ver Ficha Lateral]
    G --> L[Rolador de Dados Rápido]
    
    %% Shared Chat Actions
    F & G -->|Chat Sincronizado| M[Chat Log / Linha do Tempo]
    M -->|/oraculo [pergunta]| N[Oráculo de IA: Gemini]
    M -->|/r [rolagem]| O[Mecanismo 2d6 / Vantagem / Desvantagem]
```

---

## 🎯 2. Casos de Uso Principais (Use Cases)

Abaixo estão detalhados os principais fluxos de interação suportados pelo sistema e suas regras de negócio.

### UC01: Alteração Segura de Senha
*   **Atores**: Jogador Autenticado.
*   **Pré-requisitos**: Usuário deve estar logado e possuir sessão válida no Supabase Auth.
*   **Fluxo Principal**:
    1. O usuário clica em "Meu Perfil".
    2. Clica nos atalhos rápidos de estatísticas para verificar seu progresso ou rola até a seção "Alterar Senha do Grimório".
    3. Digita a nova senha e a confirmação (mínimo de 6 caracteres).
    4. O sistema valida localmente e chama `supabase.auth.updateUser({ password })`.
    5. O sistema exibe um aviso de sucesso.
*   **Tratamento de Exceções**:
    *   *Sessão expirada ou antiga*: quando a API retorna um erro relacionado à sessão, o sistema orienta o usuário a deslogar e relogar na taverna para proceder com a alteração com segurança.

### UC02: Gestão de Clima Visual (Plano de Fundo do Chat)
*   **Atores**: Mestre da Campanha.
*   **Pré-requisitos**: A campanha deve estar ativa e o usuário deve ser o criador (`masterId === user.uid`).
*   **Fluxo Principal**:
    1. O Mestre acessa a sala de jogo.
    2. Navega até a aba **Recursos** (painel direito) e seleciona um recurso visual de Mapa ou Monstro com URL de imagem cadastrada.
    3. Clica em **🖼️ Definir no Fundo**.
    4. O sistema atualiza a linha da campanha no Postgres (`ambient_bg_url` e `ambient_bg_name`), via `setCampaignAmbientBg()` em `src/lib/db.ts`.
    5. Através da assinatura Realtime do Supabase (`postgres_changes` na tabela `campaigns`), todos os jogadores na sala têm o plano de fundo de seus respectivos chats atualizado instantaneamente com uma camada semitransparente, imersiva e borrada da ilustração do cenário.
*   **Fluxo de Limpeza**:
    1. O Mestre clica em **🌟 Fundo Ativo (Remover)** no card do recurso ou no banner de status no topo.
    2. As colunas são definidas como `null` e o chat retorna ao seu fundo padrão profundo (#0b1120).

### UC03: Linha do Tempo de Evolução (Jornada de Lendas)
*   **Atores**: Jogador.
*   **Pré-requisitos**: Personagem criado ou campanha ativa.
*   **Fluxo Principal**:
    1. Toda vez que um personagem é criado, alterado (atributos ou aptidões aumentados) ou recebe recompensas de XP do Mestre, o sistema cria um registro histórico na tabela `evolution_logs`.
    2. O jogador clica no botão "Histórico" (ícone de relógio com seta) ao lado do personagem no painel de controle.
    3. O sistema abre a modal **Jornada de Lendas**, listando cronologicamente todas as conquistas do explorador (criação, aumentos de atributos, perícias treinadas e prêmios de XP recebidos com o nome da campanha correspondente).
    4. O jogador clica em **Exportar Jornada (HTML)** para gerar um arquivo HTML autônomo, estilizado e pronto para guardar como registro offline ou imprimir.

---

## 🗄️ 3. Diagrama de Entidade-Relacionamento (DER/MER)

Os dados são armazenados de forma relacional no **Postgres**, provisionado via **[Supabase](https://supabase.com)** (Auth + Realtime + Row Level Security). O schema completo, com todas as constraints e políticas de segurança, vive em [`supabase/schema.sql`](./supabase/schema.sql) — este diagrama é um resumo dele.

```mermaid
erDiagram
    users {
        uuid id PK "= auth.users.id"
        text email
        text display_name
        text photo_url
        text role "user | admin"
    }

    campaigns {
        uuid id PK
        text name
        text description
        uuid master_id FK
        text era
        text invite_code UK
        text invite_password
        boolean archived
        text ambient_bg_url
        text ambient_bg_name
        timestamptz created_at
    }

    campaign_members {
        uuid campaign_id PK,FK
        uuid user_id PK,FK
        text role "master | player"
        timestamptz joined_at
    }

    characters {
        uuid id PK
        uuid user_id FK
        uuid campaign_id FK "nullable"
        text name
        text concept
        text avatar_url
        int xp_total
        int xp_available
        int current_pv "nullable"
        int pv_comprado
        int vig
        int agi
        int int_attr
        jsonb virtues
        jsonb defects
        jsonb skills
        jsonb equipment
        numeric money
    }

    evolution_logs {
        uuid id PK
        uuid character_id FK
        text character_name
        uuid campaign_id FK "nullable"
        text campaign_name
        text type "creation, evolution, xp_reward"
        text description
        timestamptz created_at
    }

    messages {
        uuid id PK
        uuid campaign_id FK
        text user_id "uuid do jogador OU 'oracle'/'system'"
        text user_name
        text content
        text type "text, dice, file, oracle"
        text visibility "global, private, solo"
        text[] recipient_uids
        jsonb dice_data
        timestamptz created_at
    }

    campaign_resources {
        uuid id PK
        uuid campaign_id FK
        text type "monsters, maps, npcs, adventures"
        text name
        text description
        jsonb data "campos específicos por tipo (hp, imageUrl, parentMapId...)"
    }

    users ||--o{ characters : "possui"
    users ||--o{ campaign_members : "participa"
    campaigns ||--o{ campaign_members : "lista membros"
    campaigns ||--o{ campaign_resources : "contém"
    campaigns ||--o{ messages : "recebe"
    characters ||--o{ evolution_logs : "registra"
    campaigns ||--o{ characters : "vincula"
```

> **Nota sobre `messages.user_id`**: é uma coluna `text` (não `uuid` com FK) de propósito — as mensagens do Oráculo de IA e do Sistema usam os remetentes fixos `'oracle'` e `'system'`, que não existem como linhas em `public.users`.

### Camada de acesso a dados (`src/lib/`)

Nenhum componente React fala com o Supabase diretamente. Toda leitura/escrita passa por três módulos:

*   **`src/lib/supabase.ts`**: instancia o client (`createClient`) a partir de `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`.
*   **`src/lib/mappers.ts`**: converte linhas do Postgres (`snake_case`) para os tipos do app (`camelCase`, definidos em `src/types.ts`) e vice-versa. É aqui que campos "soltos" como os de `campaign_resources.data` (jsonb) são achatados de volta para o formato que a UI espera (`item.hp`, `item.imageUrl`, etc.).
*   **`src/lib/db.ts`**: funções de domínio (`subscribeCampaignsForUser`, `createCampaign`, `sendMessage`, `deleteCharacter`, ...) usadas pelos componentes. As funções `subscribe*` fazem uma consulta inicial e depois abrem um canal Realtime (`supabase.channel(...).on('postgres_changes', ...)`), retornando uma função de *cleanup* — o mesmo padrão de `useEffect` que o antigo `onSnapshot` do Firestore já usava.
*   **`src/lib/authState.ts`**: mantém um `getCurrentUser()` síncrono (equivalente ao antigo `auth.currentUser` do Firebase), atualizado em segundo plano por `supabase.auth.onAuthStateChange`.

---

## 🏛️ 4. Diagrama de Classes (Componentes e Regras de Negócio)

Diagrama de classes conceituais que regem as principais interações no código TypeScript/React do Tavernacúlos RPG:

```mermaid
classDiagram
    class UserProfile {
        +User authUser
        +int charCount
        +int campaignCount
        +newPassword string
        +handleUpdatePassword(e)
        +onBack(target)
    }

    class Dashboard {
        +Campaign[] campaigns
        +Character[] characters
        +campaignTab string "active|archived"
        +showTimelineModal boolean
        +handleToggleArchiveCampaign(campaignId, currentArchived)
        +handleOpenTimeline(char)
        +handleExportTimeline(char, logs)
        +handleExportCharacter(char)
    }

    class CampaignRoom {
        +Campaign campaign
        +Character linkedCharacter
        +mobileTab string "chat|players|sheet"
        +handleUnlinkCharacter(charId)
        +handleRollDice(formula, mode)
        +triggerOracleQuery(question)
    }

    class ResourcesPanel {
        +Resource[] resources
        +string activeBgUrl
        +handleSetChatBackground(url, name)
        +handleClearChatBackground()
    }

    class CharacterCreator {
        +Character editingChar
        +saveCharacter(charData)
        +logEvolutionChange(changes)
    }

    Dashboard --> UserProfile : Navega para
    Dashboard --> CampaignRoom : Inicializa Sessão
    CampaignRoom --> ResourcesPanel : Exibe Recursos
    CharacterCreator --> Dashboard : Atualiza Lista
```

---

## 🛡️ 5. Regras de Segurança do Banco de Dados (Row Level Security)

Com o Postgres/Supabase, as antigas *Security Rules* do Firestore viraram políticas de **Row Level Security (RLS)**, definidas em [`supabase/schema.sql`](./supabase/schema.sql) e aplicadas pelo próprio Postgres em cada consulta (não apenas no client). Elas garantem que apenas participantes autorizados de uma campanha possam visualizar e criar mensagens, recursos ou log de evolução, mantendo a integridade dos dados e a privacidade dos dados de jogo:

1.  **Tabela `campaigns`**:
    *   Qualquer usuário autenticado pode criar (`insert ... with check (auth.uid() = master_id)`).
    *   Leitura permitida para qualquer usuário autenticado (mesma permissividade do Firestore original).
    *   Edição restrita ao Mestre ou a membros listados em `campaign_members`.
    *   Exclusão restrita ao Mestre (`master_id`).
2.  **Tabela `campaign_members`**:
    *   Nova em relação ao Firestore: substitui o array `members` embutido no documento da campanha por uma tabela normalizada, o que também é o que permite políticas de RLS por linha.
    *   Inserção/remoção permitida ao próprio usuário (entrar/sair) ou ao Mestre da campanha.
3.  **Tabela `characters`**:
    *   Apenas o proprietário do personagem (`user_id = auth.uid()`) pode editar os atributos de sua ficha.
    *   O Mestre da campanha vinculada (`campaigns.master_id = auth.uid()`) tem permissão de edição parcial para aplicar alteração de PV (Dano/Cura) e conceder XP.
    *   Exclusão restrita ao proprietário.
4.  **Tabela `messages`**:
    *   Leitura restrita a membros da campanha correspondente (via `campaign_members`) ou ao Mestre.
    *   Qualquer usuário autenticado pode criar mensagens (inclusive em nome dos remetentes especiais `'oracle'`/`'system'`, usados pelas respostas automáticas).
    *   Mensagens privadas/solo (`visibility`) são filtradas no client a partir de `recipient_uids`; a leitura no banco continua liberada para todos os membros da mesa — a granularidade fina por destinatário é uma regra de apresentação, igual já era no Firestore.
5.  **Tabela `evolution_logs`**:
    *   Qualquer usuário autenticado participante da campanha pode ler e registrar.
6.  **Tabela `campaign_resources`**:
    *   Leitura e escrita liberadas para qualquer usuário autenticado (mesma permissividade do Firestore original — a UI restringe os botões de edição a `isMaster` no front).

> Diferença importante em relação ao Firestore: como RLS roda **dentro do Postgres**, essas regras valem também para qualquer acesso via SQL direto (Studio, `psql`, funções de banco), não só para chamadas feitas pelo client `supabase-js`.

---

## 🔮 6. Oráculo de Inteligência Artificial (Integração Gemini)

A inteligência artificial opera através de uma rota segura proxy Express (`/api/oracle`) para evitar a exposição de chaves privadas do servidor.

*   **SDK Utilizado**: `@google/genai` (Modelo recomendado: `gemini-2.5-flash`).
*   **System Prompt**: Configurado como um mestre sábio e detentor de todo o conhecimento sobre o **SISTEMA ÉPICO RPG (2d6)**. 
*   **Fluxo de Entrada**: Pergunta do usuário enviada como string formatada contendo regras ou contexto do jogo.
*   **Fluxo de Retorno**: O Oráculo avalia a resposta em conformidade estrita com o manual oficial contido no arquivo `/MANUAL_SISTEMA.md` e retorna a resposta formatada para exibição instantânea no chat.

---

## 📹 7. Integração de Áudio e Vídeo (Jitsi Meet)

A sala de campanha oferece suporte a videoconferência e chamadas de áudio imersivas integradas em tempo real via Jitsi Meet.

> **Servidor**: por padrão o app usa o servidor público `meet.jit.si`. Para rodar sua própria instância (recomendado em produção — sem depender de infraestrutura de terceiros), veja o guia em [`jitsi/README.md`](./jitsi/README.md). O domínio usado é controlado pela variável `VITE_JITSI_DOMAIN` (lida em tempo de build, junto com as variáveis do Supabase — ver seção 8).

### Regras de Negócio e Configuração Dinâmica
*   **Instanciação da Sala**: O nome da sala é gerado de forma estritamente dinâmica seguindo o padrão `Tavernaculos-Campanha-${campaignId}`, o que garante canais isolados e seguros para cada mesa.
*   **Identificação Automática**: O componente captura o `displayName` normalizado (via `getCurrentUser()`, que lê o `display_name` salvo nos metadados do usuário no Supabase Auth) e o repassa como `userInfo.displayName` para o Jitsi, inserindo-o automaticamente na chamada com seu nome correto sem necessidade de digitação.
*   **Interface Limpa e Integrada**: Através do `configOverwrite` e do `interfaceConfigOverwrite`, botões de chat interno do Jitsi, convites e gravação de tela são desativados, mantendo em destaque apenas ferramentas essenciais de videoconferência (microfone, câmera, compartilhamento de tela, grade de participantes, configurações e levantada de mão).
*   **Controle de Recursos e Vazamento de Memória**: O componente carrega a API externa de forma preguiçosa (`lazy load`) apenas quando o botão de entrada é acionado pelo usuário. Ao fechar a chamada ou sair da sala de campanha, o ciclo de vida do React invoca o método `.dispose()` da instância da API, finalizando imediatamente qualquer captura de áudio ou vídeo e desalocando recursos com segurança.

### UC04: Chamada de Vídeo Coletiva na Mesa
*   **Atores**: Qualquer Jogador participante da campanha.
*   **Pré-requisitos**: Estar dentro da Sala de Campanha correspondente.
*   **Fluxo Principal**:
    1. O jogador visualiza o painel esquerdo da sala e clica em **📹 Chamada de Vídeo/Áudio**.
    2. O componente `<JitsiCall>` é montado no topo da seção de Chat (Área Central).
    3. O sistema cria o iframe dinâmico configurando a sala com o ID da campanha e o nome do jogador.
    4. O Jitsi inicia com áudio e vídeo desativados (para evitar ruído inicial). O jogador gerencia seus controles de mídia diretamente na barra inferior do Jitsi.
    5. O usuário pode clicar em "Minimizar Vídeo" para ocultar os feeds de vídeo mantendo apenas o canal de áudio síncrono ativo, ou clicar em "Sair da Chamada / Desconectar" para desligar.


---

## 🐳 8. Infraestrutura e Deploy (Docker + Supabase)

O projeto roda tanto localmente via `npm` quanto containerizado via Docker; os dois caminhos usam exatamente o mesmo `npm run build`/`npm start` por baixo.

### Componentes

*   **`Dockerfile`**: build multi-stage (`node:20-alpine`). O stage `build` roda `npm install` + `npm run build` (Vite para o front, `esbuild` para empacotar `server.ts` em `dist/server.cjs`); o stage `runtime` instala só as dependências de produção e copia `dist/`.
*   **`docker-compose.yml`**: sobe apenas o serviço `app`. Não inclui um Postgres "puro" de propósito — o app depende do schema `auth.*` (Supabase Auth) e do Realtime, que só existem numa instância Supabase de verdade (Cloud ou self-hosted). Ver comentários no próprio arquivo para as duas opções.
*   **`supabase/schema.sql`**: fonte da verdade do schema. Cria tabelas, índices, políticas de RLS (seção 5) e habilita a publicação Realtime (`alter publication supabase_realtime add table ...`) nas tabelas que têm listeners no front (`campaigns`, `characters`, `messages`, `campaign_resources`).

### Variável de build vs. variável de runtime

`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e `VITE_JITSI_DOMAIN` são lidas pelo Vite **em tempo de build** e ficam embutidas no bundle JS enviado ao navegador — não são lidas em runtime pelo `server.ts`. Por isso o `Dockerfile` as recebe como `ARG` (disponíveis durante `RUN npm run build`), e o `docker-compose.yml` as repassa via `build.args`, não só via `environment`. Já `GEMINI_API_KEY` é o oposto: só é usada em runtime, pelo backend Express (`/api/oracle`), então basta estar em `environment`.

### Passo a passo mínimo

1. Criar um projeto no [Supabase](https://supabase.com) (ou self-host) e rodar `supabase/schema.sql` no SQL Editor.
2. Copiar `.env.example` para `.env` e preencher as chaves.
3. `docker compose up --build` (ou, sem Docker: `npm install && npm run build && npm start`).
