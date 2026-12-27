# /home/user/app-saude/tools/make_icons.py
# Desenha o ícone do app (a gatinha Jabu, mascote original) e o ícone pequeno da notificação.
from PIL import Image, ImageDraw
import os, sys
ROOT = sys.argv[1]
S = 1024  # desenha grande e reduz, para bordas suaves
PEACH, BG, INK, BLUSH, CREAM = (249,135,111), (255,236,226), (38,33,34), (240,150,160), (255,248,244)

def ear_pts(cx, cy, r, side):
    return [(cx + side*r*0.92, cy - r*0.30), (cx + side*r*0.30, cy - r*0.72), (cx + side*r*0.80, cy - r*1.10)]

def cat(d, cx, cy, r, ink=INK, face=True):
    # orelhas: triângulos de cantos arredondados
    for side in (-1, 1):
        pts = ear_pts(cx, cy, r, side)
        d.polygon(pts, fill=ink)
        d.line(pts + [pts[0]], fill=ink, width=int(r*0.16), joint='curve')
        for x, y in pts:
            d.ellipse([x - r*0.08, y - r*0.08, x + r*0.08, y + r*0.08], fill=ink)
    # cabeça (um pouco mais larga que alta)
    d.ellipse([cx - r*1.02, cy - r*0.86, cx + r*1.02, cy + r*0.86], fill=ink)
    if not face: return
    for side in (-1, 1):
        ex = cx + side * r * 0.62
        # interior da orelha
        pts = ear_pts(cx, cy, r, side)
        gx = sum(p[0] for p in pts)/3; gy = sum(p[1] for p in pts)/3 + r*0.06
        d.polygon([(gx + (x-gx)*0.5, gy + (y-gy)*0.5) for x, y in pts], fill=PEACH)
        # olhos fechados e felizes (arcos)
        w = r*0.30
        d.arc([cx + side*r*0.42 - w/2, cy - r*0.16 - w/2, cx + side*r*0.42 + w/2, cy - r*0.16 + w/2], 200, 340, fill=CREAM, width=int(r*0.075))
        # bochechas rosadas
        d.ellipse([cx + side*r*0.62 - r*0.15, cy + r*0.14 - r*0.08, cx + side*r*0.62 + r*0.15, cy + r*0.14 + r*0.08], fill=BLUSH)
    # narizinho de coração
    n = r*0.075
    d.ellipse([cx - n*1.9, cy + r*0.06 - n, cx - n*0.1, cy + r*0.06 + n*0.8], fill=PEACH)
    d.ellipse([cx + n*0.1, cy + r*0.06 - n, cx + n*1.9, cy + r*0.06 + n*0.8], fill=PEACH)
    d.polygon([(cx - n*1.85, cy + r*0.08), (cx + n*1.85, cy + r*0.08), (cx, cy + r*0.24)], fill=PEACH)
    # boquinha
    d.arc([cx - r*0.14, cy + r*0.16, cx, cy + r*0.32], 20, 160, fill=CREAM, width=int(r*0.045))
    d.arc([cx, cy + r*0.16, cx + r*0.14, cy + r*0.32], 20, 160, fill=CREAM, width=int(r*0.045))

def save(img, path, px):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.resize((px, px), Image.LANCZOS).save(path)

# Os ícones do app agora saem de tools/render_icons.mjs; aqui só se gera o ícone da notificação.
if '--launcher' in sys.argv:
  pass
# ícone clássico: círculo pêssego claro com a gatinha
if '--launcher' in sys.argv:
    legacy = Image.new('RGBA', (S, S), (0,0,0,0)); d = ImageDraw.Draw(legacy)
    d.ellipse([16, 16, S-16, S-16], fill=BG)
    cat(d, S/2, S*0.58, S*0.30)
    # coleira com plaquinha em forma de cápsula
    d.rounded_rectangle([S*0.36, S*0.80, S*0.64, S*0.86], radius=S*0.03, fill=PEACH)
    for dens, px in {'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}.items():
        save(legacy, f'{ROOT}/res/mipmap-{dens}/ic_launcher.png', px)

    # ícone adaptativo (Android 8+): frente transparente, a forma vem do celular
    fg = Image.new('RGBA', (S, S), (0,0,0,0)); d = ImageDraw.Draw(fg)
    cat(d, S/2, S*0.56, S*0.205)
    d.rounded_rectangle([S*0.405, S*0.715, S*0.595, S*0.755], radius=S*0.02, fill=PEACH)
    for dens, px in {'mdpi':108,'hdpi':162,'xhdpi':216,'xxhdpi':324,'xxxhdpi':432}.items():
        save(fg, f'{ROOT}/res/mipmap-{dens}/ic_launcher_fg.png', px)


# ícone da notificação: silhueta branca
sm = Image.new('RGBA', (S, S), (0,0,0,0)); d = ImageDraw.Draw(sm)
cat(d, S/2, S*0.6, S*0.36, ink=(255,255,255,255), face=False)
save(sm, f'{ROOT}/res/drawable-xxhdpi/ic_notif.png', 72)

# prévia grande para conferir
print('ícones ok')
