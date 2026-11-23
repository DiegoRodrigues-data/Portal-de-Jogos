// Objetivos e erros típicos do grupo f1-mundo (1º e 2º ano, 6 e 7 anos): ciências, mundo e
// sociedade, emoções e convivência, atenção e memória. Jogos em
// packages/games/src/learn/games/f1-mundo.
//
// Sobre os códigos da BNCC: o Ensino Fundamental não tem habilidades próprias de emoções e
// convivência (estão nas competências gerais 8 e 9). Usamos as habilidades mais próximas do
// Ensino Religioso (EF01ER.., EF02ER..: sentimentos, o eu, o outro e o nós, espaços de
// convivência). Atenção e memória de trabalho também não têm habilidade própria; usamos as de
// Matemática que pedem comparar, ordenar e contar figuras.
import type { ErrorTag, Objective } from '../types';

export const OBJECTIVES_F1_MUNDO: Objective[] = [
  // ------------------------------------------------------------------ ciências
  {
    id: 'cie-f1-corpo-partes',
    skill: 'ciencias',
    title: 'Dizer o nome das partes do corpo e para que servem',
    ages: [5, 8],
    bncc: 'EF01CI02',
    homeTip:
      'No banho ou ao vestir a roupa, brinquem de "o que esta parte faz?": joelho dobra, nariz cheira, coração bate.',
    classTip:
      'Contorno do corpo de um aluno em papel pardo: a turma cola os nomes das partes e desenha o que cada uma faz.',
  },
  {
    id: 'cie-f1-higiene',
    skill: 'ciencias',
    title: 'Escolher os hábitos de higiene que protegem a saúde',
    ages: [5, 8],
    bncc: 'EF01CI03',
    prereqs: ['cie-f1-corpo-partes'],
    homeTip:
      'Lavem as mãos juntos cantando "Parabéns" duas vezes, esfregando as costas da mão e entre os dedos.',
    classTip:
      'Tinta guache nas mãos como se fosse sujeira: lavar só com água e depois com sabão e comparar o resultado.',
  },
  {
    id: 'cie-f1-habitos-saudaveis',
    skill: 'ciencias',
    title: 'Escolher o que faz bem: comer colorido, beber água, brincar e dormir bem',
    ages: [5, 8],
    bncc: 'EF01CI03',
    homeTip:
      'Na hora do almoço, contem as cores do prato juntos e combinem de pôr mais uma cor (uma fruta, um legume).',
    classTip:
      'Montar um "prato colorido" com recortes de encarte de mercado; conversar sobre o que é de todo dia e o que é de festa.',
  },
  {
    id: 'cie-f1-animais-caracteristicas',
    skill: 'ciencias',
    title: 'Separar os animais pelo corpo (pelo, pena, escama) e pelo lugar onde vivem',
    ages: [6, 8],
    bncc: 'EF02CI04',
    homeTip: 'Num livro, revista ou passeio, procurem um bicho com pelos, um com penas e um com escamas.',
    classTip:
      'Painel em três colunas (pelo, pena, escama): cada aluno traz a figura de um bicho e explica onde ela vai.',
  },
  {
    id: 'cie-f1-animais-alimentacao',
    skill: 'ciencias',
    title: 'Saber o que os animais comem: plantas, outros bichos ou de tudo',
    ages: [6, 8],
    bncc: 'EF03CI04',
    prereqs: ['cie-f1-animais-caracteristicas'],
    homeTip: 'Ao ver um bicho (no quintal, na TV), perguntem: "o que será que ele come?" e descubram juntos.',
    classTip:
      'Jogo de cartas: bicho de um lado, comida do outro; a turma liga e confere num livro de animais.',
  },
  {
    id: 'cie-f1-ciclo-vida',
    skill: 'ciencias',
    title: 'Pôr em ordem as fases da vida de animais e plantas',
    ages: [6, 8],
    bncc: 'EF02CI04',
    homeTip: 'Plantem um feijão no algodão e desenhem a cada dois dias o que mudou: semente, broto, planta.',
    classTip:
      'Fichas das fases (borboleta, sapo, galinha, feijão) para a turma ordenar em roda, dizendo "primeiro, depois, por fim".',
  },
  {
    id: 'cie-f1-separar-lixo',
    skill: 'ciencias',
    title: 'Separar o lixo nas cores da coleta seletiva',
    ages: [6, 8],
    bncc: 'EF01CI01',
    homeTip: 'Separem o lixo da cozinha juntos por um dia: papel, plástico, metal, vidro e restos de comida.',
    classTip:
      'Cinco caixas com as cores da coleta (azul, vermelho, amarelo, verde, marrom) e embalagens limpas para separar.',
  },
  {
    id: 'cie-f1-economizar',
    skill: 'ciencias',
    title: 'Economizar água e luz no dia a dia',
    ages: [6, 8],
    bncc: 'EF02GE11',
    homeTip:
      'Escolham um "fiscal da água e da luz" da semana para lembrar de fechar a torneira e apagar a luz.',
    classTip:
      'Medir com um copo quanta água cai da torneira aberta enquanto se escova os dentes; combinar regras da turma.',
  },
  {
    id: 'cie-f1-materiais-objetos',
    skill: 'ciencias',
    title: 'Dizer de que material são feitos os objetos e de onde ele vem',
    ages: [6, 8],
    bncc: 'EF02CI01',
    homeTip: 'Caça aos materiais pela casa: achem três coisas de madeira, três de metal e três de tecido.',
    classTip:
      'Caixa surpresa com objetos de madeira, metal, vidro, plástico e tecido para separar e descobrir a origem.',
  },
  {
    id: 'cie-f1-materiais-propriedades',
    skill: 'ciencias',
    title: 'Explicar por que cada objeto é feito de um material (duro, macio, transparente)',
    ages: [6, 8],
    bncc: 'EF02CI02',
    prereqs: ['cie-f1-materiais-objetos'],
    homeTip: 'Façam testes: o que boia numa bacia? O que o ímã da geladeira puxa? O que deixa a luz passar?',
    classTip:
      'Experimento na bacia (boia ou afunda) e com ímã; registrar numa tabela e ligar ao uso de cada objeto.',
  },
  // ------------------------------------------------------------------ mundo e sociedade
  {
    id: 'soc-f1-mapa-referencias',
    skill: 'sociedade',
    title: 'Achar lugares no mapa usando direita, esquerda, em cima e embaixo',
    ages: [6, 8],
    bncc: 'EF01GE09',
    homeTip:
      'Desenhem juntos o mapa do quarto ou da rua e digam o que fica à direita e à esquerda de cada coisa.',
    classTip:
      'Mapa da sala no quadro: um aluno diz "estou à direita da porta" e a turma descobre onde ele está.',
  },
  {
    id: 'soc-f1-mapa-caminho',
    skill: 'sociedade',
    title: 'Seguir um caminho no mapa contando as casas e as direções',
    ages: [6, 8],
    bncc: 'EF02GE10',
    prereqs: ['soc-f1-mapa-referencias'],
    homeTip:
      'Caça ao tesouro em casa com instruções: "três passos para a frente, vira à direita, dois passos".',
    classTip:
      'Malha quadriculada no chão (fita crepe) com letras e números: um aluno dá o caminho e outro anda.',
  },
  {
    id: 'soc-f1-linha-do-tempo',
    skill: 'sociedade',
    title: 'Pôr em ordem o que acontece antes e depois (a rotina e as fases da vida)',
    ages: [5, 8],
    bncc: 'EF02HI06',
    homeTip:
      'Vejam fotos da família de quando a criança era bebê e de quando os avós eram jovens; ponham em ordem.',
    classTip: 'Linha do tempo no varal: cada aluno pendura um desenho de "bebê, agora e quando crescer".',
  },
  {
    id: 'soc-f1-dias-meses',
    skill: 'sociedade',
    title: 'Dizer os dias da semana e os meses em ordem (ontem, hoje e amanhã)',
    ages: [6, 8],
    bncc: 'EF01CI05',
    homeTip: 'Todo dia de manhã, perguntem: "que dia é hoje? E amanhã? E ontem?" olhando um calendário.',
    classTip: 'Calendário da turma: o ajudante do dia muda a ficha e diz ontem, hoje e amanhã em voz alta.',
  },
  {
    id: 'soc-f1-estacoes',
    skill: 'sociedade',
    title: 'Reconhecer as estações do ano e o que muda em cada uma',
    ages: [6, 8],
    bncc: 'EF01GE05',
    prereqs: ['soc-f1-dias-meses'],
    homeTip: 'Separem as roupas da criança: quais são de frio (inverno) e quais de calor (verão)?',
    classTip:
      'Mural das quatro estações com o que a turma observa (roupa, frutas, chuva, folhas) ao longo do ano.',
  },
  {
    id: 'soc-f1-transito-pedestre',
    skill: 'sociedade',
    title: 'Atravessar a rua com segurança: semáforo, faixa e olhar para os dois lados',
    ages: [5, 8],
    bncc: 'EF02GE03',
    homeTip:
      'No caminho da escola, deixem a criança "comandar": onde parar, para onde olhar, quando atravessar.',
    classTip: 'Rua desenhada no pátio com faixa e semáforo de papel: a turma pratica parar, esperar e olhar.',
  },
  {
    id: 'soc-f1-transito-protecao',
    skill: 'sociedade',
    title: 'Usar cinto, cadeirinha e capacete e escolher o lugar seguro no carro',
    ages: [5, 8],
    bncc: 'EF02GE03',
    homeTip: 'Antes de o carro sair, a criança confere o cinto de todos: "cinto de todo mundo, pode ir!".',
    classTip: 'Roda de conversa com figuras: o que protege no carro, na bicicleta e no ônibus, e por quê.',
  },
  {
    id: 'soc-f1-profissoes',
    skill: 'sociedade',
    title: 'Dizer o que fazem as profissões e que qualquer pessoa pode ter qualquer uma',
    ages: [5, 8],
    bncc: 'EF02HI10',
    homeTip: 'Conversem sobre o trabalho das pessoas da família e de quem vocês encontram no bairro.',
    classTip:
      'Convidar familiares de várias profissões (incluindo mulheres e homens em trabalhos pouco comuns) para contar o que fazem.',
  },
  // ------------------------------------------------------------------ emoções e convivência
  {
    id: 'emo-f1-nomear-emocoes',
    skill: 'socioemocional',
    title: 'Dar nome às emoções e perceber se são fortes ou fracas',
    ages: [5, 8],
    bncc: 'EF01ER05',
    homeTip: 'No fim do dia, cada um diz uma emoção que sentiu e "quanto": um pouquinho, médio ou muito.',
    classTip:
      'Termômetro das emoções na parede: cada aluno marca como chegou e conversa sobre o que pode ajudar.',
  },
  {
    id: 'emo-f1-acalmar-estrategias',
    skill: 'socioemocional',
    title: 'Escolher um jeito de se acalmar sem machucar ninguém',
    ages: [5, 8],
    bncc: 'EF01ER05',
    prereqs: ['emo-f1-nomear-emocoes', 'emo-acalmar'],
    homeTip:
      'Combinem, num momento tranquilo, o que cada um faz quando fica com raiva: respirar, contar, abraçar.',
    classTip: 'Cantinho da calma com cartões de estratégias (respirar, contar até 10, desenhar, conversar).',
  },
  {
    id: 'emo-f1-empatia',
    skill: 'socioemocional',
    title: 'Perceber como o colega se sente em cada situação',
    ages: [5, 8],
    bncc: 'EF01ER06',
    prereqs: ['emo-f1-nomear-emocoes'],
    homeTip: 'Ao ler uma história, parem e perguntem: "como será que ele está se sentindo? Por quê?".',
    classTip: 'Mímica das emoções: um aluno representa uma situação e a turma diz o que o personagem sente.',
  },
  {
    id: 'emo-f1-incluir',
    skill: 'socioemocional',
    title: 'Incluir os colegas e respeitar as diferenças nas brincadeiras',
    ages: [5, 8],
    bncc: 'EF01ER01',
    homeTip: 'Perguntem: "alguém ficou sozinho no recreio hoje? O que dava para fazer?".',
    classTip:
      'Brincadeiras adaptadas em que todos participam; conversar sobre quem ficou de fora e como chamar.',
  },
  {
    id: 'emo-f1-conflitos',
    skill: 'socioemocional',
    title: 'Resolver conflitos: pedir desculpa, revezar e chamar um adulto quando precisa',
    ages: [5, 8],
    bncc: 'EF02ER01',
    prereqs: ['emo-f1-acalmar-estrategias'],
    homeTip:
      'Quando houver briga entre irmãos ou primos, ajudem a dizer o que aconteceu e a combinar uma saída.',
    classTip:
      'Teatrinho de situações do recreio: a turma propõe soluções e diz quando é hora de chamar um adulto.',
  },
  // ------------------------------------------------------------------ atenção e memória
  {
    id: 'ate-f1-encontrar-diferente',
    skill: 'atencao',
    title: 'Comparar figuras parecidas e achar a diferente',
    ages: [5, 8],
    bncc: 'EF01MA09',
    homeTip:
      'Joguem "o que mudou?": arrume 5 objetos, a criança fecha os olhos, você troca um, ela descobre.',
    classTip: 'Jogo dos 7 erros em dupla, combinando de olhar parte por parte (de cima para baixo).',
  },
  {
    id: 'ate-f1-contar-distratores',
    skill: 'atencao',
    title: 'Contar só as figuras pedidas no meio de outras',
    ages: [5, 8],
    bncc: 'EF01MA02',
    prereqs: ['mat-contar-10'],
    homeTip: 'Num pote de grãos misturados (feijão e milho), contem só os feijões, separando com o dedo.',
    classTip: 'Figuras espalhadas no quadro: contar só as joaninhas, marcando cada uma com um risquinho.',
  },
  {
    id: 'mem-f1-sequencia',
    skill: 'memoria',
    title: 'Lembrar uma sequência de figuras na ordem certa',
    ages: [5, 8],
    bncc: 'EF01MA09',
    homeTip: 'Mostrem 4 objetos em fila, cubram com um pano e peçam para a criança montar igual de memória.',
    classTip: 'Jogo "fui à feira e comprei...": cada aluno repete a lista e acrescenta um item.',
  },
];

