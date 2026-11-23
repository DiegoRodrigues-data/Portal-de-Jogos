// Objetivos e erros típicos do grupo f2-ling (3º ao 5º ano, 8 a 10 anos): língua
// portuguesa (ortografia, acentuação, pontuação, classes de palavras, leitura, produção) e
// idiomas (inglês e espanhol).
//
// A BNCC só tem Língua Inglesa do 6º ano em diante e não tem Espanhol: os objetivos de
// idiomas usam o código EF06LI.. mais próximo (o mesmo para inglês e espanhol).
import type { ErrorTag, Objective } from '../types';

export const OBJECTIVES_F2_LING: Objective[] = [
  // ------------------------------------------------------------- ortografia
  {
    id: 'lin-f2-ortografia-regular',
    skill: 'linguagem',
    title: 'Escrever palavras com s, ss, ç, c, r e rr no lugar certo',
    ages: [8, 9],
    bncc: 'EF03LP01',
    prereqs: ['lin-silabas-formar'],
    homeTip:
      'Façam um ditado de 5 palavras (pássaro, casa, abraço, carro, arara) e confiram juntos, lendo devagar cada sílaba.',
    classTip:
      'Quadro de duas colunas (som de S × som de Z; R fraco × R forte) com palavras da turma; a classe descobre a regra antes de ouvi-la.',
  },
  {
    id: 'lin-f2-ortografia-memorizar',
    skill: 'linguagem',
    title: 'Lembrar a grafia de palavras com g ou j, x ou ch e h no começo',
    ages: [8, 10],
    bncc: 'EF35LP13',
    prereqs: ['lin-f2-ortografia-regular'],
    homeTip:
      'Montem um cartaz na geladeira com "palavras traiçoeiras" (hoje, xícara, chuva, gelo, laranja) e leiam uma por dia.',
    classTip:
      'Dicionário da turma: cada aluno acrescenta as palavras em que errou, com a parte difícil pintada; consultar antes de escrever.',
  },
  {
    id: 'lin-f2-am-ao',
    skill: 'linguagem',
    title: 'Escrever verbos no passado com -am e no futuro com -ão',
    ages: [8, 10],
    bncc: 'EF05LP05',
    prereqs: ['lin-f2-ortografia-regular'],
    homeTip:
      'Brinquem de "ontem e amanhã": um diz "ontem eles brincaram", o outro responde "amanhã eles brincarão", batendo palma na sílaba forte.',
    classTip:
      'Linha do tempo no quadro (ontem / amanhã) e frases para completar; ler em voz alta exagerando a sílaba forte de cada forma.',
  },
  {
    id: 'lin-f2-sufixos',
    skill: 'linguagem',
    title: 'Escrever palavras terminadas em -eza, -esa, -oso, -gem e -izar ou -isar',
    ages: [9, 10],
    bncc: 'EF04LP08',
    prereqs: ['lin-f2-ortografia-regular'],
    homeTip:
      'Transformem palavras: belo → beleza, gosto → gostoso, real → realizar. Quem acha mais pares em 5 minutos?',
    classTip:
      'Famílias de palavras no quadro (palavra de origem → derivada) para a turma descobrir quando é S e quando é Z.',
  },
  {
    id: 'lin-f2-revisar',
    skill: 'linguagem',
    title: 'Achar e corrigir erros de escrita numa frase',
    ages: [8, 10],
    bncc: 'EF35LP07',
    prereqs: ['lin-f2-ortografia-regular'],
    homeTip: 'Escreva um bilhete com dois erros de propósito e desafie a criança a achar e corrigir os dois.',
    classTip:
      'Revisão em duplas com uma lista de conferência (letras, acentos, pontuação); o autor corrige depois de ouvir o colega.',
  },
  // ------------------------------------------------------------- acentuação
  {
    id: 'lin-f2-silaba-tonica',
    skill: 'linguagem',
    title: 'Achar a sílaba mais forte da palavra',
    ages: [8, 10],
    bncc: 'EF03LP06',
    prereqs: ['lin-silabas-formar'],
    homeTip:
      'Chamem uns aos outros "gritando" uma sílaba de cada vez do nome (MA-ri-a, ma-RI-a): qual soa certo é a sílaba forte.',
    classTip:
      'Bater palmas nas sílabas e pisar forte na tônica; separar palavras em três caixas: forte na última, na penúltima, na antepenúltima.',
  },
  {
    id: 'lin-f2-acentuar',
    skill: 'linguagem',
    title: 'Saber quando a palavra leva acento',
    ages: [9, 10],
    bncc: 'EF05LP03',
    prereqs: ['lin-f2-silaba-tonica'],
    homeTip:
      'Caça aos acentos numa embalagem ou revista: para cada palavra com acento, digam qual é a sílaba forte e como ela termina.',
    classTip:
      'Construir com a turma o quadro das regras (toda proparoxítona; oxítona em a, e, o; paroxítona em l, r, x, i, us, ão) a partir de exemplos.',
  },
  // ------------------------------------------------------------- pontuação
  {
    id: 'lin-f2-pontuacao',
    skill: 'linguagem',
    title: 'Usar ponto final, de interrogação e de exclamação conforme a intenção',
    ages: [8, 9],
    bncc: 'EF03LP07',
    homeTip:
      'Leiam a mesma frase ("Choveu hoje") de três jeitos: contando, perguntando e espantados. Qual ponto combina com cada jeito?',
    classTip:
      'Teatro de frases: cada grupo lê uma frase com a entonação do ponto sorteado e a turma adivinha.',
  },
  {
    id: 'lin-f2-pontuacao-falas',
    skill: 'linguagem',
    title: 'Usar vírgula em listas e ao chamar alguém, e marcar falas com dois-pontos e travessão',
    ages: [9, 10],
    bncc: 'EF04LP05',
    prereqs: ['lin-f2-pontuacao'],
    homeTip:
      'Escrevam juntos a lista do mercado numa frase só ("Comprar pão, leite e ovos") e um diálogo curto entre dois bichos.',
    classTip:
      'Reescrever uma tirinha em forma de diálogo com dois-pontos e travessão; ler marcando a pausa da vírgula.',
  },
  // ------------------------------------------------------------- gramática
  {
    id: 'lin-f2-substantivo-verbo',
    skill: 'linguagem',
    title: 'Diferenciar substantivos (nomes) e verbos (ações)',
    ages: [8, 9],
    bncc: 'EF03LP08',
    homeTip:
      'Mímica: um faz a ação (verbo) e o outro adivinha; depois apontem objetos da casa e digam o nome (substantivo).',
    classTip:
      'Teste do "o/a": se cabe "o" ou "a" antes, é substantivo; se cabe "eu" antes, é verbo. Praticar com palavras de um texto lido.',
  },
  {
    id: 'lin-f2-adjetivo',
    skill: 'linguagem',
    title: 'Reconhecer adjetivos, as palavras que dizem como algo é',
    ages: [8, 10],
    bncc: 'EF03LP09',
    prereqs: ['lin-f2-substantivo-verbo'],
    homeTip:
      'Escolham um objeto e digam três palavras que descrevem como ele é (macio, azul, pequeno). Depois troquem de objeto.',
    classTip:
      'Reescrever uma frase simples enriquecendo os substantivos com adjetivos; sublinhar de uma cor o nome e de outra a qualidade.',
  },
  // ------------------------------------------------------------- vocabulário
  {
    id: 'lin-f2-sinonimos-antonimos',
    skill: 'linguagem',
    title: 'Achar palavras de sentido parecido e de sentido contrário',
    ages: [8, 10],
    bncc: 'EF35LP06',
    homeTip:
      'Jogo do contrário: um diz uma palavra (alto, cheio, cedo) e o outro responde o contrário; depois, com sinônimos.',
    classTip:
      'Reescrever um parágrafo trocando palavras repetidas por sinônimos e discutir se o sentido mudou.',
  },
  {
    id: 'lin-f2-antonimos-prefixo',
    skill: 'linguagem',
    title: 'Formar o contrário com in-, im- e des-',
    ages: [8, 10],
    bncc: 'EF03LP10',
    prereqs: ['lin-f2-sinonimos-antonimos'],
    homeTip:
      'Desafio: arrumar → desarrumar, possível → impossível. Quantas palavras vocês conseguem "virar do avesso" com in-, im- ou des-?',
    classTip:
      'Mural de prefixos: a turma separa palavras com in-, im- e des- e descobre quando se usa im- (antes de p e b).',
  },
  {
    id: 'lin-f2-palavra-pela-pista',
    skill: 'linguagem',
    title: 'Descobrir a palavra pela explicação do seu sentido e escrevê-la certo',
    ages: [8, 10],
    bncc: 'EF04LP03',
    homeTip:
      'Adivinha de dicionário: um lê a explicação de uma palavra e o outro tenta descobrir qual é e soletrá-la.',
    classTip:
      'Montar palavras cruzadas da turma: cada aluno escreve a pista (o sentido) de uma palavra do tema estudado.',
  },
  // ------------------------------------------------------------- leitura
  {
    id: 'lin-f2-ideia-principal',
    skill: 'linguagem',
    title: 'Dizer do que trata um texto curto (a ideia principal)',
    ages: [8, 10],
    bncc: 'EF35LP03',
    homeTip:
      'Depois de ler uma notícia ou um bilhete, peça para a criança contar "do que se trata" numa frase só.',
    classTip:
      'Diferenciar ideia principal e detalhe: dar três frases sobre um texto e a turma escolhe a que resume tudo.',
  },
  {
    id: 'lin-f2-inferir',
    skill: 'linguagem',
    title: 'Concluir o que o texto não diz com todas as letras',
    ages: [8, 10],
    bncc: 'EF35LP04',
    prereqs: ['lin-f2-ideia-principal'],
    homeTip:
      'Ao ler juntos, parem e perguntem: "como você sabe disso?" — a resposta tem de apontar uma pista do texto.',
    classTip:
      'Detetive de pistas: sublinhar a parte do texto que prova a conclusão e descartar as que "o texto não diz".',
  },
  {
    id: 'lin-f2-funcao-texto',
    skill: 'linguagem',
    title: 'Reconhecer para que serve um texto (bilhete, receita, notícia, fábula, convite, aviso)',
    ages: [8, 10],
    bncc: 'EF15LP01',
    homeTip:
      'Juntem papéis da casa (receita, convite, bula, conta) e descubram para que serve cada um e quem o escreveu.',
    classTip:
      'Mesa de gêneros: grupos separam textos reais pela finalidade e apontam as pistas (formato, título, assinatura).',
  },
  {
    id: 'lin-f2-sequencia-narrativa',
    skill: 'linguagem',
    title: 'Pôr em ordem as partes de uma história (começo, problema, desfecho)',
    ages: [8, 9],
    bncc: 'EF35LP29',
    homeTip:
      'Recontem um dia da família em 4 passos, embaralhem os papeizinhos e a criança põe de volta na ordem.',
    classTip:
      'Tirinhas recortadas para ordenar em grupo, nomeando o começo, o problema e a solução de cada história.',
  },
  {
    id: 'lin-f2-conectivos',
    skill: 'linguagem',
    title: 'Ligar ideias com as palavras certas (então, mas, porque, depois)',
    ages: [8, 10],
    bncc: 'EF35LP08',
    prereqs: ['lin-f2-sequencia-narrativa'],
    homeTip:
      'Completem frases inventadas: "Eu estava com fome, então..."; "Eu estava com fome, mas..."; "...porque...".',
    classTip:
      'Cartões com conectivos para juntar duas frases soltas; a turma explica que relação cada palavra cria (tempo, causa, oposição).',
  },
  // ------------------------------------------------------------- digitação
  {
    id: 'lin-f2-digitar',
    skill: 'linguagem',
    title: 'Digitar letras, palavras e frases curtas no teclado do computador',
    ages: [7, 10],
    bncc: 'EF15LP08',
    homeTip:
      'No papel, desenhem a fileira do meio do teclado (A S D F G H J K L) e brinquem de "tocar piano" com os dedos certos.',
    classTip:
      'Postura e dedos na fileira do meio antes de começar; digitar o próprio nome e uma frase do quadro sem olhar para as mãos.',
  },

  // ------------------------------------------------------------- inglês
  {
    id: 'idi-f2-en-vocabulario',
    skill: 'idiomas',
    title: 'Conhecer palavras do dia a dia em inglês (bichos, comida, escola, casa)',
    ages: [8, 10],
    bncc: 'EF06LI17',
    homeTip: 'Colem bilhetes em inglês em objetos da casa (door, chair, window) e leiam ao passar por eles.',
    classTip: 'Bingo de figuras com as palavras do tema; a turma diz a palavra antes de marcar.',
  },
  {
    id: 'idi-f2-en-frases',
    skill: 'idiomas',
    title: 'Montar frases curtas em inglês na ordem certa',
    ages: [8, 10],
    bncc: 'EF06LI15',
    prereqs: ['idi-f2-en-vocabulario'],
    homeTip:
      'Escrevam palavras em papeizinhos ("I", "have", "a", "big", "dog") e montem frases sobre a família.',
    classTip:
      'Frases humanas: cada aluno segura uma palavra e a turma os põe em ordem; comparar com a ordem do português.',
  },
  {
    id: 'idi-f2-en-rotina',
    skill: 'idiomas',
    title: 'Contar a rotina do dia em inglês (I wake up, she goes to school)',
    ages: [8, 10],
    bncc: 'EF06LI19',
    prereqs: ['idi-f2-en-vocabulario'],
    homeTip:
      'Na hora de cada coisa da rotina, digam em inglês o que estão fazendo: "I have breakfast!", "I brush my teeth!".',
    classTip: 'Relógio da rotina: a turma narra o dia de um personagem e percebe o -s do verbo com he e she.',
  },
  {
    id: 'idi-f2-en-dialogos',
    skill: 'idiomas',
    title: 'Responder em inglês em situações do dia a dia (escola, restaurante, viagem)',
    ages: [8, 10],
    bncc: 'EF06LI16',
    prereqs: ['idi-f2-en-vocabulario'],
    homeTip:
      'Brinquem de restaurante em inglês: um é o garçom ("What would you like?") e o outro faz o pedido.',
    classTip: 'Dramatizar diálogos curtos em duplas (cumprimentar, pedir, agradecer) trocando os papéis.',
  },
  {
    id: 'idi-f2-en-ouvir-escrever',
    skill: 'idiomas',
    title: 'Escrever palavras que ouviu em inglês',
    ages: [9, 10],
    bncc: 'EF06LI18',
    prereqs: ['idi-f2-en-vocabulario'],
    homeTip:
      'Ditado de 5 palavras em inglês com ajuda de um tradutor que fala; confiram juntos onde o som e a letra são diferentes.',
    classTip:
      'Comparar a pronúncia e a escrita (water, school, eight) e montar uma lista de "letras que não soam".',
  },
  // ------------------------------------------------------------- espanhol
  {
    id: 'idi-f2-es-vocabulario',
    skill: 'idiomas',
    title: 'Conhecer palavras do dia a dia em espanhol (bichos, comida, escola, casa)',
    ages: [8, 10],
    bncc: 'EF06LI17',
    homeTip:
      'Colem bilhetes em espanhol em objetos da casa (puerta, silla, ventana) e leiam ao passar por eles.',
    classTip: 'Bingo de figuras com as palavras do tema; a turma diz a palavra antes de marcar.',
  },
  {
    id: 'idi-f2-es-frases',
    skill: 'idiomas',
    title: 'Montar frases curtas em espanhol na ordem certa',
    ages: [8, 10],
    bncc: 'EF06LI15',
    prereqs: ['idi-f2-es-vocabulario'],
    homeTip:
      'Escrevam palavras em papeizinhos ("Tengo", "un", "perro", "grande") e montem frases sobre a família.',
    classTip:
      'Frases humanas: cada aluno segura uma palavra e a turma os põe em ordem; comparar com a ordem do português.',
  },
  {
    id: 'idi-f2-es-rotina',
    skill: 'idiomas',
    title: 'Contar a rotina do dia em espanhol (me despierto, ella va a la escuela)',
    ages: [8, 10],
    bncc: 'EF06LI19',
    prereqs: ['idi-f2-es-vocabulario'],
    homeTip:
      'Na hora de cada coisa da rotina, digam em espanhol o que estão fazendo: "¡Desayuno!", "¡Me ducho!".',
    classTip:
      'Relógio da rotina: a turma narra o dia de um personagem trocando yo por ella e percebendo o verbo mudar.',
  },
  {
    id: 'idi-f2-es-dialogos',
    skill: 'idiomas',
    title: 'Responder em espanhol em situações do dia a dia (escola, restaurante, viagem)',
    ages: [8, 10],
    bncc: 'EF06LI16',
    prereqs: ['idi-f2-es-vocabulario'],
    homeTip:
      'Brinquem de restaurante em espanhol: um é o garçom ("¿Qué quieres comer?") e o outro faz o pedido.',
    classTip: 'Dramatizar diálogos curtos em duplas (cumprimentar, pedir, agradecer) trocando os papéis.',
  },
  {
    id: 'idi-f2-es-ouvir-escrever',
    skill: 'idiomas',
    title: 'Escrever palavras que ouviu em espanhol',
    ages: [9, 10],
    bncc: 'EF06LI18',
    prereqs: ['idi-f2-es-vocabulario'],
    homeTip:
      'Ditado de 5 palavras em espanhol com ajuda de um tradutor que fala; reparem no ll, no ñ e no h que não soa.',
    classTip:
      'Comparar sons e letras do espanhol e do português (ll, ñ, j, z) com pares de palavras parecidas.',
  },
  {
    id: 'idi-f2-es-falsos-amigos',
    skill: 'idiomas',
    title: 'Reconhecer palavras do espanhol parecidas com o português, mas de outro sentido',
    ages: [9, 10],
    bncc: 'EF06LI08',
    prereqs: ['idi-f2-es-vocabulario'],
    homeTip:
      'Inventem frases engraçadas com falsos amigos ("comi um polvo" = comi pó!) e expliquem o sentido verdadeiro.',
    classTip:
      'Mural "parece, mas não é": cada falso amigo com o sentido em espanhol, o sentido em português e um desenho.',
  },
];

