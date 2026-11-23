// Objetivos e erros típicos do grupo f1-ling (1º e 2º ano: alfabetização e primeiros
// passos em inglês e espanhol).
//
// Idiomas: a BNCC só prevê Língua Inglesa a partir do 6º ano (e não traz espanhol). Os
// objetivos de idiomas usam o código de Língua Portuguesa, Arte ou Matemática mais
// próximo do que a criança faz: ler globalmente palavras de uso frequente (EF12LP01),
// reconhecer cores e formas (EF15AR02), contar (EF01MA01) e cumprimentar respeitando a
// vez de falar e as formas de tratamento (EF15LP11).
import type { ErrorTag, Objective } from '../types';

export const OBJECTIVES_F1_LING: Objective[] = [
  // ------------------------------------------------------------ leitura e escrita
  {
    id: 'lin-f1-ler-palavras',
    skill: 'linguagem',
    title: 'Ler palavras simples e ligar cada uma à sua figura',
    ages: [6, 7],
    bncc: 'EF12LP01',
    prereqs: ['lin-silabas-formar'],
    homeTip:
      'Escrevam o nome de 5 objetos da casa em papeizinhos; a criança lê e cola cada um no objeto certo.',
    classTip:
      'Varal de palavras e figuras: a turma lê em voz alta e pendura a palavra ao lado da figura, começando pelas de duas sílabas.',
  },
  {
    id: 'lin-f1-ler-frases',
    skill: 'linguagem',
    title: 'Ler frases curtas e entender o que elas dizem',
    ages: [6, 8],
    bncc: 'EF12LP01',
    prereqs: ['lin-f1-ler-palavras'],
    homeTip:
      'Escreva frases engraçadas ("O GATO COME BOLO") para a criança ler e desenhar; troque uma palavra e leiam de novo.',
    classTip:
      'Frases com uma palavra trocada ("o gato come peixe" × "o gato come bolo"): ler, desenhar e comparar o que mudou.',
  },
  {
    id: 'lin-f1-trocar-letra',
    skill: 'linguagem',
    title: 'Perceber que trocar uma letra muda a palavra (PATO, GATO, RATO)',
    ages: [6, 7],
    bncc: 'EF01LP05',
    prereqs: ['lin-f1-ler-palavras'],
    homeTip:
      'Com letras de papel, montem PATO e troquem só a primeira letra: GATO, RATO, MATO. Leiam cada palavra nova.',
    classTip:
      'Palavra no quadro e uma letra trocada por vez; a turma lê a nova palavra e diz se ela existe ou não.',
  },
  {
    id: 'lin-f1-completar-letra',
    skill: 'linguagem',
    title: 'Descobrir a letra que falta numa palavra',
    ages: [6, 7],
    bncc: 'EF01LP07',
    prereqs: ['lin-silabas-formar'],
    homeTip:
      'Escreva nomes da família com uma letra faltando (_NA, P_DRO); a criança fala devagar e completa.',
    classTip:
      'Palavras com lacuna no quadro: falar a palavra bem devagar, esticando o som que falta, antes de escolher a letra.',
  },
  {
    id: 'lin-f1-digrafos',
    skill: 'linguagem',
    title: 'Escrever palavras com CH, LH e NH',
    ages: [7, 8],
    bncc: 'EF02LP03',
    prereqs: ['lin-f1-completar-letra'],
    homeTip:
      'Caça ao som: procurem em casa coisas com CH (chave, chinelo), LH (colher, toalha) e NH (banho, cozinha).',
    classTip:
      'Três cartazes (CH, LH, NH) e uma caixa de figuras para a turma separar, lendo cada palavra em voz alta.',
  },
  {
    id: 'lin-f1-r-s',
    skill: 'linguagem',
    title: 'Usar R ou RR e S, SS ou Ç no lugar certo',
    ages: [7, 8],
    bncc: 'EF02LP03',
    prereqs: ['lin-f1-completar-letra'],
    homeTip: 'Leiam juntos CARO e CARRO, CASA e CAÇA: o que muda no som? Inventem frases com cada par.',
    classTip:
      'Regra em cartaz: entre vogais, R e S têm som fraco; para o som forte, RR e SS. Pares de palavras para comparar.',
  },
  {
    id: 'lin-f1-m-antes-pb',
    skill: 'linguagem',
    title: 'Usar M antes de P e B (LÂMPADA, TAMBOR)',
    ages: [7, 8],
    bncc: 'EF02LP05',
    prereqs: ['lin-f1-completar-letra'],
    homeTip:
      'Procurem em embalagens palavras com MP e MB (tempero, bombom) e com N antes de outras letras (banana, manga).',
    classTip:
      'Lista coletiva de palavras com MP, MB e N antes de outras consoantes; circular a letra que vem depois do M ou do N.',
  },
  {
    id: 'lin-f1-escrever-palavras',
    skill: 'linguagem',
    title: 'Escrever o nome de figuras com todas as letras',
    ages: [6, 7],
    bncc: 'EF01LP02',
    prereqs: ['lin-silabas-formar'],
    homeTip:
      'Façam uma lista de compras juntos: a criança escreve o nome de 3 frutas, falando devagar cada pedaço.',
    classTip:
      'Ditado de figuras com alfabeto móvel em duplas; depois comparar com a escrita certa e contar as letras.',
  },
  {
    id: 'lin-f1-silabas-complexas',
    skill: 'linguagem',
    title: 'Escrever palavras com sílabas como FLOR, TREM e PORTA',
    ages: [7, 8],
    bncc: 'EF02LP04',
    prereqs: ['lin-f1-escrever-palavras'],
    homeTip:
      'Brinquem de "palavra-sanduíche": TR, BR, FL no começo (TREM, BRAÇO, FLOR). A criança escreve e lê.',
    classTip:
      'Comparar PATO e PRATO, GATO e GRATO: o que entrou no meio? Montar com alfabeto móvel e ler em voz alta.',
  },
  {
    id: 'lin-f1-ordem-frase',
    skill: 'linguagem',
    title: 'Pôr as palavras em ordem para formar uma frase',
    ages: [6, 7],
    bncc: 'EF01LP12',
    prereqs: ['lin-f1-ler-palavras'],
    homeTip:
      'Escreva uma frase em tiras, uma palavra por tira, e misture; a criança monta e lê a frase inteira.',
    classTip:
      'Frases fatiadas em tiras: cada aluno segura uma palavra e a turma se organiza na ordem certa para ler.',
  },
  {
    id: 'lin-f1-maiuscula-ponto',
    skill: 'linguagem',
    title: 'Começar a frase com letra maiúscula e terminar com ponto',
    ages: [7, 8],
    bncc: 'EF02LP01',
    prereqs: ['lin-f1-ordem-frase'],
    homeTip:
      'Ao escrever um recado juntos, perguntem: "Como começa? Com letra grande. Como termina? Com ponto."',
    classTip:
      'Ler a mesma frase com ponto final, de interrogação e de exclamação e perceber como a voz muda.',
  },
  {
    id: 'lin-f1-localizar-informacao',
    skill: 'linguagem',
    title: 'Achar no texto quem fez, onde foi e o que aconteceu',
    ages: [6, 8],
    bncc: 'EF15LP03',
    prereqs: ['lin-f1-ler-frases'],
    homeTip:
      'Depois de ler uma história curta, façam 3 perguntas: quem? onde? o que aconteceu? A criança aponta no texto.',
    classTip: 'Texto curto no quadro: sublinhar de uma cor quem, de outra onde e de outra o que aconteceu.',
  },
  {
    id: 'lin-f1-achar-palavra',
    skill: 'linguagem',
    title: 'Achar uma palavra conhecida no meio de outras letras',
    ages: [6, 8],
    bncc: 'EF12LP01',
    prereqs: ['lin-f1-ler-palavras'],
    homeTip:
      'Escreva uma fileira de letras com um nome escondido (XPLOBOT); a criança circula a palavra e lê.',
    classTip:
      'Caça-palavras coletivo com bichos e plantas do Cerrado; quem acha lê a palavra em voz alta e conta algo sobre ela.',
  },
  {
    id: 'lin-f1-ordem-alfabetica',
    skill: 'linguagem',
    title: 'Pôr letras e palavras em ordem alfabética',
    ages: [6, 8],
    bncc: 'EF01LP10',
    homeTip:
      'Arrumem juntos 4 ou 5 livros da casa pela primeira letra do título, cantando o alfabeto para conferir.',
    classTip:
      'Fila em ordem alfabética pelo primeiro nome; quando duas crianças começam com a mesma letra, olhar a segunda.',
  },
  {
    id: 'lin-f1-partes-do-bilhete',
    skill: 'linguagem',
    title: 'Montar um bilhete ou convite com saudação, mensagem, despedida e assinatura',
    ages: [6, 8],
    bncc: 'EF02LP13',
    prereqs: ['lin-f1-ler-frases'],
    homeTip:
      'Escrevam juntos um bilhete de verdade para alguém da família e deixem na geladeira, com todas as partes.',
    classTip:
      'Correio da turma: cada aluno escreve um bilhete a um colega, conferindo a saudação, a mensagem, a despedida e a assinatura.',
  },
  {
    id: 'lin-f1-para-que-serve-texto',
    skill: 'linguagem',
    title: 'Reconhecer para que serve um bilhete, um convite, uma lista ou um aviso',
    ages: [6, 8],
    bncc: 'EF12LP04',
    prereqs: ['lin-f1-ler-frases'],
    homeTip:
      'Mostrem textos da casa (lista de compras, receita, convite, aviso do prédio) e perguntem: para que serve?',
    classTip:
      'Mural com textos do dia a dia; a turma diz quem escreveu, para quem e para quê, e separa por tipo.',
  },
  // ------------------------------------------------------------ idiomas
  {
    id: 'idi-f1-ingles-palavras',
    skill: 'idiomas',
    title: 'Reconhecer palavras do dia a dia em inglês',
    ages: [6, 8],
    bncc: 'EF12LP01',
    homeTip:
      'Escolham 3 objetos da casa e colem o nome em inglês neles (door, chair, bed); digam o nome ao passar.',
    classTip: 'Jogo da memória de figura e palavra em inglês; cada par achado é dito em voz alta pela turma.',
  },
  {
    id: 'idi-f1-espanhol-palavras',
    skill: 'idiomas',
    title: 'Reconhecer palavras do dia a dia em espanhol',
    ages: [6, 8],
    bncc: 'EF12LP01',
    homeTip:
      'Na hora do lanche, digam o nome das comidas em espanhol (pan, leche, manzana) e comparem com o português.',
    classTip:
      'Comparar palavras parecidas e diferentes do português (gato e gato, perro e cachorro) num cartaz de duas colunas.',
  },
  {
    id: 'idi-f1-ingles-cores-formas',
    skill: 'idiomas',
    title: 'Reconhecer cores e formas em inglês',
    ages: [6, 8],
    bncc: 'EF15AR02',
    homeTip:
      'Brinquem de "I see something blue": um escolhe algo da casa e diz a cor em inglês; o outro adivinha.',
    classTip:
      'Comandos em inglês com figuras recortadas ("show me the red circle"); a turma levanta a figura certa.',
  },
  {
    id: 'idi-f1-ingles-numeros',
    skill: 'idiomas',
    title: 'Contar até 10 em inglês',
    ages: [6, 8],
    bncc: 'EF01MA01',
    prereqs: ['idi-f1-ingles-cores-formas'],
    homeTip: 'Subam a escada ou contem os brinquedos guardados em inglês: one, two, three...',
    classTip: 'Contagem em inglês com palmas e objetos; depois mostrar a quantidade com os dedos.',
  },
  {
    id: 'idi-f1-cumprimentos-ingles',
    skill: 'idiomas',
    title: 'Cumprimentar e responder em inglês (hello, how are you?)',
    ages: [6, 8],
    bncc: 'EF15LP11',
    homeTip:
      'Combinem um "Good morning!" e um "Good night!" em inglês todos os dias por uma semana, com resposta.',
    classTip:
      'Roda de cumprimentos em inglês: cada aluno cumprimenta o colega da direita, que responde e passa adiante.',
  },
  {
    id: 'idi-f1-cumprimentos-espanhol',
    skill: 'idiomas',
    title: 'Cumprimentar e responder em espanhol (hola, ¿cómo estás?)',
    ages: [6, 8],
    bncc: 'EF15LP11',
    homeTip:
      'Brinquem de turista: um chega dizendo "¡Hola! ¿Cómo estás?" e o outro responde "¡Bien, gracias!".',
    classTip:
      'Teatrinho de encontro na rua em espanhol (cumprimentar, perguntar o nome, despedir-se), em duplas.',
  },
];

