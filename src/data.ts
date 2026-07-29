import { Virtue, Defect, Aptitude } from './types';

export const VIRTUES: Virtue[] = [
  { id: 'aliado', name: 'Aliado', description: 'Você conhece uma pessoa de confiança que tem atitude amigável e pode lhe ajudar.', cost: 5, isExtraordinary: false },
  { id: 'ambidestro', name: 'Ambidestro', description: 'Você pode usar qualquer das mãos ou pés com a mesma facilidade.', cost: 3, isExtraordinary: false },
  { id: 'amigo_animais', name: 'Amigo dos Animais', description: 'Você leva jeito com animais, tem vantagem em testes para treinar e acalmar.', cost: 2, isExtraordinary: false },
  { id: 'bonito', name: 'Bonito', description: 'Sua aparência física é bem acima da média, garantindo vantagem em testes de persuasão e sedução.', cost: 4, isExtraordinary: false },
  { id: 'bravo', name: 'Bravo', description: 'Grande coragem, faz testes de medo e terror em vantagem.', cost: 3, isExtraordinary: false },
  { id: 'carismatico', name: 'Carismático', description: 'Naturalmente simpático e articulado, tem vantagem em testes de persuasão e sedução.', cost: 6, isExtraordinary: false },
  { id: 'companheiro_animal', name: 'Companheiro Animal', description: 'Você possui um animal treinado que é seu companheiro fiel.', cost: 3, isExtraordinary: false },
  { id: 'contato', name: 'Contato', description: 'Você tem um contato em algum lugar com acesso a determinado tipo de informação.', cost: 3, isExtraordinary: false },
  { id: 'especialista', name: 'Especialista', description: 'Escolha duas especialidades extras em uma aptidão. Cada uma dá +2 na sua ação específica.', cost: 2, isExtraordinary: false },
  { id: 'memoria_fotografica', name: 'Memória Fotográfica', description: 'Você se lembra detalhadamente de tudo que viu ou ouviu em toda a vida.', cost: 4, isExtraordinary: false },
  { id: 'rico', name: 'Rico', description: 'Você inicia o jogo com o triplo do dinheiro inicial determinado pelo mestre.', cost: 3, isExtraordinary: false },
  { id: 'saudavel', name: 'Saudável', description: 'Vantagem em testes de resistência contra doença, venenos e morte.', cost: 3, isExtraordinary: false },
  { id: 'sexto_sentido', name: 'Sexto Sentido', description: 'Uma sensação estranha muitas vezes lhe avisa quando há algo errado.', cost: 4, isExtraordinary: false },
  { id: 'veloz', name: 'Veloz', description: 'Você é muito rápido com os pés e reage rápido a perigos, vantagem em testes de iniciativa.', cost: 4, isExtraordinary: false },
  { id: 'vip', name: 'VIP', description: 'Você tem posição privilegiada em alguma organização, comunidade ou sociedade.', cost: 4, isExtraordinary: false },
  
  // Extraordinary Virtues
  { id: 'arma_natural', name: 'Arma Natural #', description: 'Seu corpo possui garras, dentes afiados, ou cospe chamas. Custa de 2 a 3 por ponto de dano.', cost: 3, isExtraordinary: true },
  { id: 'armadura_natural', name: 'Armadura Natural #', description: 'Seu corpo é coberto naturalmente por uma camada resistente. 3 XP por ponto de proteção.', cost: 3, isExtraordinary: true },
  { id: 'arquimago', name: 'Arquimago #', description: 'Você pode aprender e usar magias independentemente de sua escola.', cost: 5, isExtraordinary: true },
  { id: 'fator_cura', name: 'Fator de Cura #', description: 'Seu corpo cura ferimentos muito mais rápido do que o normal, recuperando 3 PV por rodada.', cost: 25, isExtraordinary: true },
  { id: 'fleuma', name: 'Fleuma #', description: 'Nada lhe impressiona ou assusta. Você nunca falha em testes de medo.', cost: 10, isExtraordinary: true },
  { id: 'imune', name: 'Imune #', description: 'Você é imune a um tipo específico de perigo que afeta humanos (ex: venenos, fogo).', cost: 7, isExtraordinary: true },
  { id: 'incorporeo', name: 'Incorpóreo #', description: 'Seu corpo é intangível, pode atravessar objetos e se mover em qualquer direção.', cost: 20, isExtraordinary: true },
  { id: 'indomito', name: 'Indômito #', description: 'Você nunca baixa sua guarda, se defende normalmente mesmo quando atordoado ou ferido.', cost: 4, isExtraordinary: true },
  { id: 'invisivel', name: 'Invisível #', description: 'Você pode ficar invisível a qualquer momento que desejar.', cost: 12, isExtraordinary: true },
  { id: 'longevo', name: 'Longevo #', description: 'Você pode viver com saúde por bem mais de 100 anos (Secular: 2xp, Milenar: 5xp, Infinito: 15xp).', cost: 5, isExtraordinary: true },
  { id: 'maquina', name: 'Máquina #', description: 'Você é um tipo de máquina sintética, não respira, não dorme, não se cansa.', cost: 12, isExtraordinary: true },
  { id: 'poderes_magicos', name: 'Poderes Mágicos #', description: 'Você tem a capacidade de aprender e usar magia, concede 5 Pontos de Mana.', cost: 6, isExtraordinary: true },
  { id: 'regeneracao', name: 'Regeneração #', description: 'Seu corpo regenera completamente partes não-vitais do corpo que forem perdidas.', cost: 10, isExtraordinary: true },
  { id: 'visao_escuro', name: 'Visão no Escuro #', description: 'Você enxerga perfeitamente em escuridão total.', cost: 5, isExtraordinary: true },
  { id: 'voador', name: 'Voador #', description: 'Você é capaz de voar. Sua velocidade de voo é o dobro da terrestre.', cost: 8, isExtraordinary: true }
];

