#!/usr/bin/env python3
"""Biblioteca de figuras dos jogos de conteúdo (packages/games/src/learn).

Os itens usam emoji; cada emoji de coisa concreta (bicho, comida, objeto, lugar, veículo, parte do
corpo) ganha uma ilustração no estilo do Guará em apps/web/public/figuras/<id>.webp. O componente
`Emo` (learn/Emo.tsx) mostra a ilustração quando ela existe e o emoji enquanto não existe.
Rostos, pessoas, gestos, setas, símbolos e cores continuam emoji (são claros e padronizados).

    python3 tools/figuras.py levantar             # varre os jogos e atualiza content/figuras.csv
    python3 tools/figuras.py pedidos <pasta>      # folhas 3×3 (9 figuras cada), lotes de 20 folhas
    python3 tools/figuras.py fatiar <lote>        # recorta cada folha gerada em figuras e faz a folha de contato
    python3 tools/figuras.py instalar <pasta>     # PNGs aprovados (<id>.png) → WebP + learn/figuras.ts

Plano e conferência em docs/ILUSTRACOES.md.
"""

import csv
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
LEARN = RAIZ / 'packages/games/src/learn'
CSV = RAIZ / 'content/figuras.csv'
PUBLICO = RAIZ / 'apps/web/public/figuras'
MAPA = LEARN / 'figuras.ts'
GRADE = 3


def grade_de(n: int) -> int:
    """Lado da grade de uma folha com n figuras (a última folha pode ter menos: 4 viram 2×2)."""
    return 2 if n <= 4 else GRADE
LADO = 192

EMOJI = re.compile(
    '(?:[\U0001F300-\U0001FAFF☀-➿⭐⭕⌚-⏿←-⇿■-◿]️?'
    '(?:‍[\U0001F300-\U0001FAFF☀-➿]️?)*)'
)

# Ficam emoji: setas, símbolos, cores, corações, xadrez (tem visual próprio), notas, placas e
# avisos, relógios de hora certa e fases da lua (a forma exata importa), globos (continentes),
# rostos, pessoas, profissões e gestos.
EXCLUIR = set(
    '→↔↖↗↩↪↺⌫⏩⏫⏸▪▶◀◆○♔♕♖♗♘♙♚♛♜♝♞♟♨♩♪♫♻⚠⚪⚫⛔✅✓❓❤➕➖➜➡🌐🌑🌔🌕🌖🌛🌬🌍🌎🏿'
    '💢💤💥💦💨💬💭💙💚💛💜🖤🤍🤎🧡🩵🩶🩷🔁🔄🔊🔗🔘🔢🔴🔵🔺🔻🕐🕑🕒🕘🕜🚫🚳🚷🚻🚸🚰'
    '🟠🟡🟢🟣🟤🟥🟦🟧🟨🟩🟪🟫🟰🗣👀👆👉👊👋👍👏👐✊✋✍☝🖐🤝🤞🙏🙌🙋🙇🙅🙈🤳🤷🤸🤰🧍🧑🧒🧓'
    '💃💅💇🕵🥷🧗🧚👸👮👷👶👦👧👨👩👫👴👵🫂🏃🏊🚶🛌🤡🤖🗿🧐🫣'
)
# Bichos com "FACE" no nome Unicode continuam (desenhamos o bicho inteiro).
ROSTO = re.compile(r'\bFACE\b')
BICHO = range(0x1F400, 0x1F440)

