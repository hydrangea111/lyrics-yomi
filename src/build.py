"""public/index.html 생성: 템플릿 + 스크립트 + 인라인 SVG 파비콘 (make_favicon.py 먼저 실행)"""
import urllib.parse
svg = open('favicon_svg.txt', encoding='utf-8').read()
uri = 'data:image/svg+xml,' + urllib.parse.quote(svg, safe="/:=' ,()")
fav = ('<link rel="icon" type="image/svg+xml" href="%s">\n'
       '<link rel="icon" href="favicon.ico" sizes="any">\n'
       '<link rel="icon" type="image/png" href="favicon.png">\n'
       '<link rel="apple-touch-icon" href="icon-192.png">' % uri)
t = open('src/index.template.html', encoding='utf-8').read()
t = t.replace('{{FAV}}', fav).replace('{{SCRIPT}}', open('src/ui_script2.js', encoding='utf-8').read())
open('public/index.html', 'w', encoding='utf-8').write(t)
print('built', len(t))