export const DEFECTS: Defect[] = [
  { id: 'altruista', name: 'Altruísta', description: 'Você coloca os interesses dos outros na frente dos seus, mesmo correndo riscos.', refund: 3, isExtraordinary: false },
  { id: 'ambicioso', name: 'Ambicioso', description: 'Fará qualquer coisa para subir na vida. Em troca de poder, riqueza ou fama.', refund: 3, isExtraordinary: false },
  { id: 'analfabeto', name: 'Analfabeto', description: 'Você nunca aprendeu a ler e escrever em nenhum idioma.', refund: 4, isExtraordinary: false },
  { id: 'caolho', name: 'Caolho', description: 'Falta de um dos olhos, prejudicando o senso de profundidade. Penalidade de +1/+2 em testes visuais.', refund: 4, isExtraordinary: false },
  { id: 'cleptomaniaco', name: 'Cleptomaníaco', description: 'Não consegue resistir a chances de subtrair objetos dos outros, mesmo sem valor.', refund: 4, isExtraordinary: false },
  { id: 'codigo_conduta', name: 'Código de Conduta', description: 'Você jurou cumprir um determinado comportamento por crença pessoal ou obrigação.', refund: 2, isExtraordinary: false },
  { id: 'covarde', name: 'Covarde', description: 'Você sempre faz tudo para evitar riscos, testes de medo são feitos em desvantagem.', refund: 3, isExtraordinary: false },
  { id: 'credulo', name: 'Crédulo', description: 'Acredita em quase tudo que lhe contam, desvantagem em disputas de negociação e persuasão.', refund: 3, isExtraordinary: false },
  { id: 'desastrado', name: 'Desastrado', description: 'Você não se dá bem com trabalhos delicados ou ágeis, desvantagem em testes de precisão.', refund: 4, isExtraordinary: false },
  { id: 'desonesto', name: 'Desonesto', description: 'Não faz nenhuma questão de cumprir a lei e não tem medo de infringi-la.', refund: 3, isExtraordinary: false },
  { id: 'devasso', name: 'Devasso', description: 'Você gosta demais de sedução e conquistas amorosas, com dificuldade de se controlar.', refund: 3, isExtraordinary: false },
  { id: 'excesso_confianca', name: 'Excesso de Confiança', description: 'Você tem uma avaliação exagerada de suas habilidades e subestima perigos.', refund: 2, isExtraordinary: false },
  { id: 'feio', name: 'Feio', description: 'Sua aparência é muito ruim para sua espécie, dificultando interações sociais.', refund: 3, isExtraordinary: false },
  { id: 'fobia', name: 'Fobia', description: 'Você sente um pavor irracional de alguma coisa ou situação.', refund: 3, isExtraordinary: false },
  { id: 'frio', name: 'Frio', description: 'Você raramente se importa com os outros ou demonstra emoções, dificultando empatia.', refund: 1, isExtraordinary: false },
  { id: 'furioso', name: 'Furioso', description: 'Pode perder a cabeça e agir violentamente sob estresse.', refund: 4, isExtraordinary: false },
  { id: 'ganancioso', name: 'Ganancioso', description: 'Você faz qualquer coisa por dinheiro, precisa testar Força de Vontade para recusar subornos.', refund: 2, isExtraordinary: false },
  { id: 'gordo', name: 'Gordo', description: 'Fisicamente muito pesado, desvantagem em proezas físicas como corrida e escalada.', refund: 3, isExtraordinary: false },
  { id: 'honesto', name: 'Honesto', description: 'Segue a lei à risca e nunca mente, mesmo quando seria vantajoso.', refund: 3, isExtraordinary: false },
  { id: 'impulsivo', name: 'Impulsivo', description: 'Pensa muito pouco antes de agir, executa planos apressadamente.', refund: 2, isExtraordinary: false },
  { id: 'insone', name: 'Insone', description: 'Muita dificuldade para dormir, sujeito a fadiga por noites mal dormidas.', refund: 2, isExtraordinary: false },
  { id: 'insuportavel', name: 'Insuportável', description: 'Você é muito inconveniente, hostil, chato ou estranho, dificultando empatia.', refund: 4, isExtraordinary: false },
  { id: 'manco', name: 'Manco', description: 'Deficiência física que limita sua velocidade máxima para 2 m/s.', refund: 5, isExtraordinary: false },
  { id: 'marca_registrada', name: 'Marca Registrada', description: 'Uma característica física ou comportamental que torna você inconfundível.', refund: 2, isExtraordinary: false },
  { id: 'matador', name: 'Matador', description: 'Faz questão de matar seus inimigos, raramente deixando sobreviventes.', refund: 3, isExtraordinary: false },
  { id: 'mentiroso', name: 'Mentiroso', description: 'Mente compulsivamente, o que prejudica sua credibilidade a longo prazo.', refund: 2, isExtraordinary: false },
  { id: 'odio', name: 'Ódio', description: 'Você odeia profundamente uma classe ou grupo de pessoas em sua sociedade.', refund: 3, isExtraordinary: false },
  { id: 'pobre', name: 'Pobre', description: 'Inicia o jogo com apenas 1/3 do dinheiro normal de sua era tecnológica.', refund: 3, isExtraordinary: false },
  { id: 'sadico', name: 'Sádico', description: 'Gosta de ver as pessoas sofrendo, sente prazer na dor alheia.', refund: 3, isExtraordinary: false },
  { id: 'sincero', name: 'Sincero', description: 'Não mente de forma alguma, sendo forçado a dizer verdades inconvenientes.', refund: 3, isExtraordinary: false },
  { id: 'viciado', name: 'Viciado', description: 'Dependência física ou psíquica de uma substância (ex: álcool, entorpecentes).', refund: 4, isExtraordinary: false },
  { id: 'xenofilia', name: 'Xenofilia', description: 'Simpatia e atração excessiva por outras raças e culturas estranhas.', refund: 1, isExtraordinary: false },
  { id: 'xenofobia', name: 'Xenofobia', description: 'Ódio ou aversão extrema por outras raças ou culturas diferentes.', refund: 4, isExtraordinary: false },
  
  // Extraordinary Defects
  { id: 'alimentacao_alternativa', name: 'Alimentação Alternativa #', description: 'Você se alimenta de substâncias incomuns (ex: sangue, metal, eletricidade).', refund: 2, isExtraordinary: true },
  { id: 'bestial', name: 'Bestial #', description: 'Você age e pensa como um animal selvagem, lutando sempre em postura agressiva.', refund: 4, isExtraordinary: true },
  { id: 'cego', name: 'Cego #', description: 'Você não enxerga absolutamente nada, sofrendo severas penalidades.', refund: 12, isExtraordinary: true },
  { id: 'delirio', name: 'Delírio #', description: 'Você possui uma crença falsa, convicta e incorrigível baseada em psicose.', refund: 6, isExtraordinary: true },
  { id: 'flagelo', name: 'Flagelo #', description: 'Extremamente vulnerável a um elemento específico (ex: água benta, ferro frio).', refund: 8, isExtraordinary: true },
  { id: 'hediondo', name: 'Hediondo #', description: 'Aparência repulsiva e monstruosa, causando pavor nas pessoas normais.', refund: 8, isExtraordinary: true },
  { id: 'incapaz_curar', name: 'Incapaz de Se Curar #', description: 'Seu corpo não cura por métodos normais, precisando de reparos ou magias específicas.', refund: 5, isExtraordinary: true },
  { id: 'nemese', name: 'Nêmese #', description: 'Sua presença é repelida sobrenaturalmente por algum objeto ou símbolo.', refund: 5, isExtraordinary: true },
  { id: 'ponto_fraco', name: 'Ponto Fraco #', description: 'Você possui uma falha grave em sua anatomia que dobra o dano recebido ali.', refund: 5, isExtraordinary: true },
  { id: 'vazio', name: 'Vazio #', description: 'Você é desprovido de qualquer inteligência ou juízo próprio (ex: zumbi).', refund: 7, isExtraordinary: true },
  { id: 'vulneravel_dano', name: 'Vulnerável a Dano #', description: 'Você recebe dano dobrado de um elemento específico (ex: prata, fogo).', refund: 4, isExtraordinary: true }
];