# Descrição para o pedido quando o nome Unicode não basta (ou o jogo usa o emoji com outro sentido).
DESCRICAO = {
    '🐺': 'maned wolf (lobo-guará): Brazilian wild canid with very long thin black legs, reddish-orange fur, big ears, white throat, black mane — a realistic animal, NOT the mascot character',
    '🦊': 'red fox (raposa)',
    '🫘': 'brown beans (feijão) in a small bowl',
    '🍚': 'bowl of cooked white rice',
    '🌽': 'ear of corn',
    '🌾': 'bunch of wheat ears',
    '🍊': 'orange fruit (tangerine)',
    '🥖': 'french bread loaf (pão francês)',
    '🍙': 'rice ball',
    '🎋': 'bamboo branch',
    '🎽': 'sports shirt with a stripe',
    '🛝': 'playground slide',
    '🧃': 'juice box with straw',
    '🍽': 'empty plate with fork and knife',
    '🍳': 'fried egg in a frying pan',
    '🐾': 'animal paw prints',
    '👣': 'footprints',
    '🕳': 'hole in the ground',
    '🦴': 'bone',
    '🫗': 'pouring water from a glass',
    '🌫': 'fog cloud',
    '🌤': 'sun with a small cloud',
    '🌦': 'sun behind a rain cloud',
    '🌧': 'rain cloud',
    '⛈': 'storm cloud with lightning and rain',
    '🔥': 'campfire flame',
    '💧': 'water drop',
    '🩸': 'drop of blood',
    '🫀': 'anatomical heart (cute, not gory)',
    '🫁': 'lungs (cute, not gory)',
    '🧠': 'brain (cute)',
    '👅': 'tongue',
    '👄': 'mouth with lips',
    '👁': 'eye',
    '👂': 'ear',
    '👃': 'nose',
    '🦵': 'leg',
    '🦶': 'foot',
    '💪': 'flexed arm',
    '🏫': 'school building',
    '🏪': 'small corner shop',
    '🏛': 'classical public building with columns',
    '🕌': 'mosque',
    '🗼': 'Tokyo tower',
    '🗻': 'Mount Fuji',
    '🗽': 'Statue of Liberty',
    '🏰': 'castle',
    '🌋': 'volcano',
    '🌌': 'night sky with the Milky Way',
    '🌅': 'sunrise over the sea',
    '🌇': 'sunset over city buildings',
    '🌉': 'bridge at night',
    '🏞': 'national park landscape with river',
    '🏝': 'small island with a palm tree',
    '🏖': 'beach with umbrella',
    '🏘': 'group of houses',
    '🏙': 'city skyline',
    '🛣': 'highway road',
    '🎆': 'fireworks',
    '🎉': 'party popper',
    '🐉': 'friendly dragon',
    '🦕': 'long-necked dinosaur',
    '🦖': 'T-rex dinosaur',
    '🎭': 'theatre masks',
    '🔮': 'crystal ball',
    '📿': 'bead necklace',
    '🔪': 'kitchen knife',
    '🪓': 'axe',
    '💉': 'vaccine syringe',
    '💊': 'medicine pill',
    '🐻‍❄': 'cute polar bear head (face only)',
    '☀': 'bright yellow sun',
    '☎': 'old telephone',
    '✂': 'scissors',
    '⭐': 'yellow star',
    '☕': 'cup of hot coffee',
    '⚖': 'balance scale with two pans',
    '⚡': 'lightning bolt',
    '⛄': 'snowman',
    '⛑': 'rescue helmet with a red cross',
    '🌼': 'small yellow flower',
    '🌿': 'herb leaves',
    '🍵': 'cup of tea',
    '🎒': 'school backpack',
    '🏍': 'motorcycle',
    '🏀': 'basketball',
    '🏗': 'building under construction with a crane',
    '🏠': 'house',
    '🏷': 'price tag',
    '🐛': 'green caterpillar',
    '🐞': 'ladybug',
    '👒': 'straw sun hat',
    '👚': 'blouse',
    '👞': 'leather shoe',
    '👢': 'boots',
    '💵': 'paper money banknote (no dollar sign, no text)',
    '💻': 'laptop computer',
    '💺': 'seat',
    '📄': 'sheet of paper',
    '📍': 'map pin',
    '📛': 'name tag',
    '📝': 'note paper with a pencil',
    '📢': 'loudspeaker',
    '📣': 'megaphone',
    '📮': 'red mailbox',
    '🔍': 'magnifying glass',
    '🔎': 'magnifying glass tilted to the right',
    '🔦': 'flashlight',
    '🖊': 'ballpoint pen',
    '🖌': 'paintbrush',
    '🖍': 'crayon',
    '🖼': 'framed picture',
    '🗓': 'spiral calendar',
    '🛑': 'red octagonal stop sign (no text)',
    '🥅': 'soccer goal with net',
    '🥃': 'glass',
    '🪮': 'comb',
    '🕊': 'white dove',
    '🚙': 'family car (SUV)',
    '🍚': 'bowl of cooked white rice',
    '🥀': 'wilted flower',
}

