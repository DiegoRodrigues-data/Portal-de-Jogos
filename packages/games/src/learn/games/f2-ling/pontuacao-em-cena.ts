// Pontuação em Cena: a mesma frase com . ? ! — qual combina com a cena (a cara de quem
// fala)? Depois o caminho inverso (a frase → a cara) e, no fim, falas com dois-pontos e
// travessão e a vírgula de quem é chamado.
import { choices, pick } from '../../gen';
import type { LearnGameDef, Option, Visual } from '../../types';

/** [frase sem pontuação, emoji do assunto] */
const BASES: [string, string][] = [
  ['Choveu hoje', '🌧️'],
  ['Você comeu tudo', '🍽️'],
  ['A escola fechou', '🏫'],
  ['O gato fugiu', '🐈'],
  ['Ela já chegou', '🚪'],
  ['Amanhã tem prova', '📝'],
  ['Acabou o leite', '🥛'],
  ['Ganhamos o jogo', '⚽'],
  ['O ônibus já passou', '🚌'],
  ['Você vai à festa', '🎉'],
  ['O bolo está pronto', '🎂'],
  ['Está frio lá fora', '🥶'],
  ['Ele aprendeu a nadar', '🏊'],
  ['Nevou na serra', '❄️'],
  ['A luz apagou', '💡'],
  ['O filhote nasceu', '🐣'],
  ['Vamos à praia', '🏖️'],
  ['Hoje é sábado', '📅'],
  ['O pneu furou', '🛞'],
  ['Você ganhou um prêmio', '🏆'],
  ['O dente caiu', '🦷'],
  ['A vovó chegou', '👵'],
];

type Mark = '.' | '?' | '!';
const FACES: Record<Mark, string[]> = { '.': ['🙂', '😌', '😊'], '?': ['🤔', '🧐'], '!': ['😲', '🤩', '😱'] };
const MEANS: Record<Mark, string> = {
  '.': 'só está contando',
  '?': 'está perguntando',
  '!': 'está espantado ou animado',
};
const MARK_NAME: Record<Mark, string> = {
  '.': 'ponto final',
  '?': 'ponto de interrogação',
  '!': 'ponto de exclamação',
};

/** Falas: a frase certa e as erradas (com o erro típico). */
const SPEECH: { r: string; w: [string, string]; a?: [string, string] }[] = [
  {
    r: 'Ana perguntou: — Vamos brincar?',
    w: ['Ana perguntou — Vamos brincar?', 'f2-ling-pontuacao-fala'],
    a: ['Ana perguntou: — Vamos brincar.', 'f2-ling-pontuacao-intencao'],
  },
  {
    r: 'O guarda avisou: — Cuidado!',
    w: ['O guarda avisou — Cuidado!', 'f2-ling-pontuacao-fala'],
    a: ['O guarda avisou: — Cuidado?', 'f2-ling-pontuacao-intencao'],
  },
  {
    r: 'Téo respondeu: — Eu já terminei.',
    w: ['Téo respondeu — Eu já terminei.', 'f2-ling-pontuacao-fala'],
    a: ['Téo respondeu: Eu já terminei', 'f2-ling-pontuacao-fala'],
  },
  {
    r: 'A mãe chamou: — Lia, venha cá!',
    w: ['A mãe chamou: — Lia venha cá!', 'f2-ling-virgula'],
    a: ['A mãe chamou — Lia, venha cá!', 'f2-ling-pontuacao-fala'],
  },
  {
    r: 'O menino gritou: — Gol!',
    w: ['O menino gritou — Gol!', 'f2-ling-pontuacao-fala'],
    a: ['O menino gritou: — Gol?', 'f2-ling-pontuacao-intencao'],
  },
  {
    r: 'Pedro, você viu o meu lápis?',
    w: ['Pedro você viu o meu lápis?', 'f2-ling-virgula'],
    a: ['Pedro, você viu o meu lápis.', 'f2-ling-pontuacao-intencao'],
  },
  {
    r: 'Professora, posso ir ao banheiro?',
    w: ['Professora posso ir ao banheiro?', 'f2-ling-virgula'],
    a: ['Professora, posso ir ao banheiro.', 'f2-ling-pontuacao-intencao'],
  },
  { r: 'A coruja disse: — Boa noite!', w: ['A coruja disse — Boa noite!', 'f2-ling-pontuacao-fala'] },
  { r: 'Bia, feche a janela, por favor.', w: ['Bia feche a janela, por favor.', 'f2-ling-virgula'] },
  {
    r: 'O vovô contou: — Eu nasci no sítio.',
    w: ['O vovô contou — Eu nasci no sítio.', 'f2-ling-pontuacao-fala'],
    a: ['O vovô contou: — Eu nasci no sítio?', 'f2-ling-pontuacao-intencao'],
  },
  {
    r: 'Caio, cuidado com a poça!',
    w: ['Caio cuidado com a poça!', 'f2-ling-virgula'],
    a: ['Caio, cuidado com a poça?', 'f2-ling-pontuacao-intencao'],
  },
];