export const APTITUDES: Aptitude[] = [
  { id: 'armas_brancas', name: 'Armas Brancas', attributeBase: 'agi' },
  { id: 'armas_distancia', name: 'Armas Brancas a Distância', attributeBase: 'agi' },
  { id: 'armas_fogo', name: 'Armas de Fogo', attributeBase: 'agi' },
  { id: 'arremesso', name: 'Arremesso', attributeBase: 'agi' },
  { id: 'artes', name: 'Artes', attributeBase: 'int' },
  { id: 'artilharia', name: 'Artilharia', attributeBase: 'int' },
  { id: 'atividades_fisicas', name: 'Atividades Físicas', attributeBase: 'vig' },
  { id: 'ciencias_biologicas', name: 'Ciências Biológicas', attributeBase: 'int' },
  { id: 'ciencias_exatas', name: 'Ciências Exatas', attributeBase: 'int' },
  { id: 'ciencias_sociais', name: 'Ciências Sociais', attributeBase: 'int' },
  { id: 'combate_desarmado', name: 'Combate Desarmado', attributeBase: 'agi' },
  { id: 'conducao', name: 'Condução', attributeBase: 'per' },
  { id: 'conhecimento_local', name: 'Conhecimento Local', attributeBase: 'int' },
  { id: 'construcao', name: 'Construção', attributeBase: 'int' },
  { id: 'empatia', name: 'Empatia', attributeBase: 'int' },
  { id: 'estrategia', name: 'Estratégia', attributeBase: 'int' },
  { id: 'expressao', name: 'Expressão', attributeBase: 'int' },
  { id: 'furtividade', name: 'Furtividade', attributeBase: 'agi' },
  { id: 'informatica', name: 'Informática', attributeBase: 'int' },
  { id: 'intimidacao', name: 'Intimidação', attributeBase: 'vig' }, // Custom base: can be Int or Vig, we default to Vig
  { id: 'investigacao', name: 'Investigação', attributeBase: 'int' },
  { id: 'lida_animais', name: 'Lida com Animais', attributeBase: 'int' },
  { id: 'medicina', name: 'Medicina', attributeBase: 'int' },
  { id: 'navegacao', name: 'Navegação', attributeBase: 'int' },
  { id: 'negocios', name: 'Negócios', attributeBase: 'int' },
  { id: 'ocultismo', name: 'Ocultismo', attributeBase: 'int' },
  { id: 'persuasao', name: 'Persuasão', attributeBase: 'int' },
  { id: 'pilotagem', name: 'Pilotagem', attributeBase: 'per' },
  { id: 'politica', name: 'Política', attributeBase: 'int' },
  { id: 'seguranca', name: 'Segurança', attributeBase: 'int' },
  { id: 'sobrevivencia', name: 'Sobrevivência', attributeBase: 'per' },
  { id: 'subterfugio', name: 'Subterfúgio', attributeBase: 'int' },
  { id: 'trabalhos_manuais', name: 'Trabalhos Manuais', attributeBase: 'agi' }
];

