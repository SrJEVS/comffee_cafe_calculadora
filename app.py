"""Sirve la edición web de Comffee en local con la biblioteca estándar."""

import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


if __name__ == "__main__":
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "8080"))
    directorio = Path(__file__).resolve().parent / "docs"
    handler = partial(SimpleHTTPRequestHandler, directory=str(directorio))
    with ThreadingHTTPServer((host, port), handler) as servidor:
        print(f"Comffee: http://{host}:{port}", flush=True)
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            pass

