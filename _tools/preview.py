"""Serve this checkout at its GitHub Pages path on loopback only."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory

if __name__ == "__main__":
    with TemporaryDirectory(prefix="cv-preview-") as root:
        path = "Martin-Aleksandrov_CV"
        (Path(root) / path).symlink_to(Path(__file__).resolve().parents[1], target_is_directory=True)
        handler = partial(SimpleHTTPRequestHandler, directory=root)
        with ThreadingHTTPServer(("127.0.0.1", 8751), handler) as server:
            print(f"http://127.0.0.1:8751/{path}/", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