export interface Equipment {
  id: string;
  name: string;
  price: number;
  weight: number;
  stats: string;
  era: string;
  type: 'weapon' | 'armor' | 'shield' | 'item';
}

export const EQUIPMENT: Equipment[] = [
  // Medieval / Bronze Era
  { id: 'faca', name: 'Faca', price: 30, weight: 0.2, stats: 'Dano: 2+Bônus, Alcance: 1', era: 'Medieval', type: 'weapon' },
  { id: 'espada_curta', name: 'Espada Curta', price: 400, weight: 1, stats: 'Dano: 2+Bônus, Alcance: 2', era: 'Medieval', type: 'weapon' },
  { id: 'espada_longa', name: 'Espada Longa', price: 600, weight: 2, stats: 'Dano: 3+Bônus, Alcance: 2, Def: +1', era: 'Medieval', type: 'weapon' },
  { id: 'lança', name: 'Lança', price: 40, weight: 3, stats: 'Dano: 2+Bônus, Alcance: 3, Penetrante', era: 'Medieval', type: 'weapon' },
  { id: 'arco_curto', name: 'Arco Curto', price: 50, weight: 1, stats: 'Dano: 2+Bônus, Alcance: 20/40/80', era: 'Medieval', type: 'weapon' },
  { id: 'besta', name: 'Besta', price: 250, weight: 3, stats: 'Dano: 4, Alcance: 35/70/140, Penetrante', era: 'Medieval', type: 'weapon' },
  
  { id: 'couro_pesado', name: 'Armadura de Couro Pesado', price: 350, weight: 10, stats: 'Proteção: 2, Vigor Mín: 4', era: 'Medieval', type: 'armor' },
  { id: 'malha_metal', name: 'Armadura de Malha de Metal', price: 550, weight: 20, stats: 'Proteção: 4, Vigor Mín: 5, Alvo: +1', era: 'Medieval', type: 'armor' },
  { id: 'placas_metal', name: 'Armadura de Placas de Metal', price: 4000, weight: 40, stats: 'Proteção: 8, Vigor Mín: 7, Alvo: +2', era: 'Medieval', type: 'armor' },
  
  { id: 'escudo_peq', name: 'Escudo Pequeno', price: 40, weight: 4, stats: 'Dano: 1+Bônus, Alvo +1, Def +2', era: 'Medieval', type: 'shield' },
  { id: 'escudo_grd', name: 'Escudo Grande', price: 90, weight: 12, stats: 'Dano: 1+Bônus, Alvo +1, Def +3', era: 'Medieval', type: 'shield' },

  // Digital / Modern Era
  { id: 'revolver_leve', name: 'Revólver Leve', price: 400, weight: 1, stats: 'Dano: 2, Alcance: 20/60/200, Tiros: 6, CdT: 3, Penetrante', era: 'Digital', type: 'weapon' },
  { id: 'pistola_leve', name: 'Pistola Leve', price: 600, weight: 1, stats: 'Dano: 2, Alcance: 25/70/210, Tiros: 15, CdT: 5, Penetrante', era: 'Digital', type: 'weapon' },
  { id: 'submetralhadora', name: 'Submetralhadora', price: 1200, weight: 3.5, stats: 'Dano: 2, Alcance: 25/70/210, Tiros: 30, CdT: 15, Auto/Rajada', era: 'Digital', type: 'weapon' },
  { id: 'fuzil_assalto', name: 'Fuzil de Assalto (M16/AK47)', price: 1600, weight: 5, stats: 'Dano: 4, Alcance: 60/200/700, Tiros: 30, CdT: 15, Auto/Rajada', era: 'Digital', type: 'weapon' },
  { id: 'taser', name: 'Pistola de Choque (Taser)', price: 600, weight: 0.5, stats: 'Dano: 5 atordoante, Alcance: 3/6/10, Tiros: 1, CdT: 1', era: 'Digital', type: 'weapon' },
  
  { id: 'kevlar_balistico', name: 'Colete Balístico (Kevlar)', price: 400, weight: 2.5, stats: 'Proteção: 10, Vigor Mín: 4, Alvo: +1', era: 'Digital', type: 'armor' },
  { id: 'traje_balistico', name: 'Roupa Balística (Traje)', price: 1000, weight: 2.5, stats: 'Proteção: 8, Vigor Mín: 3, Alvo: +1', era: 'Digital', type: 'armor' },
  
  { id: 'escudo_choque', name: 'Escudo de Choque', price: 300, weight: 3, stats: 'Dano: 1+Bônus, Alvo +1, Def +3', era: 'Digital', type: 'shield' },
  { id: 'escudo_balistico', name: 'Escudo Tático Balístico', price: 1000, weight: 5, stats: 'Dano: 1+Bônus, Alvo +1, Def +3', era: 'Digital', type: 'shield' },

  // general items for all eras
  { id: 'corda', name: 'Corda 10m', price: 25, weight: 3, stats: 'Suporta até 500kg', era: 'Qualquer', type: 'item' },
  { id: 'cantil', name: 'Cantil', price: 15, weight: 0.2, stats: 'Carrega 1L de líquido', era: 'Qualquer', type: 'item' },
  { id: 'kit_primeiros_socorros', name: 'Kit Primeiros Socorros', price: 50, weight: 2, stats: 'Permite testes de primeiros socorros sem penalidade', era: 'Qualquer', type: 'item' },
  { id: 'lanterna_bateria', name: 'Lanterna a Bateria', price: 40, weight: 0.5, stats: 'Alcance de 30m', era: 'Digital', type: 'item' },
  { id: 'lanterna_oleo', name: 'Lanterna a Óleo', price: 40, weight: 2, stats: 'Dura 24h por litro', era: 'Medieval', type: 'item' },
  { id: 'computador_portatil', name: 'Notebook / Computador Portátil', price: 1000, weight: 2, stats: 'Para informática e hackear', era: 'Digital', type: 'item' },
  { id: 'mochila_grande', name: 'Mochila Grande', price: 100, weight: 3, stats: 'Carrega até 50kg', era: 'Qualquer', type: 'item' }
];

