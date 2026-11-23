// Detetive de Textos: lê um texto curto (até 3 frases, original) e responde para que ele
// serve, qual é a ideia principal ou o que dá para concluir. O texto vai no enunciado
// (é o espaço de texto mais largo da tela) e a pergunta no visual.
import { choices, pick } from '../../gen';
import type { LearnGameDef, Option } from '../../types';

type Genre = 'bilhete' | 'receita' | 'noticia' | 'fabula' | 'convite' | 'aviso';

const GENRES: Record<Genre, Option> = {
  bilhete: { emoji: '📝', text: 'Bilhete: deixar um recado' },
  receita: { emoji: '🍳', text: 'Receita: ensinar a preparar' },
  noticia: { emoji: '📰', text: 'Notícia: contar um fato real' },
  fabula: { emoji: '🦊', text: 'Fábula: história com uma lição' },
  convite: { emoji: '💌', text: 'Convite: chamar para um evento' },
  aviso: { emoji: '📢', text: 'Aviso: informar uma regra' },
};
const CLUE: Record<Genre, string> = {
  bilhete: 'é um recado curto para alguém, com assinatura no fim',
  receita: 'ensina, passo a passo, a preparar alguma coisa',
  noticia: 'conta um fato que aconteceu de verdade, dizendo quando e onde',
  fabula: 'conta uma história com bichos que termina com uma lição',
  convite: 'chama alguém para um evento e diz o dia, a hora e o lugar',
  aviso: 'informa uma regra ou um recado para todo mundo que passa',
};

/**
 * `ideia`: [certa, detalhe, fora do texto]; `conclui`: [certa, errada, errada]
 * (as erradas de `conclui` não têm pista no texto ou o contradizem).
 */
type Text = { g: Genre; t: string; ideia: [string, string, string]; conclui: [string, string, string] };

