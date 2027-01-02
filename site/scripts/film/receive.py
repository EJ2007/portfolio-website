# Saves pictures sent by the local test page. Only listens on this computer.
import http.server, os, re, sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)


class H(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def reply(self, code):
        self.send_response(code)
        self.send_header("Access-Control-Allow-Origin", "http://localhost:3100")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_OPTIONS(self):
        self.reply(204)

    def do_POST(self):
        data = self.rfile.read(int(self.headers["Content-Length"]))
        name = self.path.strip("/")
        if self.headers.get("Origin") != "http://localhost:3100" or not re.fullmatch(
            r"[a-z0-9-]+(/[a-z0-9-]+)?\.(jpg|png|webp|json)", name
        ):
            return self.reply(403)
        path = os.path.join(OUT, name)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "wb") as f:
            f.write(data)
        self.reply(204)

    def log_message(self, *a):
        pass


http.server.ThreadingHTTPServer(("127.0.0.1", 9137), H).serve_forever()
