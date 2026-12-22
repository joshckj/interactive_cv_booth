"""Tiny local server for the booth. Camera access (getUserMedia) only works on
localhost / https, so we bind to 127.0.0.1 and open the browser for you."""
import functools
import http.server
import os
import sys
import threading
import webbrowser

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend")


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".mjs": "text/javascript",
        ".js": "text/javascript",
        ".wasm": "application/wasm",
        ".task": "application/octet-stream",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")  # always fresh while testing
        super().end_headers()

    def log_message(self, fmt, *args):
        pass  # keep the terminal quiet


handler = functools.partial(Handler, directory=root)
url = f"http://localhost:{port}"

try:
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
except OSError as e:
    sys.exit(f"Could not bind port {port}: {e}\nTry: make up PORT=8080")

print(f"Booth running at {url}  (Ctrl+C to stop)")
threading.Timer(0.6, lambda: webbrowser.open(url)).start()
try:
    server.serve_forever()
except KeyboardInterrupt:
    print("\nbye!")
finally:
    server.server_close()
