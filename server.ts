import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

// Lazy initialize Gemini client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required server-side.");
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// API healthcheck endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", system: "Épico RPG (Base 2d6)" });
});

// Oracle proxy endpoint (server-side to protect Gemini API Key)
app.post("/api/oracle", async (req, res) => {
  const { prompt, history } = req.body;

  if (!prompt) {
    res.status(400).json({ error: "O campo prompt é obrigatório." });
    return;
  }

  try {
    const ai = getGeminiClient();

    // Context format containing key rules of Épico RPG (from Rulebook OCR)
    const rulebookContext = `
Você é o Oráculo do sistema Épico RPG (sistema genuinamente brasileiro criado por Rafael Lopes Vivian). Use as regras do Épico RPG como única fonte de verdade.
REGRAS CRÍTICAS DO SISTEMA ÉPICO RPG:
1. Mecânica Principal: Rolagem de Dados é Base 2d6 (usar dois dados de 6 faces).
2. Testes de Habilidade: Sucesso = 2d6 + Atributo (ou Aptidão) >= Dificuldade-Alvo.
3. Atributos Básicos (Níveis de 1 a 15): Vigor (Vig), Agilidade (Agi), Inteligência (Int). Humanos comuns começam no nível 5 (média).
4. Sucesso Crítico: Quando o jogador tira dois 6 nos dados (6 e 6), garantindo sucesso automático na tarefa. Em combate, multiplica o dano total por 2.
5. Falha Crítica: Quando o jogador tira dois 1 nos dados (1 e 1) em qualquer teste de dados, resultando em um revés desastroso.
6. Teste em Vantagem: Rola 3 dados de 6 faces em vez de 2, somando os dois melhores resultados.
7. Teste em Desvantagem: Rola apenas 1 dado de 6 faces em vez de 2. Tirar 1 representa falha crítica instantânea.
8. Atributos Secundários:
   - PV (Pontos de Vida): Baseado em Vigor (Vig 5 = 10 PV, Vig 6 = 12 PV, Vig 7 = 12 PV, Vig 8 = 14 PV, Vig 10 = 16 PV, Vig 12 = 18 PV, Vig 14 = 20 PV).
   - Dificuldade-Alvo (Alvo): Baseado em Agilidade (Agi 5 = Alvo 12, Agi 6 = Alvo 12, Agi 7 = Alvo 13, Agi 10 = Alvo 14, Agi 12 = Alvo 15).
   - Bônus de Dano: Adicionado a ataques corporais (Vig 5 = +0, Vig 7 = +1, Vig 9 = +2, Vig 11 = +3, Vig 13 = +4, Vig 15 = +5).
   - Velocidade: Menor valor entre Vigor e Agilidade.
   - Carga Pesada: Vigor x 5 kg. Carga Máxima: Carga Pesada x3 a x4.
   - Percepção e Força de Vontade: Inicialmente igual à Inteligência.
9. Combate: O dano recebido é igual à diferença entre a jogada de ataque do atacante e a jogada de defesa do defensor (Ataque - Defesa), somado ao dano da arma e subtraído da proteção da armadura do alvo. Dano = (Ataque - Defesa) + Dano da Arma - Proteção da Armadura.

Sua personalidade e tom de resposta:
- Responda sempre em Português do Brasil (PT-BR).
- Mantenha um tom Dark Fantasy imersivo, misterioso, humilde e profissional.
- Se o usuário pedir para gerar um NPC, siga o template oficial incluindo Atributos (Vig, Agi, Int), PV, Alvo, Bônus de Dano, Aptidões e Equipamentos formatados em Markdown.
- Se o usuário pedir uma cena, descreva encontros aleatórios sombrios, florestas perigosas, masmorras mofadas de forma curta e atmosférica.
- Seja sempre objetivo nas respostas de regras, mas use uma introdução/finalização evocativa e condizente com um Oráculo de fantasia sombria.
- Leve em consideração o histórico recente do chat que foi fornecido para formular respostas coesas com a cena atual da sessão.
`;

    // Format chat history for context
    const historyText = history && history.length > 0 
      ? history.map((h: any) => `${h.sender}: ${h.content}`).join("\n") 
      : "Nenhum histórico recente.";

    const fullPrompt = `
RULEBOOK CONTEXT:
${rulebookContext}

RECENT SESSION CHAT HISTORY:
${historyText}

USER QUERY FOR ORACLE:
${prompt}

ORACLE RESPONSE (PT-BR):
`;

    // Call Gemini 2.0 Flash or 2.5 Flash
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: fullPrompt,
    });

    const reply = response.text || "O Oráculo permaneceu em silêncio...";
    res.json({ reply });

  } catch (err: any) {
    console.error("Gemini Oracle Error:", err);
    res.status(500).json({ error: "Erro ao consultar o Oráculo: " + err.message });
  }
});

// Configure Vite or Serve Static Files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Tavernacúlos RPG] Server running on http://localhost:${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
}

startServer();
