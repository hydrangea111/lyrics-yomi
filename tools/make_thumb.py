"""허브 카드 썸네일 (720x450): 앱 화면 모형. 일본어/영어/중국어 예시 줄 + 한글 독음."""
import sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, ".")
from make_favicon import draw as icon

W, H = 720, 450
ORANGE = (255, 107, 0)
im = Image.new("RGB", (W, H), (255, 248, 242))
d = ImageDraw.Draw(im)
F = "C:/Windows/Fonts/"
jp = lambda s: ImageFont.truetype(F + "YuGothB.ttc", s)
kr = lambda s: ImageFont.truetype(F + "malgunbd.ttf", s)
krr = lambda s: ImageFont.truetype(F + "malgun.ttf", s)

# 상단 바
d.rectangle((0, 0, W, 78), fill=ORANGE)
ic = icon(52)
im.paste(ic, (28, 13), ic)
d.rounded_rectangle((28, 13, 80, 65), radius=12, outline=(255, 255, 255), width=3)
d.text((98, 39), "가사 독음 달기", font=kr(34), fill=(255, 255, 255), anchor="lm")

# 카드 두 개
def card(x, y, w, h):
    d.rounded_rectangle((x, y, x + w, y + h), radius=16, fill=(255, 255, 255), outline=(240, 221, 207), width=2)

card(28, 94, 664, 300)
rows = [
    ("今日は君に会いたい", "쿄우와 키미니 아이타이", jp),
    ("I love you baby", "아이 러브 유 베이비", kr),
    ("月亮代表我的心", "웨량다이뱌오워더신", jp),
    ("Je t'aime, mon amour", "즈 템, 몽 아무르", kr),
]
y = 106
for src, yomi, font in rows:
    d.text((56, y), src, font=font(22) if font is jp else krr(22), fill=(150, 130, 115))
    d.text((56, y + 28), yomi, font=kr(28), fill=(36, 26, 18))
    y += 70
# 언어 칩
chips = ["일본어", "중국어", "광동어", "영어", "러·스·포·이·프"]
x = 28
for c in chips:
    w = int(d.textlength(c, font=kr(17))) + 26
    d.rounded_rectangle((x, 406, x + w, 434), radius=14, fill=ORANGE)
    d.text((x + w / 2, 420), c, font=kr(17), fill=(255, 255, 255), anchor="mm")
    x += w + 8
im = im.crop((0, 0, W, H))
im.save(sys.argv[1] if len(sys.argv) > 1 else "thumb.png")
print("ok")
