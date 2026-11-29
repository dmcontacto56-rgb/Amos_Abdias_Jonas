"""Revisa que content.json sea válido y que existan los archivos que usa la clase:  python verificar.py"""
import json, os, sys
try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass
d = os.path.dirname(os.path.abspath(__file__))
try:
    C = json.load(open(os.path.join(d, 'content.json'), encoding='utf-8'))
except Exception as e:
    sys.exit(f'✗ content.json inválido: {e}')
pendientes = set(C.get('pending', []))
falta, avisos = [], []
for k, v in C['meta'].items():
    if not os.path.exists(os.path.join(d, v)):
        (avisos if k in pendientes else falta).append(f"{k}: {v}")
for f in ('index.html', 'style.css', 'main.js', 'audio.js', 'cursor.js', 'effects.js',
          'cielo.js', 'orbitimages.js', 'orbitimages.css', 'scrollstack.js', 'scrollstack.css'):
    if not os.path.exists(os.path.join(d, f)): falta.append(f)
print('Tarjetas:', len(C['cards']), '| Senda:', len(C['senda']), '| Relaciona:', len(C['match']),
      '| ¿Qué harías?:', len(C['apply']), '| Misiones:', len(C['week']))
if avisos:
    print('⚠ Imágenes pendientes (la página usa un degradado mientras no estén):'); [print('  -', x) for x in avisos]
if falta:
    print('✗ Faltan archivos (súbelos al repositorio con ese nombre exacto):'); [print('  -', x) for x in falta]; sys.exit(1)
print('✓ Todo listo para subir a GitHub Pages' + (' (faltan imágenes pendientes)' if avisos else ''))
