"""Generate a deterministic branded QR SVG; qrcode/Pillow are build tools only.

Install tools in a temporary venv, or expose them through PYTHONPATH.
The encoded URL is deliberately the landing page, not the APK or marketplace.
"""
import base64
import io
from pathlib import Path

import qrcode
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
URL = 'https://mamihub.shop'
qr = qrcode.QRCode(version=4, error_correction=qrcode.constants.ERROR_CORRECT_H,
                   box_size=1, border=0)
qr.add_data(URL)
qr.make(fit=False)
matrix = qr.get_matrix()
size = len(matrix)
module = 1000 / (size + 8)
offset = 100 + 4 * module  # At least four untouched white modules on every side.

logo = Image.open(ROOT / 'public/assets/brand/logos/LOGO MAMIHUB-07.webp').convert('RGBA')
buffer = io.BytesIO()
logo.save(buffer, format='PNG')
logo_uri = 'data:image/png;base64,' + base64.b64encode(buffer.getvalue()).decode('ascii')

parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200" role="img" aria-labelledby="title desc">',
         '<title id="title">MamiHub — QR màu hồng</title>',
         '<desc id="desc">Quét mã để mở https://mamihub.shop. Logo MamiHub 07 ở giữa.</desc>',
         '<rect width="1200" height="1200" rx="76" fill="#FFF7F9"/>',
         '<rect x="24" y="24" width="1152" height="1152" rx="60" fill="white" stroke="#FBD8E0" stroke-width="3"/>',
         '<g fill="#C7446B">']
finders = [(0, 0), (size - 7, 0), (0, size - 7)]
for row in range(size):
    for col in range(size):
        if not matrix[row][col] or any(x <= col < x + 7 and y <= row < y + 7 for x, y in finders):
            continue
        parts.append(f'<rect x="{offset + col * module:.4f}" y="{offset + row * module:.4f}" width="{module:.4f}" height="{module:.4f}" rx="{module * .23:.4f}"/>')
parts.append('</g>')
for x, y in finders:
    for inset, width, color, radius in [(0, 7, '#C7446B', 1.45), (1, 5, 'white', .95), (2, 3, '#B8325B', .65)]:
        parts.append(f'<rect x="{offset + (x + inset) * module:.4f}" y="{offset + (y + inset) * module:.4f}" width="{width * module:.4f}" height="{width * module:.4f}" rx="{radius * module:.4f}" fill="{color}"/>')

# H correction and a small central plate leave all finder/timing/alignment patterns intact.
plate = 9 * module
start = (1200 - plate) / 2
parts.extend([
    f'<rect x="{start:.4f}" y="{start:.4f}" width="{plate:.4f}" height="{plate:.4f}" rx="30" fill="white"/>',
    f'<rect x="{start + 4:.4f}" y="{start + 4:.4f}" width="{plate - 8:.4f}" height="{plate - 8:.4f}" rx="26" fill="white" stroke="#FBD8E0" stroke-width="2"/>',
    f'<image href="{logo_uri}" x="{start:.4f}" y="{start:.4f}" width="{plate:.4f}" height="{plate:.4f}" preserveAspectRatio="xMidYMid meet"/>',
    '</svg>',
])
output = ROOT / 'public/assets/qr/mamihub-landing-pink-07-v1.svg'
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text('\n'.join(parts), encoding='utf-8')
print(f'Generated {output.name}: {size}x{size}, H correction, {URL}')
