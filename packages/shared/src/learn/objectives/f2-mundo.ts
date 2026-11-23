// Objetivos e erros típicos do grupo f2-mundo (3º ao 5º ano, 8 a 10 anos): ciências,
// geografia, história, pensamento computacional, atenção, emoções e artes.
import type { ErrorTag, Objective } from '../types';

export const OBJECTIVES_F2_MUNDO: Objective[] = [
  // ------------------------------------------------------------ ciências
  {
    id: 'cie-f2-planetas',
    skill: 'ciencias',
    title: 'Pôr os planetas em ordem a partir do Sol e comparar a Terra com eles',
    ages: [8, 10],
    bncc: 'EF03CI07',
    homeTip:
      'Façam um "sistema solar" na calçada: o Sol numa ponta e cada pessoa um planeta, dizendo o nome na ordem.',
    classTip:
      'Varal dos planetas com cartões e a frase-memória "Minha Vó Tem Muitas Joias, Só Usa No Natal".',
  },
  {
    id: 'cie-f2-movimentos-terra',
    skill: 'ciencias',
    title: 'Explicar o dia, a noite, o ano e as estações pelos movimentos da Terra',
    ages: [8, 10],
    bncc: 'EF05CI11',
    prereqs: ['cie-f2-planetas'],
    homeTip:
      'No quarto escuro, uma lanterna é o Sol e uma laranja espetada num lápis é a Terra: girem e vejam onde é dia.',
    classTip:
      'Modelo com lanterna e globo: girar (dia e noite) e dar a volta inclinada (estações); registrar a sombra de um poste em horários diferentes.',
  },
  {
    id: 'cie-f2-cadeia-alimentar',
    skill: 'ciencias',
    title: 'Montar cadeias alimentares do Cerrado, da planta ao predador',
    ages: [8, 10],
    bncc: 'EF04CI04',
    homeTip: 'No passeio ou no quintal, escolham um bicho e descubram juntos: o que ele come? quem come ele?',
    classTip:
      'Barbante ligando cartões de seres vivos (a seta aponta para quem come); lembrar que a energia começa no Sol.',
  },
  {
    id: 'cie-f2-equilibrio-teia',
    skill: 'ciencias',
    title: 'Prever o que muda na natureza quando um ser vivo some',
    ages: [8, 10],
    bncc: 'EF04CI05',
    prereqs: ['cie-f2-cadeia-alimentar'],
    homeTip:
      'Perguntem "e se..." sobre os bichos do bairro: e se sumissem os sapos, o que aconteceria com os mosquitos?',
    classTip:
      'Teia de barbante com a turma em roda: quando um "ser vivo" solta o fio, quem sente o puxão? Discutir quem aumenta e quem diminui.',
  },
  {
    id: 'cie-f2-ciclo-agua',
    skill: 'ciencias',
    title: 'Explicar o caminho da água: evaporação, condensação e chuva',
    ages: [8, 10],
    bncc: 'EF05CI02',
    homeTip: 'Ponham um copo de água gelada na mesa e observem as gotinhas por fora: de onde veio essa água?',
    classTip:
      'Ciclo da água num saco plástico com água colado na janela ensolarada; desenhar e nomear cada etapa.',
  },
  {
    id: 'cie-f2-vegetacao-agua',
    skill: 'ciencias',
    title: 'Explicar por que as plantas e as matas ajudam a ter água',
    ages: [8, 10],
    bncc: 'EF05CI03',
    prereqs: ['cie-f2-ciclo-agua'],
    homeTip: 'Reguem um vaso com terra pelada e outro com planta: em qual a água escorre e leva mais terra?',
    classTip:
      'Experimento das três garrafas (solo nu, folhas secas, plantas) e conversa sobre matas ciliares e "rios voadores".',
  },
  {
    id: 'cie-f2-orgaos',
    skill: 'ciencias',
    title: 'Dizer para que serve cada órgão e de que sistema ele faz parte',
    ages: [8, 10],
    bncc: 'EF05CI06',
    homeTip:
      'Na hora do lanche, sigam o caminho da comida: boca, esôfago, estômago, intestinos. Quem faz o quê?',
    classTip: 'Silhueta do corpo em papel pardo: a turma cola os órgãos e liga cada um ao seu sistema.',
  },
  {
    id: 'cie-f2-circulacao',
    skill: 'ciencias',
    title: 'Explicar como o sangue leva oxigênio e nutrientes pelo corpo',
    ages: [8, 10],
    bncc: 'EF05CI07',
    prereqs: ['cie-f2-orgaos'],
    homeTip: 'Contem os batimentos do pulso parado e depois de pular 1 minuto: por que o coração acelerou?',
    classTip:
      'Brincadeira de "entregadores": glóbulos vermelhos levam oxigênio dos pulmões e nutrientes do intestino até os músculos.',
  },
  {
    id: 'cie-f2-estados-materia',
    skill: 'ciencias',
    title: 'Reconhecer sólidos, líquidos e gases e as mudanças que dá para desfazer',
    ages: [8, 10],
    bncc: 'EF04CI03',
    homeTip:
      'Derretam chocolate e deixem esfriar; depois comparem com um ovo frito: qual volta a ser como era?',
    classTip:
      'Tabela "dá para desfazer? sim/não" com experiências simples (gelo, vela, papel queimado, pão torrado).',
  },
  {
    id: 'cie-f2-misturas',
    skill: 'ciencias',
    title: 'Reconhecer misturas e escolher um jeito de separar cada uma',
    ages: [8, 10],
    bncc: 'EF04CI01',
    homeTip: 'Na cozinha, misturem sal e água, óleo e água, arroz e feijão: o que dá para separar e como?',
    classTip:
      'Estações de separação: peneira, filtro de café, ímã, deixar evaporar; cada grupo escolhe o método e explica.',
  },
  {
    id: 'cie-f2-condutores',
    skill: 'ciencias',
    title: 'Saber quais materiais deixam a eletricidade passar e quando a lâmpada acende',
    ages: [8, 10],
    bncc: 'EF05CI01',
    homeTip:
      'Separem objetos da casa em "metal" e "não metal" e conversem: qual deixa a eletricidade passar? Tomada nunca!',
    classTip:
      'Circuito com pilha, fios e lâmpada de LED: testar clipe, borracha, moeda e madeira; desenhar o caminho fechado.',
  },
  {
    id: 'cie-f2-flutuar',
    skill: 'ciencias',
    title: 'Prever se um objeto flutua ou afunda e explicar por quê',
    ages: [8, 10],
    bncc: 'EF05CI01',
    homeTip:
      'Na bacia ou na pia, cada um diz o palpite antes de soltar o objeto: laranja com casca e sem casca, massinha em bola e em barquinho.',
    classTip:
      'Tabela de hipótese e resultado; discutir por que um navio de ferro flutua e uma moedinha afunda.',
  },
  {
    id: 'cie-f2-biomas',
    skill: 'ciencias',
    title: 'Reconhecer os biomas do Brasil pelo clima, pelas plantas e pelos bichos',
    ages: [8, 10],
    bncc: 'EF04GE11',
    homeTip: 'Descubram juntos em que bioma fica a cidade de vocês e um bicho e uma planta típicos dele.',
    classTip:
      'Mapa dos biomas na parede: cada grupo cola fichas de clima, plantas e bichos no bioma certo e apresenta.',
  },
  // ------------------------------------------------------------ geografia e história
  {
    id: 'soc-f2-regioes-estados',
    skill: 'sociedade',
    title: 'Localizar os estados do Brasil e as cinco regiões no mapa',
    ages: [8, 10],
    bncc: 'EF04GE05',
    homeTip: 'Com um mapa do Brasil, procurem o estado onde moram, os vizinhos e um estado de cada região.',
    classTip:
      'Quebra-cabeça do mapa do Brasil por regiões; cada grupo monta uma região e apresenta os estados.',
  },
  {
    id: 'soc-f2-capitais',
    skill: 'sociedade',
    title: 'Ligar cada estado do Brasil à sua capital',
    ages: [8, 10],
    bncc: 'EF04GE05',
    prereqs: ['soc-f2-regioes-estados'],
    homeTip: 'Brinquem de "capital relâmpago" no carro ou na mesa: um diz o estado, o outro a capital.',
    classTip: 'Jogo da memória estado–capital e mapa com as capitais marcadas, uma região por semana.',
  },
  {
    id: 'soc-f2-pontos-cardeais',
    skill: 'sociedade',
    title: 'Usar norte, sul, leste e oeste para se localizar num mapa',
    ages: [8, 10],
    bncc: 'EF04GE09',
    homeTip:
      'De manhã, apontem para onde o Sol nasce (leste); à direita fica o sul, à esquerda o norte e atrás o oeste.',
    classTip: 'Rosa dos ventos no chão do pátio e caça ao tesouro com comandos ("3 passos para o norte").',
  },
  {
    id: 'soc-f2-legenda-mapa',
    skill: 'sociedade',
    title: 'Ler legendas, coordenadas e a posição do Sol para achar lugares num mapa',
    ages: [8, 10],
    bncc: 'EF03GE07',
    prereqs: ['soc-f2-pontos-cardeais'],
    homeTip:
      'Desenhem juntos um mapa do quarto ou do quintal com legenda (símbolos) e escondam um "tesouro".',
    classTip: 'Mapa do tesouro da escola com malha (A1, B2...) e legenda; os grupos trocam mapas e procuram.',
  },
  {
    id: 'soc-f2-continentes',
    skill: 'sociedade',
    title: 'Nomear os continentes e os oceanos e dizer onde ficam alguns países',
    ages: [8, 10],
    bncc: 'EF04GE10',
    homeTip:
      'No globo ou no mapa-múndi, procurem o Brasil e um país de cada continente de onde vêm coisas da casa.',
    classTip:
      'Mapa-múndi com os continentes coloridos e etiquetas de países; "viagem" da turma de oceano em oceano.',
  },
  {
    id: 'soc-f2-culturas-mundo',
    skill: 'sociedade',
    title: 'Conhecer línguas, costumes e lugares famosos de outros países',
    ages: [8, 10],
    bncc: 'EF05HI01',
    prereqs: ['soc-f2-continentes'],
    homeTip: 'Escolham um país e descubram uma comida, uma palavra e um lugar famoso de lá.',
    classTip:
      'Feira das culturas: cada grupo apresenta um país (língua, comida, música, monumento) com respeito.',
  },
  {
    id: 'soc-f2-linha-tempo',
    skill: 'sociedade',
    title: 'Pôr invenções e fatos da história em ordem no tempo',
    ages: [8, 10],
    bncc: 'EF04HI02',
    homeTip:
      'Perguntem aos avós o que não existia quando eram crianças (celular, internet?) e montem uma linha do tempo.',
    classTip: 'Varal do tempo com cartões de invenções e datas; discutir o que veio antes e por quê.',
  },
  {
    id: 'soc-f2-povos-brasil',
    skill: 'sociedade',
    title: 'Reconhecer o que indígenas, africanos, europeus e imigrantes trouxeram para o Brasil',
    ages: [8, 10],
    bncc: 'EF04HI10',
    homeTip:
      'Procurem na cozinha e nas palavras de casa heranças indígenas e africanas (mandioca, cafuné, pipoca).',
    classTip:
      'Painel "de onde vem?" com comidas, palavras, músicas e festas; conversar sobre a escravidão e a resistência.',
  },
  {
    id: 'soc-f2-direitos-deveres',
    skill: 'sociedade',
    title: 'Diferenciar direitos e deveres das crianças e de todos',
    ages: [8, 10],
    bncc: 'EF05HI04',
    homeTip: 'Listem juntos um direito e um dever de cada pessoa da casa e conversem sobre eles.',
    classTip: 'Assembleia da turma: combinar regras de convivência e ligar cada regra a um direito.',
  },
  {
    id: 'soc-f2-bem-comum',
    skill: 'sociedade',
    title: 'Cuidar do que é de todos e saber quem cuida da cidade',
    ages: [8, 10],
    bncc: 'EF04GE03',
    homeTip:
      'No passeio pela praça, observem o que é de todos e combinem um cuidado (lixo no lixo, brinquedo inteiro).',
    classTip:
      'Mapa dos espaços públicos do bairro e carta à prefeitura ou à câmara de vereadores com uma melhoria.',
  },
  // ------------------------------------------------------------ lógica e pensamento computacional
  {
    id: 'log-f2-repeticao',
    skill: 'logica',
    title: 'Programar com giros e repetições usando poucos blocos',
    ages: [8, 10],
    bncc: 'EF04CO03',
    prereqs: ['log-sequencia-passos'],
    homeTip:
      'Robô humano com giros: "frente, frente, vira à direita"; depois tentem dizer o mesmo caminho com menos comandos.',
    classTip:
      'Programas em cartões no chão; comparar dois programas que chegam ao mesmo lugar e escolher o mais curto.',
  },
  {
    id: 'log-f2-depurar',
    skill: 'logica',
    title: 'Achar e corrigir o passo errado de um programa',
    ages: [8, 10],
    bncc: 'EF03CO02',
    prereqs: ['log-sequencia-passos'],
    homeTip: 'Escreva um caminho com um passo errado de propósito e peça para a criança achar o "bug".',
    classTip: 'Executar o programa passo a passo com o dedo na malha, marcando onde o robô sai do caminho.',
  },
  {
    id: 'log-f2-codificar',
    skill: 'logica',
    title: 'Codificar e decifrar mensagens trocando letras por símbolos ou números',
    ages: [8, 10],
    bncc: 'EF04CO05',
    homeTip: 'Troquem bilhetes secretos com a regra "cada letra vira a próxima do alfabeto".',
    classTip: 'Disco de César em papel; grupos codificam uma frase e outro grupo decifra com a chave.',
  },
  {
    id: 'log-f2-pistas',
    skill: 'logica',
    title: 'Juntar pistas (inclusive as com "não") para descobrir a resposta',
    ages: [8, 10],
    bncc: 'EF05CO03',
    homeTip: 'Brinquem de "quem é?" com pistas: "não é de casa, tem quatro patas, mora na fazenda".',
    classTip: 'Quadro de dupla entrada (casas × personagens) marcando ✔ e ✘ a cada pista.',
  },
  {
    id: 'log-f2-coordenadas',
    skill: 'logica',
    title: 'Pintar uma figura seguindo coordenadas (letra e número)',
    ages: [8, 10],
    bncc: 'EF04CO01',
    homeTip: 'Em papel quadriculado, um dita "B3, C3, D4" e o outro pinta; vejam que figura aparece.',
    classTip: 'Batalha naval em duplas e desenho em malha quadriculada ditado pela professora.',
  },
  {
    id: 'log-f2-xadrez-pecas',
    skill: 'logica',
    title: 'Mover cada peça do xadrez do jeito certo e nomear as casas',
    ages: [8, 10],
    bncc: 'EF05MA15',
    homeTip:
      'Com um tabuleiro de papel e tampinhas, mostrem como anda cada peça e falem o nome das casas (e4, d5).',
    classTip: 'Xadrez gigante no chão: cada aluno é uma peça e só pode andar do seu jeito.',
  },
  {
    id: 'log-f2-xadrez-mate',
    skill: 'logica',
    title: 'Achar o lance que dá xeque e o que dá xeque-mate',
    ages: [8, 10],
    bncc: 'EF03CO03',
    prereqs: ['log-f2-xadrez-pecas'],
    homeTip:
      'Montem uma posição com poucas peças e perguntem: o rei tem para onde fugir? alguém pode tapar ou comer?',
    classTip:
      'Problemas de mate em 1 no quadro: decompor em "dá xeque? o rei foge? dá para bloquear ou comer?".',
  },
  // ------------------------------------------------------------ atenção e emoções
  {
    id: 'ate-f2-foco',
    skill: 'atencao',
    title: 'Achar o que se pede ignorando as distrações',
    ages: [8, 10],
    bncc: 'EF03CO01',
    homeTip:
      'Brinquem de "encontre" em livros ilustrados: quantos pássaros há na página, sem contar as borboletas?',
    classTip:
      'Caça-figuras com distratores parecidos; combinar de dizer a regra em voz alta antes de procurar.',
  },
  {
    id: 'ate-f2-tempo',
    skill: 'planejamento',
    title: 'Organizar tarefas no tempo: ordem, horário e duração',
    ages: [8, 10],
    bncc: 'EF04MA22',
    homeTip: 'Montem juntos o plano da manhã de sábado com horários e vejam se deu tempo de tudo.',
    classTip: 'Agenda da turma no quadro com início, duração e fim de cada atividade, conferindo no relógio.',
  },
  {
    id: 'ate-f2-prioridades',
    skill: 'planejamento',
    title: 'Escolher o que fazer primeiro quando o tempo é curto',
    ages: [8, 10],
    bncc: 'EF03CO03',
    prereqs: ['ate-f2-tempo'],
    homeTip: 'Antes de brincar, perguntem: o que precisa estar pronto hoje? Façam isso primeiro.',
    classTip: 'Dividir um trabalho grande em partes, numerar a ordem e marcar o que tem prazo.',
  },
  {
    id: 'emo-f2-empatia',
    skill: 'socioemocional',
    title: 'Perceber como o outro se sente e por que agiu assim',
    ages: [8, 10],
    bncc: 'EF05HI04',
    homeTip:
      'Ao ler uma história ou ver um desenho, parem e perguntem: como esse personagem está se sentindo? Por quê?',
    classTip: 'Dramatizar um conflito trocando os papéis: cada um conta a história do jeito do outro.',
  },
  {
    id: 'emo-f2-resolver-conflitos',
    skill: 'socioemocional',
    title: 'Escolher um jeito justo e calmo de resolver um conflito',
    ages: [8, 10],
    bncc: 'EF15LP09',
    prereqs: ['emo-f2-empatia'],
    homeTip:
      'Na próxima briga entre irmãos, combinem: respirar, cada um fala sem interromper, pensar juntos numa solução.',
    classTip:
      'Roda de conversa com os passos "parar, falar do que sentiu, ouvir, combinar" em cartaz na sala.',
  },
  {
    id: 'emo-f2-internet-dados',
    skill: 'socioemocional',
    title: 'Saber o que não se compartilha na internet',
    ages: [8, 10],
    bncc: 'EF03CO09',
    homeTip: 'Combinem as regras da família: endereço, escola, senha e fotos só com permissão de um adulto.',
    classTip:
      'Separar cartões em "posso contar" e "é pessoal" e discutir o que um estranho poderia fazer com cada um.',
  },
  {
    id: 'emo-f2-internet-ajuda',
    skill: 'socioemocional',
    title: 'Reconhecer golpes e pedir ajuda a um adulto quando algo incomoda na internet',
    ages: [8, 10],
    bncc: 'EF05CO08',
    prereqs: ['emo-f2-internet-dados'],
    homeTip:
      'Mostrem uma mensagem de "você ganhou um prêmio" e conversem: por que é golpe? Para quem contar?',
    classTip:
      'Analisar mensagens e notícias de mentira e de verdade; listar os adultos de confiança de cada um.',
  },
  // ------------------------------------------------------------ artes e música
  {
    id: 'art-f2-figuras-ritmicas',
    skill: 'ritmo',
    title: 'Ler figuras de ritmo: semínima, colcheias, mínima e pausa',
    ages: [8, 10],
    bncc: 'EF15AR16',
    homeTip: 'Escrevam um ritmo com ♩ e ♫ num papel e batam juntos falando "tá" e "ti-ti".',
    classTip:
      'Cartões de figuras no quadro, a turma lê falando "tá, ti-ti, tá-á" e depois só batendo palmas.',
  },
  {
    id: 'art-f2-pulso',
    skill: 'ritmo',
    title: 'Tocar um ritmo escrito no tempo certo',
    ages: [8, 10],
    bncc: 'EF15AR14',
    prereqs: ['art-f2-figuras-ritmicas'],
    homeTip: 'Batam o pé no pulso de uma música e, por cima, batam palmas um ritmo escrito.',
    classTip: 'Metade da turma marca o pulso, a outra lê o ritmo; depois trocam.',
  },
  {
    id: 'art-f2-cores',
    skill: 'artes',
    title: 'Reconhecer cores primárias, secundárias, quentes e frias',
    ages: [8, 10],
    bncc: 'EF15AR02',
    homeTip: 'Misturem tinta (ou massinha) vermelha, amarela e azul e descubram quais cores aparecem.',
    classTip: 'Círculo cromático feito pela turma; separar recortes de revistas em cores quentes e frias.',
  },
  {
    id: 'art-f2-simetria-repeticao',
    skill: 'artes',
    title: 'Perceber simetria e repetição em figuras e obras',
    ages: [8, 10],
    bncc: 'EF15AR02',
    homeTip: 'Dobrem um papel com tinta fresca e abram: a "borboleta" que aparece é simétrica.',
    classTip: 'Caça à simetria na escola (janelas, folhas, logotipos) e criação de padrões com carimbos.',
  },
  {
    id: 'art-f2-artistas',
    skill: 'artes',
    title: 'Conhecer artistas brasileiros e suas obras',
    ages: [8, 10],
    bncc: 'EF15AR03',
    homeTip: 'Procurem juntos uma obra de Tarsila do Amaral ou de Portinari e conversem sobre o que veem.',
    classTip: 'Galeria na sala com reproduções; cada grupo apresenta um artista e faz uma releitura.',
  },
];

