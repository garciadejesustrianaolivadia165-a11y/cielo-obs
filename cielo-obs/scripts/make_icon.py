"""Genera el ícono de la app con el nombre + matrícula.
Uso: python3 scripts/make_icon.py 20241234
Requiere: pip install pillow
"""
import math, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

MAT = sys.argv[1] if len(sys.argv) > 1 else "MATRICULA"
S = 1024
NAVY_TOP, NAVY_BOT = (20, 36, 66), (8, 14, 30)
GOLD = (242, 193, 78)

def font(size):
    for f in ["DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "Arial Bold.ttf", "arialbd.ttf"]:
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            continue
    return ImageFont.load_default()

def escena(size, fondo=True):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if fondo:
        for y in range(size):
            t = y / size
            c = tuple(int(NAVY_TOP[i] * (1 - t) + NAVY_BOT[i] * t) for i in range(3))
            d.line([(0, y), (size, y)], fill=c + (255,))
        rnd = random.Random(7)
        for _ in range(90):
            x, y = rnd.randint(0, size), rnd.randint(0, int(size * 0.62))
            r = rnd.choice([1, 1, 2, 2, 3])
            d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, rnd.randint(120, 255)))
    return img

def dibujar(img, escala=1.0):
    size = img.size[0]
    d = ImageDraw.Draw(img)
    cx, cy = size / 2, size * 0.38
    R = size * 0.20 * escala
    # luna creciente con brillo
    glow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([cx - R * 1.35, cy - R * 1.35, cx + R * 1.35, cy + R * 1.35], fill=GOLD + (70,))
    glow = glow.filter(ImageFilter.GaussianBlur(size * 0.04))
    img.alpha_composite(glow)
    moon = Image.new("L", img.size, 0)
    md = ImageDraw.Draw(moon)
    md.ellipse([cx - R, cy - R, cx + R, cy + R], fill=255)
    md.ellipse([cx - R * 0.45, cy - R * 1.05, cx + R * 1.45, cy + R * 0.85], fill=0)
    img.paste(Image.new("RGBA", img.size, GOLD + (255,)), (0, 0), moon)
    # estrella de 4 puntas
    def estrella(x, y, r):
        pts = []
        for i in range(8):
            a = math.pi / 4 * i - math.pi / 2
            rr = r if i % 2 == 0 else r * 0.28
            pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
        d.polygon(pts, fill=(255, 244, 214, 255))
    estrella(cx + R * 1.25, cy - R * 0.9, size * 0.05 * escala)
    estrella(cx + R * 1.75, cy + R * 0.15, size * 0.028 * escala)
    # textos
    t1, t2 = "cielo_obs", f"_{MAT}"
    for texto, y, tam, color in [(t1, size * 0.66, 0.135, (232, 238, 248)), (t2, size * 0.80, 0.105, GOLD)]:
        f = font(int(size * tam * escala))
        w = d.textlength(texto, font=f)
        while w > size * 0.86 * escala and f.size > 10:
            f = font(f.size - 4)
            w = d.textlength(texto, font=f)
        d.text((cx - w / 2, y - f.size / 2 if escala == 1 else size / 2 + (y - size / 2) * escala - f.size / 2), texto, font=f, fill=color + (255,))
    return img

# Ícono principal (cuadrado completo)
icon = dibujar(escena(S))
icon.convert("RGB").save("assets/icon.png")
# Ícono adaptativo de Android: contenido dentro de la zona segura (≈66 % central)
fg = Image.new("RGBA", (S, S), (0, 0, 0, 0))
inner = dibujar(escena(S, fondo=False), 1.0).resize((int(S * 0.66), int(S * 0.66)), Image.LANCZOS)
fg.alpha_composite(inner, (int(S * 0.17), int(S * 0.17)))
fg.save("assets/android-icon-foreground.png")
bg = escena(S)
bg.convert("RGB").save("assets/android-icon-background.png")
# Monocromo (Android 13+ íconos temáticos): silueta blanca
alpha = fg.split()[3]
mono = Image.new("RGBA", (S, S), (255, 255, 255, 0))
mono.putalpha(alpha)
mono.save("assets/android-icon-monochrome.png")
icon.resize((48, 48), Image.LANCZOS).convert("RGB").save("assets/favicon.png")
print("Ícono generado para", MAT)

# Actualiza el nombre visible de la app (debajo del ícono) en app.json
import json, pathlib
cfg_path = pathlib.Path("app.json")
cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
cfg["expo"]["name"] = f"cielo_obs_{MAT}"
cfg_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("app.json → name =", cfg["expo"]["name"])