function scene(subject: string, face: string): Visual {
  return {
    kind: 'scene',
    items: [
      { e: subject, x: 32, y: 50, s: 2.2 },
      { e: face, x: 70, y: 45, s: 2.6 },
      { e: '💬', x: 86, y: 18, s: 1.2 },
    ],
  };
}

export const pontuacaoEmCena: LearnGameDef = {
  id: 'pontuacao-em-cena',
  name: 'Pontuação em Cena',
  howTo: 'Olhe a cara de quem fala e escolha a frase com a pontuação que combina.',
  levels: 4,
  rounds: 8,
  scene: 'cidade',
  generate(level, rng) {
    if (level === 4) {
      const i = Math.floor(rng() * SPEECH.length);
      const p = SPEECH[i];
      const wrong: Option[] = [{ text: p.w[0], error: p.w[1] }];
      if (p.a) wrong.push({ text: p.a[0], error: p.a[1] });
      const { options, answer } = choices(rng, { text: p.r }, wrong, 3);
      const fala = p.r.includes('—');
      return {
        mold: 'choice',
        key: `fala:${i}`,
        objective: 'lin-f2-pontuacao-falas',
        prompt: fala ? 'Qual fala está pontuada certo?' : 'Qual frase está pontuada certo?',
        hint: fala
          ? 'Quem fala, depois dois-pontos; a fala começa com travessão (—).'
          : 'Quando chamamos alguém pelo nome, o nome é separado por vírgula.',
        explain: fala
          ? `${p.r} Dois-pontos anunciam a fala e o travessão mostra onde ela começa.`
          : `${p.r} O nome de quem é chamado fica separado por vírgula.`,
        options,
        answer,
      };
    }
    const [base, subject] = pick(rng, BASES);
    const marks: Mark[] = level === 1 ? ['.', '?'] : ['.', '?', '!'];
    const mark = pick(rng, marks);
    const face = pick(rng, FACES[mark]);
    if (level === 3) {
      // inverso: lê a frase e escolhe a cara
      const right: Option = { emoji: FACES[mark][0] };
      const wrong = marks
        .filter((m) => m !== mark)
        .map((m) => ({ emoji: FACES[m][0], error: 'f2-ling-pontuacao-intencao' }));
      const { options, answer } = choices(rng, right, wrong, 3);
      return {
        mold: 'choice',
        key: `cara:${base}${mark}`,
        objective: 'lin-f2-pontuacao',
        prompt: 'Que cara tem quem disse esta frase?',
        visual: { kind: 'big', text: `${subject} ${base}${mark}` },
        hint: 'Leia em voz alta seguindo o sinal do fim da frase.',
        explain: `Com ${MARK_NAME[mark]}, quem fala ${MEANS[mark]}.`,
        options,
        answer,
      };
    }
    const right: Option = { text: `${base}${mark}` };
    const wrong = marks
      .filter((m) => m !== mark)
      .map((m) => ({ text: `${base}${m}`, error: 'f2-ling-pontuacao-intencao' }));
    const { options, answer } = choices(rng, right, wrong, 3);
    return {
      mold: 'choice',
      key: `cena:${base}${mark}:${level}`,
      objective: 'lin-f2-pontuacao',
      prompt: 'Qual frase combina com a cena?',
      visual: scene(subject, face),
      hint:
        level === 1
          ? 'A pessoa está perguntando ou só contando?'
          : 'Perguntando, espantada ou só contando? Olhe a cara.',
      explain: `Quem ${MEANS[mark]} usa ${MARK_NAME[mark]}: ${base}${mark}`,
      options,
      answer,
    };
  },
};
