from PIL import Image, ImageDraw, ImageFont
import math, random

W, H = 1200, 630
img = Image.new("RGB", (W, H), (11, 14, 10))
d = ImageDraw.Draw(img, "RGBA")
random.seed(7)

# dusk sky gradient
for y in range(H):
    t = y / H
    r = int(24 + 90 * t); g = int(34 + 62 * t); b = int(38 + 22 * t)
    d.line([(0, y), (W, y)], fill=(r, g, b))
# sun glow
for rad in range(260, 0, -20):
    d.ellipse([820-rad, 300-rad, 820+rad, 300+rad], fill=(224, 164, 88, 10))
d.ellipse([760, 240, 880, 360], fill=(232, 190, 120, 255))
# mountains
d.polygon([(0,430),(180,300),(340,420),(520,290),(700,430),(880,320),(1040,430),(1200,340),(1200,630),(0,630)], fill=(38,48,36,255))
d.polygon([(0,500),(220,400),(430,500),(640,395),(860,505),(1030,425),(1200,500),(1200,630),(0,630)], fill=(24,32,22,255))
# buildings silhouette
for x, w, h in [(60,90,150),(170,70,110),(980,90,170),(1080,80,120),(880,60,95)]:
    d.rectangle([x, 560-h, x+w, 560], fill=(14,18,13,255))
    for _ in range(14):
        wx, wy = x+random.randint(8,w-16), 560-h+random.randint(10,h-18)
        d.rectangle([wx,wy,wx+7,wy+9], fill=(224,164,88,200))
d.rectangle([0,555,W,H], fill=(12,16,11,255))

# big scope circle
cx, cy, R = 600, 315, 275
d.ellipse([cx-R-14, cy-R-14, cx+R+14, cy+R+14], fill=(8,10,8,255), outline=(232,220,192,255), width=5)
# scope interior: lighter field
d.ellipse([cx-R, cy-R, cx+R, cy+R], fill=(58,72,48,255))
mask = Image.new("L", (W, H), 0)
ImageDraw.Draw(mask).ellipse([cx-R, cy-R, cx+R, cy+R], fill=255)
layer = Image.new("RGBA", (W, H), (0,0,0,0))
ld = ImageDraw.Draw(layer)
for y in range(cy-R, cy+R):
    t = (y-(cy-R))/(2*R)
    ld.line([(cx-R, y),(cx+R, y)], fill=(int(70+40*t), int(88+30*t), int(52+18*t), 90))
img.paste(Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB"), (0,0), mask)
d = ImageDraw.Draw(img, "RGBA")
# distant hill inside scope
d.polygon([(cx-R,cy+90),(cx-120,cy+10),(cx+20,cy+80),(cx+150,cy+5),(cx+R,cy+90),(cx+R,cy+R),(cx-R,cy+R)], fill=(34,44,30,255))
# small distant soldier silhouette near crosshair
sx, sy, s = cx+38, cy+52, 1.0
col = (16,20,14,255)
d.ellipse([sx-13*s, sy-58*s, sx+13*s, sy-32*s], fill=col)          # helmet/head
d.rectangle([sx-17*s, sy-36*s, sx+17*s, sy+8*s], fill=col)           # torso/vest
d.line([(sx-8*s, sy+8*s),(sx-16*s, sy+52*s)], fill=col, width=11)    # legs
d.line([(sx+8*s, sy+8*s),(sx+18*s, sy+52*s)], fill=col, width=11)
d.line([(sx-14*s, sy-28*s),(sx+34*s, sy-44*s)], fill=col, width=8)   # rifle arm
d.line([(sx+10*s, sy-40*s),(sx+62*s, sy-56*s)], fill=col, width=6)   # rifle
# crosshair
d.line([(cx-R, cy),(cx-28, cy)], fill=(10,12,10,255), width=4)
d.line([(cx+28, cy),(cx+R, cy)], fill=(10,12,10,255), width=4)
d.line([(cx, cy-R),(cx, cy-28)], fill=(10,12,10,255), width=4)
d.line([(cx, cy+28),(cx, cy+R)], fill=(10,12,10,255), width=4)
for i in range(-4, 5):
    if i == 0: continue
    d.line([(cx+i*46, cy-9),(cx+i*46, cy+9)], fill=(10,12,10,255), width=3)
    d.line([(cx-9, cy+i*46),(cx+9, cy+i*46)], fill=(10,12,10,255), width=3)
d.ellipse([cx-5, cy-5, cx+5, cy+5], fill=(192,57,43,255))
# scope ring redraw on top
d.ellipse([cx-R, cy-R, cx+R, cy+R], outline=(8,10,8,255), width=22)
d.ellipse([cx-R-12, cy-R-12, cx+R+12, cy+R+12], outline=(232,220,192,255), width=4)

img.save("og-image.png")
# favicon: scope crop
icon = img.crop((cx-250, cy-250, cx+250, cy+250)).resize((512, 512))
icon.save("icon.png")
print("saved og-image.png icon.png")
