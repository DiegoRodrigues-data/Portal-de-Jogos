// Objetivos e erros típicos usados pelos jogos-modelo de cada molde (um por molde, em
// packages/games/src/learn/games/base). As outras áreas ficam nos arquivos vizinhos.
import type { ErrorTag, Objective } from '../types';

export const OBJECTIVES_BASE: Objective[] = [
  {
    id: 'mat-contar-10',
    skill: 'matematica',
    title: 'Contar objetos até 10',
    ages: [4, 6],
    bncc: 'EI03ET07',
    homeTip: 'Contem juntos os talheres da mesa ou os degraus da escada, tocando em cada um.',
    classTip: 'Contagem com objetos concretos, tocando e afastando cada um já contado; depois com figuras.',
  },
  {
    id: 'mat-sequencia-20',
    skill: 'matematica',
    title: 'Dizer os números em ordem até 20 (antes e depois)',
    ages: [5, 7],
    bncc: 'EF01MA04',
    prereqs: ['mat-contar-10'],
    homeTip: 'Brinquem de "qual vem depois?" com as páginas de um livro ou os números das casas da rua.',
    classTip: 'Reta numérica no chão: pular de número em número dizendo antes e depois.',
  },
  {
    id: 'lin-silabas-formar',
    skill: 'linguagem',
    title: 'Juntar sílabas para formar palavras',
    ages: [6, 8],
    bncc: 'EF01LP06',
    homeTip: 'Com papeizinhos de sílabas (BO, LA, CA, SA), montem palavras e leiam juntos.',
    classTip: 'Bingo de sílabas e montagem de palavras com fichas, sempre lendo em voz alta.',
  },
  {
    id: 'log-sequencia-passos',
    skill: 'logica',
    title: 'Planejar uma sequência de passos para chegar a um objetivo',
    ages: [6, 10],
    bncc: 'EF01MA09',
    homeTip:
      'Deem comandos ("dois passos para a frente, vira à direita") para alguém chegar até um brinquedo.',
    classTip:
      'Robô humano: um aluno dá os comandos e outro executa; quando erra, a turma acha o passo errado.',
  },
  {
    id: 'ate-padroes',
    skill: 'atencao',
    title: 'Perceber e continuar padrões (cor, forma, tamanho)',
    ages: [4, 7],
    bncc: 'EI03ET07',
    homeTip: 'Façam colares ou filas de objetos seguindo um padrão (vermelho, azul, vermelho, azul...).',
    classTip:
      'Padrões com o corpo (palma, bate-perna) e com blocos coloridos; pedir para a criança inventar um.',
  },
  {
    id: 'mat-pares-10',
    skill: 'matematica',
    title: 'Saber de cabeça os pares que somam 10',
    ages: [6, 8],
    bncc: 'EF01MA06',
    prereqs: ['mat-contar-10'],
    homeTip: 'Com 10 grãos de feijão, esconda alguns na mão: quantos estão escondidos?',
    classTip: 'Quadro de dez com tampinhas: completar até 10 e dizer a conta.',
  },
  {
    id: 'lin-tracado-letras',
    skill: 'linguagem',
    title: 'Fazer o movimento certo das letras com o dedo',
    ages: [4, 6],
    bncc: 'EI03EF09',
    homeTip: 'Escrevam letras grandes no ar, na areia ou na farinha, começando de cima.',
    classTip: 'Letras em lixa ou massinha, traçando com o dedo na direção certa.',
  },
  {
    id: 'emo-acalmar',
    skill: 'socioemocional',
    title: 'Usar a respiração para se acalmar',
    ages: [4, 10],
    bncc: 'EI03EO04',
    homeTip: 'Na hora da birra ou antes de dormir, respirem juntos: cheirar a flor, soprar a vela.',
    classTip: 'Cantinho da calma com a respiração do balão antes de atividades agitadas.',
  },
];

export const ERRORS_BASE: ErrorTag[] = [
  {
    id: 'chute',
    label: 'Respondeu rápido demais, sem olhar',
    tip: 'Combinar de olhar tudo antes de tocar; partidas mais curtas.',
  },
  {
    id: 'contou-a-mais',
    label: 'Contou um objeto duas vezes',
    tip: 'Tocar em cada objeto e "afastar" o que já foi contado.',
  },
  {
    id: 'contou-a-menos',
    label: 'Pulou um objeto na contagem',
    tip: 'Contar em linha, da esquerda para a direita, apontando.',
  },
  {
    id: 'vizinho',
    label: 'Respondeu o número vizinho (um a mais ou a menos)',
    tip: 'Reta numérica: o que vem antes e depois.',
  },
  {
    id: 'ordem-trocada',
    label: 'Trocou a ordem das partes',
    tip: 'Ler/dizer em voz alta cada parte, do começo ao fim.',
  },
  {
    id: 'silaba-parecida',
    label: 'Trocou por uma sílaba parecida',
    tip: 'Comparar as duas sílabas em voz alta, exagerando o som.',
  },
  {
    id: 'direcao',
    label: 'Confundiu direita e esquerda ou o sentido do giro',
    tip: 'Marcar a mão direita com uma fitinha nas brincadeiras.',
  },
  {
    id: 'padrao-incompleto',
    label: 'Seguiu só parte do padrão',
    tip: 'Dizer o padrão em voz alta ("vermelho, azul, azul...") antes de continuar.',
  },
];
