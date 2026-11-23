// Objetivos e erros típicos do grupo ei-b: Educação Infantil (4 e 5 anos) — idiomas de ouvido,
// natureza e mundo, emoções e convivência, autocontrole, movimento, artes e música.
// A BNCC da Educação Infantil não tem língua estrangeira: os objetivos de idiomas usam o campo
// "O eu, o outro e o nós" (interesse por outras culturas).
import type { ErrorTag, Objective } from '../types';

export const OBJECTIVES_EI_B: Objective[] = [
  {
    id: 'idi-ei-ingles-palavras',
    skill: 'idiomas',
    title: 'Reconhecer de ouvido palavras em inglês (cores, bichos, comidas, números)',
    ages: [4, 6],
    bncc: 'EI03EO06',
    homeTip:
      'Brinquem de "touch the red!": diga o nome em inglês e a criança toca num objeto daquela cor pela casa.',
    classTip:
      'Canções curtas em inglês com gestos e cartões de figura; repetir as mesmas palavras por vários dias.',
  },
  {
    id: 'idi-ei-espanhol-palavras',
    skill: 'idiomas',
    title: 'Reconhecer de ouvido palavras em espanhol (cores, bichos, comidas, números)',
    ages: [4, 6],
    bncc: 'EI03EO06',
    homeTip: 'Na hora do lanche, digam o nome das frutas em espanhol: "manzana", "plátano", "uvas".',
    classTip: 'Roda de cantigas em espanhol com figuras; bingo de figuras falado pela professora.',
  },
  {
    id: 'idi-ei-ingles-corpo',
    skill: 'idiomas',
    title: 'Seguir comandos simples em inglês com o corpo',
    ages: [4, 6],
    bncc: 'EI03EO06',
    prereqs: ['idi-ei-ingles-palavras'],
    homeTip: 'Cantem "Head, shoulders, knees and toes" tocando cada parte do corpo, devagar e depois rápido.',
    classTip: 'Brincadeira "Simon says" com a turma em pé; comece com nariz, olhos e boca e vá aumentando.',
  },
  {
    id: 'cie-ei-bichos-cerrado',
    skill: 'ciencias',
    title: 'Conhecer bichos do Cerrado: onde moram e o que comem',
    ages: [4, 6],
    bncc: 'EI03ET03',
    homeTip:
      'Vejam juntos fotos do lobo-guará, da arara e do tamanduá; perguntem: onde ele dorme? o que ele come?',
    classTip:
      'Painel do Cerrado na sala: cada criança desenha um bicho e cola no lugar onde ele mora (campo, mata, rio).',
  },
  {
    id: 'cie-ei-dia-noite',
    skill: 'ciencias',
    title: 'Dizer o que acontece de dia e o que acontece de noite',
    ages: [4, 5],
    bncc: 'EI03ET03',
    homeTip: 'Na janela, de dia e de noite: o que mudou no céu? Quem está acordado (galo, coruja, morcego)?',
    classTip:
      'Cartaz dividido em sol e lua: as crianças colam figuras do que fazem e do que veem em cada parte.',
  },
  {
    id: 'soc-ei-rotina',
    skill: 'sociedade',
    title: 'Pôr em ordem os momentos do dia, da manhã à noite',
    ages: [4, 5],
    bncc: 'EI03CG04',
    prereqs: ['cie-ei-dia-noite'],
    homeTip: 'Antes de dormir, contem juntos o dia na ordem: acordei, tomei café, almocei, brinquei, jantei.',
    classTip:
      'Quadro da rotina com figuras; no começo da aula, a turma diz o que vem antes e o que vem depois.',
  },
  {
    id: 'cie-ei-tempo-roupa',
    skill: 'ciencias',
    title: 'Escolher a roupa certa para o sol, a chuva e o frio',
    ages: [4, 5],
    bncc: 'EI03CG04',
    homeTip:
      'De manhã, olhem o céu pela janela e deixem a criança escolher a roupa do dia (e dizer por quê).',
    classTip:
      'Quadro do tempo na rotina (sol, chuva, frio) e caixa de roupas para vestir bonecos conforme o dia.',
  },
  {
    id: 'cie-ei-plantas',
    skill: 'ciencias',
    title: 'Pôr em ordem como a planta nasce, cresce e dá frutos',
    ages: [4, 6],
    bncc: 'EI03ET02',
    homeTip:
      'Plantem um feijão no algodão e olhem todo dia: primeiro a semente, depois o broto, depois as folhas.',
    classTip: 'Horta ou vasinhos na sala com um "diário da planta" desenhado pela turma a cada semana.',
  },
  {
    id: 'cie-ei-sentidos',
    skill: 'ciencias',
    title: 'Dizer com que parte do corpo sentimos cores, sons, cheiros, gostos e texturas',
    ages: [4, 6],
    bncc: 'EI03ET01',
    homeTip:
      'Caixa surpresa: de olhos fechados, adivinhar pelo cheiro, pelo gosto ou pelo toque (café, limão, algodão).',
    classTip:
      'Circuito dos cinco sentidos com estações: ouvir sons, cheirar potinhos, tocar texturas, provar frutas.',
  },
  {
    id: 'ate-ei-posicao',
    skill: 'espacial',
    title: 'Usar as palavras em cima, embaixo, dentro, atrás e ao lado',
    ages: [4, 6],
    bncc: 'EF01MA11',
    homeTip: 'Esconda um brinquedo e dê pistas: "está embaixo da mesa", "atrás da porta". Depois troquem.',
    classTip: 'Circuito com caixas e cadeiras: a professora diz a posição e as crianças se colocam lá.',
  },
  {
    id: 'emo-ei-nomear',
    skill: 'socioemocional',
    title: 'Reconhecer e dar nome às emoções pelo rosto',
    ages: [4, 5],
    bncc: 'EI03EO04',
    homeTip:
      'Brinquem de fazer caretas no espelho: cara de feliz, de triste, de bravo, de medo, de surpresa.',
    classTip: 'Roda das emoções com cartões de rostos; cada criança mostra como está se sentindo ao chegar.',
  },
  {
    id: 'emo-ei-situacao',
    skill: 'socioemocional',
    title: 'Perceber como alguém se sente em cada situação',
    ages: [4, 6],
    bncc: 'EI03EO01',
    prereqs: ['emo-ei-nomear'],
    homeTip: 'Ao ler uma história, parem e perguntem: como ele está se sentindo agora? Por quê?',
    classTip: 'Dramatizar pequenas situações (perdeu o brinquedo, ganhou um abraço) e a turma diz a emoção.',
  },
  {
    id: 'soc-ei-ajudar',
    skill: 'socioemocional',
    title: 'Ajudar e cuidar de quem precisa',
    ages: [4, 6],
    bncc: 'EI03EO03',
    homeTip: 'Deem pequenas tarefas de cuidado: regar a planta, dar água ao bicho, ajudar a pôr a mesa.',
    classTip: 'Ajudantes do dia e conversa: quem a gente ajudou hoje? Como a pessoa ficou?',
  },
  {
    id: 'soc-ei-conflitos',
    skill: 'socioemocional',
    title: 'Resolver brigas conversando, revezando e esperando a vez',
    ages: [4, 6],
    bncc: 'EI03EO07',
    prereqs: ['emo-ei-nomear'],
    homeTip: 'Use uma ampulheta ou timer para revezar um brinquedo entre irmãos ou amigos.',
    classTip:
      'Cantinho da conversa: quando há briga, cada um diz o que sentiu e a turma sugere um combinado.',
  },
  {
    id: 'ate-ei-parar-na-hora',
    skill: 'atencao',
    title: 'Esperar e parar na hora certa, controlando o corpo',
    ages: [4, 6],
    bncc: 'EI03CG02',
    homeTip: 'Brinquem de estátua com música: quando a música parar, todo mundo congela!',
    classTip: 'Dança das cadeiras sem eliminação e "Seu mestre mandou": só vale quando o mestre manda.',
  },
  {
    id: 'coo-ei-seguir-trilha',
    skill: 'coordenacao',
    title: 'Guiar o dedo por um caminho sem sair da linha',
    ages: [4, 5],
    bncc: 'EI03CG05',
    homeTip:
      'Desenhe caminhos com giz no chão ou com caneta no papel e a criança passa o dedo ou um carrinho.',
    classTip: 'Labirintos com fita crepe no chão e, depois, no papel com giz de cera grosso.',
  },
  {
    id: 'art-ei-misturar-cores',
    skill: 'artes',
    title: 'Descobrir que cores aparecem ao misturar duas tintas',
    ages: [4, 6],
    bncc: 'EI03TS02',
    homeTip: 'Com guache, misturem duas cores num prato e adivinhem antes qual cor vai aparecer.',
    classTip: 'Ateliê de pintura: cada mesa tem duas cores primárias e registra a cor nova que descobriu.',
  },
  {
    id: 'art-ei-repetir-ritmo',
    skill: 'ritmo',
    title: 'Repetir uma batida, rápida ou devagar',
    ages: [4, 6],
    bncc: 'EI03TS03',
    homeTip:
      'Batam palmas uma sequência curta (ta, ta, ti-ti, ta) e a criança repete; depois ela inventa uma.',
    classTip: 'Bandinha com instrumentos de sucata: eco rítmico, rápido e devagar, forte e fraco.',
  },
];