export const ERRORS_F1_MUNDO: ErrorTag[] = [
  {
    id: 'f1-mundo-sentido-trocado',
    label: 'Trocou a parte do corpo que usamos para aquilo',
    tip: 'Brincar de tapar os olhos, as orelhas ou o nariz e ver qual sentido "desliga".',
  },
  {
    id: 'f1-mundo-habito-descuidado',
    label: 'Escolheu um hábito que não protege a saúde',
    tip: 'Conversar sobre o porquê do hábito (os micróbios, o descanso), não só a regra.',
  },
  {
    id: 'f1-mundo-guloseima',
    label: 'Pôs guloseima como comida de todo dia',
    tip: 'Separar "comida de todo dia" e "comida de festa" com figuras, sem proibir.',
  },
  {
    id: 'f1-mundo-cobertura-trocada',
    label: 'Confundiu pelo, pena e escama',
    tip: 'Mostrar de perto (foto ou pena de verdade) e passar o dedo imaginando a textura.',
  },
  {
    id: 'f1-mundo-alimentacao-trocada',
    label: 'Confundiu o que o animal come',
    tip: 'Olhar os dentes e o bico: dentes de cortar folhas, de rasgar carne ou dos dois tipos.',
  },
  {
    id: 'f1-mundo-habitat-trocado',
    label: 'Confundiu onde o animal vive',
    tip: 'Perguntar como ele se mexe: tem nadadeira? Pata? E onde ele respira?',
  },
  {
    id: 'f1-mundo-fase-anterior',
    label: 'Escolheu a fase que vem antes, não a que vem depois',
    tip: 'Dizer a sequência inteira em voz alta, apontando, antes de responder.',
  },
  {
    id: 'f1-mundo-fase-pulada',
    label: 'Pulou uma fase do ciclo',
    tip: 'Contar as fases nos dedos: nenhuma pode ficar de fora.',
  },
  {
    id: 'f1-mundo-lixeira-trocada',
    label: 'Pôs o lixo na lixeira de outro material',
    tip: 'Perguntar "do que é feito?" antes de escolher a cor da lixeira.',
  },
  {
    id: 'f1-mundo-desperdicio',
    label: 'Escolheu a atitude que desperdiça água ou energia',
    tip: 'Mostrar quanto se gasta (um balde de água, a conta de luz) com exemplos da casa.',
  },
  {
    id: 'f1-mundo-material-trocado',
    label: 'Confundiu o material de que o objeto é feito',
    tip: 'Pegar objetos de verdade e sentir: é duro? Frio? Dobra? Deixa a luz passar?',
  },
  {
    id: 'f1-mundo-propriedade',
    label: 'Não ligou o material ao jeito de usar o objeto',
    tip: 'Imaginar o objeto feito de outro material ("uma panela de plástico no fogo?").',
  },
  {
    id: 'f1-mundo-contou-casas',
    label: 'Andou uma casa a mais ou a menos no mapa',
    tip: 'Contar os pulos de casa em casa, sem contar a casa de onde saiu.',
  },
  {
    id: 'f1-mundo-cima-baixo',
    label: 'Trocou em cima e embaixo no mapa',
    tip: 'Combinar que, no mapa, "em cima" é para o lado do alto da folha.',
  },
  {
    id: 'f1-mundo-eixo-trocado',
    label: 'Trocou para os lados com para cima e para baixo',
    tip: 'Mostrar com o braço: para os lados é deitado, para cima e para baixo é em pé.',
  },
  {
    id: 'f1-mundo-coordenada-trocada',
    label: 'Leu a letra ou o número errado no mapa',
    tip: 'Achar primeiro a letra (coluna, de cima para baixo), depois o número (linha).',
  },
  {
    id: 'f1-mundo-ontem-amanha',
    label: 'Trocou ontem e amanhã (o dia antes e o dia depois)',
    tip: 'Calendário na parede: ontem é o quadradinho de trás, amanhã é o da frente.',
  },
  {
    id: 'f1-mundo-dia-pulado',
    label: 'Pulou um dia ou um mês da sequência',
    tip: 'Cantar os dias da semana (ou os meses) apontando um a um no calendário.',
  },
  {
    id: 'f1-mundo-estacao-trocada',
    label: 'Confundiu as estações do ano',
    tip: 'Ligar cada estação a uma coisa que a criança vive: roupa de frio, praia, flores, folhas secas.',
  },
  {
    id: 'f1-mundo-risco-transito',
    label: 'Escolheu uma atitude arriscada no trânsito',
    tip: 'Passear pela rua de mãos dadas explicando cada cuidado no lugar onde ele acontece.',
  },
  {
    id: 'f1-mundo-sinal-trocado',
    label: 'Confundiu o que cada cor ou placa do trânsito pede',
    tip: 'Brincar de "semáforo" com cartões: vermelho para, verde anda (com o bonequinho).',
  },
  {
    id: 'f1-mundo-profissao-trocada',
    label: 'Confundiu o que cada profissão faz ou usa',
    tip: 'Brincar de faz de conta com objetos: quem usa isto? Onde trabalha?',
  },
  {
    id: 'f1-mundo-estereotipo',
    label: 'Achou que uma atividade é só de meninos ou só de meninas',
    tip: 'Mostrar exemplos reais (bombeiras, professores, pilotas) e conversar sem julgar a resposta.',
  },
  {
    id: 'f1-mundo-emocao-trocada',
    label: 'Confundiu uma emoção com outra',
    tip: 'Fazer a cara da emoção no espelho e dizer o nome dela.',
  },
  {
    id: 'f1-mundo-intensidade',
    label: 'Não percebeu se a emoção era fraca ou forte',
    tip: 'Usar um termômetro de papel (pouquinho, médio, muito) para falar das próprias emoções.',
  },
  {
    id: 'f1-mundo-reacao-agressiva',
    label: 'Escolheu reagir batendo, empurrando ou gritando',
    tip: 'Acolher a raiva ("dá vontade mesmo") e ensaiar outra saída: respirar, falar, pedir ajuda.',
  },
  {
    id: 'f1-mundo-guardar-sentimento',
    label: 'Escolheu esconder o que sente em vez de contar',
    tip: 'Mostrar que contar a um adulto de confiança ajuda; elogiar quando a criança conta.',
  },
  {
    id: 'f1-mundo-excluir',
    label: 'Deixou um colega de fora ou riu dele',
    tip: 'Perguntar "como você se sentiria no lugar dele?" e pensar juntos num jeito de incluir.',
  },
  {
    id: 'f1-mundo-fugir-conflito',
    label: 'Fugiu do problema ou pôs a culpa no outro',
    tip: 'Ensaiar o pedido de desculpa: dizer o que aconteceu e oferecer ajuda para consertar.',
  },
  {
    id: 'f1-mundo-nao-pediu-ajuda',
    label: 'Não procurou um adulto quando precisava',
    tip: 'Combinar quais são os adultos de confiança em casa e na escola, e quando chamá-los.',
  },
  {
    id: 'f1-mundo-olhou-rapido',
    label: 'Não comparou figura por figura antes de escolher',
    tip: 'Olhar com o dedo: apontar cada figura e comparar com a vizinha, devagar.',
  },
  {
    id: 'f1-mundo-contou-todos',
    label: 'Contou também as figuras que não eram para contar',
    tip: 'Antes de contar, dizer em voz alta o que vai ser contado e cobrir as outras com a mão.',
  },
  {
    id: 'f1-mundo-esqueceu',
    label: 'Lembrou só de parte da sequência',
    tip: 'Dizer os nomes baixinho enquanto olha, como uma musiquinha, para guardar a ordem.',
  },
];
