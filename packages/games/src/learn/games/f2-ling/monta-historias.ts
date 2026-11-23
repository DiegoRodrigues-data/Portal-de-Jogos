// Monta-Histórias: põe em ordem as partes de uma história (3, 4 e 5 partes) e escolhe
// as palavras que ligam as ideias (então, mas, porque, depois; nos níveis altos, por
// isso, porém, pois, enquanto).
import { choices, pick } from '../../gen';
import type { LearnGameDef, Option } from '../../types';

/** Histórias de 5 partes, na ordem certa: [emoji, texto]. */
export const STORIES: [string, string][][] = [
  [
    ['🌱', 'Lia plantou uma semente.'],
    ['💧', 'Ela regou todos os dias.'],
    ['🌿', 'Nasceu um brotinho.'],
    ['🌻', 'O brotinho virou um girassol.'],
    ['😊', 'Lia deu a flor para a avó.'],
  ],
  [
    ['🥚', 'Juntamos ovos e farinha.'],
    ['🥣', 'Batemos bem a massa.'],
    ['🔥', 'O bolo foi para o forno.'],
    ['🎂', 'O bolo cresceu e dourou.'],
    ['🍰', 'Comemos juntos no lanche.'],
  ],
  [
    ['☀️', 'O dia começou com sol.'],
    ['☁️', 'Nuvens escuras chegaram.'],
    ['🌧️', 'Caiu uma chuva forte.'],
    ['🌈', 'Depois, apareceu o arco-íris.'],
    ['🏃', 'Fomos brincar lá fora.'],
  ],
  [
    ['🦷', 'O dente de Téo ficou mole.'],
    ['🍎', 'Ele mordeu uma maçã.'],
    ['😮', 'O dente caiu!'],
    ['🛏️', 'Pôs o dente sob o travesseiro.'],
    ['🌅', 'De manhã, achou uma surpresa.'],
  ],
  [
    ['🪁', 'Caio montou uma pipa.'],
    ['🌬️', 'O vento começou a soprar.'],
    ['🏃', 'Caio correu pelo campo.'],
    ['⬆️', 'A pipa subiu bem alto.'],
    ['😄', 'Caio ficou muito feliz.'],
  ],
  [
    ['🐔', 'A galinha botou um ovo.'],
    ['🪺', 'Ela chocou o ovo por dias.'],
    ['🥚', 'A casca rachou.'],
    ['🐣', 'Saiu um pintinho amarelo.'],
    ['🐥', 'O pintinho seguiu a mãe.'],
  ],
  [
    ['📚', 'Ana foi à biblioteca.'],
    ['🔎', 'Procurou um livro de dragões.'],
    ['📖', 'Leu o livro em casa.'],
    ['📅', 'Na outra semana, devolveu.'],
    ['⭐', 'E pegou outro para ler.'],
  ],
  [
    ['🐛', 'Uma lagarta comia folhas.'],
    ['🍃', 'Ela comeu e cresceu.'],
    ['😴', 'Fez um casulo e dormiu.'],
    ['🦋', 'Saiu do casulo uma borboleta.'],
    ['🌸', 'A borboleta voou até as flores.'],
  ],
  [
    ['⚽', 'O time entrou em campo.'],
    ['📣', 'O juiz apitou o começo.'],
    ['🥅', 'Bia chutou e fez gol!'],
    ['🏆', 'O time ganhou a partida.'],
    ['🎉', 'Todos comemoraram juntos.'],
  ],
  [
    ['🧳', 'Arrumamos as malas.'],
    ['🚌', 'Pegamos o ônibus cedo.'],
    ['🏖️', 'Chegamos à praia.'],
    ['🏰', 'Fizemos um castelo de areia.'],
    ['🌅', 'Vimos o pôr do sol.'],
  ],
  [
    ['🛁', 'Tomei banho.'],
    ['🪥', 'Escovei os dentes.'],
    ['📖', 'Mamãe leu uma história.'],
    ['💡', 'Apagamos a luz.'],
    ['😴', 'Dormi rapidinho.'],
  ],
  [
    ['🐶', 'O cachorro fugiu do quintal.'],
    ['📝', 'Espalhamos cartazes.'],
    ['📞', 'Uma vizinha telefonou.'],
    ['🏠', 'Ela tinha achado o cachorro.'],
    ['🤗', 'Ele voltou para casa.'],
  ],
  [
    ['🌡️', 'O dia estava muito quente.'],
    ['🍦', 'Compramos sorvete.'],
    ['😅', 'O sorvete pingou na camiseta.'],
    ['😂', 'Rimos muito da sujeira.'],
    ['🧼', 'Depois, lavamos a camiseta.'],
  ],
  [
    ['🎈', 'Enchemos os balões.'],
    ['🎁', 'Os amigos chegaram.'],
    ['🎂', 'Cantamos parabéns.'],
    ['🕯️', 'Lu apagou as velinhas.'],
    ['🍰', 'Todos comeram bolo.'],
  ],
  [
    ['🪺', 'O passarinho fez um ninho.'],
    ['🥚', 'Botou três ovinhos.'],
    ['🐣', 'Os filhotes nasceram.'],
    ['🪱', 'A mãe trouxe comida.'],
    ['🐦', 'Os filhotes aprenderam a voar.'],
  ],
];

