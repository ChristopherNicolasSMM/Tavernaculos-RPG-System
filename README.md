# 🏰 Tavernacúlos RPG Companion

O **Tavernacúlos RPG** é uma plataforma digital completa e altamente imersiva para sessões de RPG de Mesa baseadas no **SISTEMA ÉPICO RPG (2d6)**. Desenvolvido para conectar Mestres e Jogadores de forma fluida, o aplicativo oferece rolagem de dados em tempo real, fichas dinâmicas, gerenciamento completo de recursos da campanha e um **Oráculo de Inteligência Artificial** para responder dúvidas sobre regras instantaneamente.

---

## 🎨 Principais Recursos

### 1. 👥 Área da Mesa & Fichas Dinâmicas
*   **Vínculo Instantâneo**: Os jogadores podem criar suas fichas de personagem no menu principal e vinculá-las instantaneamente a qualquer campanha ativa usando o código de convite da sala.
*   **Controle de Pontos de Vida (PV)**: Gestão ágil de PV em tempo real para os jogadores e para o Mestre.
*   **Exportação Completa**: Opção de exportar a ficha do personagem para um arquivo HTML estilizado e pronto para impressão com apenas um clique.
*   **Design Compacto e Responsivo**: Nova interface otimizada para celulares, eliminando rolagem excessiva através de abas dedicadas para o Chat, Lista de Jogadores e Ficha de Personagem.

### 2. ⚔️ Sistema de Rolagem de Dados & Modos
*   **Rolagem Manual e Atalhos**: Digite `/r 2d6+mod` no chat ou use os atalhos rápidos de rolagem (de `2d6+0` a `2d6+8`).
*   **Modos de Vantagem e Desvantagem**:
    *   **Vantagem (3d6)**: Rola 3 dados de 6 lados e mantém a soma dos dois melhores resultados.
    *   **Desvantagem (1d6)**: Rola apenas 1 dado de 6 lados.
*   **Rolagem Inteligente de Atributos/Aptidões**: Clique em qualquer Atributo ou Aptidão da sua ficha lateral para rolar automaticamente no chat com o modo ativo.

### 3. 🖼️ Controle de Ambiente e Cenário (Mestre)
*   **Fundo de Chat Dinâmico**: O Mestre pode definir qualquer imagem de ilustração de seus recursos cadastrados (como monstros enfrentados ou mapas de masmorras) como plano de fundo sutil e imersivo para o chat de todos os jogadores.
*   **Gerenciamento de Recursos**: Painel do mestre para cadastrar Monstros, Mapas Hierárquicos (com submapas e locais internos), NPCs e Aventuras da campanha.

### 4. 🔮 Oráculo de Inteligência Artificial
*   **Adjudicação de Regras**: Digite `/oraculo [pergunta]` no chat para consultar as regras oficiais do Sistema Épico, criar descrições de cenários, inventar ganchos de história ou NPCs na hora com a ajuda do Oráculo (Gemini 2.5).

---

## 📂 Documentação e Manuais Disponíveis

Para auxiliar jogadores e mestres em suas jornadas, criamos manuais detalhados em formato Markdown na raiz do projeto:

1.  📖 [**MANUAL_SISTEMA.md**](./MANUAL_SISTEMA.md): Guia completo do jogador com as regras oficiais do **SISTEMA ÉPICO RPG (2d6)**, atributos, testes, vantagens e dificuldades.
2.  👑 [**MANUAL_MESTRE.md**](./MANUAL_MESTRE.md): Manual exclusivo do Mestre de Jogo sobre como conduzir campanhas, recompensar XP, gerenciar mapas e monstros, e controlar o clima visual e narrativo da sala.
3.  🛠️ [**MANUAL_TECNICO.md**](./MANUAL_TECNICO.md): Documentação técnica completa com fluxos de navegação, diagramas Mermaid (DER/MER, diagramas de classe e sequenciais), casos de uso detalhados e regras de segurança.

---

## 🛠️ Tecnologias Utilizadas

*   **Frontend**: React (v19) com TypeScript e Vite.
*   **Estilização**: Tailwind CSS com fontes customizadas (*Inter* e *JetBrains Mono*).
*   **Banco de Dados**: Postgres via [Supabase](https://supabase.com) (tabelas relacionais + Realtime).
*   **Autenticação**: Supabase Auth (e-mail/senha + Google OAuth).
*   **Ícones**: Lucide React.
*   **Inteligência Artificial**: Google Gemini API via rota segura no Express.
*   **Deploy**: Docker (`Dockerfile` + `docker-compose.yml`).

---

## 🚀 Como Iniciar

### Opção A — Local com Node

1.  **Crie um projeto no [Supabase](https://supabase.com)** (ou suba um self-hosted) e rode o script `supabase/schema.sql` no SQL Editor. Ele cria todas as tabelas, políticas de segurança (RLS) e habilita o Realtime.
2.  **Copie `.env.example` para `.env`** e preencha `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e `GEMINI_API_KEY`.
3.  **Instale as dependências**:
    ```bash
    npm install
    ```
4.  **Inicie o servidor de desenvolvimento**:
    ```bash
    npm run dev
    ```
5.  **Acesse no navegador**: `http://localhost:3000`

### Opção B — Docker

1.  Faça os passos 1 e 2 acima (banco Supabase + `.env`).
2.  Suba o container:
    ```bash
    docker compose up --build
    ```
3.  **Acesse no navegador**: `http://localhost:3000`

> Veja mais detalhes e opções de self-hosting do Supabase nos comentários do próprio `docker-compose.yml`.
