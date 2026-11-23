// Objetivos e erros típicos do grupo f2-mat: matemática e educação financeira do 3º ao
// 5º ano (8 a 10 anos). Jogos em packages/games/src/learn/games/f2-mat.
import type { ErrorTag, Objective } from '../types';

export const OBJECTIVES_F2_MAT: Objective[] = [
  // ------------------------------------------------------------ números e operações
  {
    id: 'mat-f2-tabuada',
    skill: 'matematica',
    title: 'Saber de cabeça a tabuada de multiplicar (do 2 ao 10)',
    ages: [7, 10],
    bncc: 'EF03MA03',
    homeTip:
      'No carro ou na fila, brinquem de "pergunta relâmpago": um diz 6 × 7, o outro responde; depois troquem.',
    classTip:
      'Construir as tabuadas com material concreto (grupos iguais) e treinar 5 minutos por dia os fatos que a turma mais erra.',
  },
  {
    id: 'mat-f2-divisao-fatos',
    skill: 'matematica',
    title: 'Dividir usando a tabuada ao contrário (42 ÷ 6 = 7 porque 6 × 7 = 42)',
    ages: [8, 10],
    bncc: 'EF04MA04',
    prereqs: ['mat-f2-tabuada'],
    homeTip:
      'Repartam 24 feijões em 3, 4, 6 e 8 montinhos iguais e digam a conta de vezes que confere cada divisão.',
    classTip:
      'Família de fatos: para cada multiplicação, escrever as duas divisões que saem dela (6 × 7, 42 ÷ 6, 42 ÷ 7).',
  },
  {
    id: 'mat-f2-multiplicacao-retangular',
    skill: 'matematica',
    title: 'Contar os quadradinhos de um retângulo com uma conta de vezes',
    ages: [7, 10],
    bncc: 'EF04MA06',
    homeTip: 'Contem os azulejos de uma parede ou as casas de uma caixa de ovos usando fileiras × colunas.',
    classTip:
      'Montar retângulos com quadradinhos de papel e escrever a multiplicação de cada um (3 fileiras de 5 = 3 × 5).',
  },
  {
    id: 'mat-f2-multiplicacao-repartir',
    skill: 'matematica',
    title: 'Multiplicar repartindo em partes mais fáceis (6 × 7 = 6 × 5 + 6 × 2)',
    ages: [8, 10],
    bncc: 'EF04MA05',
    prereqs: ['mat-f2-multiplicacao-retangular'],
    homeTip: 'Peguem uma conta difícil, como 7 × 14, e calculem juntos fazendo 7 × 10 e 7 × 4 separados.',
    classTip:
      'Recortar retângulos de malha quadriculada em duas partes e escrever a conta de cada parte; depois juntar.',
  },
  {
    id: 'mat-f2-divisao-resto',
    skill: 'matematica',
    title: 'Repartir em partes iguais e dizer quanto sobra',
    ages: [8, 10],
    bncc: 'EF03MA08',
    prereqs: ['mat-f2-tabuada'],
    homeTip: 'Repartam 17 balas entre 3 pessoas, uma de cada vez: quantas cada um ganha e quantas sobram?',
    classTip:
      'Divisões com material concreto, registrando sempre "quantos em cada" e "quanto sobra"; a sobra é menor que o divisor.',
  },
  {
    id: 'mat-f2-divisao-problemas',
    skill: 'matematica',
    title: 'Resolver problemas de divisão pensando no que fazer com a sobra',
    ages: [8, 10],
    bncc: 'EF04MA07',
    prereqs: ['mat-f2-divisao-resto'],
    homeTip:
      'Na hora de organizar um passeio: somos 9 e cabem 4 em cada carro. Quantos carros? E se sobrar gente?',
    classTip:
      'Comparar problemas com a mesma conta (26 ÷ 4) e respostas diferentes: carros (7), caixas cheias (6), sobra (2).',
  },
  {
    id: 'mat-f2-decompor-somar',
    skill: 'matematica',
    title: 'Somar de cabeça separando dezenas e unidades',
    ages: [7, 10],
    bncc: 'EF03MA05',
    homeTip: 'Somem os preços de duas coisas do mercado de cabeça: primeiro as dezenas, depois as unidades.',
    classTip:
      'Material dourado ou fichas sobrepostas (30 + 4): juntar dezenas com dezenas e trocar 10 unidades por 1 dezena.',
  },
  {
    id: 'mat-f2-arredondar-compensar',
    skill: 'matematica',
    title: 'Somar e subtrair de cabeça arredondando e acertando depois (47 + 29 = 47 + 30 − 1)',
    ages: [8, 10],
    bncc: 'EF04MA05',
    prereqs: ['mat-f2-decompor-somar'],
    homeTip:
      'Com moedas: pagar R$ 0,99 é como pagar R$ 1,00 e receber 1 centavo de volta. Inventem outras contas assim.',
    classTip:
      'Reta numérica: saltar até a dezena redonda e voltar o que passou; discutir em voz alta por que se tira ou se põe de volta.',
  },
  {
    id: 'mat-f2-multiplicar-de-cabeca',
    skill: 'matematica',
    title: 'Multiplicar de cabeça com atalhos (vezes 5 = vezes 10 e a metade)',
    ages: [9, 10],
    bncc: 'EF05MA08',
    prereqs: ['mat-f2-tabuada'],
    homeTip: 'Desafiem um ao outro: 24 × 5, 13 × 4, 15 × 9. Expliquem o atalho que usaram.',
    classTip:
      'Painel de atalhos da turma (×4 = dobro do dobro, ×9 = ×10 − 1 vez, ×11 = ×10 + 1 vez), com exemplos dos alunos.',
  },
  {
    id: 'mat-f2-estimar',
    skill: 'matematica',
    title: 'Estimar o resultado de uma conta antes de calcular',
    ages: [8, 10],
    bncc: 'EF04MA03',
    homeTip: 'No mercado, arredondem os preços e adivinhem o total antes do caixa: quem chegou mais perto?',
    classTip:
      'Antes de cada conta, pedir uma estimativa ("dá mais ou menos de 100?") e conferir no fim se o resultado faz sentido.',
  },
  // ------------------------------------------------------------ problemas e álgebra
  {
    id: 'mat-f2-escolher-operacao',
    skill: 'matematica',
    title: 'Escolher a conta que resolve um problema',
    ages: [7, 10],
    bncc: 'EF03MA06',
    homeTip:
      'Inventem problemas do dia a dia (receitas, compras, jogos) e decidam juntos se é de mais, menos, vezes ou dividir.',
    classTip:
      'Ler o problema em voz alta, desenhar a situação e só então escolher a operação; comparar problemas parecidos.',
  },
  {
    id: 'mat-f2-problemas-duas-etapas',
    skill: 'matematica',
    title: 'Resolver problemas que precisam de duas contas',
    ages: [8, 10],
    bncc: 'EF05MA07',
    prereqs: ['mat-f2-escolher-operacao'],
    homeTip:
      'Planejem um lanche: quanto custa para a família toda e quanto sobra do dinheiro? Escrevam as duas contas.',
    classTip: 'Perguntar "o que preciso saber primeiro?" e registrar cada etapa numa linha separada.',
  },
  {
    id: 'mat-f2-conferir-resposta',
    skill: 'matematica',
    title: 'Conferir se a resposta de um problema faz sentido',
    ages: [8, 10],
    bncc: 'EF04MA03',
    prereqs: ['mat-f2-escolher-operacao'],
    homeTip:
      'Deem respostas erradas de propósito ("5 caixas de 10 dão 15?") e a criança explica por que não pode ser.',
    classTip:
      'Caça ao erro: resolver problemas com respostas absurdas e discutir como a estimativa denuncia o erro.',
  },
  {
    id: 'mat-f2-sequencia-regra',
    skill: 'matematica',
    title: 'Descobrir a regra de uma sequência e continuar',
    ages: [7, 10],
    bncc: 'EF03MA10',
    prereqs: ['mat-sequencia-20'],
    homeTip: 'Um inventa uma sequência secreta (5, 9, 13...) e o outro descobre a regra e o próximo número.',
    classTip:
      'Escrever as diferenças entre os números da sequência embaixo dela e conferir a regra em todos os pares.',
  },
  {
    id: 'mat-f2-numero-desconhecido',
    skill: 'matematica',
    title: 'Achar o número que falta para a conta ficar certa (? × 6 = 42)',
    ages: [8, 10],
    bncc: 'EF04MA15',
    prereqs: ['mat-f2-tabuada'],
    homeTip: 'Escondam um número da conta debaixo de uma moeda: quem descobre qual é?',
    classTip:
      'Balança de dois pratos: a conta é uma igualdade; usar a operação inversa para achar o número escondido.',
  },
  // ------------------------------------------------------------ frações e decimais
  {
    id: 'mat-f2-fracao-parte-todo',
    skill: 'matematica',
    title: 'Dizer que fração de um inteiro está pintada (3/4: 3 de 4 partes iguais)',
    ages: [8, 10],
    bncc: 'EF05MA03',
    homeTip: 'Na hora da pizza ou do bolo: em quantas partes iguais cortamos? Que fração cada um comeu?',
    classTip:
      'Dobrar e pintar tiras de papel em partes iguais, nomeando cada fração (um quarto, três quartos).',
  },
  {
    id: 'mat-f2-fracao-equivalente',
    skill: 'matematica',
    title: 'Reconhecer frações iguais escritas de jeitos diferentes (1/2 = 2/4)',
    ages: [9, 10],
    bncc: 'EF05MA04',
    prereqs: ['mat-f2-fracao-parte-todo'],
    homeTip:
      'Cortem uma fruta na metade e depois cada metade em dois: meia fruta é o mesmo que dois quartos?',
    classTip:
      'Mural de tiras de frações (inteiro, meios, quartos, oitavos) para comparar tamanhos lado a lado.',
  },
  {
    id: 'mat-f2-fracao-comparar',
    skill: 'matematica',
    title: 'Comparar frações e dizer qual é maior',
    ages: [9, 10],
    bncc: 'EF05MA05',
    prereqs: ['mat-f2-fracao-parte-todo'],
    homeTip: 'Pergunte: você prefere 1/3 ou 1/6 de um chocolate? Cortem dois chocolates iguais e confiram.',
    classTip: 'Comparar com tiras de papel do mesmo tamanho; destacar que mais partes = partes menores.',
  },
  {
    id: 'mat-f2-reta-fracoes',
    skill: 'matematica',
    title: 'Localizar frações na reta numérica',
    ages: [8, 10],
    bncc: 'EF04MA09',
    prereqs: ['mat-f2-fracao-parte-todo'],
    homeTip: 'Desenhem uma reta de 0 a 1 com um barbante dobrado em 2, 4 e 8 partes e marquem as frações.',
    classTip:
      'Reta no chão: dividir o espaço entre 0 e 1 em partes iguais e contar os espaços (não os tracinhos).',
  },
  {
    id: 'mat-f2-reta-decimais',
    skill: 'matematica',
    title: 'Ler e localizar números com vírgula (décimos) na reta',
    ages: [9, 10],
    bncc: 'EF05MA02',
    homeTip: 'Numa fita métrica, achem 1,5 m, 0,7 m e 2,3 m: o número depois da vírgula conta os décimos.',
    classTip: 'Reta de 0 a 1 dividida em 10, relacionando décimo com 0,1 e com 10 centavos de real.',
  },
  {
    id: 'mat-f2-fracao-decimal',
    skill: 'matematica',
    title: 'Relacionar frações e números com vírgula (1/2 = 0,5; 1/4 = 0,25)',
    ages: [9, 10],
    bncc: 'EF05MA05',
    prereqs: ['mat-f2-reta-fracoes', 'mat-f2-reta-decimais'],
    homeTip:
      'Com moedas: meio real é R$ 0,50 e um quarto de real é R$ 0,25. Que outras frações dá para fazer?',
    classTip:
      'Dominó de frações e decimais (1/2 ↔ 0,5) e reta com as duas escritas, uma em cima e outra embaixo.',
  },
  {
    id: 'mat-f2-dinheiro-decimal',
    skill: 'matematica',
    title: 'Contar dinheiro e somar preços com centavos',
    ages: [8, 10],
    bncc: 'EF04MA10',
    homeTip: 'Juntem as moedas do cofrinho e contem quanto tem, começando pelas de maior valor.',
    classTip:
      'Mercadinho da turma com dinheiro de brinquedo, encartes de preços e registro das somas com vírgula.',
  },
  {
    id: 'mat-f2-comparar-decimais',
    skill: 'matematica',
    title: 'Comparar números com vírgula (1,5 é maior que 1,25)',
    ages: [9, 10],
    bncc: 'EF05MA02',
    prereqs: ['mat-f2-reta-decimais'],
    homeTip: 'Comparem pesos de pacotes no mercado (1,5 kg ou 1,25 kg?) e confiram escrevendo 1,50 e 1,25.',
    classTip:
      'Completar com zeros para ter as mesmas casas depois da vírgula e comparar casa por casa, no quadro de ordens.',
  },
  // ------------------------------------------------------------ geometria
  {
    id: 'mat-f2-area-malha',
    skill: 'matematica',
    title: 'Medir a área de uma figura contando quadradinhos',
    ages: [8, 10],
    bncc: 'EF04MA21',
    prereqs: ['mat-f2-multiplicacao-retangular'],
    homeTip: 'Desenhem a planta do quarto em papel quadriculado: quantos quadradinhos ocupa a cama?',
    classTip: 'Cobrir figuras com quadradinhos de papel; repartir figuras em L em dois retângulos e somar.',
  },
  {
    id: 'mat-f2-perimetro',
    skill: 'matematica',
    title: 'Medir o perímetro (a volta toda) de uma figura',
    ages: [8, 10],
    bncc: 'EF04MA20',
    homeTip: 'Meçam com passos ou com barbante a volta da mesa ou do tapete.',
    classTip:
      'Passar barbante em volta de figuras na malha e esticar para medir; contrastar com a área (o que cabe dentro).',
  },
  {
    id: 'mat-f2-area-perimetro',
    skill: 'matematica',
    title: 'Diferenciar área e perímetro (mesma área pode ter voltas diferentes)',
    ages: [9, 10],
    bncc: 'EF05MA20',
    prereqs: ['mat-f2-area-malha', 'mat-f2-perimetro'],
    homeTip: 'Com 12 tampinhas, montem retângulos diferentes: a área é a mesma; e a volta?',
    classTip: 'Problemas de cerca (perímetro) e de piso (área) lado a lado, com a unidade certa: m e m².',
  },
  {
    id: 'mat-f2-coordenadas',
    skill: 'matematica',
    title: 'Achar e dizer a casa de um mapa pela letra e pelo número (C3)',
    ages: [8, 10],
    bncc: 'EF05MA14',
    homeTip: 'Joguem batalha naval no papel quadriculado, sempre dizendo primeiro a letra e depois o número.',
    classTip:
      'Mapa quadriculado da sala ou do pátio com letras e números; alunos se posicionam pelas coordenadas.',
  },
  {
    id: 'mat-f2-deslocamento-malha',
    skill: 'matematica',
    title: 'Descrever caminhos na malha (casas para a direita, esquerda, cima e baixo)',
    ages: [8, 10],
    bncc: 'EF04MA16',
    prereqs: ['mat-f2-coordenadas'],
    homeTip: 'Escondam um objeto e deem as instruções por casas do piso: 3 para a frente, 2 para a direita.',
    classTip:
      'Malha no chão do pátio: um aluno dá as instruções, outro anda e a turma confere a casa de chegada.',
  },
  {
    id: 'mat-f2-angulos',
    skill: 'matematica',
    title: 'Reconhecer ângulos retos, agudos e obtusos',
    ages: [8, 10],
    bncc: 'EF04MA18',
    homeTip: 'Usem o canto de uma folha como "medidor de ângulo reto" e cacem ângulos pela casa.',
    classTip:
      'Esquadro de papel dobrado: classificar ângulos de objetos e figuras em mais fechado, igual ou mais aberto que o reto.',
  },
  {
    id: 'mat-f2-giros',
    skill: 'matematica',
    title: 'Entender giros: um quarto de volta, meia volta e volta inteira',
    ages: [8, 10],
    bncc: 'EF05MA15',
    prereqs: ['mat-f2-angulos'],
    homeTip: 'Brinquem de "robô": de pé, deem um quarto de volta para a direita, meia volta, volta inteira.',
    classTip:
      'Relógio de ponteiro grande: relacionar 15 minutos com um quarto de volta (90°) e 30 minutos com meia volta.',
  },
  // ------------------------------------------------------------ grandezas e medidas
  {
    id: 'mat-f2-unidade-medida',
    skill: 'matematica',
    title: 'Escolher a unidade de medida certa (cm, m, km, g, kg, mL, L)',
    ages: [8, 10],
    bncc: 'EF03MA18',
    homeTip:
      'Leiam rótulos de embalagens e descubram: isso é medido em gramas, quilos, mililitros ou litros?',
    classTip:
      'Separar objetos e rótulos em comprimento, massa e capacidade; depois escolher a unidade de cada um.',
  },
  {
    id: 'mat-f2-ler-medidas',
    skill: 'matematica',
    title: 'Ler medidas na régua, na balança e na jarra',
    ages: [8, 10],
    bncc: 'EF04MA20',
    homeTip:
      'Meçam objetos com régua e pesem ingredientes na cozinha, lendo juntos o valor de cada tracinho.',
    classTip: 'Medir com régua começando fora do zero e ler escalas que vão de 50 em 50 ou de 2 em 2.',
  },
  {
    id: 'mat-f2-converter-medidas',
    skill: 'matematica',
    title: 'Trocar unidades: metro e centímetro, quilo e grama, litro e mililitro',
    ages: [9, 10],
    bncc: 'EF05MA19',
    prereqs: ['mat-f2-unidade-medida'],
    homeTip: 'Numa receita, transformem 1,5 kg em gramas e 2 L em mililitros, conferindo nas embalagens.',
    classTip:
      'Tabela de conversão na parede (1 m = 100 cm; 1 kg = 1.000 g; 1 L = 1.000 mL) e medições reais para conferir.',
  },
  {
    id: 'mat-f2-ler-horas',
    skill: 'matematica',
    title: 'Ler as horas no relógio de ponteiros',
    ages: [7, 10],
    bncc: 'EF03MA23',
    homeTip: 'Perguntem as horas várias vezes ao dia num relógio de ponteiros e contem os minutos de 5 em 5.',
    classTip: 'Relógio de papel com ponteiros móveis: marcar os horários da rotina da turma.',
  },
  {
    id: 'mat-f2-duracao',
    skill: 'matematica',
    title: 'Calcular quanto tempo dura uma atividade (horas e minutos)',
    ages: [8, 10],
    bncc: 'EF03MA22',
    prereqs: ['mat-f2-ler-horas'],
    homeTip: 'Anotem a hora de começo e de fim de um filme ou passeio e calculem juntos quanto durou.',
    classTip:
      'Linha do tempo de um dia: contar horas cheias e depois os minutos, lembrando que 1 hora tem 60 minutos.',
  },
  {
    id: 'mat-f2-calendario',
    skill: 'matematica',
    title: 'Usar o calendário: dias da semana, meses e quantos dias faltam',
    ages: [7, 10],
    bncc: 'EF02MA18',
    homeTip: 'Marquem no calendário um aniversário ou passeio e contem quantos dias e semanas faltam.',
    classTip:
      'Calendário da turma: contar dias a partir de amanhã e verificar que daqui a 7 dias é o mesmo dia da semana.',
  },
  // ------------------------------------------------------------ dados e chance
  {
    id: 'mat-f2-ler-graficos',
    skill: 'matematica',
    title: 'Ler gráficos de colunas e de figuras',
    ages: [7, 10],
    bncc: 'EF04MA27',
    homeTip: 'Façam uma pesquisa na família (fruta preferida) e montem um gráfico com desenhos.',
    classTip: 'Pesquisa da turma com gráfico de colunas no mural; perguntar o mais e o menos escolhido.',
  },
  {
    id: 'mat-f2-problemas-graficos',
    skill: 'matematica',
    title: 'Resolver problemas com dados de um gráfico (quantos a mais, total)',
    ages: [8, 10],
    bncc: 'EF03MA26',
    prereqs: ['mat-f2-ler-graficos'],
    homeTip:
      'No gráfico da pesquisa da família, perguntem quantos a mais escolheram uma opção e quantos responderam.',
    classTip: 'Comparar colunas com barbante ou régua: a diferença é quanto falta para empatar.',
  },
  {
    id: 'mat-f2-chance',
    skill: 'matematica',
    title: 'Dizer se algo é certo, provável, pouco provável ou impossível',
    ages: [8, 10],
    bncc: 'EF04MA26',
    homeTip: 'Ponham bolinhas ou papeizinhos coloridos num saco e adivinhem a chance antes de tirar.',
    classTip:
      'Sorteios com sacos de cores diferentes, registrando os resultados e comparando com o que a turma previu.',
  },
  {
    id: 'mat-f2-chance-comparar',
    skill: 'matematica',
    title: 'Comparar chances olhando a parte do todo, não só a quantidade',
    ages: [9, 10],
    bncc: 'EF05MA23',
    prereqs: ['mat-f2-chance'],
    homeTip:
      'Montem dois saquinhos (2 vermelhas e 1 azul; 3 vermelhas e 5 azuis) e testem várias vezes qual dá mais vermelha.',
    classTip:
      'Experimento com duas urnas e muitas retiradas; registrar em tabela e relacionar com "quantas de quantas".',
  },
  // ------------------------------------------------------------ educação financeira
  {
    id: 'fin-f2-troco',
    skill: 'matematica',
    title: 'Calcular o troco de uma compra',
    ages: [8, 10],
    bncc: 'EF04MA25',
    prereqs: ['mat-f2-dinheiro-decimal'],
    homeTip: 'Numa compra de verdade, peça para a criança calcular o troco antes do caixa e conferir.',
    classTip:
      'Troco "completando": do preço até o próximo real e depois até o valor pago, com dinheiro de brinquedo.',
  },
  {
    id: 'fin-f2-menos-moedas',
    skill: 'matematica',
    title: 'Pagar ou dar troco com o menor número de moedas e cédulas',
    ages: [8, 10],
    bncc: 'EF03MA24',
    homeTip: 'Separem R$ 1,85 de várias formas com moedas e descubram qual usa menos moedas.',
    classTip: 'Desafio do caixa: dar o troco começando pela moeda ou cédula de maior valor que cabe.',
  },
  {
    id: 'fin-f2-preco-unidade',
    skill: 'matematica',
    title: 'Comparar ofertas pelo preço de cada unidade',
    ages: [9, 10],
    bncc: 'EF05MA12',
    prereqs: ['mat-f2-divisao-fatos'],
    homeTip: 'No mercado, comparem o pacote com 3 unidades e o de 1 unidade: qual sai mais barato cada um?',
    classTip:
      'Encartes de mercado: calcular o preço por unidade das ofertas e discutir se "levar mais" sempre compensa.',
  },
  {
    id: 'fin-f2-precisar-querer',
    skill: 'sociedade',
    title: 'Separar o que a gente precisa do que a gente quer',
    ages: [7, 10],
    bncc: 'EF04MA25',
    homeTip: 'Antes de uma compra, conversem: isso é algo que precisamos ou que queremos? Pode esperar?',
    classTip:
      'Roda de conversa com figuras de produtos para separar em precisa e quer; discutir os casos em que depende.',
  },
  {
    id: 'fin-f2-poupar',
    skill: 'matematica',
    title: 'Planejar quanto tempo leva para juntar dinheiro para um objetivo',
    ages: [8, 10],
    bncc: 'EF05MA12',
    prereqs: ['mat-f2-divisao-resto'],
    homeTip:
      'Escolham um objetivo, desenhem uma tabela de semanas e pintem cada semana em que guardaram dinheiro.',
    classTip:
      'Plano de poupança da turma (um passeio, um livro): calcular quantas semanas, guardando um tanto por semana.',
  },
  {
    id: 'fin-f2-orcamento',
    skill: 'matematica',
    title: 'Conferir se o dinheiro dá para uma compra e quanto sobra ou falta',
    ages: [8, 10],
    bncc: 'EF04MA25',
    prereqs: ['mat-f2-dinheiro-decimal'],
    homeTip: 'Dê um valor para a criança montar o lanche da família no mercado sem passar do limite.',
    classTip: 'Lista de compras com limite de dinheiro: somar, comparar e decidir o que tirar se faltar.',
  },
];

