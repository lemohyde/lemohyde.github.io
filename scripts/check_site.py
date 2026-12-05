"""Offline checks for local references, metadata and JavaScript syntax."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import json, subprocess, tempfile, re
import xml.etree.ElementTree as ET
ROOT = Path(__file__).resolve().parents[1]
errors=[]
class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.refs=[]; self.ids=set(); self.canon=[]; self.scripts=[]; self.script=None
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if a.get('id'): self.ids.add(a['id'])
        for key in ('href','src','poster'):
            if a.get(key): self.refs.append(a[key])
        if tag=='link' and a.get('rel')=='canonical': self.canon.append(a.get('href'))
        if tag=='script' and not a.get('src'): self.script=[a.get('type',''), '']
    def handle_data(self,data):
        if self.script is not None: self.script[1]+=data
    def handle_endtag(self,tag):
        if tag=='script' and self.script is not None: self.scripts.append(self.script); self.script=None
pages={}
for p in ROOT.glob('*.html'):
    parser=Page(); parser.feed(p.read_text()); pages[p]=parser
    for typ,code in parser.scripts:
        try:
            if typ=='application/ld+json': json.loads(code)
            elif typ in ('','text/javascript','application/javascript','module'):
                with tempfile.NamedTemporaryFile(mode='w',suffix='.mjs' if typ=='module' else '.js') as f:
                    f.write(code); f.flush(); subprocess.run(['node','--check',f.name],check=True,capture_output=True,text=True)
        except (ValueError,subprocess.CalledProcessError) as e: errors.append(f'{p.name}: invalid inline script: {e}')
for p,parser in pages.items():
    for ref in parser.refs:
        u=urlsplit(ref)
        if u.scheme and u.scheme not in ('http','https'): continue
        if u.netloc and u.netloc not in ('lemohyde.com','www.lemohyde.com','lemohyde.github.io'): continue
        target=(ROOT/unquote(u.path.lstrip('/')) if u.path.startswith('/') or u.netloc else p.parent/unquote(u.path)) if u.path else (ROOT/'index.html' if u.netloc else p)
        if target.is_dir(): target=target/'index.html'
        if not target.is_file(): errors.append(f'{p.name}: missing {ref}')
        elif u.fragment and target.resolve() in pages and unquote(u.fragment) not in pages[target.resolve()].ids: errors.append(f'{p.name}: missing anchor {ref}')
for p in ROOT.rglob('*.js'):
    if subprocess.run(['node','--check',str(p)],capture_output=True).returncode: errors.append(f'{p}: invalid JavaScript')
ns='{http://www.sitemaps.org/schemas/sitemap/0.9}'
urls=[e.text for e in ET.parse(ROOT/'sitemap.xml').iter(ns+'loc')]
expected={'https://lemohyde.com/'+('' if p.name=='index.html' else p.name) for p in pages if p.name!='404.html'}
if set(urls)!=expected or len(urls)!=len(set(urls)): errors.append('Sitemap does not match public pages')
for p,parser in pages.items():
    if p.name!='404.html' and parser.canon!=['https://lemohyde.com/'+('' if p.name=='index.html' else p.name)]: errors.append(f'{p.name}: incorrect canonical')
for name in ('404.html','index.html','about.html','photos.html','community.html','media-kit.html','contact.html','privacy.html','robots.txt','CNAME'):
    if not (ROOT/name).is_file(): errors.append(f'Missing {name}')
if errors: raise SystemExit('\n'.join(errors))
print(f'PASS: {len(pages)} HTML pages, local links and anchors, scripts, canonical URLs and sitemap')
