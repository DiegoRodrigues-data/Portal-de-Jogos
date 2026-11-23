// Objetivos e erros típicos do grupo f1-mat (1º e 2º ano: matemática, lógica, atenção,
// memória e artes).
//
// Simetria não aparece na BNCC antes do 4º ano; o Espelho Mágico usa o código do 4º ano
// (EF04MA19, simetria de reflexão em malha quadriculada) como antecipação brincada.
// Pensamento computacional usa o complemento de Computação da BNCC (EF01CO..).
import type { ErrorTag, Objective } from '../types';

export const OBJECTIVES_F1_MAT: Objective[] = [
  // ------------------------------------------------------------ números e contas
  {
    id: 'mat-f1-reta-20',
    skill: 'matematica',
    title: 'Somar e subtrair até 20 dando pulos na reta numérica',
    ages: [6, 7],
    bncc: 'EF01MA06',
    prereqs: ['mat-sequencia-20'],
    homeTip:
      'Desenhem uma reta de 0 a 20 com giz no chão; a criança pula "3 para a frente" ou "2 para trás" e diz onde parou.',
    classTip:
      'Reta numérica no chão ou no quadro: contar os pulos (não os números) com o dedo saindo do número de partida.',
  },
  {
    id: 'mat-f1-reta-100',
    skill: 'matematica',
    title: 'Somar e subtrair dezenas e unidades até 100 com pulos na reta',
    ages: [7, 8],
    bncc: 'EF02MA05',
    prereqs: ['mat-f1-reta-20', 'mat-f1-dezenas'],
    homeTip:
      'Com uma fita métrica, comecem num número (34) e pulem de 10 em 10 com o dedo: 44, 54, 64. Depois de 1 em 1.',
    classTip:
      'Quadro de 100 ou reta de dezenas: somar primeiro as dezenas (pulos grandes) e depois as unidades (pulos pequenos).',
  },
  {
    id: 'mat-f1-comparar',
    skill: 'matematica',
    title: 'Comparar quantidades e números: qual é maior, menor ou igual',
    ages: [6, 7],
    bncc: 'EF01MA05',
    prereqs: ['mat-contar-10'],
    homeTip:
      'Com uma balança de cabide e dois saquinhos, ponham tampinhas dos dois lados e adivinhem para onde vai pender.',
    classTip:
      'Balança de pratos com objetos iguais: antes de soltar, a turma diz qual lado tem mais; depois confere.',
  },
  {
    id: 'mat-f1-sinal-igual',
    skill: 'matematica',
    title: 'Entender o sinal de igual como equilíbrio: os dois lados valem o mesmo',
    ages: [6, 8],
    bncc: 'EF02MA05',
    prereqs: ['mat-f1-comparar'],
    homeTip:
      'Montem "3 + 4" com tampinhas de um lado da mesa e "5 + ?" do outro: quantas faltam para ficar igual?',
    classTip:
      'Escrever no quadro contas como 3 + 4 = 5 + ? e ler o = como "vale o mesmo que", testando com a balança.',
  },
  {
    id: 'mat-f1-dezenas',
    skill: 'matematica',
    title: 'Juntar de 10 em 10 e dizer quantas dezenas e unidades tem um número',
    ages: [6, 8],
    bncc: 'EF01MA07',
    prereqs: ['mat-contar-10'],
    homeTip:
      'Amarrem palitos de picolé (ou canudos) de 10 em 10 com elástico e contem: "2 amarrados e 3 soltos são 23".',
    classTip:
      'Material dourado ou palitos amarrados: montar o número, dizer as dezenas e as unidades e escrever no quadro valor de lugar.',
  },
  {
    id: 'mat-f1-historinhas',
    skill: 'matematica',
    title: 'Resolver historinhas de juntar, acrescentar e tirar',
    ages: [6, 8],
    bncc: 'EF01MA08',
    prereqs: ['mat-contar-10'],
    homeTip:
      'Inventem contas com o lanche: "tinha 6 uvas, comi 2". A criança desenha a situação antes de responder.',
    classTip:
      'Antes da conta, desenhar a cena da historinha (bolinhas, risquinhos) e só depois escrever a operação.',
  },
  {
    id: 'mat-f1-quantos-a-mais',
    skill: 'matematica',
    title: 'Comparar duas quantidades e dizer quantos a mais ou a menos',
    ages: [6, 8],
    bncc: 'EF02MA03',
    prereqs: ['mat-f1-comparar'],
    homeTip:
      'Façam duas filas de feijões, uma embaixo da outra, e liguem um a um: os que sobram são "quantos a mais".',
    classTip:
      'Duas filas de alunos frente a frente, de mãos dadas: quem ficou sem par mostra quantos a mais a outra fila tem.',
  },
  {
    id: 'mat-f1-dobro-metade',
    skill: 'matematica',
    title: 'Achar o dobro e a metade de uma quantidade',
    ages: [6, 8],
    bncc: 'EF02MA08',
    prereqs: ['mat-contar-10'],
    homeTip:
      'Com um espelho, ponham 3 botões na frente: quantos aparecem ao todo? Depois repartam 8 biscoitos entre duas pessoas.',
    classTip:
      'Dobrar papel ao meio com tinta (borboleta) para o dobro; repartir objetos em dois pratos iguais para a metade.',
  },
  // ------------------------------------------------------------ dinheiro, tempo, medidas
  {
    id: 'mat-f1-dinheiro',
    skill: 'matematica',
    title: 'Reconhecer as moedas e as cédulas do real e quanto valem',
    ages: [6, 7],
    bncc: 'EF01MA19',
    homeTip: 'Esvaziem o cofrinho e separem as moedas por valor, dizendo o nome de cada uma.',
    classTip: 'Mercadinho na sala com dinheiro de brinquedo: identificar cada moeda e nota antes de comprar.',
  },
  {
    id: 'mat-f1-juntar-dinheiro',
    skill: 'matematica',
    title: 'Juntar moedas e cédulas para formar um valor e trocar dinheiro',
    ages: [6, 8],
    bncc: 'EF02MA20',
    prereqs: ['mat-f1-dinheiro'],
    homeTip:
      'Na padaria (ou de brincadeira), a criança separa as moedas para pagar um valor e confere o troco.',
    classTip:
      'Mercadinho: pagar o mesmo preço de dois jeitos diferentes (uma nota de 5 ou cinco moedas de 1).',
  },
  {
    id: 'mat-f1-horas',
    skill: 'matematica',
    title: 'Ler no relógio de ponteiros as horas cheias e as meias horas',
    ages: [6, 8],
    bncc: 'EF02MA19',
    prereqs: ['mat-f1-rotina'],
    homeTip:
      'Combinem horários no relógio da casa ("quando o ponteiro grande chegar no 6, vamos lanchar") e confiram juntos.',
    classTip:
      'Relógio de papel com ponteiros de cores diferentes: o pequeno mostra a hora, o grande mostra os minutos.',
  },
  {
    id: 'mat-f1-rotina',
    skill: 'matematica',
    title: 'Pôr em ordem os momentos do dia e os dias da semana',
    ages: [5, 7],
    bncc: 'EF01MA16',
    homeTip:
      'Desenhem a rotina do dia (acordar, almoçar, jantar, dormir) em cartões e embaralhem para a criança ordenar.',
    classTip:
      'Calendário da turma: dizer todo dia "ontem foi, hoje é, amanhã será" e ordenar fichas da rotina.',
  },
  {
    id: 'mat-f1-solidos',
    skill: 'matematica',
    title: 'Reconhecer esfera, cubo, cilindro, cone e bloco nos objetos do dia a dia',
    ages: [6, 8],
    bncc: 'EF01MA13',
    homeTip: 'Caça às formas na cozinha: a lata é cilindro, a laranja é esfera, a caixa de leite é bloco.',
    classTip:
      'Caixa de sucata (latas, caixas, bolas): separar por forma, ver o que rola e o que fica parado, e carimbar as faces.',
  },
  {
    id: 'mat-f1-figuras-planas',
    skill: 'matematica',
    title: 'Reconhecer círculo, quadrado, retângulo e triângulo e contar lados e pontas',
    ages: [6, 8],
    bncc: 'EF01MA14',
    homeTip:
      'Procurem figuras planas pela casa (a janela é retângulo, o prato é círculo) e contem os lados com o dedo.',
    classTip:
      'Figuras de papel em várias posições: girar o quadrado e mostrar que ele continua quadrado; contar lados com elástico no geoplano.',
  },
  {
    id: 'mat-f1-comparar-medidas',
    skill: 'matematica',
    title: 'Comparar o que é mais alto, mais comprido e mais pesado',
    ages: [5, 7],
    bncc: 'EF01MA15',
    homeTip:
      'Segurem um objeto em cada mão e adivinhem qual é mais pesado; depois enfileirem sapatos do mais curto ao mais comprido.',
    classTip:
      'Fila da turma por altura e balança de pratos com objetos da sala, usando as palavras "mais alto", "mais leve", "mais curto".',
  },
  {
    id: 'mat-f1-medir',
    skill: 'matematica',
    title: 'Medir com palmos, clipes e régua, começando do zero',
    ages: [6, 8],
    bncc: 'EF02MA16',
    prereqs: ['mat-f1-comparar-medidas'],
    homeTip:
      'Meçam a mesa com palmos da criança e do adulto: por que deram números diferentes? Depois meçam um lápis com a régua.',
    classTip:
      'Medir a mesma carteira com clipes grandes e pequenos e comparar; na régua, alinhar sempre a ponta no zero.',
  },
  {
    id: 'mat-f1-graficos',
    skill: 'matematica',
    title: 'Ler gráficos de colunas e dizer qual tem mais e qual tem menos',
    ages: [6, 8],
    bncc: 'EF01MA21',
    prereqs: ['mat-f1-comparar'],
    homeTip: 'Façam uma votação em família (fruta preferida) e montem as colunas com tampinhas empilhadas.',
    classTip:
      'Gráfico de colunas no chão com os próprios alunos em filas: qual fila é mais comprida? Quantos a mais?',
  },
  {
    id: 'mat-f1-simetria',
    skill: 'espacial',
    title: 'Completar um desenho como no espelho (simetria)',
    ages: [6, 9],
    bncc: 'EF04MA19',
    homeTip:
      'Pinguem tinta numa metade da folha e dobrem: a borboleta que aparece é igual dos dois lados, mas espelhada.',
    classTip:
      'Malha quadriculada com uma linha no meio: a turma pinta metade e o colega completa como num espelho; conferir com espelho de verdade.',
  },
  // ------------------------------------------------------------ lógica
  {
    id: 'log-f1-algoritmos',
    skill: 'logica',
    title: 'Pôr em ordem os passos de uma tarefa do dia a dia',
    ages: [5, 8],
    bncc: 'EF01CO03',
    homeTip:
      'Na hora de escovar os dentes ou fazer um sanduíche, a criança conta os passos em voz alta, na ordem.',
    classTip:
      'Fichas de passos de uma receita embaralhadas: em grupos, ordenar e testar "seguindo a receita" com mímica.',
  },
  {
    id: 'log-f1-compor-figuras',
    skill: 'espacial',
    title: 'Girar e juntar figuras para montar outras (como no tangram)',
    ages: [6, 8],
    bncc: 'EF01MA14',
    prereqs: ['mat-f1-figuras-planas'],
    homeTip:
      'Recortem quadrados e triângulos de papel e montem casinhas, losangos e hexágonos; girem as peças à vontade.',
    classTip:
      'Tangram de papel: montar figuras pela silhueta e contar quantas peças de cada tipo foram usadas.',
  },
  {
    id: 'log-f1-sudoku',
    skill: 'logica',
    title: 'Completar uma grade sem repetir figura na linha, na coluna e no quadrado',
    ages: [6, 9],
    bncc: 'EF01MA09',
    homeTip:
      'Desenhem uma grade 4 × 4 e completem com 4 adesivos diferentes, sem repetir na linha nem na coluna.',
    classTip:
      'Sudoku gigante no chão com 4 alunos por linha segurando figuras: a turma confere se alguma se repete.',
  },
  // ------------------------------------------------------------ atenção e memória
  {
    id: 'ate-f1-diferencas',
    skill: 'atencao',
    title: 'Comparar duas cenas e achar o que mudou',
    ages: [5, 8],
    bncc: 'EF01CO01',
    homeTip:
      'Arrumem 5 objetos na mesa; a criança fecha os olhos, você tira ou troca um, e ela descobre o que mudou.',
    classTip:
      'Jogo do "o que mudou?": um aluno troca algo de lugar na sala e a turma descreve a diferença com palavras de posição.',
  },
  {
    id: 'ate-f1-troca-regra',
    skill: 'atencao',
    title: 'Separar objetos por uma regra e mudar de regra quando ela muda',
    ages: [5, 8],
    bncc: 'EF01MA09',
    homeTip:
      'Separem os brinquedos por cor; no meio, avise "agora é por tamanho!" e recomecem com a regra nova.',
    classTip:
      'Blocos lógicos: separar por cor, depois pela forma, depois pelo tamanho, dizendo a regra em voz alta antes de cada troca.',
  },
  {
    id: 'mem-f1-lista',
    skill: 'memoria',
    title: 'Guardar na cabeça uma lista curta e lembrar o que estava nela',
    ages: [5, 8],
    bncc: 'EF12LP04',
    homeTip:
      'Antes do mercado, leiam a lista juntos e guardem 3 itens "de cabeça"; no mercado, a criança lembra quais eram.',
    classTip:
      'Mostrar uma lista de figuras por alguns segundos, esconder e pedir para a turma lembrar; aumentar um item por vez.',
  },
  // ------------------------------------------------------------ artes
  {
    id: 'art-f1-ritmo',
    skill: 'ritmo',
    title: 'Ouvir um ritmo e repetir batendo palmas',
    ages: [5, 8],
    bncc: 'EF15AR14',
    homeTip: 'Brinquem de eco: um bate um ritmo na mesa (TÁ, TÁ, TI-TI, TÁ) e o outro repete igualzinho.',
    classTip:
      'Eco rítmico com palmas e pés; depois escrever o ritmo com figuras (bolinha cheia para TÁ, duas pequenas para TI-TI).',
  },
  {
    id: 'art-f1-agudo-grave',
    skill: 'artes',
    title: 'Diferenciar sons agudos (finos) e graves (grossos) e a escada das notas',
    ages: [5, 8],
    bncc: 'EF15AR15',
    homeTip:
      'Imitem bichos: o passarinho fala fino (agudo), o leão fala grosso (grave). Cantem DÓ-RÉ-MI subindo uma escada.',
    classTip:
      'Garrafas com água em alturas diferentes: bater e ordenar do som mais grave ao mais agudo; cantar a escala subindo e descendo.',
  },
  {
    id: 'art-f1-mosaico',
    skill: 'artes',
    title: 'Copiar e montar padrões com quadradinhos coloridos',
    ages: [5, 8],
    bncc: 'EF15AR02',
    homeTip:
      'Montem mosaicos com papel picado ou peças de montar copiando um desenho; depois inventem um novo.',
    classTip:
      'Mosaico em papel quadriculado: copiar o modelo do colega e depois criar um padrão que se repete (listras, xadrez, moldura).',
  },
];

