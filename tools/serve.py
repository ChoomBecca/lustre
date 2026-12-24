#!/usr/bin/env python3
"""Local preview that never caches, so changes show up after a normal reload.

  python3 tools/serve.py [port]
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *args):
        pass


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
server = ThreadingHTTPServer(('', port), partial(Handler, directory=Path(__file__).resolve().parent.parent))
print(f'http://localhost:{port}  (stop with Ctrl+C)', flush=True)
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
