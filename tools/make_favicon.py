"""가사 독음 달기 파비콘: 주황 둥근 사각형 + 굵은 흰 ♫ (16px에서도 읽히게 단순·고대비)."""
import math
from PIL import Image, ImageDraw

S = 1024            # 작업 해상도 (64 격자 x 16)
K = S / 64
ORANGE = (37, 99, 235, 255)
WHITE = (255, 255, 255, 255)


def P(x, y):                       # 글자 영역을 10% 키우고 세로 중앙 정렬
    return ((32 + (x - 32.5) * 1.1) * K, (32 + (y - 30) * 1.1) * K)


def ellipse_poly(cx, cy, rx, ry, deg, n=90):
    a = math.radians(deg)
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x, y = rx * math.cos(t), ry * math.sin(t)
        pts.append(P(cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a)))
    return pts


def draw(size, with_tile=True):
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if with_tile:
        d.rounded_rectangle((0, 0, S - 1, S - 1), radius=int(15 * K), fill=ORANGE)
    # 음표 머리 두 개
    d.polygon(ellipse_poly(19.5, 46, 10, 7.5, -22), fill=WHITE)
    d.polygon(ellipse_poly(42.5, 40, 10, 7.5, -22), fill=WHITE)
    # 기둥
    d.rectangle((P(26.5, 15)[0], P(26.5, 15)[1], P(32.5, 46)[0], P(32.5, 46)[1]), fill=WHITE)
    d.rectangle((P(49.5, 9)[0], P(49.5, 9)[1], P(55.5, 40)[0], P(55.5, 40)[1]), fill=WHITE)
    # 위쪽 굵은 빔
    d.polygon([P(26.5, 13), P(55.5, 6.5), P(55.5, 17.5), P(26.5, 24)], fill=WHITE)
    return im.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    out = "public/"
    big = draw(512)
    big.save(out + "favicon.png") if False else None
    draw(256).save(out + "favicon.png")
    draw(192).save(out + "icon-192.png")
    draw(512).save(out + "icon-512.png")
    draw(256).save(out + "favicon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    draw(256).save("../dokeum/icon.png")
    draw(256).save("../dokeum/icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    # 미리보기: 흰 배경 / 어두운 배경, 256·64·32·16 및 16px 확대
    bg = Image.new("RGBA", (640, 330), (255, 255, 255, 255))
    dk = Image.new("RGBA", (640, 120), (40, 44, 52, 255))
    bg.paste(dk, (0, 210))
    t = draw(256); bg.paste(t, (10, 10), t)
    x = 290
    for s in (64, 32, 16):
        t = draw(s); bg.paste(t, (x, 30), t); bg.paste(t, (x, 235), t); x += s + 24
    t = draw(16).resize((128, 128), Image.NEAREST); bg.paste(t, (290, 90), t)
    bg.save("C:/Users/nick3/AppData/Local/Temp/fav_preview2.png")
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
           '<rect width="64" height="64" rx="15" fill="#2563eb"/>'
           '<g fill="#fff" transform="translate(32 32) scale(1.1) translate(-32.5 -30)">'
           '<ellipse cx="19.5" cy="46" rx="10" ry="7.5" transform="rotate(-22 19.5 46)"/>'
           '<ellipse cx="42.5" cy="40" rx="10" ry="7.5" transform="rotate(-22 42.5 40)"/>'
           '<rect x="26.5" y="15" width="6" height="31"/><rect x="49.5" y="9" width="6" height="31"/>'
           '<polygon points="26.5,13 55.5,6.5 55.5,17.5 26.5,24"/></g></svg>')
    open("public/favicon.svg", "w", encoding="utf-8").write(svg)
    open("favicon_svg.txt", "w", encoding="utf-8").write(svg)
    print("ok")