export const ERRORS_F1_LING: ErrorTag[] = [
  {
    id: 'f1-ling-letra-que-muda',
    label: 'Não reparou na letra que muda a palavra (GATO × RATO)',
    tip: 'Ler as duas palavras devagar, apontando letra por letra, e circular a que é diferente.',
  },
  {
    id: 'f1-ling-vogal-trocada',
    label: 'Trocou a vogal',
    tip: 'Esticar o som da palavra ("GAAATO") para ouvir a vogal; cantar as vogais com as figuras.',
  },
  {
    id: 'f1-ling-som-parecido',
    label: 'Trocou por uma letra de som parecido (P/B, T/D, F/V, C/G)',
    tip: 'Mão na garganta: em B, D, V e G a garganta "treme"; em P, T, F e C, não. Comparar pares (PATO/BATO).',
  },
  {
    id: 'f1-ling-digrafo',
    label: 'Confundiu CH, LH e NH (ou escreveu só uma letra deles)',
    tip: 'Lembrar que CH, LH e NH são duas letras para um som só; cartaz com uma palavra-chave de cada.',
  },
  {
    id: 'f1-ling-ch-x',
    label: 'Usou X no lugar de CH (o som é igual)',
    tip: 'O som é o mesmo; a escrita se aprende vendo. Fazer uma lista de palavras com CH para consultar.',
  },
  {
    id: 'f1-ling-r-rr',
    label: 'Confundiu R e RR',
    tip: 'Comparar CARO e CARRO: entre vogais, som forte pede RR; no começo da palavra, um R só já é forte.',
  },
  {
    id: 'f1-ling-s-ss',
    label: 'Confundiu S, SS e Ç',
    tip: 'Entre vogais, um S só tem som de Z (CASA); para o som de S, use SS ou Ç (PÁSSARO, MAÇÃ).',
  },
  {
    id: 'f1-ling-m-antes-pb',
    label: 'Usou N antes de P ou B (ou M antes de outras letras)',
    tip: 'Regra do "M é amigo do P e do B": antes de P e B, só M. Circular as duplas MP e MB em textos.',
  },
  {
    id: 'f1-ling-fora-do-texto',
    label: 'Respondeu com algo que não está no texto',
    tip: 'Voltar ao texto e apontar a frase que responde, antes de escolher.',
  },
  {
    id: 'f1-ling-nao-responde',
    label: 'Escolheu algo do texto que não responde à pergunta (confundiu quem, onde e o quê)',
    tip: 'Ler a pergunta de novo: "quem" pede uma pessoa ou bicho, "onde" pede um lugar, "o que" pede uma ação.',
  },
  {
    id: 'f1-ling-letras-fora-de-ordem',
    label: 'Achou as letras, mas não na ordem certa (LOBO × BOLO)',
    tip: 'Ler a fileira da esquerda para a direita, com o dedo, sem pular letras.',
  },
  {
    id: 'f1-ling-parte-do-bilhete',
    label: 'Confundiu as partes do bilhete (saudação, despedida, assinatura)',
    tip: 'Pintar cada parte de um bilhete de uma cor: para quem, o recado, o tchau e quem escreveu.',
  },
  {
    id: 'f1-ling-tipo-de-texto',
    label: 'Confundiu para que serve o texto (convite, lista, aviso, receita)',
    tip: 'Perguntar: quem escreveu? Para quem? Para quê? Comparar com textos reais da casa e da escola.',
  },
  {
    id: 'f1-ling-trocou-idioma',
    label: 'Misturou inglês e espanhol',
    tip: 'Separar as palavras por bandeira ou cor (inglês de um lado, espanhol do outro) ao estudar.',
  },
  {
    id: 'f1-ling-cor-trocada',
    label: 'Acertou a forma, mas errou a cor (em inglês)',
    tip: 'Rever as cores em inglês com objetos da sala, uma cor por dia.',
  },
  {
    id: 'f1-ling-forma-trocada',
    label: 'Acertou a cor, mas errou a forma (em inglês)',
    tip: 'Desenhar as formas no ar dizendo o nome em inglês (circle, square, triangle).',
  },
  {
    id: 'f1-ling-resposta-fora-de-hora',
    label: 'Respondeu com uma frase de outra situação (tchau em vez de oi)',
    tip: 'Teatrinho: encenar a situação (chegar, ir embora, agradecer) e só então escolher a frase.',
  },
];