export const TEXTS: Text[] = [
  {
    g: 'bilhete',
    t: 'Mãe, fui à casa da vovó com o papai. Voltamos às seis. Guardei o bolo na geladeira. Beijos, Lia.',
    ideia: [
      'Lia avisa onde está e quando volta.',
      'Tem bolo na geladeira.',
      'Lia vai dormir na casa da vovó.',
    ],
    conclui: ['A mãe não estava em casa quando Lia saiu.', 'Lia saiu sozinha.', 'A vovó fez o bolo.'],
  },
  {
    g: 'receita',
    t: 'Amasse duas bananas e misture com aveia. Faça bolinhas. Peça a um adulto para assar por vinte minutos.',
    ideia: [
      'Como fazer biscoitos de banana e aveia.',
      'Assar leva vinte minutos.',
      'Banana faz bem à saúde.',
    ],
    conclui: [
      'Para fazer, é preciso usar o forno.',
      'A receita leva leite.',
      'A criança deve assar sozinha.',
    ],
  },
  {
    g: 'noticia',
    t: 'Ontem, alunos da Escola Ipê plantaram trinta mudas de árvores na praça. Eles vão regar as mudas toda semana.',
    ideia: ['Alunos plantaram árvores na praça.', 'Eram trinta mudas.', 'A praça é a maior da cidade.'],
    conclui: ['As mudas vão receber cuidado.', 'As árvores já dão frutos.', 'Os alunos plantaram à noite.'],
  },
  {
    g: 'fabula',
    t: 'O tatu não quis dividir a sombra com a cotia. Veio a chuva, e a cotia abriu sua toca seca para o tatu.',
    ideia: ['A cotia ajudou quem não a tinha ajudado.', 'Choveu.', 'O tatu mora no cerrado.'],
    conclui: ['A cotia foi generosa.', 'O tatu dividiu a sombra.', 'A cotia ficou com raiva do tatu.'],
  },
  {
    g: 'convite',
    t: 'Venha à festa do Caio! Sábado, às três da tarde, no salão do prédio. Traga sua fantasia de bicho.',
    ideia: ['Caio convida para a festa dele.', 'A festa é no salão.', 'Caio faz dez anos.'],
    conclui: ['Os convidados vão se fantasiar.', 'A festa é de manhã.', 'Caio ganhou um cachorro.'],
  },
  {
    g: 'aviso',
    t: 'Atenção: a piscina do clube fica fechada na segunda-feira para limpeza. Reabre na terça, às oito horas.',
    ideia: ['A piscina fecha na segunda para limpeza.', 'Ela reabre às oito.', 'A água da piscina é fria.'],
    conclui: [
      'Na segunda não dá para nadar no clube.',
      'A piscina fechou para sempre.',
      'Na terça a piscina fica fechada.',
    ],
  },
  {
    g: 'bilhete',
    t: 'Professora Rita, o Téo faltou ontem porque estava com febre. Ele já está melhor. Obrigada, Carla.',
    ideia: ['Carla explica por que Téo faltou.', 'Téo já está melhor.', 'Téo gosta da escola.'],
    conclui: ['Téo ficou doente.', 'Téo faltou porque viajou.', 'Rita é a mãe do Téo.'],
  },
  {
    g: 'receita',
    t: 'Corte morangos e bananas em pedaços. Coloque tudo num pote e regue com suco de laranja. A salada está pronta!',
    ideia: ['Como fazer uma salada de frutas.', 'Ela leva suco de laranja.', 'Morango é a fruta mais doce.'],
    conclui: ['A receita não vai ao fogo.', 'A salada leva açúcar.', 'É uma salada de alface.'],
  },
  {
    g: 'noticia',
    t: 'Nesta manhã, uma onça-pintada foi vista perto do rio, no Pantanal. Os guardas pedem que ninguém se aproxime.',
    ideia: ['Uma onça apareceu perto do rio.', 'Foi de manhã.', 'Onças sabem nadar bem.'],
    conclui: [
      'Chegar perto da onça pode ser perigoso.',
      'A onça foi levada ao zoológico.',
      'A onça apareceu numa cidade grande.',
    ],
  },
  {
    g: 'fabula',
    t: 'A coruja achava que sabia tudo. Perdeu-se na mata, e um sapinho mostrou o caminho. Desde então, ela escuta os outros.',
    ideia: ['A coruja aprendeu a ouvir os outros.', 'O sapinho mostrou o caminho.', 'Corujas caçam à noite.'],
    conclui: [
      'A coruja mudou depois do que aconteceu.',
      'O sapinho se perdeu na mata.',
      'A coruja não gosta do sapo.',
    ],
  },
  {
    g: 'convite',
    t: 'Convidamos as famílias para a Feira de Ciências do 4º ano, na sexta, às dez horas, no pátio da escola.',
    ideia: [
      'A escola convida as famílias para a feira.',
      'A feira é no pátio.',
      'O 4º ano tem trinta alunos.',
    ],
    conclui: [
      'Os alunos vão mostrar trabalhos de ciências.',
      'A feira é à noite.',
      'A feira vende frutas e verduras.',
    ],
  },
  {
    g: 'aviso',
    t: 'Biblioteca: devolva os livros em até sete dias. Cuide bem deles: nada de dobrar as páginas!',
    ideia: [
      'Regras para usar os livros da biblioteca.',
      'O prazo é de sete dias.',
      'A biblioteca tem mil livros.',
    ],
    conclui: [
      'Os livros são emprestados e voltam para lá.',
      'Os livros podem ficar para sempre com você.',
      'Pode dobrar as páginas.',
    ],
  },
  {
    g: 'noticia',
    t: 'Choveu forte em Belém ontem à tarde. Algumas ruas ficaram alagadas, mas ninguém se feriu. Hoje o sol voltou.',
    ideia: ['Uma chuva forte alagou ruas de Belém.', 'Hoje fez sol.', 'Belém é uma cidade antiga.'],
    conclui: ['A chuva causou problemas na cidade.', 'Muitas pessoas se feriram.', 'Choveu a semana toda.'],
  },
  {
    g: 'bilhete',
    t: 'Bia, peguei sua régua emprestada para a aula de desenho. Devolvo amanhã, prometo! Seu amigo, Davi.',
    ideia: ['Davi avisa que pegou a régua da Bia.', 'A aula é de desenho.', 'Davi e Bia são vizinhos.'],
    conclui: [
      'Bia vai receber a régua de volta.',
      'Davi comprou uma régua nova.',
      'Bia deu a régua de presente.',
    ],
  },
  {
    g: 'receita',
    t: 'Misture um copo de farinha, meio copo de sal e água aos poucos. Amasse bem: está pronta a massinha de modelar!',
    ideia: ['Como fazer massinha de modelar.', 'Leva meio copo de sal.', 'Massinha vem de fábrica.'],
    conclui: ['A massinha é para brincar de modelar.', 'A massinha vai ao forno.', 'A massinha leva açúcar.'],
  },
  {
    g: 'fabula',
    t: 'O macaco zombou da tartaruga por ser lenta. Na travessia do rio, porém, foi ela que levou o macaco nas costas.',
    ideia: [
      'O macaco precisou da tartaruga de quem zombou.',
      'Eles atravessaram um rio.',
      'Tartarugas vivem muitos anos.',
    ],
    conclui: [
      'Não é bom zombar dos outros.',
      'O macaco carregou a tartaruga.',
      'A tartaruga foi embora brava.',
    ],
  },
  {
    g: 'aviso',
    t: 'Silêncio, por favor: bebês dormindo! As visitas ao berçário são das duas às quatro da tarde.',
    ideia: [
      'Pede silêncio e informa a hora das visitas.',
      'As visitas vão até as quatro.',
      'Os bebês nasceram ontem.',
    ],
    conclui: [
      'O aviso fica perto de onde os bebês dormem.',
      'Pode visitar a qualquer hora.',
      'Os bebês estão brincando.',
    ],
  },
  {
    g: 'convite',
    t: 'Vovó Zica faz 80 anos! Venha almoçar com a gente no domingo, ao meio-dia. Vai ter bolo de fubá.',
    ideia: ['Convite para o aniversário da vovó Zica.', 'Vai ter bolo de fubá.', 'A vovó mora num sítio.'],
    conclui: ['A festa vai ter comida.', 'A festa é à noite.', 'A vovó Zica faz 8 anos.'],
  },
  {
    g: 'noticia',
    t: 'O time de vôlei da Escola Sol Nascente ganhou o campeonato da cidade no sábado. A final terminou 3 a 1.',
    ideia: ['O time da escola foi campeão da cidade.', 'O placar foi 3 a 1.', 'O vôlei é um esporte antigo.'],
    conclui: [
      'O time jogou outras partidas antes da final.',
      'O time perdeu a final.',
      'Era um jogo de futebol.',
    ],
  },
  {
    g: 'bilhete',
    t: 'Pai, o Rex já comeu e passeou. Não dê mais ração hoje, senão ele passa mal! Beijo, Nina.',
    ideia: ['Nina avisa que o Rex já comeu.', 'Rex já passeou.', 'Rex é um cachorro grande.'],
    conclui: ['Rex é o bicho de estimação da família.', 'Rex está com fome.', 'Nina vai dar mais ração.'],
  },
];

