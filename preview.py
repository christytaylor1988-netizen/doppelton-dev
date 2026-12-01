#!/usr/bin/env python3
"""Loopback-only preview. No dependencies, downloads, or external access."""
import http.server, os, pathlib, threading, webbrowser
os.chdir(pathlib.Path(__file__).resolve().parent)
class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
try:
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 4328), Handler)
except OSError:
    print('Port 4328 is already in use. If DOPPELTON is already running, open http://127.0.0.1:4328/ . Close that preview before launching again.')
    raise SystemExit(1)
url = f'http://127.0.0.1:{server.server_port}/'
print(f'DOPPELTON — V0.3.3 development\n{url}\nKeep this window open. Press Control-C to stop.', flush=True)
threading.Timer(.4, lambda: webbrowser.open(url)).start()
try: server.serve_forever()
except KeyboardInterrupt: pass
finally: server.server_close()
