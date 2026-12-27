#!/bin/sh
# Joins src/ into index.html (the version that installs on an iPad), sw.js, and out/artifact.html (the claude.ai page)
cd "$(dirname "$0")" && python3 - <<'P'
import base64, hashlib, os
r = lambda f: open('src/' + f).read()
digits = "@font-face{font-family:'Round Digits';src:url(data:font/woff2;base64," + base64.b64encode(open('fonts/round-digits.woff2', 'rb').read()).decode() + ") format('woff2');font-weight:200 1000;unicode-range:U+30-39}\n"
def page(head, css, installed):
    js = f'const INSTALLED = {installed};\n' + '\n'.join(map(r, ['glyphs.js', 'music.js', 'ear.js', 'sheet.js', 'sound.js', 'app.js']))
    return r('page.html').replace('<!--HEAD-->', head).replace('/*CSS*/', digits + css + r('style.css')).replace('/*JS*/', js)
os.makedirs('out', exist_ok=True)
open('out/artifact.html', 'w').write(page('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Rethink+Sans:wght@400;600;800&display=swap">', '', 'false'))
html = page('<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icons/180.png"><link rel="icon" href="icons/192.png"><meta name="theme-color" content="#c8152c">',
  "@font-face{font-family:'Rethink Sans';src:url(fonts/rethink-sans.woff2) format('woff2');font-weight:400 800;font-display:swap}\n", 'true')
open('index.html', 'w').write(html)
open('sw.js', 'w').write(r('sw.js').replace('VERSION', hashlib.sha1((html + r('sw.js')).encode()).hexdigest()[:10]))
P
