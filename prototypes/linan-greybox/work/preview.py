"""User-launched local review server. No external network or asset uploads."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import webbrowser

directory=Path(__file__).resolve().parents[1]/'dist'
handler=partial(SimpleHTTPRequestHandler,directory=str(directory))
try:
    server=ThreadingHTTPServer(('127.0.0.1',4184),handler)
except OSError:
    server=ThreadingHTTPServer(('127.0.0.1',0),handler)
url=f'http://127.0.0.1:{server.server_port}/'
print('元夕・臨安｜灰盒擺位原型',flush=True)
print('本機預覽：'+url,flush=True)
print('關閉此終端機視窗或按 Ctrl+C，即可停止預覽。',flush=True)
threading.Timer(.7,lambda:webbrowser.open(url)).start()
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
