"""Run this beside solstice-wheel.html, then use the page it opens. Optional: a port number."""
import json, re, sys, webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
ROOT = Path(__file__).parent
FILES = {  # the only things this server will hand out
    "/": ("solstice-wheel.html", "text/html; charset=utf-8"),
    "/manifest.webmanifest": ("manifest.webmanifest", "application/manifest+json"),
    **{f"/icons/{n}.png": (f"icons/{n}.png", "image/png") for n in (180, 192, 512)},
}

class Handler(BaseHTTPRequestHandler):
    def reply(self, code, body, kind="text/plain; charset=utf-8"):
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body.encode("utf-8") if isinstance(body, str) else body)

    def local(self):
        return self.headers.get("Host") in (f"127.0.0.1:{PORT}", f"localhost:{PORT}")

    def do_GET(self):
        name, kind = FILES.get(self.path, ("", "")) if self.local() else ("", "")
        if name and (ROOT / name).is_file():
            return self.reply(200, (ROOT / name).read_bytes(), kind)
        self.reply(404, "Not found")

    def do_POST(self):
        # the custom header stops other websites from writing files through this server
        if not (self.local() and self.path == "/save" and self.headers.get("X-Wheel") == "1"):
            return self.reply(403, "Refused")
        try:
            data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            folder = Path(data["folder"].strip().strip('"')).expanduser()
            if not data["folder"].strip() or not folder.is_dir():
                return self.reply(400, "That folder does not exist.")
            into, name = data.get("into", []), data["name"]
            if len(into) > 2 or not all(re.fullmatch(r"\w[\w -]{0,30}", part) for part in into):
                return self.reply(400, "Unexpected folder name.")
            if not re.fullmatch(r'\d{4}-\d\d-\d\d [^\\/:*?"<>|\x00-\x1f]+\.md', name) or len(name.encode()) > 240:
                return self.reply(400, "Unexpected file name.")
            folder = folder.joinpath(*into)
            folder.mkdir(parents=True, exist_ok=True)
            target, n = folder / name, 2
            while True:  # "x" refuses to open an existing note, so nothing is ever overwritten
                try:
                    with target.open("x", encoding="utf-8", newline="") as file:
                        file.write(data["text"])
                    break
                except FileExistsError:
                    target, n = folder / f"{name[:-3]} ({n}).md", n + 1
            self.reply(200, "Saved " + "/".join([*into, target.name]))
        except (OSError, ValueError, KeyError, TypeError, AttributeError) as error:
            self.reply(400, f"Could not save: {error}")

try:
    server = HTTPServer(("127.0.0.1", PORT), Handler)
except OSError as error:
    sys.exit(f"Could not use port {PORT}: {error.strerror}. Is an older copy still running? Stop it, or try: python solstice_server.py {PORT + 1}")
print(f"Open http://127.0.0.1:{PORT}  (Ctrl+C to stop)")
webbrowser.open(f"http://127.0.0.1:{PORT}")
server.serve_forever()