export const ERRORS_F2_MUNDO: ErrorTag[] = [
  {
    id: 'f2-mundo-estacao-distancia',
    label: 'Acha que o verão vem de a Terra estar mais perto do Sol',
    tip: 'Mostrar com lanterna e globo inclinado: é a inclinação que faz a luz chegar mais direta.',
  },
  {
    id: 'f2-mundo-mais-perto-mais-quente',
    label: 'Acha que o planeta mais perto do Sol é sempre o mais quente',
    tip: 'Contar o caso de Vênus: a atmosfera grossa prende o calor, como um carro fechado no sol.',
  },
  {
    id: 'f2-mundo-rotacao-translacao',
    label: 'Confundiu o giro da Terra (dia e noite) com a volta ao redor do Sol (ano)',
    tip: 'Girar no lugar = um dia; dar a volta na mesa da "lâmpada-Sol" = um ano.',
  },
  {
    id: 'f2-mundo-teia-sentido',
    label: 'Inverteu quem come quem na cadeia alimentar',
    tip: 'Ler a seta como "é comido por" e começar sempre pela planta.',
  },
  {
    id: 'f2-mundo-teia-efeito',
    label: 'Não percebeu o efeito em cadeia quando um ser vivo some',
    tip: 'Perguntar duas vezes: quem perde comida? quem deixa de ser comido?',
  },
  {
    id: 'f2-mundo-evaporacao-condensacao',
    label: 'Trocou evaporação e condensação',
    tip: 'Evaporar = líquido vira vapor (esquenta); condensar = vapor vira gotinha (esfria).',
  },
  {
    id: 'f2-mundo-orgao-sistema',
    label: 'Ligou o órgão ao sistema ou à função errada',
    tip: 'Seguir o caminho (da comida, do ar, do sangue) e ver por onde ele passa.',
  },
  {
    id: 'f2-mundo-dissolver-sumir',
    label: 'Acha que o que se dissolve desaparece',
    tip: 'Provar a água com açúcar: o açúcar continua lá, em pedacinhos que não se veem.',
  },
  {
    id: 'f2-mundo-separacao',
    label: 'Escolheu um jeito de separar que não funciona para essa mistura',
    tip: 'Perguntar: o que é diferente entre as partes (tamanho, ímã, se dissolve)? O método usa essa diferença.',
  },
  {
    id: 'f2-mundo-condutor-isolante',
    label: 'Confundiu material condutor com isolante',
    tip: 'Testar com pilha e lâmpada: metais conduzem; plástico, borracha, madeira e papel não.',
  },
  {
    id: 'f2-mundo-circuito-aberto',
    label: 'Não percebeu que a eletricidade precisa de um caminho fechado',
    tip: 'Passar o dedo pelo circuito, da pilha à lâmpada e de volta: onde o caminho se interrompe?',
  },
  {
    id: 'f2-mundo-peso-flutua',
    label: 'Acha que só o peso ou o tamanho decide se flutua',
    tip: 'Comparar uma tora de madeira grande (flutua) e uma moedinha (afunda): importa o material e o ar dentro.',
  },
  {
    id: 'f2-mundo-bioma-trocado',
    label: 'Trocou biomas parecidos',
    tip: 'Comparar lado a lado: quanta chuva, que plantas, que bichos; procurar a pista mais forte.',
  },
  {
    id: 'f2-mundo-estado-vizinho',
    label: 'Trocou o estado por um vizinho no mapa',
    tip: 'Achar primeiro a região e depois um estado conhecido perto para se orientar.',
  },
  {
    id: 'f2-mundo-capital-trocada',
    label: 'Trocou a capital por a de outro estado ou por outra cidade',
    tip: 'Estudar uma região por vez, com o mapa e a capital marcada com uma estrela.',
  },
  {
    id: 'f2-mundo-direcao-oposta',
    label: 'Apontou a direção oposta (norte × sul, leste × oeste)',
    tip: 'Fixar a rosa dos ventos com o norte para cima e conferir: o leste fica à direita.',
  },
  {
    id: 'f2-mundo-colateral',
    label: 'Usou só um ponto cardeal quando o lugar está na diagonal',
    tip: 'Na diagonal, junta dois: norte + leste = nordeste.',
  },
  {
    id: 'f2-mundo-continente-trocado',
    label: 'Pôs o país no continente errado',
    tip: 'Achar o país no mapa-múndi e passar o dedo até a borda do continente.',
  },
  {
    id: 'f2-mundo-povo-trocado',
    label: 'Trocou a herança de um povo pela de outro',
    tip: 'Contar a história de cada herança (de onde veio, quem trouxe).',
  },
  {
    id: 'f2-mundo-direito-dever',
    label: 'Confundiu direito com dever',
    tip: 'Direito é o que a pessoa deve receber; dever é o que ela precisa fazer pelos outros.',
  },
  {
    id: 'f2-mundo-bug-errado',
    label: 'Apontou um passo que estava certo (não seguiu o programa passo a passo)',
    tip: 'Executar com o dedo, um comando por vez, e parar onde o robô sai do caminho.',
  },
  {
    id: 'f2-mundo-cifra-sentido',
    label: 'Andou no alfabeto para o lado errado',
    tip: 'Escrever o alfabeto numa fita e conferir: codificar anda para a frente; decifrar volta.',
  },
  {
    id: 'f2-mundo-cifra-troca',
    label: 'Trocou símbolos ou letras de lugar',
    tip: 'Decifrar um símbolo de cada vez, da esquerda para a direita, escrevendo a letra embaixo.',
  },
  {
    id: 'f2-mundo-pista-esquecida',
    label: 'Usou só parte das pistas',
    tip: 'Marcar ✔ e ✘ numa tabela a cada pista e só responder quando todas foram usadas.',
  },
  {
    id: 'f2-mundo-xadrez-movimento',
    label: 'Moveu a peça como se fosse outra',
    tip: 'Revisar o movimento de cada peça no tabuleiro: torre em linha reta, bispo na diagonal, cavalo em L.',
  },
  {
    id: 'f2-mundo-xeque-sem-mate',
    label: 'Deu xeque, mas o rei ainda podia escapar',
    tip: 'Depois do xeque, conferir as três saídas do rei: fugir, tapar ou comer quem ataca.',
  },
  {
    id: 'f2-mundo-distraido',
    label: 'Contou ou tocou também as distrações',
    tip: 'Dizer a regra em voz alta ("só os peixes amarelos") e riscar o que já foi conferido.',
  },
  {
    id: 'f2-mundo-hora-centena',
    label: 'Somou minutos como se a hora tivesse 100 minutos',
    tip: 'Usar o relógio de ponteiros: 60 minutos fazem uma hora inteira.',
  },
  {
    id: 'f2-mundo-tempo-nao-cabe',
    label: 'Escolheu tarefas que não cabem no tempo',
    tip: 'Somar as durações antes de decidir e comparar com o tempo disponível.',
  },
  {
    id: 'f2-mundo-revidar',
    label: 'Escolheu revidar ou brigar',
    tip: 'Ensaiar o "parar e respirar" e depois falar do que sentiu, sem ofender.',
  },
  {
    id: 'f2-mundo-so-o-meu-lado',
    label: 'Pensou só no próprio lado da história',
    tip: 'Pedir para recontar a cena do jeito do outro personagem.',
  },
  {
    id: 'f2-mundo-dado-pessoal',
    label: 'Compartilharia um dado pessoal na internet',
    tip: 'Rever a lista do que é pessoal (endereço, escola, senha, fotos) e o combinado de pedir a um adulto.',
  },
  {
    id: 'f2-mundo-confiou-estranho',
    label: 'Confiou em alguém ou numa mensagem desconhecida',
    tip: 'Lembrar que na internet qualquer um pode fingir ser outra pessoa; na dúvida, contar a um adulto.',
  },
  {
    id: 'f2-mundo-figura-duracao',
    label: 'Trocou a duração das figuras de ritmo',
    tip: 'Falar as figuras com sílabas: ♩ = tá (1 tempo), ♫ = ti-ti (1 tempo), mínima = tá-á (2 tempos).',
  },
  {
    id: 'f2-mundo-cor-mistura',
    label: 'Errou a mistura das cores primárias',
    tip: 'Misturar de verdade com tinta ou massinha e registrar: amarelo + azul = verde.',
  },
  {
    id: 'f2-mundo-quente-fria',
    label: 'Confundiu cores quentes e frias',
    tip: 'Quentes lembram fogo e sol (vermelho, laranja, amarelo); frias lembram água e gelo (azul, verde, roxo).',
  },
  {
    id: 'f2-mundo-artista-trocado',
    label: 'Trocou a obra ou o estilo de um artista',
    tip: 'Ver duas obras lado a lado e procurar o que é marca de cada artista.',
  },
];
