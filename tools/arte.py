#!/usr/bin/env python3
"""Prepara a arte gerada (PNG com fundo transparente) para o portal.

- mascote: recorta cada pose pelo alfa, encaixa na caixa do mascote (137 × 200, em pé,
  apoiado no chão e centralizado) e grava WebP em apps/web/public/mascote/<nome>.webp.
  A cabeça (head) vira quadrada.
- icones: recorta pelo alfa, centraliza num quadrado com margem e grava WebP 384 px em
  apps/web/public/icones/<id>.webp.
- figurinhas: o mesmo, em 256 px, em apps/web/public/figurinhas/<id>.webp (álbum do Cerrado).
- trilha: o mesmo, em 192 px, em apps/web/public/trilha/<id>.webp (botões Missão, Mapa e Álbum).

Uso: python3 tools/arte.py mascote    <pasta com <nome>-v1.png>
     python3 tools/arte.py icones     <pasta com <id>.png>
     python3 tools/arte.py figurinhas <pasta com <id>.png>
     python3 tools/arte.py trilha     <pasta com <id>.png>
"""
import sys
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
BOX_W, BOX_H = 548, 800  # 137 × 200, ×4


def recorta(img: Image.Image) -> Image.Image:
    img = img.convert('RGBA')
    # ignora o halo fraco (alfa < 12) que os geradores deixam em volta
    a = img.getchannel('A').point(lambda v: 255 if v >= 12 else 0)
    return img.crop(a.getbbox())


def mascote(origem: Path):
    destino = RAIZ / 'apps/web/public/mascote'
    destino.mkdir(parents=True, exist_ok=True)
    for f in sorted(origem.glob('*-v*.png')):
        nome = f.stem.rsplit('-v', 1)[0]
        img = recorta(Image.open(f))
        if nome == 'head':
            lado = 384
            s = lado * 0.94 / max(img.size)
            img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
            tela = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
            tela.alpha_composite(img, ((lado - img.width) // 2, (lado - img.height) // 2))
        else:
            # cabe na caixa com 3 % de folga em cima e nos lados, apoiado no chão
            s = min(BOX_W * 0.97 / img.width, BOX_H * 0.97 / img.height)
            img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
            tela = Image.new('RGBA', (BOX_W, BOX_H), (0, 0, 0, 0))
            tela.alpha_composite(img, ((BOX_W - img.width) // 2, BOX_H - img.height))
        saida = destino / f'{nome}.webp'
        tela.save(saida, 'WEBP', quality=88, method=6)
        print(f'{saida.relative_to(RAIZ)}  {tela.size}  {saida.stat().st_size // 1024} KB')


def icones(origem: Path, pasta: str = 'icones', lado: int = 384):
    destino = RAIZ / 'apps/web/public' / pasta
    destino.mkdir(parents=True, exist_ok=True)
    for f in sorted(origem.glob('*.png')):
        img = recorta(Image.open(f))
        s = lado * 0.92 / max(img.size)
        img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
        tela = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
        tela.alpha_composite(img, ((lado - img.width) // 2, (lado - img.height) // 2))
        saida = destino / f'{f.stem}.webp'
        tela.save(saida, 'WEBP', quality=88, method=6)
        print(f'{saida.relative_to(RAIZ)}  {saida.stat().st_size // 1024} KB')


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in ('mascote', 'icones', 'figurinhas', 'trilha'):
        print(__doc__)
        sys.exit(1)
    if sys.argv[1] == 'mascote':
        mascote(Path(sys.argv[2]))
    elif sys.argv[1] == 'icones':
        icones(Path(sys.argv[2]))
    elif sys.argv[1] == 'trilha':
        icones(Path(sys.argv[2]), 'trilha', 192)
    else:
        icones(Path(sys.argv[2]), 'figurinhas', 256)