const ASK = {
  serve: '🔎 Que texto é este?',
  ideia: '🔎 Do que trata o texto?',
  conclui: '🔎 O que dá para concluir?',
};

export const detetiveDeTextos: LearnGameDef = {
  id: 'detetive-de-textos',
  name: 'Detetive de Textos',
  howTo: 'Leia o texto com calma e responda como um detetive: procure a pista.',
  levels: 4,
  rounds: 8,
  scene: 'sala',
  generate(level, rng) {
    const q =
      level === 4
        ? pick(rng, ['serve', 'ideia', 'conclui'] as const)
        : (['serve', 'ideia', 'conclui'] as const)[level - 1];
    const i = Math.floor(rng() * TEXTS.length);
    const tx = TEXTS[i];
    const base = { key: `det:${q}:${i}`, prompt: tx.t, visual: { kind: 'big' as const, text: ASK[q] } };
    if (q === 'serve') {
      const wrong = (Object.keys(GENRES) as Genre[])
        .filter((g) => g !== tx.g)
        .map((g) => ({ ...GENRES[g], error: 'f2-ling-genero-texto' }));
      const { options, answer } = choices(rng, GENRES[tx.g], wrong, 3);
      return {
        ...base,
        mold: 'choice',
        objective: 'lin-f2-funcao-texto',
        say: `${tx.t} Que texto é este?`,
        hint: 'Para quem foi escrito? Conta um fato, ensina, convida, avisa ou dá um recado?',
        explain: `É ${GENRES[tx.g].text!.split(':')[0].toLowerCase()}: ${CLUE[tx.g]}.`,
        options,
        answer,
      };
    }
    if (q === 'ideia') {
      const [right, detail, outside] = tx.ideia;
      const { options, answer } = choices(
        rng,
        { text: right },
        [
          { text: detail, error: 'f2-ling-detalhe-por-ideia' },
          { text: outside, error: 'f2-ling-alem-do-texto' },
        ],
        3,
      );
      return {
        ...base,
        mold: 'choice',
        objective: 'lin-f2-ideia-principal',
        say: `${tx.t} Do que trata o texto?`,
        hint: 'Escolha a frase que resume o texto todo, não só um pedacinho.',
        explain: `A ideia principal: ${right} "${detail}" é só um detalhe.`,
        options,
        answer,
      };
    }
    const [right, w1, w2] = tx.conclui;
    const { options, answer } = choices(
      rng,
      { text: right },
      [
        { text: w1, error: 'f2-ling-alem-do-texto' },
        { text: w2, error: 'f2-ling-alem-do-texto' },
      ],
      3,
    );
    return {
      ...base,
      mold: 'choice',
      objective: 'lin-f2-inferir',
      say: `${tx.t} O que dá para concluir?`,
      hint: 'O texto não diz com todas as letras: procure a pista que prova a resposta.',
      explain: `Dá para concluir: ${right} As outras o texto não diz ou diz o contrário.`,
      options,
      answer,
    };
  },
};
