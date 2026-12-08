"""Sirve la edición web de Comffee en local con la biblioteca estándar."""

import os
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit


def render_index(directorio):
    plantilla = (directorio / "index.html").read_text(encoding="utf-8-sig")
    _, _, html = plantilla.split("---\n", 2)
    revision = sha256()
    for recurso in ("app.css", "app.js", "recetas.js", "comffee-mark.svg"):
        revision.update((directorio / recurso).read_bytes())
    return html.replace("{{ site.github.build_revision }}", revision.hexdigest()[:12])


class ComffeeHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        if urlsplit(self.path).path in ("/", "/index.html"):
            contenido = render_index(Path(self.directory)).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(contenido)))
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            return BytesIO(contenido)
        return super().send_head()


if __name__ == "__main__":
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "8080"))
    directorio = Path(__file__).resolve().parent / "docs"
    handler = partial(ComffeeHandler, directory=str(directorio))
    with ThreadingHTTPServer((host, port), handler) as servidor:
        print(f"Comffee: http://{host}:{port}", flush=True)
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            pass

