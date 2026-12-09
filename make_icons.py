# -*- coding: utf-8 -*-
# Генерация иконок PWA: тёмный фон + glyph раскрытой книги + фиолетовая
# подчёркивающая линия (фрагмент) + розовая точка-аннотация.
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '.pylibs'))
from PIL import Image, ImageDraw

def make_icon(size, path):
    s = size / 512.0
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.225), fill=(21, 21, 28, 255))

    def P(x, y):
        return (x * s, y * s)

    # Раскрытая книга: две страницы
    left = [P(116, 178), P(250, 198), P(250, 346), P(116, 326)]
    right = [P(396, 178), P(262, 198), P(262, 346), P(396, 326)]
    d.polygon(left, fill=(255, 255, 255))
    d.polygon(right, fill=(243, 239, 252))
    d.line([P(256, 198), P(256, 346)], fill=(208, 198, 234), width=int(6 * s))
    # Строки текста на страницах
    for i in range(4):
        y = 226 + i * 28
        d.line([P(140, y), P(224, y + 6)], fill=(162, 152, 192), width=int(7 * s))
        d.line([P(288, y + 6), P(372, y)], fill=(162, 152, 192), width=int(7 * s))
    # Фиолетовая линия-подчёркивание (карандашный фрагмент)
    d.rounded_rectangle([P(150, 384), P(362, 408)], radius=int(12 * s), fill=(167, 139, 250))
    # Розовая точка-аннотация
    d.ellipse([P(330, 118), P(398, 186)], fill=(209, 106, 148))
    img.save(path)
    print('wrote', path, size)

make_icon(192, 'icon-192.png')
make_icon(512, 'icon-512.png')