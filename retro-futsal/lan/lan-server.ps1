# RETRO FUTSAL - LAN relay server (ADR-007). Windows PowerShell 5.1, nothing to install.
# Double-click start-lan-server.bat, then everyone on the same network opens the printed http://IP:PORT address.
# The server only serves the game file and relays messages; game rules run in the host's browser.
param([int]$Port = 0, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$game = Join-Path $PSScriptRoot '..\src\index.html'
if (-not (Test-Path $game)) { Write-Host "src\index.html not found next to the lan folder." -ForegroundColor Red; Read-Host 'Press Enter'; exit 1 }
$game = (Resolve-Path $game).Path

$code = @'
using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Threading;

public class LanClient {
    public TcpClient Tcp; public NetworkStream S; public string Id; public object WLock = new object(); public bool Alive = true;
    public void Send(string text) { SendRaw(1, Encoding.UTF8.GetBytes(text)); }
    public void SendRaw(int op, byte[] data) {
        int n = data.Length; byte[] head;
        if (n < 126) head = new byte[] { (byte)(0x80 | op), (byte)n };
        else if (n < 65536) head = new byte[] { (byte)(0x80 | op), 126, (byte)(n >> 8), (byte)n };
        else { head = new byte[10]; head[0] = (byte)(0x80 | op); head[1] = 127; long L = n; for (int i = 0; i < 8; i++) head[9 - i] = (byte)(L >> (8 * i)); }
        try { lock (WLock) { S.Write(head, 0, head.Length); S.Write(data, 0, n); S.Flush(); } } catch { Alive = false; }
    }
}

public class LanServer {
    const string GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
    const int MAX = 1 << 20;
    static Dictionary<string, LanClient> peers = new Dictionary<string, LanClient>();
    static object plock = new object();
    public static string GamePath; public static string LanJson; public static TcpListener Listener;

    public static int Start(int port) {
        int[] ports;
        if (port > 0) ports = new int[] { port }; else { ports = new int[11]; for (int i = 0; i < 11; i++) ports[i] = 8080 + i; }
        foreach (int p in ports) {
            try { var l = new TcpListener(IPAddress.Any, p); l.Start(); Listener = l; break; } catch { }
        }
        if (Listener == null) return 0;
        var t = new Thread(AcceptLoop); t.IsBackground = true; t.Start();
        return ((IPEndPoint)Listener.LocalEndpoint).Port;
    }

    static void AcceptLoop() {
        while (true) {
            TcpClient c;
            try { c = Listener.AcceptTcpClient(); } catch { return; }
            var t = new Thread(Handle); t.IsBackground = true; t.Start(c);
        }
    }

    static string ReadLine(Stream s) {
        var sb = new StringBuilder();
        while (true) {
            int b = s.ReadByte();
            if (b < 0) return sb.Length > 0 ? sb.ToString() : null;
            if (b == '\n') break;
            if (b != '\r') sb.Append((char)b);
            if (sb.Length > 8192) return null;
        }
        return sb.ToString();
    }

    static void Reply(Stream s, int code, string status, string ctype, byte[] body) {
        string h = "HTTP/1.1 " + code + " " + status + "\r\nContent-Type: " + ctype + "\r\nContent-Length: " + body.Length +
                   "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n";
        byte[] hb = Encoding.ASCII.GetBytes(h);
        s.Write(hb, 0, hb.Length); s.Write(body, 0, body.Length); s.Flush();
    }

    static void Handle(object o) {
        var tcp = (TcpClient)o;
        try {
            tcp.NoDelay = true;
            var s = tcp.GetStream();
            string req = ReadLine(s);
            if (req == null) { tcp.Close(); return; }
            var headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            string line;
            while ((line = ReadLine(s)) != null && line.Length > 0) {
                int i = line.IndexOf(':');
                if (i > 0) headers[line.Substring(0, i).Trim()] = line.Substring(i + 1).Trim();
            }
            string[] rp = req.Split(' ');
            string path = rp.Length > 1 ? rp[1] : "/";
            int q = path.IndexOf('?'); if (q >= 0) path = path.Substring(0, q);
            string up;
            if (path == "/ws" && headers.TryGetValue("Upgrade", out up) && up.ToLower() == "websocket") {
                string key; headers.TryGetValue("Sec-WebSocket-Key", out key);
                string acc;
                using (var sha = SHA1.Create()) acc = Convert.ToBase64String(sha.ComputeHash(Encoding.ASCII.GetBytes((key ?? "") + GUID)));
                byte[] hb = Encoding.ASCII.GetBytes("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acc + "\r\n\r\n");
                s.Write(hb, 0, hb.Length); s.Flush();
                var cl = new LanClient(); cl.Tcp = tcp; cl.S = s;
                WsLoop(cl);
                return;
            }
            if (path == "/" || path == "/index.html" || path == "/src/" || path == "/src/index.html") {
                byte[] body;
                try { body = File.ReadAllBytes(GamePath); } catch { body = null; }
                if (body == null) Reply(s, 500, "Error", "text/plain; charset=utf-8", Encoding.UTF8.GetBytes("index.html not found"));
                else Reply(s, 200, "OK", "text/html; charset=utf-8", body);
            } else if (path == "/lan.json") {
                Reply(s, 200, "OK", "application/json", Encoding.UTF8.GetBytes(LanJson));
            } else {
                Reply(s, 404, "Not Found", "text/plain; charset=utf-8", Encoding.UTF8.GetBytes("not found"));
            }
        } catch { }
        try { tcp.Close(); } catch { }
    }

    static byte[] ReadN(Stream s, int n) {
        var buf = new byte[n]; int got = 0;
        while (got < n) { int r = s.Read(buf, got, n - got); if (r <= 0) throw new IOException("eof"); got += r; }
        return buf;
    }

    static void WsLoop(LanClient cl) {
        var s = cl.S; var frag = new MemoryStream();
        try {
            while (cl.Alive) {
                byte[] h = ReadN(s, 2);
                bool fin = (h[0] & 0x80) != 0; int op = h[0] & 0x0F; bool masked = (h[1] & 0x80) != 0; long n = h[1] & 0x7F;
                if (n == 126) { var e = ReadN(s, 2); n = (e[0] << 8) | e[1]; }
                else if (n == 127) { var e = ReadN(s, 8); n = 0; for (int i = 0; i < 8; i++) n = (n << 8) | e[i]; }
                if (n > MAX || n < 0) break;
                byte[] mask = masked ? ReadN(s, 4) : new byte[4];
                byte[] data = n > 0 ? ReadN(s, (int)n) : new byte[0];
                for (int i = 0; i < data.Length; i++) data[i] ^= mask[i & 3];
                if (op == 8) { cl.SendRaw(8, new byte[0]); break; }
                if (op == 9) { cl.SendRaw(10, data); continue; }
                if (op == 0 || op == 1 || op == 2) {
                    frag.Write(data, 0, data.Length);
                    if (frag.Length > MAX) break;
                    if (fin) { Route(cl, Encoding.UTF8.GetString(frag.ToArray())); frag.SetLength(0); }
                }
            }
        } catch { }
        cl.Alive = false;
        string gone = null; List<LanClient> others;
        lock (plock) {
            LanClient cur;
            if (cl.Id != null && peers.TryGetValue(cl.Id, out cur) && cur == cl) { peers.Remove(cl.Id); gone = cl.Id; }
            others = new List<LanClient>(peers.Values);
        }
        if (gone != null) foreach (var o in others) o.Send("gone|" + gone);
        try { cl.Tcp.Close(); } catch { }
    }

    static void Route(LanClient cl, string text) {
        string[] p = text.Split(new char[] { '|' }, 4);
        string kind = p[0];
        if (kind == "reg" && p.Length >= 2 && cl.Id == null) {
            string id = p[1].Length > 64 ? p[1].Substring(0, 64) : p[1];
            bool taken;
            lock (plock) {
                taken = id.Length == 0 || peers.ContainsKey(id);
                if (!taken) { peers[id] = cl; cl.Id = id; }
            }
            cl.Send((taken ? "err|unavailable-id|" : "reg|") + id);
            return;
        }
        if (cl.Id == null || p.Length < 3) return;
        string to = p[1], cid = p[2];
        LanClient dst;
        lock (plock) { peers.TryGetValue(to, out dst); }
        if (kind == "conn") {
            if (dst == null) cl.Send("err|peer-unavailable|" + to + "|" + cid);
            else { dst.Send("conn|" + cl.Id + "|" + cid); cl.Send("open|" + to + "|" + cid); }
        } else if (kind == "msg" && p.Length == 4 && dst != null) {
            dst.Send("msg|" + cl.Id + "|" + cid + "|" + p[3]);
        } else if (kind == "close" && dst != null) {
            dst.Send("close|" + cl.Id + "|" + cid);
        }
    }

    public static int Count() { lock (plock) { return peers.Count; } }
}
'@

Add-Type -TypeDefinition $code -Language CSharp

$ips = @()
foreach ($ni in [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) {
  if ($ni.OperationalStatus -ne 'Up' -or $ni.NetworkInterfaceType -eq 'Loopback') { continue }
  foreach ($ua in $ni.GetIPProperties().UnicastAddresses) {
    $a = $ua.Address
    if ($a.AddressFamily -eq 'InterNetwork' -and -not $a.ToString().StartsWith('169.254.')) { $ips += $a.ToString() }
  }
}
$ips = $ips | Select-Object -Unique

[LanServer]::GamePath = $game
$port = [LanServer]::Start($Port)
if ($port -eq 0) { Write-Host 'Could not open a port (8080-8090). Close other servers and try again.' -ForegroundColor Red; Read-Host 'Press Enter'; exit 1 }
$urls = @($ips | ForEach-Object { "http://$($_):$port" })
[LanServer]::LanJson = '{"lan":true,"urls":[' + (($urls | ForEach-Object { '"' + $_ + '"' }) -join ',') + ']}'

$Host.UI.RawUI.WindowTitle = "RETRO FUTSAL LAN server :$port"
Write-Host ('=' * 62) -ForegroundColor Magenta
Write-Host '  RETRO FUTSAL  같은 네트워크 서버   (게임하는 동안 이 창을 켜 두세요)' -ForegroundColor Yellow
Write-Host ('=' * 62) -ForegroundColor Magenta
Write-Host "  이 PC 에서     : http://localhost:$port"
foreach ($u in $urls) { Write-Host "  같은 네트워크  : $u" -ForegroundColor Green }
Write-Host ''
Write-Host '  친구들에게 위 초록색 주소를 알려 주세요 (같은 와이파이/사내망).'
Write-Host '  "Windows 보안 경고 / 방화벽" 창이 뜨면 [액세스 허용] 을 눌러 주세요.'
Write-Host '  종료: 이 창을 닫거나 Ctrl+C'
Write-Host ''
if (-not $NoBrowser) { try { Start-Process "http://localhost:$port" } catch { } }
try {
  $last = -1
  while ($true) {
    Start-Sleep -Seconds 2
    $n = [LanServer]::Count()
    if ($n -ne $last) { Write-Host ("  [{0:HH:mm:ss}] 연결된 브라우저: {1}" -f (Get-Date), $n) -ForegroundColor DarkGray; $last = $n }
  }
} finally { try { [LanServer]::Listener.Stop() } catch { } }
