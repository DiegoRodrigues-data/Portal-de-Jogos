// Sílaba Forte: acha a sílaba tônica (opções = as sílabas), depois classifica a palavra
// (oxítona, paroxítona, proparoxítona) e, no último nível, decide se leva acento.
import { choices, pick } from '../../gen';
import type { LearnGameDef, Option } from '../../types';
import { acuteSyllable, lower, stripAcute } from './util';

/** [sílabas separadas por "-", índice da tônica, emoji] */
type W = [string, number, string?];

const TWO: W[] = [
  ['CA-SA', 0, '🏠'],
  ['BO-LA', 0, '⚽'],
  ['GA-TO', 0, '🐱'],
  ['LU-A', 0, '🌙'],
  ['PA-TO', 0, '🦆'],
  ['SA-PO', 0, '🐸'],
  ['RA-TO', 0, '🐭'],
  ['PI-PA', 0, '🪁'],
  ['PE-RA', 0, '🍐'],
  ['U-VA', 0, '🍇'],
  ['DEN-TE', 0, '🦷'],
  ['ME-SA', 0],
  ['LÁ-PIS', 0, '✏️'],
  ['TÊ-NIS', 0, '👟'],
  ['FÁ-CIL', 0],
  ['CA-FÉ', 1, '☕'],
  ['SO-FÁ', 1, '🛋️'],
  ['BO-NÉ', 1, '🧢'],
  ['VO-VÓ', 1, '👵'],
  ['VO-VÔ', 1, '👴'],
  ['CA-JU', 1],
  ['TA-TU', 1],
  ['A-NEL', 1, '💍'],
  ['PA-PEL', 1, '📄'],
  ['CO-LAR', 1, '📿'],
  ['BAM-BU', 1, '🎋'],
  ['MA-ÇÃ', 1, '🍎'],
  ['LI-MÃO', 1, '🍋'],
  ['BA-LÃO', 1, '🎈'],
  ['FU-NIL', 1],
  ['GUA-RÁ', 1, '🐺'],
];

const THREE: W[] = [
  ['CA-VA-LO', 1, '🐴'],
  ['PA-NE-LA', 1, '🍳'],
  ['BO-NE-CA', 1, '🪆'],
  ['MA-CA-CO', 1, '🐒'],
  ['TO-MA-TE', 1, '🍅'],
  ['GI-RA-FA', 1, '🦒'],
  ['CO-RU-JA', 1, '🦉'],
  ['JA-NE-LA', 1, '🪟'],
  ['CA-MI-SA', 1, '👕'],
  ['PI-PO-CA', 1, '🍿'],
  ['TU-CA-NO', 1],
  ['SA-PA-TO', 1, '👞'],
  ['A-ÇÚ-CAR', 1],
  ['DI-FÍ-CIL', 1],
  ['A-MÁ-VEL', 1],
  ['JA-CA-RÉ', 2, '🐊'],
  ['SA-BI-Á', 2, '🐦'],
  ['PI-CO-LÉ', 2, '🍦'],
  ['CA-FU-NÉ', 2],
  ['JA-BU-TI', 2, '🐢'],
  ['CHO-CA-LHO', 1],
  ['CO-RA-ÇÃO', 2, '❤️'],
  ['CA-MI-NHÃO', 2, '🚚'],
  ['A-VI-ÃO', 2, '✈️'],
  ['ES-CO-LA', 1, '🏫'],
  ['FOR-MI-GA', 1, '🐜'],
  ['TI-JO-LO', 1, '🧱'],
];

const LONG: W[] = [
  ['MÚ-SI-CA', 0, '🎵'],
  ['LÂM-PA-DA', 0, '💡'],
  ['PÁS-SA-RO', 0, '🐦'],
  ['MÉ-DI-CO', 0, '🩺'],
  ['Ô-NI-BUS', 0, '🚌'],
  ['ÁR-VO-RE', 0, '🌳'],
  ['MÁ-GI-CO', 0, '🎩'],
  ['PÊS-SE-GO', 0, '🍑'],
  ['XÍ-CA-RA', 0, '☕'],
  ['CÉ-RE-BRO', 0, '🧠'],
  ['FÓS-FO-RO', 0],
  ['SÁ-BA-DO', 0, '📅'],
  ['Ó-CU-LOS', 0, '👓'],
  ['PI-RU-LI-TO', 2, '🍭'],
  ['BOR-BO-LE-TA', 2, '🦋'],
  ['BI-CI-CLE-TA', 2, '🚲'],
  ['TAR-TA-RU-GA', 2, '🐢'],
  ['CHO-CO-LA-TE', 2, '🍫'],
  ['E-LE-FAN-TE', 2, '🐘'],
  ['TE-LE-FO-NE', 2, '☎️'],
  ['HI-PO-PÓ-TA-MO', 2, '🦛'],
  ['HE-LI-CÓP-TE-RO', 2, '🚁'],
  ['MA-RA-CU-JÁ', 3],
  ['A-BA-CA-XI', 3, '🍍'],
  ['RE-LÂM-PA-GO', 1, '⚡'],
  ['TE-SOU-RA', 1, '✂️'],
  ['DI-NOS-SAU-RO', 2, '🦕'],
];

const ALL = [...TWO, ...THREE, ...LONG];
const syl = (w: W) => w[0].split('-');
const word = (w: W) => syl(w).join('');
/** Posição da tônica contando do fim: 0 = última (oxítona), 1 = penúltima, 2 = antepenúltima. */
const fromEnd = (w: W) => syl(w).length - 1 - w[1];
const CLASS = ['oxítona', 'paroxítona', 'proparoxítona'];
const PLACE = ['última', 'penúltima', 'antepenúltima'];

