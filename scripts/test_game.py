"""Browser regression smoke tests. Run with a local HTTP server and Chromium."""
import os, threading, functools
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/lemogotchi.html'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url); page.wait_for_function("!document.getElementById('startupFallback')")
    background=page.evaluate("getComputedStyle(document.body).backgroundImage")
    assert background == 'radial-gradient(at center top, rgb(40, 102, 75), rgb(18, 60, 45) 65%)' or background == 'radial-gradient(ellipse at center top, rgb(40, 102, 75), rgb(18, 60, 45) 65%)', background
    assert page.evaluate("Array.from(document.styleSheets).some(s => s.href && s.href.endsWith('/lemogotchi-rc11.css') && s.cssRules.length > 0)")
    assert page.evaluate('s.stage===0 && s.coins===100 && names.length===6')
    assert page.evaluate('valid(fresh()) && !valid({...fresh(),coins:-1}) && !valid({...fresh(),stage:7})')
    assert page.evaluate('completion()<100 && stages.length===7 && places.length===15')
    assert page.evaluate('save()')
    page.evaluate('s.coins=137; save()')
    page.reload(); page.wait_for_function("!document.getElementById('startupFallback')")
    assert page.evaluate('s.coins===137')
    assert page.evaluate('backups(KEY).length<=3')
    assert page.evaluate('shouldReturnHome(600000,0,false) && !shouldReturnHome(599999,0,false)')
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS: startup, fresh state, validation, completion baseline, save/reload, recovery limit, session rule')