ESTILO = (
    'Cute kawaii flat vector illustrations for a Brazilian children\'s learning game (ages 4 to 10), in exactly the '
    'same style as the reference images: continuous dark reddish-brown outline of medium, even thickness (never '
    'black), flat colors with a single soft shade, no textures, no strong gradients. Each item must be instantly '
    'recognizable by a 4-year-old: true-to-life shape and colors, simple, front or three-quarter view. Animals have '
    'small friendly kawaii faces; food, objects, places and body parts have NO faces. Transparent background.'
)


def nome_unicode(e: str) -> str:
    try:
        return ' '.join(unicodedata.name(c) for c in e if c not in '‍️')
    except ValueError:
        return ''


DESCRICAO = {k.replace('\ufe0f', ''): v for k, v in DESCRICAO.items()}


def limpo(e: str, nome: str) -> str:
    """Nome Unicode sem as palavras herdadas que confundem ("BLACK SCISSORS", "LOWER LEFT CRAYON")."""
    if ord(e[0]) < 0x1F000:
        nome = re.sub(r'^(BLACK|WHITE) ', '', nome)
    return re.sub(r'\b(LOWER LEFT|WOMANS|MANS)\b ?', '', nome).strip()


def ident(e: str, nome: str) -> str:
    base = 'maned wolf' if e == '🐺' else limpo(e, nome)
    s = re.sub(r'\b(FACE|SYMBOL|SIGN|EMOJI)\b', '', base, flags=re.I)
    s = re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
    return s or f'u{ord(e[0]):x}'


def levantar():
    usos: Counter = Counter()
    for f in LEARN.rglob('*.ts*'):
        if '.test.' in f.name or f.name == 'figuras.ts':
            continue
        for m in EMOJI.findall(f.read_text(encoding='utf-8')):
            usos[m.replace('️', '')] += 1
    antigas = {}
    if CSV.exists():
        with open(CSV, newline='', encoding='utf-8') as fh:
            antigas = {r['emoji']: r for r in csv.DictReader(fh, delimiter=';')}
    linhas, ids = [], set()
    for e, n in sorted(usos.items(), key=lambda x: [ord(c) for c in x[0]]):
        nome = nome_unicode(e)
        cp = ord(e[0])
        if not nome or e in EXCLUIR or e[0] in EXCLUIR:
            continue
        if '‍' in e and e not in DESCRICAO:
            continue
        if ROSTO.search(nome) and cp not in BICHO and cp < 0x1F980:
            continue
        velha = antigas.get(e)
        cabeca = bool(ROSTO.search(nome))
        id_ = velha['id'] if velha else ident(e, nome.replace('FACE', 'HEAD') if cabeca else nome)
        while id_ in ids:
            id_ += '-2'
        ids.add(id_)
        padrao = f"cute {re.sub(r'\bFACE\b', '', nome).strip().lower()} head (face only)" if cabeca else limpo(e, nome).lower()
        desc = velha['descricao'] if velha else DESCRICAO.get(e, padrao)
        linhas.append({'emoji': e, 'id': id_, 'descricao': desc, 'usos': n})
    CSV.parent.mkdir(exist_ok=True)
    with open(CSV, 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, fieldnames=['emoji', 'id', 'descricao', 'usos'], delimiter=';')
        w.writeheader()
        w.writerows(linhas)
    print(f'{len(linhas)} figuras em {CSV.relative_to(RAIZ)} (de {len(usos)} emojis usados nos jogos)')


def ler_csv() -> list[dict]:
    with open(CSV, newline='', encoding='utf-8') as fh:
        return list(csv.DictReader(fh, delimiter=';'))


