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
*   **Pré-requisitos**: Usuário deve estar logado e possuir sessão válida no Firebase Auth.
*   **Fluxo Principal**:
    1. O usuário clica em "Meu Perfil".
    2. Clica nos atalhos rápidos de estatísticas para verificar seu progresso ou rola até a seção "Alterar Senha do Grimório".
    3. Digita a nova senha e a confirmação (mínimo de 6 caracteres).
    4. O sistema valida localmente e envia a requisição de atualização para o Firebase Authentication.
    5. O sistema exibe um aviso de sucesso.
*   **Tratamento de Exceções**:
    *   *Sessão expirada ou antiga*: O Firebase exige login recente para atualizar a senha (`auth/requires-recent-login`). O sistema captura o erro de forma elegante e orienta o usuário a deslogar e relogar na taverna para proceder com a alteração com segurança.

### UC02: Gestão de Clima Visual (Plano de Fundo do Chat)
*   **Atores**: Mestre da Campanha.
*   **Pré-requisitos**: A campanha deve estar ativa e o usuário deve ser o criador (`masterId === user.uid`).
*   **Fluxo Principal**:
    1. O Mestre acessa a sala de jogo.
    2. Navega até a aba **Recursos** (painel direito) e seleciona um recurso visual de Mapa ou Monstro com URL de imagem cadastrada.
    3. Clica em **🖼️ Definir no Fundo**.
    4. O sistema atualiza o documento da campanha no Firestore (`ambientBgUrl` e `ambientBgName`).
    5. Através de escuta em tempo real (`onSnapshot`), todos os jogadores na sala têm o plano de fundo de seus respectivos chats atualizado instantaneamente com uma camada semitransparente, imersiva e borrada da ilustração do cenário.
*   **Fluxo de Limpeza**:
    1. O Mestre clica em **🌟 Fundo Ativo (Remover)** no card do recurso ou no banner de status no topo.
    2. O Firestore define o campo como nulo e o chat retorna ao seu fundo padrão profundo (#0b1120).

### UC03: Linha do Tempo de Evolução (Jornada de Lendas)
*   **Atores**: Jogador.
*   **Pré-requisitos**: Personagem criado ou campanha ativa.
*   **Fluxo Principal**:
    1. Toda vez que um personagem é criado, alterado (atributos ou aptidões aumentados) ou recebe recompensas de XP do Mestre, o sistema cria um registro histórico na coleção `evolution_logs`.
    2. O jogador clica no botão "Histórico" (ícone de relógio com seta) ao lado do personagem no painel de controle.
    3. O sistema abre a modal **Jornada de Lendas**, listando cronologicamente todas as conquistas do explorador (criação, aumentos de atributos, perícias treinadas e prêmios de XP recebidos com o nome da campanha correspondente).
    4. O jogador clica em **Exportar Jornada (HTML)** para gerar um arquivo HTML autônomo, estilizado e pronto para guardar como registro offline ou imprimir.

---

## 🗄️ 3. Diagrama de Entidade-Relacionamento (DER/MER)

Os dados são armazenados de forma estruturada no **Google Firebase Firestore** usando coleções de documentos indexados e otimizados para sincronização síncrona em milissegundos.

```mermaid
erDiagram
    users {
        string uid PK
        string email
        string displayName
        string photoURL
    }
    
    campaigns {
        string id PK
        string name
        string description
        string era
        string inviteCode
        string masterId FK
        string ambientBgUrl
        string ambientBgName
        array members
        int createdAt
        boolean archived
    }

    characters {
        string id PK
        string userId FK
        string campaignId FK
        string name
        string concept
        string avatarUrl
        int xpTotal
        int xpAvailable
        int pvCurrent
        int pvComprado
        object attributes "vig, agi, int"
        array skills "id, level"
    }

    evolution_logs {
        string id PK
        string characterId FK
        string characterName
        string campaignId FK
        string campaignName
        string type "creation, evolution, xp_reward"
        string description
        int timestamp
    }

    messages {
        string id PK
        string campaignId FK
        string userId FK
        string userName
        string content
        string type "chat, oracle, dice"
        string visibility "public, private, solo"
        int timestamp
    }

    campaign_resources {
        string id PK
        string campaignId FK
        string type "monster, map, npc, quest"
        string name
        string description
        string imageUrl
        string parentMapId FK
        object details "custom metadata fields"
    }

    users ||--o{ characters : "possui"
    campaigns ||--o{ campaign_resources : "contém"
    campaigns ||--o{ messages : "recebe"
    characters ||--o{ evolution_logs : "registra"
    campaigns ||--o{ characters : "vincula"
```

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

## 🛡️ 5. Regras de Segurança do Banco de Dados (Security Rules)

As regras do Firestore garantem que apenas participantes autorizados de uma campanha possam visualizar e criar mensagens, recursos ou log de evolução, mantendo a integridade dos dados e a privacidade dos dados de jogo:

1.  **Coleção `campaigns`**:
    *   Qualquer usuário autenticado pode criar.
    *   Leitura permitida se o UID do usuário estiver listado no array de `members`.
    *   Edição restrita ao Mestre (`masterId === request.auth.uid`).
2.  **Coleção `characters`**:
    *   Apenas o proprietário do personagem (`userId === request.auth.uid`) pode editar os atributos de sua ficha.
    *   O Mestre da campanha vinculada tem permissão de edição parcial para aplicar alteração de PV (Dano/Cura) e conceder XP.
3.  **Coleção `messages`**:
    *   Qualquer membro da mesa correspondente pode criar e ler.
    *   Mensagens privadas do Mestre só são visíveis para ele mesmo e o jogador destinatário.
4.  **Coleção `evolution_logs`**:
    *   Qualquer usuário autenticado participante da campanha pode ler e registrar.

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

### Regras de Negócio e Configuração Dinâmica
*   **Instanciação da Sala**: O nome da sala é gerado de forma estritamente dinâmica seguindo o padrão `Tavernaculos-Campanha-${campaignId}` do Firestore, o que garante canais isolados e seguros para cada mesa.
*   **Identificação Automática**: O componente captura o `displayName` do Firebase Auth do jogador e o repassa como `userInfo.displayName` para o Jitsi, inserindo-o automaticamente na chamada com seu nome correto sem necessidade de digitação.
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

