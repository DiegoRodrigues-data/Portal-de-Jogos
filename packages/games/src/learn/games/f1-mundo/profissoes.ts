// Profissões: quem faz o quê, que ferramenta usa, onde trabalha e quem pode ajudar.
// Cada profissional aparece sorteado como mulher ou homem (bombeira, professor, mecânica...):
// toda profissão é de qualquer pessoa.
import { pick, sample } from '../../gen';
import type { LearnGameDef, Option } from '../../types';
import { o, quizItem } from './util';

type Prof = {
  id: string;
  /** Nome no feminino e no masculino. */
  f: string;
  m: string;
  ef: string;
  em: string;
  tool?: Option;
  faz: string;
  onde?: Option;
  /** Situação em que essa pessoa ajuda. */
  ajuda?: string;
  /** Profissões com o mesmo emoji não entram juntas num item. */
  grupo?: string;
};

const PROFS: Prof[] = [
  {
    id: 'medico',
    f: 'Médica',
    m: 'Médico',
    ef: '👩‍⚕️',
    em: '👨‍⚕️',
    grupo: 'saude',
    tool: o('🩺', 'Estetoscópio'),
    faz: 'Cuida da saúde das pessoas',
    onde: o('🏥', 'Hospital'),
    ajuda: 'Estou com febre e tosse.',
  },
  {
    id: 'dentista',
    f: 'Dentista',
    m: 'Dentista',
    ef: '👩‍⚕️',
    em: '👨‍⚕️',
    grupo: 'saude',
    faz: 'Cuida dos dentes',
    ajuda: 'Meu dente está doendo.',
  },
  {
    id: 'veterinario',
    f: 'Veterinária',
    m: 'Veterinário',
    ef: '👩‍⚕️',
    em: '👨‍⚕️',
    grupo: 'saude',
    faz: 'Cuida da saúde dos animais',
    ajuda: 'Meu cachorro está doente.',
  },
  {
    id: 'professor',
    f: 'Professora',
    m: 'Professor',
    ef: '👩‍🏫',
    em: '👨‍🏫',
    tool: o('📚', 'Livros'),
    faz: 'Ensina as crianças',
    onde: o('🏫', 'Escola'),
    ajuda: 'Quero aprender a ler.',
  },
  {
    id: 'cozinheiro',
    f: 'Cozinheira',
    m: 'Cozinheiro',
    ef: '👩‍🍳',
    em: '👨‍🍳',
    tool: o('🍳', 'Frigideira'),
    faz: 'Prepara a comida',
    onde: o('🍽️', 'Restaurante'),
  },
  {
    id: 'agricultor',
    f: 'Agricultora',
    m: 'Agricultor',
    ef: '👩‍🌾',
    em: '👨‍🌾',
    tool: o('🚜', 'Trator'),
    faz: 'Planta e colhe os alimentos',
    onde: o('🌾', 'Plantação'),
  },
  {
    id: 'bombeiro',
    f: 'Bombeira',
    m: 'Bombeiro',
    ef: '👩‍🚒',
    em: '👨‍🚒',
    tool: o('🧯', 'Extintor'),
    faz: 'Apaga incêndios e salva pessoas',
    onde: o('🚒', 'Quartel dos bombeiros'),
    ajuda: 'Tem fogo na casa do vizinho!',
  },
  {
    id: 'policial',
    f: 'Policial',
    m: 'Policial',
    ef: '👮‍♀️',
    em: '👮‍♂️',
    tool: o('🚓', 'Viatura'),
    faz: 'Cuida da segurança das pessoas',
    ajuda: 'Me perdi da minha família na praça.',
  },
  {
    id: 'mecanico',
    f: 'Mecânica',
    m: 'Mecânico',
    ef: '👩‍🔧',
    em: '👨‍🔧',
    tool: o('🔧', 'Chave inglesa'),
    faz: 'Conserta carros',
    onde: o('🚗', 'Oficina'),
    ajuda: 'O carro quebrou e não liga.',
  },
  {
    id: 'cientista',
    f: 'Cientista',
    m: 'Cientista',
    ef: '👩‍🔬',
    em: '👨‍🔬',
    tool: o('🔬', 'Microscópio'),
    faz: 'Pesquisa e faz descobertas',
    onde: o('🧪', 'Laboratório'),
  },
  {
    id: 'pintor',
    f: 'Pintora',
    m: 'Pintor',
    ef: '👩‍🎨',
    em: '👨‍🎨',
    tool: o('🎨', 'Paleta de tintas'),
    faz: 'Pinta quadros',
    onde: o('🖼️', 'Ateliê'),
  },
  {
    id: 'astronauta',
    f: 'Astronauta',
    m: 'Astronauta',
    ef: '👩‍🚀',
    em: '👨‍🚀',
    tool: o('🚀', 'Foguete'),
    faz: 'Viaja para o espaço',
    onde: o('🪐', 'Espaço'),
  },
  {
    id: 'piloto',
    f: 'Piloto',
    m: 'Piloto',
    ef: '👩‍✈️',
    em: '👨‍✈️',
    tool: o('✈️', 'Avião'),
    faz: 'Pilota aviões',
    onde: o('🛫', 'Aeroporto'),
  },
  {
    id: 'programador',
    f: 'Programadora',
    m: 'Programador',
    ef: '👩‍💻',
    em: '👨‍💻',
    tool: o('💻', 'Computador'),
    faz: 'Cria programas e jogos de computador',
  },
  {
    id: 'construtor',
    f: 'Trabalhadora da obra',
    m: 'Trabalhador da obra',
    ef: '👷‍♀️',
    em: '👷‍♂️',
    tool: o('🧱', 'Tijolos'),
    faz: 'Constrói casas e prédios',
    onde: o('🏗️', 'Obra'),
    ajuda: 'Queremos construir uma casa.',
  },
  {
    id: 'cantor',
    f: 'Cantora',
    m: 'Cantor',
    ef: '👩‍🎤',
    em: '👨‍🎤',
    tool: o('🎤', 'Microfone'),
    faz: 'Canta músicas',
    onde: o('🎭', 'Palco'),
  },
];

