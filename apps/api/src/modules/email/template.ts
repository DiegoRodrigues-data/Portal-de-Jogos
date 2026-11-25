// Texto do resumo semanal por e-mail: o mesmo conteúdo do cartão "a semana" de Meus filhos
// (frase, conquistas, uma coisa para praticar com a dica para casa, jogos para jogar juntos).
// HTML com estilos em linha e tabelas (é o que os programas de e-mail entendem) + versão em texto.
import { GAME_BY_ID, OBJECTIVE_BY_ID, type ChildDto, type WeekDto } from '@portal/shared';

export type WeeklyItem = { child: Pick<ChildDto, 'id' | 'name' | 'avatar'>; week: WeekDto };

export type WeeklyLinks = {
  /** Painel da criança ("ver mais"). */
  child: (id: string) => string;
  /** Configurações da conta (onde se liga e desliga o resumo). */
  account: string;
  /** Cancelar o resumo com um clique. */
  unsubscribe: string;
};

const LEVEL_TEXT = { sabe: 'já sabe', quase: 'quase lá' } as Record<string, string>;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function weeklySubject(items: WeeklyItem[]): string {
  const names = items.map((i) => i.child.name);
  const list = names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`;
  return `A semana de ${list} no GuaráGames`;
}

function childText(it: WeeklyItem, links: WeeklyLinks): string {
  const { child, week } = it;
  const lines = [`${child.name.toUpperCase()}`, week.sentence];
  if (week.conquests.length) {
    lines.push('', 'Conquistas da semana:');
    for (const c of week.conquests)
      lines.push(`- ${OBJECTIVE_BY_ID[c.objective]?.title ?? c.objective} (${LEVEL_TEXT[c.toLevel] ?? ''})`);
  }
  const o = week.practice ? OBJECTIVE_BY_ID[week.practice] : undefined;
  if (o) lines.push('', `Para praticar: ${o.title}`, `Em casa: ${o.homeTip}`);
  const together = week.playTogether.map((g) => GAME_BY_ID[g]?.name).filter(Boolean);
  if (together.length) lines.push('', `Para jogar juntos: ${together.join(', ')}`);
  lines.push('', `Ver mais: ${links.child(child.id)}`);
  return lines.join('\n');
}

function childHtml(it: WeeklyItem, links: WeeklyLinks): string {
  const { child, week } = it;
  const label = (t: string) =>
    `<div style="font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#b7791f;margin:16px 0 6px">${t}</div>`;
  const conquests = week.conquests.length
    ? `<ul style="margin:0;padding-left:20px">${week.conquests
        .map(
          (c) =>
            `<li style="margin:2px 0"><b>${esc(OBJECTIVE_BY_ID[c.objective]?.title ?? c.objective)}</b> · ${LEVEL_TEXT[c.toLevel] ?? ''}</li>`,
        )
        .join('')}</ul>`
    : `<p style="margin:0;color:#5b6475">Nenhum degrau novo nesta semana. Praticar um pouco em dias diferentes ajuda a firmar.</p>`;
  const o = week.practice ? OBJECTIVE_BY_ID[week.practice] : undefined;
  const practice = o
    ? `${label('Para praticar')}<p style="margin:0"><b>${esc(o.title)}</b></p><p style="margin:4px 0 0">🏠 ${esc(o.homeTip)}</p>`
    : '';
  const together = week.playTogether.map((g) => GAME_BY_ID[g]?.name).filter(Boolean) as string[];
  const play = together.length
    ? `${label('Para jogar juntos')}<p style="margin:0">${together.map(esc).join(' · ')}</p>`
    : '';
  return `
<tr><td style="padding:20px 24px;border-top:1px solid #e6e1d6">
  <div style="font-size:22px;font-weight:800;color:#1d2433">${esc(child.avatar)} ${esc(child.name)}</div>
  <p style="margin:8px 0 0;font-size:16px;line-height:1.45;color:#1d2433">${esc(week.sentence)}</p>
  ${label('Conquistas da semana')}${conquests}${practice}${play}
  <p style="margin:18px 0 0"><a href="${esc(links.child(child.id))}" style="display:inline-block;background:#ffcc00;color:#0b1026;font-weight:800;text-decoration:none;padding:10px 18px;border-radius:12px">Ver mais sobre ${esc(child.name)}</a></p>
</td></tr>`;
}

export function weeklyEmail(
  user: { name: string },
  items: WeeklyItem[],
  links: WeeklyLinks,
): { subject: string; text: string; html: string } {
  const subject = weeklySubject(items);
  const hello = `Olá, ${user.name}! Este é o resumo da semana no GuaráGames.`;
  const footer = `Você recebe este e-mail porque pediu o resumo semanal. Para parar: ${links.unsubscribe} (ou desligue em ${links.account}).`;
  const text = [hello, '', ...items.flatMap((i) => [childText(i, links), '']), '—', footer].join('\n');
  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;background:#f6f3ec;font-family:Inter,Segoe UI,Arial,sans-serif;color:#1d2433">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f3ec"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td style="background:#0b1026;padding:18px 24px;font-size:22px;font-weight:800;letter-spacing:.02em"><span style="color:#eef2ff">GUARÁ</span><span style="color:#ffcc00">GAMES</span></td></tr>
<tr><td style="padding:20px 24px 4px;font-size:16px;line-height:1.45">${esc(hello)}</td></tr>
${items.map((i) => childHtml(i, links)).join('')}
<tr><td style="padding:18px 24px;background:#faf8f3;font-size:12px;line-height:1.5;color:#5b6475">
Você recebe este e-mail porque pediu o resumo semanal.
<a href="${esc(links.unsubscribe)}" style="color:#5b6475">Parar de receber</a> ·
<a href="${esc(links.account)}" style="color:#5b6475">Configurações da conta</a>
</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}