def pedidos(trabalho: Path, por_lote: int = 20):
    faltam = [r for r in ler_csv() if not (PUBLICO / f"{r['id']}.webp").exists()]
    n = GRADE * GRADE
    folhas = [faltam[i : i + n] for i in range(0, len(faltam), n)]
    refs = [str(RAIZ / 'apps/web/public' / r) for r in ('icones/pega-presente.webp', 'figurinhas/arara-caninde.webp', 'figurinhas/jabuti.webp')]
    for li in range(0, len(folhas), por_lote):
        lote = trabalho / f'lote{li // por_lote + 1:02d}'
        (lote / 'saida').mkdir(parents=True, exist_ok=True)
        ped, mapa = [], {}
        for k, folha in enumerate(folhas[li : li + por_lote], 1):
            nomef = f'folha{li + k:03d}'
            lista = '; '.join(f'{i + 1}) {r["descricao"]}' for i, r in enumerate(folha))
            g = grade_de(len(folha))
            ped.append(
                {
                    'prompt': (
                        f'{ESTILO} A sticker sheet: a {g} by {g} grid of {len(folha)} separate items, in this exact '
                        f'order, left to right then top to bottom: {lista}. Each item alone and centered in its own '
                        'equal square cell, all items about the same size, with wide empty transparent gaps between '
                        'cells; nothing touches or crosses the cell borders; no grid lines, no labels, no numbers, no '
                        'text. Do not draw the fox/maned-wolf mascot from the references unless an item asks for it.'
                    ),
                    'referencias': refs,
                    'salvar_em': str(lote / 'saida' / f'{nomef}.png'),
                }
            )
            mapa[nomef] = [r['id'] for r in folha]
        (lote / 'pedidos.json').write_text(json.dumps(ped, ensure_ascii=False, indent=1), encoding='utf-8')
        (lote / 'folhas.json').write_text(json.dumps(mapa, ensure_ascii=False, indent=1), encoding='utf-8')
        print(f'{lote}/pedidos.json  {len(ped)} folhas, {sum(len(v) for v in mapa.values())} figuras')
    if not folhas:
        print('Nada a gerar: todas as figuras já existem.')


