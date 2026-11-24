#!/usr/bin/env python3
"""Monta os lotes de pedidos de ilustração a partir de content/ilustracoes.csv.

Cada linha da planilha é uma ilustração (jogo ou figurinha) com a cena em uma frase. O script
junta a cena ao bloco de estilo aprovado, põe as referências (o Guará neutro e dois ícones
aprovados) e grava um pedidos.json por lote de até 20, no formato do `chamar.py` da skill
/DCR-equipeIA. Só entram as ilustrações que ainda não existem em apps/web/public.

    python3 tools/arte-pedidos.py <pasta de trabalho> [--prioridade 1,2] [--lote 20]

Depois de gerar e conferir cada imagem: `python3 tools/arte.py icones <pasta>` (jogos) ou
`python3 tools/arte.py figurinhas <pasta>` (figurinhas). Plano completo em docs/ILUSTRACOES.md.
"""

import argparse
import csv
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PUBLICO = RAIZ / 'apps/web/public'

ESTILO = (
    'Cute kawaii flat vector illustration for a Brazilian children\'s game portal (ages 4 to 10), '
    'in exactly the same style as the reference images: continuous dark reddish-brown outline of medium, '
    'even thickness (never black), flat colors with a single soft shade, no textures, no strong gradients, '
    'small oval dark eyes with a white highlight, pink blush, chibi proportions. '
    'Transparent background, a single compact composition centered in a square, no frame, no ground '
    'rectangle, no text, no words, no watermark (single big numbers or letters only when the scene asks for them).'
)
GUARA = (
    'The main character is "o Guará", a maned wolf (lobo-guará), exactly as in the first reference image: '
    'orange-red fur, very big upright ears with cream inside, long thin legs with dark brown "socks", '
    'short dark mane on the neck, cream muzzle and chest, white tail tip. Keep him on-model.'
)
SO_BICHO = (
    'A collectible sticker of one Brazilian Cerrado animal with true-to-life colors, drawn in the same style '
    'as the references (the references are for STYLE only: do not draw the maned wolf unless the scene is the '
    'maned wolf itself). Full body, friendly face.'
)

REFS_JOGO = ['mascote/neutral.webp', 'icones/memoria.webp', 'icones/pega-presente.webp']
REFS_FIGURINHA = ['mascote/neutral.webp', 'icones/pega-presente.webp']


def destino(linha: dict) -> Path:
    pasta = 'icones' if linha['tipo'] == 'jogo' else 'figurinhas'
    return PUBLICO / pasta / f"{linha['id']}.webp"


def prompt(linha: dict) -> str:
    if linha['tipo'] == 'jogo':
        return f"{ESTILO} {GUARA} Game icon for \"{linha['nome']}\". Scene (in Portuguese): {linha['cena']}."
    return f"{ESTILO} {SO_BICHO} Sticker \"{linha['nome']}\". Scene (in Portuguese): {linha['cena']}."


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('trabalho', type=Path, help='pasta de trabalho (fora do projeto, ex.: o scratchpad)')
    ap.add_argument('--prioridade', default='', help='ex.: 1 ou 1,2 (vazio = todas)')
    ap.add_argument('--lote', type=int, default=20)
    a = ap.parse_args()
    quer = {p.strip() for p in a.prioridade.split(',') if p.strip()}
    with open(RAIZ / 'content/ilustracoes.csv', newline='', encoding='utf-8') as f:
        linhas = [l for l in csv.DictReader(f, delimiter=';') if not destino(l).exists()]
    if quer:
        linhas = [l for l in linhas if l['prioridade'] in quer]
    # um lote não mistura jogo e figurinha (referências diferentes)
    lotes: list[list[dict]] = []
    for tipo in ('jogo', 'figurinha'):
        doTipo = [l for l in linhas if l['tipo'] == tipo]
        lotes += [doTipo[i : i + a.lote] for i in range(0, len(doTipo), a.lote)]
    for n, lote in enumerate(lotes, 1):
        pasta = a.trabalho / f'lote{n:02d}'
        (pasta / 'saida').mkdir(parents=True, exist_ok=True)
        refs = REFS_JOGO if lote[0]['tipo'] == 'jogo' else REFS_FIGURINHA
        pedidos = [
            {
                'prompt': prompt(l),
                'referencias': [str(PUBLICO / r) for r in refs],
                'salvar_em': str(pasta / 'saida' / f"{l['id']}.png"),
            }
            for l in lote
        ]
        (pasta / 'pedidos.json').write_text(json.dumps(pedidos, ensure_ascii=False, indent=1), encoding='utf-8')
        print(f"{pasta}/pedidos.json  {len(lote)} {lote[0]['tipo']}(s): {', '.join(l['id'] for l in lote)}")
    if not lotes:
        print('Nada a gerar: todas as ilustrações da seleção já existem.')


if __name__ == '__main__':
    main()