export const ERRORS_F2_MAT: ErrorTag[] = [
  {
    id: 'f2-mat-somou-em-vez-de-multiplicar',
    label: 'Somou os números em vez de multiplicar',
    tip: 'Desenhar os grupos iguais: 3 × 4 são 3 grupos de 4, não 3 mais 4.',
  },
  {
    id: 'f2-mat-vizinho-tabuada',
    label: 'Deu o resultado vizinho na tabuada (uma vez a mais ou a menos)',
    tip: 'Partir de um fato conhecido e somar ou tirar um grupo, conferindo quantos grupos são.',
  },
  {
    id: 'f2-mat-trocou-operacao',
    label: 'Usou a operação errada (por exemplo, subtraiu em vez de somar)',
    tip: 'Desenhar a situação do problema antes de escolher a conta.',
  },
  {
    id: 'f2-mat-distributiva-incompleta',
    label: 'Multiplicou só uma das partes ao repartir a conta',
    tip: 'Pintar as duas partes do retângulo de cores diferentes e fazer uma conta de vezes para cada uma.',
  },
  {
    id: 'f2-mat-esqueceu-resto',
    label: 'Esqueceu o que sobrou na divisão',
    tip: 'Repartir com objetos até o fim e conferir: quantos em cada × partes + sobra = total.',
  },
  {
    id: 'f2-mat-resto-grande',
    label: 'Deixou sobrar mais do que dava para repartir',
    tip: 'Lembrar que a sobra é sempre menor que o número de partes: se dá para dar mais um a cada, ainda não acabou.',
  },
  {
    id: 'f2-mat-trocou-quociente-resto',
    label: 'Trocou "quantos em cada" com "quanto sobra"',
    tip: 'Registrar a divisão com as duas palavras escritas: "em cada" e "sobra".',
  },
  {
    id: 'f2-mat-resto-sentido',
    label: 'Não pensou no que fazer com a sobra (arredondou para o lado errado)',
    tip: 'Perguntar: quem sobrou precisa ir também (mais um) ou a sobra não completa outro (fica como está)?',
  },
  {
    id: 'f2-mat-esqueceu-reserva',
    label: 'Esqueceu de levar (ou de emprestar) uma dezena ou um real na conta',
    tip: 'Usar material dourado ou moedas para trocar 10 unidades por 1 dezena (100 centavos por 1 real).',
  },
  {
    id: 'f2-mat-compensou-ao-contrario',
    label: 'Arredondou mas acertou para o lado errado',
    tip: 'Na reta numérica, ver se o arredondamento passou do número (então tira) ou ficou antes (então põe).',
  },
  {
    id: 'f2-mat-esqueceu-compensar',
    label: 'Arredondou e esqueceu de acertar a diferença no fim',
    tip: 'Anotar ao lado da conta quanto foi arredondado, para lembrar de desfazer.',
  },
  {
    id: 'f2-mat-menor-do-maior',
    label: 'Na subtração, tirou o número menor do maior em cada casa',
    tip: 'Com material dourado, mostrar que quando falta unidade é preciso trocar uma dezena.',
  },
  {
    id: 'f2-mat-estimou-longe',
    label: 'Escolheu uma estimativa longe do resultado',
    tip: 'Arredondar cada número para a dezena ou centena mais perto antes de calcular de cabeça.',
  },
  {
    id: 'f2-mat-ordem-de-grandeza',
    label: 'Errou o tamanho do resultado (10 vezes maior ou menor)',
    tip: 'Perguntar antes: o resultado vai dar dezenas, centenas ou milhares?',
  },
  {
    id: 'f2-mat-uma-etapa',
    label: 'Resolveu só uma parte do problema de duas etapas',
    tip: 'Reler a pergunta no fim: o número que encontrei responde o que foi perguntado?',
  },
  {
    id: 'f2-mat-nao-conferiu',
    label: 'Não conferiu se a resposta faz sentido',
    tip: 'Estimar antes de calcular e comparar a resposta com a estimativa.',
  },
  {
    id: 'f2-mat-fracao-parte-que-falta',
    label: 'Contou as partes que não estão pintadas',
    tip: 'Apontar as partes pintadas e dizer em voz alta: "pintei 3 de 4".',
  },
  {
    id: 'f2-mat-fracao-parte-pela-parte',
    label: 'Comparou parte com parte, e não parte com o inteiro',
    tip: 'Lembrar que o número de baixo é o total de partes iguais do inteiro.',
  },
  {
    id: 'f2-mat-fracao-invertida',
    label: 'Trocou o número de cima e o de baixo da fração',
    tip: 'Ler a fração como "3 de 4": embaixo o total de partes, em cima as escolhidas.',
  },
  {
    id: 'f2-mat-fracao-so-numerador',
    label: 'Olhou só o número de cima da fração',
    tip: 'Comparar frações com tiras de papel do mesmo tamanho, olhando em quantas partes cada uma foi cortada.',
  },
  {
    id: 'f2-mat-fracao-somou',
    label: 'Somou o mesmo número em cima e embaixo para achar uma fração igual',
    tip: 'Frações iguais vêm de cortar cada pedaço em partes: multiplica-se em cima e embaixo pelo mesmo número.',
  },
  {
    id: 'f2-mat-denominador-maior',
    label: 'Achou que 1/8 é maior que 1/4 porque 8 é maior que 4',
    tip: 'Repartir a mesma pizza entre mais pessoas: quanto mais partes, menor o pedaço.',
  },
  {
    id: 'f2-mat-fracao-numeros-maiores',
    label: 'Achou que a fração com números maiores é sempre maior',
    tip: 'Desenhar as duas frações no mesmo inteiro e comparar a parte pintada.',
  },
  {
    id: 'f2-mat-contou-tracinhos',
    label: 'Contou os tracinhos em vez dos espaços',
    tip: 'Na régua ou na reta, contar os pulos (espaços) entre os tracinhos, não os tracinhos.',
  },
  {
    id: 'f2-mat-reta-todo-errado',
    label: 'Tomou a reta toda como o inteiro, e não cada espaço de 0 a 1',
    tip: 'Marcar o 0 e o 1 e mostrar que o inteiro é só o pedaço entre eles.',
  },
  {
    id: 'f2-mat-esqueceu-inteiro',
    label: 'Esqueceu a parte inteira do número (antes da vírgula)',
    tip: 'Ler o número com as duas partes: "um inteiro e sete décimos" (1,7).',
  },
  {
    id: 'f2-mat-virgula',
    label: 'Errou o lugar da vírgula (0,7 e 0,07 não são iguais)',
    tip: 'Usar o quadro de ordens (unidade, décimo, centésimo) e o dinheiro: R$ 0,70 e R$ 0,07.',
  },
  {
    id: 'f2-mat-fracao-decimal',
    label: 'Leu a fração como número com vírgula (1/4 = 0,14)',
    tip: 'Lembrar que 1/4 é dividir 1 em 4 partes: 1 real ÷ 4 = R$ 0,25.',
  },
  {
    id: 'f2-mat-decimal-comprido',
    label: 'Achou maior o número com mais algarismos depois da vírgula (1,25 > 1,5)',
    tip: 'Completar com zero para comparar (1,50 e 1,25) ou pensar em dinheiro: R$ 1,50 é mais que R$ 1,25.',
  },
  {
    id: 'f2-mat-contou-moedas',
    label: 'Contou quantas moedas há, e não quanto elas valem',
    tip: 'Ler o valor de cada moeda e somar, começando pela de maior valor.',
  },
  {
    id: 'f2-mat-troco-somou',
    label: 'Somou o preço ao valor pago em vez de tirar',
    tip: 'Conferir o troco somando: preço + troco tem de dar o que foi pago.',
  },
  {
    id: 'f2-mat-preco-total',
    label: 'Olhou o preço do pacote, e não quanto custa cada um',
    tip: 'Dividir o preço pela quantidade antes de comparar ofertas.',
  },
  {
    id: 'f2-mat-mais-moedas',
    label: 'Deu o valor certo, mas com mais moedas do que precisava',
    tip: 'Começar pela moeda de maior valor que cabe e só depois completar com as menores.',
  },
  {
    id: 'f2-mat-valor-errado',
    label: 'Juntou dinheiro que não dá o valor certo',
    tip: 'Somar as moedas e cédulas escolhidas antes de entregar e conferir com o valor pedido.',
  },
  {
    id: 'f2-mat-perimetro-area',
    label: 'Confundiu perímetro (a volta) com área (o que cabe dentro)',
    tip: 'Perímetro: passar o dedo na borda (cerca). Área: cobrir o chão (piso, grama).',
  },
  {
    id: 'f2-mat-meio-perimetro',
    label: 'Contou só dois lados da volta',
    tip: 'Andar a volta toda com o dedo até voltar ao ponto de partida.',
  },
  {
    id: 'f2-mat-area-caixa',
    label: 'Contou o retângulo todo, inclusive as casas vazias',
    tip: 'Contar só os quadradinhos pintados, riscando cada um.',
  },
  {
    id: 'f2-mat-perimetro-casas',
    label: 'Contou as casinhas da borda em vez dos ladinhos da volta',
    tip: 'Nos cantos, cada casinha tem dois ladinhos na volta: contar os lados, não as casas.',
  },
  {
    id: 'f2-mat-coluna-linha',
    label: 'Trocou a coluna (letra) com a linha (número)',
    tip: 'Combinar a ordem: primeiro a letra (coluna, em pé), depois o número (linha, deitada).',
  },
  {
    id: 'f2-mat-tipo-angulo',
    label: 'Confundiu os tipos de ângulo (agudo, reto, obtuso)',
    tip: 'Comparar com o canto de uma folha: mais fechado é agudo, igual é reto, mais aberto é obtuso.',
  },
  {
    id: 'f2-mat-giro',
    label: 'Errou o tamanho do giro (um quarto, meia volta, volta inteira)',
    tip: 'Girar o próprio corpo: um quarto de volta é virar para o lado; meia volta é ficar de costas.',
  },
  {
    id: 'f2-mat-unidade-tamanho',
    label: 'Escolheu uma unidade grande ou pequena demais',
    tip: 'Comparar com referências: 1 cm é a largura de uma unha; 1 m é um passo grande; 1 km é uma caminhada.',
  },
  {
    id: 'f2-mat-unidade-errada',
    label: 'Confundiu o que se mede: comprimento, massa ou capacidade',
    tip: 'Perguntar primeiro: quero saber o tamanho, o peso ou quanto cabe?',
  },
  {
    id: 'f2-mat-regua-sem-zero',
    label: 'Leu o fim da régua sem ver que o objeto não começava no zero',
    tip: 'Medir objetos começando no 0 e depois em outro número, contando os centímetros entre o começo e o fim.',
  },
  {
    id: 'f2-mat-escala',
    label: 'Não viu quanto vale cada tracinho da escala',
    tip: 'Antes de ler, descobrir o valor de um tracinho: entre dois números, quantos espaços há?',
  },
  {
    id: 'f2-mat-conversao',
    label: 'Errou a troca de unidade (usou 10 em vez de 100 ou de 1.000)',
    tip: 'Tabela na parede: 1 m = 100 cm; 1 kg = 1.000 g; 1 L = 1.000 mL; 1 km = 1.000 m.',
  },
  {
    id: 'f2-mat-ponteiros-trocados',
    label: 'Trocou o ponteiro das horas com o dos minutos',
    tip: 'Ponteiro pequeno = hora; ponteiro grande = minutos. Mexer num relógio de papel.',
  },
  {
    id: 'f2-mat-minutos-numero',
    label: 'Leu o número do mostrador como minutos (no 5 leu 5 minutos)',
    tip: 'Contar os minutos de 5 em 5 a partir do 12 com o ponteiro grande.',
  },
  {
    id: 'f2-mat-ponteiro-hora',
    label: 'Leu a hora seguinte antes de ela chegar',
    tip: 'Ver que o ponteiro pequeno ainda não chegou no número: a hora é a anterior.',
  },
  {
    id: 'f2-mat-passou-da-hora',
    label: 'Não mudou a hora quando os minutos passaram de 60',
    tip: 'Na reta do tempo, mostrar que depois de 60 minutos começa outra hora.',
  },
  {
    id: 'f2-mat-hora-centena',
    label: 'Fez a conta como se uma hora tivesse 100 minutos',
    tip: 'Contar por horas cheias e depois os minutos, lembrando que 1 hora = 60 minutos.',
  },
  {
    id: 'f2-mat-contou-o-dia',
    label: 'Contou o dia (ou mês) de hoje como o primeiro',
    tip: 'Começar a contar a partir de amanhã (ou do mês seguinte), apontando no calendário.',
  },
  {
    id: 'f2-mat-leu-coluna-errada',
    label: 'Leu a coluna errada do gráfico ou trocou maior e menor',
    tip: 'Apontar o rótulo embaixo da coluna e subir com o dedo até o topo antes de ler.',
  },
  {
    id: 'f2-mat-diferenca-total',
    label: 'Somou as colunas em vez de achar a diferença',
    tip: 'Perguntar: "quantos a mais" é quanto falta para a menor ficar igual à maior.',
  },
  {
    id: 'f2-mat-chance',
    label: 'Confundiu os graus de chance (certo, provável, pouco provável, impossível)',
    tip: 'Contar quantas bolinhas de cada cor há: todas, a maioria, poucas ou nenhuma.',
  },
  {
    id: 'f2-mat-impossivel-pouco',
    label: 'Confundiu impossível com pouco provável',
    tip: 'Impossível é quando não há nenhuma; se há pelo menos uma, pode sair (mesmo que seja difícil).',
  },
  {
    id: 'f2-mat-chance-quantidade',
    label: 'Olhou só a quantidade de bolinhas da cor, não a parte do total',
    tip: 'Comparar "quantas de quantas" em cada caixa e testar com sorteios de verdade.',
  },
];