def fatiar(lote: Path):
    import numpy as np
    from PIL import Image, ImageDraw, ImageFont
    from scipy import ndimage

    mapa = json.loads((lote / 'folhas.json').read_text(encoding='utf-8'))
    saida = lote / 'figuras'
    saida.mkdir(exist_ok=True)
    avisos, feitas = [], []
    for folha, ids in mapa.items():
        f = lote / 'saida' / f'{folha}.png'
        if not f.exists():
            avisos.append(f'{folha}: não veio')
            continue
        img = Image.open(f).convert('RGBA')
        w, h = img.size
        # cada pedaço desenhado (componente conectado) vai para a célula onde está o seu centro: a
        # figura que passa um pouco do risco da grade sai inteira
        alfa = np.asarray(img.getchannel('A')) > 24
        rot, n = ndimage.label(alfa, structure=np.ones((3, 3)))
        caixas = ndimage.find_objects(rot)
        centros = ndimage.center_of_mass(alfa, rot, range(1, n + 1))
        g = grade_de(len(ids))
        por_celula: dict[int, list[int]] = {}
        for k, (cy, cx) in enumerate(centros):
            sl = caixas[k]
            area = (sl[0].stop - sl[0].start) * (sl[1].stop - sl[1].start)
            if area < 40:  # poeira
                continue
            cel = min(g - 1, int(cy * g / h)) * g + min(g - 1, int(cx * g / w))
            por_celula.setdefault(cel, []).append(k + 1)
        # folha incompleta: se as células ocupadas são tantas quantas as figuras, vale a ordem de leitura
        ocupadas = sorted(por_celula)
        celula_de = {i: ocupadas[i] for i in range(len(ids))} if len(ocupadas) == len(ids) else {i: i for i in range(len(ids))}
        for i, id_ in enumerate(ids):
            comps = por_celula.get(celula_de[i])
            if not comps:
                avisos.append(f'{folha} #{i + 1} {id_}: célula vazia')
                continue
            mascara = np.isin(rot, comps)
            ys, xs = np.nonzero(mascara)
            x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            # o que é de outra célula fica transparente no recorte
            arr = np.asarray(img).copy()
            arr[~mascara, 3] = 0
            peca = Image.fromarray(arr[y0:y1, x0:x1], 'RGBA')
            if x0 == 0 or y0 == 0 or x1 >= w or y1 >= h:
                avisos.append(f'{folha} #{i + 1} {id_}: encosta na borda da folha (pode estar cortada)')
            peca.save(saida / f'{id_}.png')
            feitas.append(id_)
    # folha de contato com o id embaixo de cada figura, para conferir
    font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 16)
    cols, cell = 8, 200
    for p in range(0, len(feitas), 48):
        parte = feitas[p : p + 48]
        rows = (len(parte) + cols - 1) // cols
        S = Image.new('RGBA', (cols * cell, rows * (cell + 24)), (24, 28, 48, 255))
        d = ImageDraw.Draw(S)
        for k, id_ in enumerate(parte):
            im = Image.open(saida / f'{id_}.png')
            im.thumbnail((cell - 30, cell - 30))
            x, y = (k % cols) * cell, (k // cols) * (cell + 24)
            S.alpha_composite(im, (x + (cell - im.width) // 2, y + (cell - im.height) // 2))
            d.text((x + 6, y + cell + 2), id_[:24], fill='white', font=font)
        S.convert('RGB').save(lote / f'contato-{p // 48 + 1}.png')
    print(f'{len(feitas)} figuras recortadas em {saida}')
    for a in avisos:
        print('AVISO', a)


def instalar(pasta: Path):
    from PIL import Image

    PUBLICO.mkdir(parents=True, exist_ok=True)
    por_id = {r['id']: r for r in ler_csv()}
    n = 0
    for f in sorted(pasta.glob('*.png')):
        if f.stem not in por_id:
            print('ignorado (id fora da planilha):', f.name)
            continue
        img = Image.open(f).convert('RGBA')
        bb = img.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
        if bb:
            img = img.crop(bb)
        s = LADO * 0.94 / max(img.size)
        img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
        tela = Image.new('RGBA', (LADO, LADO), (0, 0, 0, 0))
        tela.alpha_composite(img, ((LADO - img.width) // 2, (LADO - img.height) // 2))
        tela.save(PUBLICO / f'{f.stem}.webp', 'WEBP', quality=86, method=6)
        n += 1
    gerar_mapa()
    print(f'{n} figuras instaladas em {PUBLICO.relative_to(RAIZ)}')


def gerar_mapa():
    linhas = [r for r in ler_csv() if (PUBLICO / f"{r['id']}.webp").exists()]
    corpo = ''.join(f"  {json.dumps(r['emoji'], ensure_ascii=False)}: '{r['id']}',\n" for r in linhas)
    MAPA.write_text(
        '// Gerado por `python3 tools/figuras.py instalar` (não edite à mão): emoji → id da ilustração em\n'
        '// apps/web/public/figuras/<id>.webp. Só entram as figuras que já foram geradas e aprovadas.\n'
        'export const FIGURAS: Record<string, string> = {' + ('\n' + corpo if corpo else '') + '};\n',
        encoding='utf-8',
    )
    print(f'{MAPA.relative_to(RAIZ)}: {len(linhas)} figuras')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'levantar':
        levantar()
    elif cmd == 'pedidos' and len(sys.argv) == 3:
        pedidos(Path(sys.argv[2]))
    elif cmd == 'fatiar' and len(sys.argv) == 3:
        fatiar(Path(sys.argv[2]))
    elif cmd == 'instalar' and len(sys.argv) == 3:
        instalar(Path(sys.argv[2]))
    elif cmd == 'mapa':
        gerar_mapa()
    else:
        print(__doc__)
        sys.exit(1)