export const ERAS = [
  { name: 'Primitiva', description: 'Sem metal, tribos e caça rudimentar.', initialMoney: 500 },
  { name: 'Bronze', description: 'Escrita nascente, governos, armas de bronze.', initialMoney: 700 },
  { name: 'Medieval', description: 'Domínio de ferro/aço, feudos, cavalaria.', initialMoney: 1000 },
  { name: 'Pré-industrial', description: 'Aprimoramento de máquinas e primeiras armas de fogo rudimentares.', initialMoney: 1500 },
  { name: 'Industrial', description: 'Vapor, ferrovias, telégrafo, fuzis.', initialMoney: 2200 },
  { name: 'Pós-industrial', description: 'Eletricidade, motores a combustão, telefone, rádio.', initialMoney: 3500 },
  { name: 'Digital', description: 'Computadores pessoais, internet, satélites, armas balísticas.', initialMoney: 5000 },
  { name: 'Pós-digital', description: 'Cibernética, IA, implantes, armas de feixe.', initialMoney: 8000 },
  { name: 'Espacial', description: 'Colonização planetária, naves espaciais, plasma.', initialMoney: 14000 },
  { name: 'Pós-apocalíptico', description: 'Sociedade devastada em busca de recursos escassos.', initialMoney: 1000 }
];