export const ERRORS_F1_MAT: ErrorTag[] = [
  {
    id: 'f1-mat-contou-a-saida',
    label: 'Contou o número de partida como um pulo (ou o tracinho do zero na régua)',
    tip: 'Na reta, contar os pulos e não os números: o dedo sai do número de partida, e o "1" é o primeiro pulo.',
  },
  {
    id: 'f1-mat-operacao-errada',
    label: 'Somou quando era para tirar (ou tirou quando era para somar)',
    tip: 'Desenhar a historinha antes da conta e perguntar: ficou com mais ou com menos?',
  },
  {
    id: 'f1-mat-trocou-maior-menor',
    label: 'Trocou o maior pelo menor (mais e menos)',
    tip: 'Comparar com objetos lado a lado, dizendo "este tem mais", e só depois com números.',
  },
  {
    id: 'f1-mat-igual-como-resultado',
    label: 'Achou que o sinal de igual pede o resultado da conta',
    tip: 'Ler o = como "vale o mesmo que" e conferir na balança se os dois lados ficam equilibrados.',
  },
  {
    id: 'f1-mat-respondeu-o-total',
    label: 'Respondeu o total ou o número maior, em vez da diferença',
    tip: 'Ligar um a um os objetos das duas filas: a resposta são só os que ficaram sem par.',
  },
  {
    id: 'f1-mat-somou-em-vez-de-comparar',
    label: 'Somou as duas quantidades quando a pergunta era "quantos a mais"',
    tip: 'Pôr as duas filas uma embaixo da outra e contar só a sobra.',
  },
  {
    id: 'f1-mat-dezena-como-unidade',
    label: 'Contou o amarrado de 10 como se fosse 1',
    tip: 'Desamarrar o grupo e contar os 10 palitos de novo; depois amarrar e dizer "isto é uma dezena: 10".',
  },
  {
    id: 'f1-mat-trocou-dezena-unidade',
    label: 'Trocou a dezena pela unidade (47 virou 74)',
    tip: 'Quadro de valor de lugar com duas casas: D (amarrados) à esquerda e U (soltos) à direita.',
  },
  {
    id: 'f1-mat-escreveu-como-se-fala',
    label: 'Escreveu o número como se fala (sessenta e três virou 603)',
    tip: 'Montar o número com fichas sobrepostas: a ficha do 3 cobre o zero do 60.',
  },
  {
    id: 'f1-mat-nao-reagrupou',
    label: 'Não transformou 10 unidades soltas em mais uma dezena',
    tip: 'Sempre que juntar 10 soltos, amarrar e mudar de casa: os soltos viram mais um amarrado.',
  },
  {
    id: 'f1-mat-dobro-metade-trocados',
    label: 'Confundiu dobro com metade',
    tip: 'Dobro: o espelho mostra mais uma vez o mesmo tanto. Metade: repartir em dois pratos iguais.',
  },
  {
    id: 'f1-mat-contou-moedas',
    label: 'Contou quantas moedas e notas há, e não quanto elas valem',
    tip: 'Ler o valor escrito em cada moeda e somar os valores, não as peças.',
  },
  {
    id: 'f1-mat-real-centavo',
    label: 'Confundiu reais com centavos',
    tip: 'Separar as moedas de centavos e a moeda de 1 real: 100 centavos fazem 1 real.',
  },
  {
    id: 'f1-mat-trocou-ponteiros',
    label: 'Trocou o ponteiro das horas pelo dos minutos',
    tip: 'Pintar o ponteiro pequeno (horas) de uma cor só; ler sempre ele primeiro.',
  },
  {
    id: 'f1-mat-hora-seguinte',
    label: 'Na meia hora, leu a hora seguinte (o ponteiro pequeno ainda não chegou lá)',
    tip: 'Na meia hora o ponteiro pequeno fica entre dois números: vale o que ele já passou.',
  },
  {
    id: 'f1-mat-plana-e-solida',
    label: 'Confundiu figura plana com sólido (círculo com esfera, quadrado com cubo)',
    tip: 'Comparar a bola (dá para pegar e rolar) com o círculo desenhado no papel (é chato).',
  },
  {
    id: 'f1-mat-figura-girada',
    label: 'Não reconheceu a figura quando ela estava girada',
    tip: 'Girar a figura de papel na mão e mostrar que os lados e as pontas continuam os mesmos.',
  },
  {
    id: 'f1-mat-balanca-ao-contrario',
    label: 'Achou que o prato que sobe é o mais pesado',
    tip: 'Balança de cabide com objetos de verdade: o lado pesado desce.',
  },
  {
    id: 'f1-mat-unidade-maior-mais',
    label: 'Achou que medir com a unidade maior dá mais vezes',
    tip: 'Medir a mesma mesa com palmos grandes e pequenos: com a mão pequena precisa de mais palmos.',
  },
  {
    id: 'f1-mat-nao-comecou-do-zero',
    label: 'Mediu sem começar do zero da régua (leu só o número do fim)',
    tip: 'Contar os espaços (centímetros) entre a ponta e o fim do objeto, ou alinhar sempre a ponta no zero.',
  },
  {
    id: 'f1-mat-leu-a-coluna-errada',
    label: 'Leu o valor de outra coluna do gráfico',
    tip: 'Correr o dedo do rótulo até o topo da coluna antes de ler o número.',
  },
  {
    id: 'f1-mat-copiou-sem-espelhar',
    label: 'Copiou o desenho igual, sem espelhar',
    tip: 'Usar um espelho de verdade ao lado do desenho: o que está perto da linha continua perto dela.',
  },
  {
    id: 'f1-mat-espelhou-de-cabeca-para-baixo',
    label: 'Virou o desenho de cabeça para baixo em vez de espelhar para o lado',
    tip: 'Dobrar o papel na linha do espelho: o que está em cima continua em cima.',
  },
  {
    id: 'f1-mat-passo-repetido',
    label: 'Escolheu um passo que já estava na sequência',
    tip: 'Ler os passos um por um e marcar os que já aconteceram antes de procurar o que falta.',
  },
  {
    id: 'f1-mat-trocou-agudo-grave',
    label: 'Trocou som agudo (fino) e grave (grosso)',
    tip: 'Imitar com a voz: agudo é fino como passarinho; grave é grosso como trovão.',
  },
];