type Pessoa = { p: Prof; fem: boolean; nome: string; e: string };
const pessoa = (rng: () => number, p: Prof): Pessoa => {
  const fem = rng() < 0.5;
  return { p, fem, nome: fem ? p.f : p.m, e: fem ? p.ef : p.em };
};
const card = (x: Pessoa, error?: string): Option =>
  error ? { emoji: x.e, text: x.nome, error } : { emoji: x.e, text: x.nome };
const art = (x: Pessoa) => (x.fem ? 'a' : 'o');

/** `n` profissões sem repetir o mesmo emoji (grupo). */
function escolhe(rng: () => number, n: number, filtro: (p: Prof) => boolean = () => true): Prof[] {
  const out: Prof[] = [];
  for (const p of sample(rng, PROFS.filter(filtro), PROFS.length)) {
    if (out.length === n) break;
    if (p.grupo && out.some((q) => q.grupo === p.grupo)) continue;
    out.push(p);
  }
  return out;
}

const E = 'f1-mundo-profissao-trocada';

export const profissoes: LearnGameDef = {
  id: 'profissoes',
  name: 'Profissões',
  howTo: 'Descubra quem faz o quê, quem usa cada ferramenta e onde cada um trabalha.',
  levels: 5,
  rounds: 7,
  scene: 'cidade',
  generate(level, rng) {
    if (level === 1) {
      const [r, ...w] = escolhe(rng, 3, (p) => !!p.tool).map((p) => pessoa(rng, p));
      const tool = r.p.tool!;
      return quizItem(
        rng,
        {
          k: `ferramenta:${r.p.id}`,
          q: `${tool.text}: quem usa isto no trabalho?`,
          pic: tool.emoji,
          right: card(r),
          wrong: w.map((x) => card(x, E)),
          hint: 'Imagine cada pessoa trabalhando. Quem precisa disso?',
          explain: `${tool.emoji} ${tool.text}: quem usa é ${art(r)} ${r.nome.toLowerCase()}.`,
        },
        'soc-f1-profissoes',
        'prof',
      );
    }
    if (level === 2) {
      if (rng() < 0.25) {
        // qualquer pessoa pode ter qualquer profissão
        const p = pick(rng, PROFS);
        const nome = p.f === p.m ? p.m.toLowerCase() : `${p.m.toLowerCase()} ou ${p.f.toLowerCase()}`;
        return quizItem(
          rng,
          {
            k: `todos:${p.id}`,
            q: `Quem pode ser ${nome}?`,
            right: o('👫', 'Mulheres e homens'),
            wrong: [
              o('👨', 'Só homens', 'f1-mundo-estereotipo'),
              o('👩', 'Só mulheres', 'f1-mundo-estereotipo'),
            ],
            hint: 'Olhe as duas figuras: as duas trabalham nisso.',
            explain: `Qualquer pessoa pode ser ${nome}: basta estudar e gostar do trabalho.`,
          },
          'soc-f1-profissoes',
          'prof',
          3,
          {
            kind: 'row',
            items: [
              { kind: 'big', text: p.ef },
              { kind: 'big', text: p.em },
            ],
          },
        );
      }
      const [r, ...w] = escolhe(rng, 3).map((p) => pessoa(rng, p));
      return quizItem(
        rng,
        {
          k: `faz:${r.p.id}`,
          q: `O que faz ${art(r)} ${r.nome.toLowerCase()}?`,
          pic: r.e,
          right: { text: r.p.faz },
          wrong: w.map((x) => ({ text: x.p.faz, error: E })),
          hint: r.p.tool
            ? `Pense na ferramenta: ${r.p.tool.emoji} ${r.p.tool.text}.`
            : 'Imagine essa pessoa trabalhando.',
          explain: `${r.nome}: ${r.p.faz.toLowerCase()}.`,
        },
        'soc-f1-profissoes',
        'prof',
      );
    }
    if (level === 3 || level === 5) {
      const n = level === 3 ? 3 : 4;
      const ps = escolhe(rng, n, level === 5 ? (p) => !!p.onde : (p) => !!p.tool).map((p) => pessoa(rng, p));
      const pairs: [Option, Option][] = ps.map((x) => [card(x), level === 3 ? x.p.tool! : x.p.onde!]);
      return {
        mold: 'match',
        key: `${level === 3 ? 'ferr' : 'onde'}:${ps
          .map((x) => x.p.id)
          .sort()
          .join('-')}`,
        objective: 'soc-f1-profissoes',
        prompt:
          level === 3
            ? 'Ligue cada pessoa ao que ela usa no trabalho.'
            : 'Ligue cada pessoa ao lugar onde trabalha.',
        hint: 'Comece pela que você tem mais certeza.',
        explain: ps.map((x) => `${x.nome}: ${(level === 3 ? x.p.tool! : x.p.onde!).text}`).join('; '),
        pairs,
      };
    }
    // nível 4: quem pode ajudar?
    const [r, ...w] = escolhe(rng, 3, (p) => !!p.ajuda);
    const rp = pessoa(rng, r);
    return quizItem(
      rng,
      {
        k: `ajuda:${r.id}`,
        q: `"${r.ajuda}" Quem pode ajudar?`,
        pic: '🙋',
        right: card(rp),
        wrong: w.map((p) => card(pessoa(rng, p), E)),
        hint: 'Que trabalho resolve esse problema?',
        explain: `${rp.nome}: ${r.faz.toLowerCase()}.`,
      },
      'soc-f1-profissoes',
      'prof',
    );
  },
};
