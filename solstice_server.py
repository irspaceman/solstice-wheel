"""Run this beside solstice-wheel.html, then use the page it opens. Optional: a port number."""
import json, re, sys, webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
PAGE = Path(__file__).with_name("solstice-wheel.html")
ASSETS = {".css": "text/css", ".js": "text/javascript"}

class Handler(BaseHTTPRequestHandler):
    def reply(self, code, body, kind="text/plain"):
        self.send_response(code)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body.encode("utf-8") if isinstance(body, str) else body)

    def local(self):
        return self.headers.get("Host") in (f"127.0.0.1:{PORT}", f"localhost:{PORT}")

    def do_GET(self):
        if self.local() and self.path == "/":
            return self.reply(200, PAGE.read_bytes(), "text/html")
        # only plain file names inside assets/, so nothing else on the computer is reachable
        asset = re.fullmatch(r"/assets/([a-z0-9.]+)", self.path)
        file = PAGE.parent / "assets" / asset[1] if asset else None
        if self.local() and file and file.suffix in ASSETS and file.is_file():
            return self.reply(200, file.read_bytes(), ASSETS[file.suffix])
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
            if not re.fullmatch(r"solstice-[0-9T-]+\.md", data["name"]):
                return self.reply(400, "Unexpected file name.")
            target, n = folder / data["name"], 2
            while target.exists():  # never overwrite an existing note
                target = folder / f"{data['name'][:-3]}-{n}.md"
                n += 1
            target.write_text(data["text"], encoding="utf-8")
            self.reply(200, f"Saved {target.name}")
        except (OSError, ValueError, KeyError) as error:
            self.reply(400, f"Could not save: {error}")

try:
    server = HTTPServer(("127.0.0.1", PORT), Handler)
except OSError as error:
    sys.exit(f"Could not use port {PORT}: {error.strerror}. Is an older copy still running? Stop it, or try: python solstice_server.py {PORT + 1}")
print(f"Open http://127.0.0.1:{PORT}  (Ctrl+C to stop)")
webbrowser.open(f"http://127.0.0.1:{PORT}")
server.serve_forever()