/** Partes usadas em cada nível (todas continuam fazendo sentido nessa ordem). */
const PARTS = [
  [0, 2, 4],
  [0, 1, 2, 4],
  [0, 1, 2, 3, 4],
];

type Rel = 'conc' | 'opos' | 'causa' | 'tempo' | 'simult';
/** [começo, relação, fim] — só uma palavra de ligação combina. */
const LINKS: [string, Rel, string][] = [
  ['Estava com fome', 'conc', 'fiz um sanduíche'],
  ['A sopa estava quente', 'conc', 'esperei esfriar'],
  ['Choveu muito', 'conc', 'o jogo foi adiado'],
  ['Fazia muito frio', 'conc', 'vesti um casaco'],
  ['A porta estava trancada', 'conc', 'tocamos a campainha'],
  ['O dia está ensolarado', 'opos', 'faz frio'],
  ['Meu irmão é pequeno', 'opos', 'corre muito'],
  ['O bolo é bonito', 'opos', 'não é gostoso'],
  ['A tartaruga é lenta', 'opos', 'chegou primeiro'],
  ['O cachorro é grande', 'opos', 'tem medo de gato'],
  ['Tenho muitos lápis', 'opos', 'nenhum é azul'],
  ['Fui dormir cedo', 'causa', 'estava cansado'],
  ['Levei o guarda-chuva', 'causa', 'ia chover'],
  ['A planta murchou', 'causa', 'ninguém a regou'],
  ['O gato miou', 'causa', 'estava com fome'],
  ['Ana riu muito', 'causa', 'o filme era engraçado'],
  ['Escovo os dentes', 'tempo', 'do café da manhã'],
  ['Vou brincar', 'tempo', 'de fazer a lição'],
  ['Lavamos a louça', 'tempo', 'do jantar'],
  ['Descansamos', 'tempo', 'da corrida'],
  ['Papai cozinhava', 'simult', 'assobiava uma música'],
  ['Mamãe dirigia', 'simult', 'cantávamos no carro'],
  ['Eu lia um livro', 'simult', 'chovia lá fora'],
  ['Vovó cantava', 'simult', 'tricotava um cachecol'],
];
const BASIC: Partial<Record<Rel, string>> = { conc: 'então', opos: 'mas', causa: 'porque', tempo: 'depois' };
const ADV: Partial<Record<Rel, string>> = {
  conc: 'por isso',
  opos: 'porém',
  causa: 'pois',
  simult: 'enquanto',
};
const MEANING: Record<Rel, string> = {
  conc: 'mostra a consequência',
  opos: 'liga ideias que se opõem',
  causa: 'explica o motivo',
  tempo: 'mostra o que vem depois',
  simult: 'mostra coisas ao mesmo tempo',
};

export const montaHistorias: LearnGameDef = {
  id: 'monta-historias',
  name: 'Monta-Histórias',
  howTo: 'Ponha as partes da história em ordem e escolha as palavras que ligam as ideias.',
  levels: 5,
  rounds: 8,
  scene: 'cerrado',
  generate(level, rng) {
    if (level === 3 || level === 5) {
      const set = level === 3 ? BASIC : ADV;
      const [a, rel, b] = pick(
        rng,
        LINKS.filter(([, r]) => set[r]),
      );
      const right = set[rel]!;
      const wrong: Option[] = Object.values(set)
        .filter((w) => w !== right)
        .map((w) => ({ text: w, error: 'f2-ling-conectivo' }));
      const { options, answer } = choices(rng, { text: right }, wrong, 4);
      return {
        mold: 'choice',
        key: `liga:${level}:${a}`.slice(0, 80),
        objective: 'lin-f2-conectivos',
        prompt: 'Qual palavra liga as duas ideias?',
        visual: { kind: 'big', text: `${a} ___ ${b}.` },
        hint: 'É motivo, consequência, oposição ou tempo? Leia a frase com cada palavra.',
        explain: `${a} ${right} ${b}. «${right}» ${MEANING[rel]}.`,
        options,
        answer,
      };
    }
    const idx = Math.floor(rng() * STORIES.length);
    const parts = PARTS[level === 4 ? 2 : level - 1];
    const pieces: Option[] = parts.map((p) => ({ emoji: STORIES[idx][p][0], text: STORIES[idx][p][1] }));
    return {
      mold: 'order',
      key: `historia:${idx}:${parts.length}`,
      objective: 'lin-f2-sequencia-narrativa',
      prompt: 'Ponha a história em ordem.',
      hint: 'Qual parte começa a história? E qual resolve tudo no fim?',
      explain: pieces.map((p) => p.text).join(' '),
      pieces,
    };
  },
};
