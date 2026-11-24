// Figura de um item: a ilustração da biblioteca (`/figuras/<id>.webp`, no estilo do Guará) quando
// o emoji tem uma (FIGURAS, gerado por tools/figuras.py), ou o próprio emoji. Enquanto a imagem
// carrega (ou se falhar) aparece o emoji, então nada some da tela, nem nos itens que piscam.
import { useEffect, useState, type CSSProperties } from 'react';
import { FIGURAS } from './figuras';

let base = '/figuras/';
/** Pasta das figuras (o portal serve em /figuras/; testes e outras hospedagens podem trocar). */
export function setFigurasBase(value: string) {
  base = value;
}

const loaded = new Set<string>();
const failed = new Set<string>();
const pending = new Map<string, Promise<void>>();

const norm = (e: string) => e.replace(/️/g, '');

/** Id da ilustração deste emoji, ou null. */
export const figuraDe = (e: string): string | null => FIGURAS[norm(e)] ?? null;

export const figuraUrl = (id: string) => `${base}${id}.webp`;

function load(id: string): Promise<void> {
  if (loaded.has(id)) return Promise.resolve();
  if (failed.has(id)) return Promise.reject(new Error(id));
  let p = pending.get(id);
  if (!p) {
    p = new Promise<void>((resolve, reject) => {
      if (typeof Image === 'undefined') return reject(new Error('sem Image'));
      const img = new Image();
      img.onload = () => {
        loaded.add(id);
        resolve();
      };
      img.onerror = () => {
        failed.add(id);
        reject(new Error(id));
      };
      img.src = figuraUrl(id);
    });
    p.catch(() => undefined).finally(() => pending.delete(id));
    pending.set(id, p);
  }
  return p;
}

const SEG =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter('pt', { granularity: 'grapheme' })
    : null;
const graphemes = (s: string) => (SEG ? [...SEG.segment(s)].map((x) => x.segment) : [...s]);

/** Começa a baixar as figuras de tudo o que aparece num item (chamado quando o item é sorteado). */
export function preloadFiguras(obj: unknown) {
  if (Object.keys(FIGURAS).length === 0) return;
  const seen = new Set<string>();
  const walk = (x: unknown) => {
    if (typeof x === 'string') {
      for (const g of graphemes(x)) {
        const id = figuraDe(g);
        if (id && !seen.has(id)) {
          seen.add(id);
          void load(id).catch(() => undefined);
        }
      }
    } else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  walk(obj);
}

/** O texto é uma figura só (um emoji que tem ilustração)? */
export const isFigura = (text: string) => {
  const g = graphemes(text.trim());
  return g.length === 1 && figuraDe(g[0]!) !== null;
};

/**
 * Um emoji como figura. `size` é o mesmo número que antes ia em `fontSize`: a ilustração ocupa
 * um quadrado desse lado.
 */
export function Emo({ e, size, style }: { e: string; size: number; style?: CSSProperties }) {
  const id = figuraDe(e);
  const [ok, setOk] = useState(() => id !== null && loaded.has(id));
  useEffect(() => {
    if (!id || ok) return;
    let live = true;
    load(id).then(
      () => live && setOk(true),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [id, ok]);
  if (id && ok) {
    return (
      <img
        src={figuraUrl(id)}
        alt={e}
        draggable={false}
        style={{
          width: size * 1.08,
          height: size * 1.08,
          objectFit: 'contain',
          display: 'block',
          pointerEvents: 'none',
          userSelect: 'none',
          ...style,
        }}
      />
    );
  }
  return <span style={{ fontSize: size, lineHeight: 1, ...style }}>{e}</span>;
}