export const ERRORS_EI_B: ErrorTag[] = [
  {
    id: 'ei-b-som-parecido',
    label: 'Confundiu palavras de som parecido na outra língua',
    tip: 'Dizer as duas palavras devagar, exagerando o som que muda, e apontar a figura de cada uma.',
  },
  {
    id: 'ei-b-sem-guara-mandou',
    label: 'Obedeceu sem ouvir "Guará mandou"',
    tip: 'Brincar de "Seu mestre mandou" bem devagar, contando até 2 antes de fazer o gesto.',
  },
  {
    id: 'ei-b-uma-pista',
    label: 'Olhou só uma das pistas',
    tip: 'Ler as pistas uma por uma e conferir se a resposta combina com todas.',
  },
  {
    id: 'ei-b-calor-frio',
    label: 'Trocou roupa de calor por roupa de frio (ou o contrário)',
    tip: 'Sentir os tecidos: o que esquenta (lã, casaco) e o que refresca (bermuda, camiseta).',
  },
  {
    id: 'ei-b-viu-a-figura',
    label: 'Escolheu os olhos porque viu a figura, e não o sentido pedido',
    tip: 'Fechar os olhos e perguntar: dá para sentir assim mesmo? Com que parte do corpo?',
  },
  {
    id: 'ei-b-cheiro-gosto',
    label: 'Confundiu cheiro com gosto',
    tip: 'Tapar o nariz e provar uma fruta; depois cheirar sem provar. O que muda?',
  },
  {
    id: 'ei-b-posicao-oposta',
    label: 'Trocou a posição pela oposta (em cima e embaixo, dentro e atrás)',
    tip: 'Pôr o próprio corpo na posição (subir na almofada, entrar na caixa) dizendo a palavra.',
  },
  {
    id: 'ei-b-emocao-oposta',
    label: 'Trocou alegria por tristeza',
    tip: 'Olhar a boca no espelho: para cima é alegria, para baixo é tristeza.',
  },
  {
    id: 'ei-b-medo-surpresa',
    label: 'Confundiu medo com surpresa',
    tip: 'Na surpresa a gente se espanta e depois relaxa; no medo a gente quer fugir. Encenar os dois.',
  },
  {
    id: 'ei-b-agressao',
    label: 'Escolheu resolver na força ou no grito',
    tip: 'Ensaiar o que dizer quando fica com raiva ("eu não gostei") e respirar fundo antes.',
  },
  {
    id: 'ei-b-ignorar',
    label: 'Ignorou quem precisava de ajuda ou cuidado',
    tip: 'Perguntar: como ele está se sentindo? O que a gente pode fazer para ajudar?',
  },
  {
    id: 'ei-b-nao-esperar',
    label: 'Não quis esperar a vez nem dividir',
    tip: 'Revezar com ampulheta ou contagem até 10; elogiar quando espera.',
  },
  {
    id: 'ei-b-rir-do-outro',
    label: 'Riu de quem se machucou ou errou',
    tip: 'Conversar sobre como a gente se sente quando riem da gente; combinar de ajudar em vez de rir.',
  },
  {
    id: 'ei-b-cor-da-mistura',
    label: 'Confundiu a cor nova da mistura com as tintas que a formam',
    tip: 'Misturar guache de verdade: mostrar as duas tintas e a cor nova lado a lado.',
  },
];
