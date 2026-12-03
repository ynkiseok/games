#!/usr/bin/env python3
"""RETRO FUTSAL - LAN relay server (ADR-007). Python 3 standard library only.

Run:  python3 lan/lan_server.py [port]
Then everyone on the same Wi-Fi / office network opens the printed http://IP:PORT address.
The server only serves the game file and relays messages; game rules run in the host's browser.
"""
import base64, hashlib, json, os, socket, struct, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'index.html')
GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
MAX_FRAME = 1 << 20

peers = {}            # id -> Client
peers_lock = threading.Lock()
urls = []


class Client:
    def __init__(self, sock, rf):
        self.sock = sock
        self.rf = rf
        self.id = None
        self.wlock = threading.Lock()
        self.alive = True

    def send(self, text, opcode=1):
        data = text.encode('utf-8') if isinstance(text, str) else text
        n = len(data)
        if n < 126:
            head = struct.pack('!BB', 0x80 | opcode, n)
        elif n < 65536:
            head = struct.pack('!BBH', 0x80 | opcode, 126, n)
        else:
            head = struct.pack('!BBQ', 0x80 | opcode, 127, n)
        try:
            with self.wlock:
                self.sock.sendall(head + data)
        except OSError:
            self.alive = False


def recv_exact(rf, n):
    buf = rf.read(n) if n else b''
    if len(buf) < n:
        raise ConnectionError
    return buf


def read_frame(rf):
    b1, b2 = recv_exact(rf, 2)
    fin, opcode, masked, n = b1 & 0x80, b1 & 0x0F, b2 & 0x80, b2 & 0x7F
    if n == 126:
        n = struct.unpack('!H', recv_exact(rf, 2))[0]
    elif n == 127:
        n = struct.unpack('!Q', recv_exact(rf, 8))[0]
    if n > MAX_FRAME:
        raise ConnectionError
    mask = recv_exact(rf, 4) if masked else b'\0\0\0\0'
    data = bytearray(recv_exact(rf, n))
    for i in range(n):
        data[i] ^= mask[i & 3]
    return fin, opcode, bytes(data)


def route(cl, text):
    parts = text.split('|', 3)
    kind = parts[0]
    if kind == 'reg' and len(parts) >= 2 and cl.id is None:
        pid = parts[1][:64]
        with peers_lock:
            if pid in peers or not pid:
                taken = True
            else:
                taken = False
                peers[pid] = cl
                cl.id = pid
        cl.send(('err|unavailable-id|' if taken else 'reg|') + pid)
        return
    if cl.id is None or len(parts) < 3:
        return
    to, cid = parts[1], parts[2]
    with peers_lock:
        dst = peers.get(to)
    if kind == 'conn':
        if dst is None:
            cl.send('err|peer-unavailable|%s|%s' % (to, cid))
        else:
            dst.send('conn|%s|%s' % (cl.id, cid))
            cl.send('open|%s|%s' % (to, cid))
    elif kind == 'msg' and len(parts) == 4 and dst is not None:
        dst.send('msg|%s|%s|%s' % (cl.id, cid, parts[3]))
    elif kind == 'close' and dst is not None:
        dst.send('close|%s|%s' % (cl.id, cid))


def ws_loop(cl):
    frags = b''
    try:
        while cl.alive:
            fin, op, data = read_frame(cl.rf)
            if op == 8:
                cl.send(b'', 8)
                break
            if op == 9:
                cl.send(data, 10)
                continue
            if op in (1, 2, 0):
                frags += data
                if len(frags) > MAX_FRAME:
                    break
                if fin:
                    route(cl, frags.decode('utf-8', 'replace'))
                    frags = b''
    except (OSError, ConnectionError, struct.error, ValueError):
        pass
    finally:
        cl.alive = False
        gone = None
        with peers_lock:
            if cl.id is not None and peers.get(cl.id) is cl:
                del peers[cl.id]
                gone = cl.id
            others = list(peers.values())
        if gone:
            for o in others:
                o.send('gone|' + gone)
        try:
            cl.sock.close()
        except OSError:
            pass


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    def send_body(self, code, ctype, body):
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split('?', 1)[0]
        if path == '/ws' and self.headers.get('Upgrade', '').lower() == 'websocket':
            key = self.headers.get('Sec-WebSocket-Key', '')
            acc = base64.b64encode(hashlib.sha1((key + GUID).encode()).digest()).decode()
            self.send_response(101, 'Switching Protocols')
            self.send_header('Upgrade', 'websocket')
            self.send_header('Connection', 'Upgrade')
            self.send_header('Sec-WebSocket-Accept', acc)
            self.end_headers()
            self.wfile.flush()
            self.close_connection = True
            self.connection.settimeout(None)
            ws_loop(Client(self.connection, self.rfile))
            return
        if path in ('/', '/index.html', '/src/', '/src/index.html'):
            try:
                with open(GAME, 'rb') as f:
                    body = f.read()
            except OSError:
                return self.send_body(500, 'text/plain; charset=utf-8', b'src/index.html not found')
            return self.send_body(200, 'text/html; charset=utf-8', body)
        if path == '/lan.json':
            return self.send_body(200, 'application/json', json.dumps({'lan': True, 'urls': urls}).encode())
        self.send_body(404, 'text/plain; charset=utf-8', b'not found')


def lan_ips():
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('10.255.255.255', 1))   # no packet is sent; picks the default interface
        ips.add(s.getsockname()[0])
        s.close()
    except OSError:
        pass
    try:
        for ip in socket.gethostbyname_ex(socket.gethostname())[2]:
            ips.add(ip)
    except OSError:
        pass
    return sorted(ip for ip in ips if not ip.startswith('127.') and not ip.startswith('169.254.'))


def main():
    ports = [int(sys.argv[1])] if len(sys.argv) > 1 else list(range(8080, 8091))
    srv = None
    for port in ports:
        try:
            srv = ThreadingHTTPServer(('0.0.0.0', port), Handler)
            break
        except OSError:
            continue
    if srv is None:
        print('Could not open a port (%s).' % ports)
        sys.exit(1)
    srv.daemon_threads = True
    port = srv.server_address[1]
    urls[:] = ['http://%s:%d' % (ip, port) for ip in lan_ips()]
    print('=' * 60)
    print(' RETRO FUTSAL  LAN server  (keep this window open)')
    print('=' * 60)
    print(' This PC      : http://localhost:%d' % port)
    for u in urls:
        print(' Same network : ' + u)
    print(' Stop: Ctrl+C')
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