/** Leva acento agudo ou circunflexo? (as regras do 5º ano; til não conta) */
export function ruleSaysAccent(w: W): boolean {
  const end = fromEnd(w);
  const plain = stripAcute(word(w));
  if (end === 2) return true;
  if (end === 0) return syl(w).length === 1 ? false : /(A|E|O|AS|ES|OS|EM|ENS)$/.test(plain);
  return /(L|R|X|N|PS|I|IS|US|UM|UNS|Ã|ÃS|ÃO|ÃOS)$/.test(plain);
}
const hasAccent = (w: W) => /[ÁÉÍÓÚÂÊÔ]/.test(word(w));

/** Palavras para o nível do acento: sem til e em que a regra explica a grafia. */
const ACCENT_WORDS = ALL.filter((w) => !/[ÃÕ]/.test(word(w)) && ruleSaysAccent(w) === hasAccent(w));

function ruleText(w: W): string {
  const end = fromEnd(w);
  const lw = lower(word(w));
  if (end === 2) return `«${lw}» é proparoxítona: toda proparoxítona tem acento.`;
  if (end === 0)
    return hasAccent(w)
      ? `«${lw}» é oxítona terminada em a, e ou o: leva acento.`
      : `«${lw}» é oxítona, mas não termina em a, e, o (nem em -em): fica sem acento.`;
  return hasAccent(w)
    ? `«${lw}» é paroxítona terminada em ${/S$/.test(word(w)) ? 'is ou us' : 'l, r ou x'}: leva acento.`
    : `«${lw}» é paroxítona terminada em a, e ou o: fica sem acento.`;
}

const noRepeats = (list: W[]) => list.filter((w) => new Set(syl(w).map(stripAcute)).size === syl(w).length);
const BY_LEVEL = [noRepeats(TWO), noRepeats(THREE), noRepeats(LONG)];

export const silabaForte: LearnGameDef = {
  id: 'silaba-forte',
  name: 'Sílaba Forte',
  howTo: 'Diga a palavra em voz alta e toque na sílaba mais forte.',
  levels: 5,
  rounds: 10,
  timed: true,
  scene: 'sala',
  generate(level, rng) {
    if (level <= 3) {
      const w = pick(rng, BY_LEVEL[level - 1]);
      const s = syl(w);
      const { options, answer } = choices(
        rng,
        { text: s[w[1]] },
        s.filter((_, i) => i !== w[1]).map((t) => ({ text: t, error: 'f2-ling-tonica-errada' })),
        s.length,
      );
      return {
        mold: 'choice',
        key: `tonica:${w[0]}`,
        objective: 'lin-f2-silaba-tonica',
        prompt: 'Qual é a sílaba mais forte?',
        visual: w[2]
          ? {
              kind: 'row',
              items: [
                { kind: 'big', text: w[2] },
                { kind: 'big', text: word(w) },
              ],
            }
          : { kind: 'big', text: word(w) },
        hint: 'Chame a palavra como se chamasse alguém de longe: qual pedaço "estica"?',
        explain: `${s.map((x, i) => (i === w[1] ? x : lower(x))).join('-')}: a sílaba forte é ${s[w[1]]}.`,
        options,
        answer,
      };
    }
    if (level === 4) {
      const w = pick(rng, ALL);
      const end = fromEnd(w);
      const opts: Option[] = CLASS.map((c, i) => ({
        text: `${PLACE[i][0].toUpperCase()}${PLACE[i].slice(1)} (${c})`,
        error: i === end ? undefined : 'f2-ling-tonica-errada',
      }));
      const right = opts[end];
      const { options, answer } = choices(
        rng,
        right,
        opts.filter((o) => o !== right),
        3,
      );
      return {
        mold: 'choice',
        key: `classe-tonica:${w[0]}`,
        objective: 'lin-f2-silaba-tonica',
        prompt: 'A sílaba forte é a última, a penúltima ou a antepenúltima?',
        visual: { kind: 'big', text: syl(w).join(' - ') },
        hint: 'Ache a sílaba forte e conte de trás para a frente: última, penúltima, antepenúltima.',
        explain: `A sílaba forte é ${syl(w)[w[1]]}, a ${PLACE[end]}: a palavra é ${CLASS[end]}.`,
        options,
        answer,
      };
    }
    // nível 5: leva acento?
    const w = pick(rng, ACCENT_WORDS);
    const s = syl(w);
    const right = lower(word(w));
    const plain = s.map(stripAcute);
    const wrong: Option[] = [];
    if (hasAccent(w)) {
      wrong.push({ text: lower(plain.join('')), error: 'f2-ling-acento-faltou' });
    } else {
      const acc = plain.map((x, i) => (i === w[1] ? acuteSyllable(x) : x)).join('');
      wrong.push({ text: lower(acc), error: 'f2-ling-acento-sobrou' });
    }
    const other = w[1] > 0 ? w[1] - 1 : w[1] + 1;
    if (other < s.length) {
      wrong.push({
        text: lower(plain.map((x, i) => (i === other ? acuteSyllable(x) : x)).join('')),
        error: 'f2-ling-tonica-errada',
      });
    }
    const { options, answer } = choices(rng, { text: right }, wrong, 3);
    return {
      mold: 'choice',
      key: `acento:${w[0]}`,
      objective: 'lin-f2-acentuar',
      prompt: 'Qual está escrita certo?',
      visual: w[2] ? { kind: 'big', text: w[2] } : undefined,
      hint: 'Ache a sílaba forte e veja como a palavra termina. Toda proparoxítona tem acento.',
      explain: ruleText(w),
      options,
      answer,
    };
  },
};

export const _silabaForteData = { ALL, ACCENT_WORDS, ruleSaysAccent, hasAccent };