// Helper functions for calculated secondary stats
export function getPVFromVigor(vigor: number): number {
  if (vigor <= 0) return 1;
  if (vigor === 1) return 2;
  if (vigor === 2) return 4;
  if (vigor === 3) return 6;
  if (vigor === 4) return 8;
  if (vigor === 5) return 10;
  if (vigor === 6) return 12;
  if (vigor === 7) return 12;
  if (vigor === 8) return 14;
  if (vigor === 9) return 14;
  if (vigor === 10) return 16;
  if (vigor === 11) return 16;
  if (vigor === 12) return 18;
  if (vigor === 13) return 18;
  if (vigor === 14) return 20;
  return 20; // Vigor 15+ has base 20
}

export function getDanoBonusFromVigor(vigor: number): string {
  if (vigor <= 0) return '-5';
  if (vigor === 1) return '-4';
  if (vigor === 2) return '-3';
  if (vigor === 3) return '-2';
  if (vigor === 4) return '-1';
  if (vigor === 5 || vigor === 6) return '0';
  if (vigor === 7 || vigor === 8) return '+1';
  if (vigor === 9 || vigor === 10) return '+2';
  if (vigor === 11 || vigor === 12) return '+3';
  if (vigor === 13 || vigor === 14) return '+4';
  return '+5';
}

export function getAlvoFromAgilidade(agilidade: number): number {
  if (agilidade <= 0) return 7;
  if (agilidade === 1) return 8;
  if (agilidade === 2) return 9;
  if (agilidade === 3) return 10;
  if (agilidade === 4) return 11;
  if (agilidade === 5 || agilidade === 6) return 12;
  if (agilidade === 7 || agilidade === 8) return 13;
  if (agilidade === 9 || agilidade === 10) return 14;
  if (agilidade === 11 || agilidade === 12) return 15;
  if (agilidade === 13 || agilidade === 14) return 16;
  return 17;
}

export function getSkillCost(attributeBaseValue: number, desiredLevel: number): number {
  const diff = desiredLevel - attributeBaseValue;
  if (diff === -2) return 1;
  if (diff === -1) return 2;
  if (diff === 0) return 3;
  if (diff === 1) return 4;
  if (diff === 2) return 5;
  if (diff === 3) return 6;
  if (diff < -2) return 1; // Minimum cost is 1 XP
  return 6 + (diff - 3); // Extrapolate beyond +3
}
