// Dedos Velozes: digitação no teclado do computador. Começa pela fileira do meio
// (onde os dedos descansam), sobe para a fileira de cima, depois o teclado todo, acentos
// e, por fim, frases curtas (até 24 caracteres, o limite do molde de digitar).
import { int, pick } from '../../gen';
import type { LearnGameDef } from '../../types';

const LEFT = 'ASDFG';
const RIGHT = 'HJKL';

const HOME_WORDS = [
  'ASA',
  'SALA',
  'FALA',
  'FADA',
  'GALA',
  'ALGA',
  'SAGA',
  'SALSA',
  'ASAS',
  'SALAS',
  'FADAS',
  'FALAS',
  'ALGAS',
  'HAJA',
  'DADA',
  'ASSA',
  'ASSADA',
  'FALSA',
  'SALGA',
];

const TOP_WORDS = [
  'TERRA',
  'PATO',
  'SAPO',
  'GATO',
  'FOTO',
  'RATO',
  'DEDO',
  'PERA',
  'FESTA',
  'PASTEL',
  'TIGRE',
  'SOPA',
  'ROSA',
  'PEDRA',
  'PRAIA',
  'HORTA',
  'LOJA',
  'FIGO',
  'QUEIJO',
  'GIRAFA',
  'TOALHA',
  'ESTRELA',
  'ESPELHO',
  'FOGUETE',
  'TELHADO',
  'AQUARELA',
  'TAPETE',
  'TRIGO',
  'FOLHA',
  'PIRATA',
  'TESOURO',
];

const ALL_WORDS = [
  'BANANA',
  'CAVALO',
  'ZEBRA',
  'MACACO',
  'XADREZ',
  'NUVEM',
  'CAMELO',
  'BONECA',
  'JANELA',
  'CINEMA',
  'MOCHILA',
  'BICICLETA',
  'CAMINHO',
  'ABACAXI',
  'CENOURA',
  'VASSOURA',
  'COMPUTADOR',
  'TECLADO',
  'BOMBOM',
  'NAVIO',
  'VIZINHO',
  'EXEMPLO',
  'COZINHA',
  'BALEIA',
];

const ACCENT_WORDS = [
  'MAÇÃ',
  'CORAÇÃO',
  'ÔNIBUS',
  'PÁSSARO',
  'ÁRVORE',
  'CAFÉ',
  'LÁPIS',
  'AVIÃO',
  'LIMÃO',
  'PALHAÇO',
  'ABRAÇO',
  'MÚSICA',
  'PÊSSEGO',
  'VOCÊ',
  'JACARÉ',
  'AÇÚCAR',
  'POÇO',
  'MÉDICO',
];

const PHRASES = [
  'O GATO PULOU O MURO.',
  'A LUA ESTÁ CHEIA.',
  'EU GOSTO DE LER.',
  'O SOL NASCEU CEDO.',
  'A CHUVA MOLHOU TUDO.',
  'VAMOS BRINCAR JUNTOS.',
  'O PEIXE NADA NO RIO.',
  'HOJE É DIA DE FESTA.',
  'A BOLA CAIU NA ÁGUA.',
  'MEU CÃO SE CHAMA REX.',
  'COMI PÃO COM QUEIJO.',
  'A ARARA É COLORIDA.',
  'O TREM CHEGOU CEDO.',
  'LEIO UM LIVRO POR DIA.',
  'O CÉU ESTÁ AZUL.',
  'PLANTEI UMA SEMENTE.',
  'A FORMIGA É FORTE.',
  'BEBI ÁGUA GELADA.',
];

const HINTS = [
  'Dedos na fileira do meio: a mão esquerda em A S D F, a direita em J K L. O F e o J têm um risquinho.',
  'Só a fileira do meio! Volte os dedos para o lugar depois de cada letra.',
  'As letras de cima ficam logo acima dos dedos: suba o dedo e volte para a fileira do meio.',
  'Procure a letra com os olhos na tela, não nas mãos. Devagar é mais rápido.',
  'Para o acento, aperte a tecla do acento, solte e depois a vogal. O Ç tem tecla própria.',
  'Digite também os espaços e o ponto final.',
];

export const dedosVelozes: LearnGameDef = {
  id: 'dedos-velozes',
  name: 'Dedos Velozes',
  howTo: 'Digite no teclado do computador o que aparece na tela e aperte Enter.',
  levels: 6,
  rounds: 10,
  timed: true,
  scene: 'cidade',
  generate(level, rng) {
    let text: string;
    if (level === 1) {
      const group = (keys: string) =>
        Array.from({ length: 3 }, () => keys[int(rng, 0, keys.length - 1)]).join('');
      text = `${group(LEFT)} ${group(RIGHT)}`;
    } else if (level === 2) {
      text = rng() < 0.5 ? pick(rng, HOME_WORDS) : `${pick(rng, HOME_WORDS)} ${pick(rng, HOME_WORDS)}`;
    } else if (level === 3) {
      text = pick(rng, TOP_WORDS);
    } else if (level === 4) {
      text = pick(rng, ALL_WORDS);
    } else if (level === 5) {
      text = pick(rng, ACCENT_WORDS);
    } else {
      text = pick(rng, PHRASES);
    }
    return {
      mold: 'type',
      key: `dedos:${text}`,
      objective: 'lin-f2-digitar',
      prompt: 'Digite o que aparece e aperte Enter.',
      visual: { kind: 'big', text },
      hint: HINTS[level - 1],
      answer: text,
      keyboard: 'physical',
    };
  },
};