export const ERRORS_F2_LING: ErrorTag[] = [
  // ortografia
  {
    id: 'f2-ling-s-ss-c',
    label: 'Confundiu s, ss, ç e c',
    tip: 'Lembrar: entre vogais, um S só soa como Z; o som de S ali se escreve com SS ou Ç; C antes de E e I soa como S.',
  },
  {
    id: 'f2-ling-r-rr',
    label: 'Confundiu r e rr',
    tip: 'Ler em voz alta: som forte entre vogais é RR; som fraco é R; no começo da palavra, um R só já é forte.',
  },
  {
    id: 'f2-ling-g-j',
    label: 'Trocou g e j',
    tip: 'GE/GI e JE/JI soam igual: consultar o dicionário e lembrar a família da palavra (laranja → laranjeira).',
  },
  {
    id: 'f2-ling-x-ch',
    label: 'Trocou x e ch',
    tip: 'Depois de ditongo (caixa, peixe) e de EN- no começo (enxada) vem X; nos outros casos, consultar e memorizar.',
  },
  {
    id: 'f2-ling-s-z',
    label: 'Trocou s e z',
    tip: 'Pensar na palavra de origem: belo → beleza (Z); princesa, portuguesa (S); pesquisa → pesquisar (S).',
  },
  {
    id: 'f2-ling-m-n',
    label: 'Usou n antes de p ou b',
    tip: 'Antes de P e B, sempre M: campo, bombeiro, lâmpada.',
  },
  {
    id: 'f2-ling-sem-h',
    label: 'Esqueceu o h do começo da palavra',
    tip: 'O H inicial não tem som: fazer uma lista das palavras com H (hoje, hora, história) e reler.',
  },
  {
    id: 'f2-ling-escreveu-como-fala',
    label: 'Escreveu do jeito que se fala (u no lugar de o, i no lugar de e, letra a menos)',
    tip: 'Falamos "mininu", mas escrevemos MENINO: comparar a fala e a escrita, sílaba por sílaba.',
  },
  {
    id: 'f2-ling-am-ao',
    label: 'Confundiu -am (passado) e -ão (futuro)',
    tip: 'Ontem eles cantaRAM (força antes); amanhã eles cantaRÃO (força no fim). Ler exagerando a sílaba forte.',
  },
  // acentuação
  {
    id: 'f2-ling-acento-faltou',
    label: 'Esqueceu o acento',
    tip: 'Achar a sílaba forte e ver como a palavra termina; lembrar que toda proparoxítona tem acento.',
  },
  {
    id: 'f2-ling-acento-sobrou',
    label: 'Pôs acento onde não tem',
    tip: 'Nem toda sílaba forte tem acento: paroxítonas terminadas em a, e, o (casa, bola) não levam.',
  },
  {
    id: 'f2-ling-tonica-errada',
    label: 'Escolheu uma sílaba fraca como a mais forte',
    tip: 'Chamar a palavra como se chamasse alguém de longe: a sílaba que "estica" é a forte.',
  },
  // pontuação
  {
    id: 'f2-ling-pontuacao-intencao',
    label: 'Usou um ponto que não combina com a intenção (pergunta, espanto, afirmação)',
    tip: 'Ler a frase em voz alta com a entonação: pergunta pede ?, espanto ou ordem pede !, contar pede ponto final.',
  },
  {
    id: 'f2-ling-virgula',
    label: 'Esqueceu a vírgula ou pôs onde não deve',
    tip: 'Vírgula separa itens de uma lista e o nome de quem é chamado ("Ana, venha cá!"); não separa sujeito e verbo.',
  },
  {
    id: 'f2-ling-pontuacao-fala',
    label: 'Esqueceu os dois-pontos ou o travessão na fala',
    tip: 'Na fala de personagem: quem fala + verbo + dois-pontos, e a fala começa com travessão na linha de baixo.',
  },
  // gramática e vocabulário
  {
    id: 'f2-ling-classe-trocada',
    label: 'Confundiu substantivo, adjetivo e verbo',
    tip: 'Testes: cabe "o/a" antes? substantivo. Diz como algo é? adjetivo. Cabe "eu" ou "ele" antes? verbo.',
  },
  {
    id: 'f2-ling-sinonimo-antonimo',
    label: 'Confundiu sinônimo (mesmo sentido) com antônimo (contrário)',
    tip: 'Trocar a palavra na frase: se o sentido continua, é sinônimo; se vira ao contrário, é antônimo.',
  },
  // leitura
  {
    id: 'f2-ling-detalhe-por-ideia',
    label: 'Escolheu um detalhe em vez da ideia principal',
    tip: 'Perguntar: "esta frase conta o texto todo ou só um pedacinho?". A ideia principal resume tudo.',
  },
  {
    id: 'f2-ling-alem-do-texto',
    label: 'Escolheu algo que o texto não diz nem permite concluir',
    tip: 'Pedir a pista: "onde o texto mostra isso?". Se não há pista, não dá para concluir.',
  },
  {
    id: 'f2-ling-genero-texto',
    label: 'Confundiu o tipo de texto (bilhete, receita, notícia, fábula, convite, aviso)',
    tip: 'Olhar o formato e para quem foi escrito: recado com assinatura é bilhete; passos de preparo, receita; fato real, notícia.',
  },
  {
    id: 'f2-ling-conectivo',
    label: 'Usou uma palavra de ligação com o sentido errado',
    tip: 'Perguntar a relação entre as ideias: é causa (porque), oposição (mas), consequência (então) ou tempo (depois)?',
  },
  // idiomas
  {
    id: 'f2-ling-pessoa-verbo',
    label: 'Usou o verbo de outra pessoa (I/she; yo/ella)',
    tip: 'Em inglês, com he/she o verbo ganha -s (she wakes up); em espanhol, cada pessoa tem sua forma (yo como, ella come).',
  },
  {
    id: 'f2-ling-tema-vizinho',
    label: 'Escolheu uma palavra do mesmo tema, mas de outro sentido',
    tip: 'Rever as palavras do tema com figuras, duas de cada vez, dizendo em voz alta.',
  },
  {
    id: 'f2-ling-outro-idioma',
    label: 'Misturou inglês e espanhol',
    tip: 'Separar as palavras dos dois idiomas em listas de cores diferentes e praticar um idioma por vez.',
  },
  {
    id: 'f2-ling-falso-amigo',
    label: 'Confiou na palavra parecida com o português (falso amigo)',
    tip: 'Desconfiar das palavras "iguais": conferir o sentido pela frase ou no dicionário.',
  },
  {
    id: 'f2-ling-resposta-fora',
    label: 'Deu uma resposta que não combina com a pergunta',
    tip: 'Antes de responder, achar a palavra-chave da pergunta (what, where, how old; qué, dónde, cuántos).',
  },
  {
    id: 'f2-ling-traducao-literal',
    label: 'Traduziu ao pé da letra do português',
    tip: 'Algumas expressões mudam de idioma para idioma: em inglês a idade usa "be" (I am nine), não "have".',
  },
];
