"""Serve the mobile web app on the local network for testing from an iPhone."""
from __future__ import annotations

import http.server
import socket
import socketserver
import sys
from pathlib import Path


PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
WEB_DIR = Path(__file__).resolve().parent / "web"


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, fmt, *args):
        print("  " + (fmt % args))


def lan_ips() -> list[str]:
    ips: list[str] = []
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.settimeout(0.4)
        s.connect(("10.255.255.255", 1))
        ip = s.getsockname()[0]
        if ip and not ip.startswith("127."):
            ips.append(ip)
        s.close()
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if ip not in ips and not ip.startswith("127."):
                ips.append(ip)
    except OSError:
        pass
    return ips


def main():
    socketserver.TCPServer.allow_reuse_address = True
    try:
        server = socketserver.ThreadingTCPServer(("0.0.0.0", PORT), Handler)
    except OSError as exc:
        print(f"无法监听端口 {PORT}：{exc}")
        input("按 Enter 关闭...")
        return
    print("=" * 58)
    print("  智域 IQ Overdrive · iPhone 局域网预览服务器")
    print("=" * 58)
    print("请确保 iPhone 与这台电脑连接同一 Wi-Fi，然后在 iPhone Safari 打开：")
    ips = lan_ips()
    if ips:
        for ip in ips:
            print(f"    http://{ip}:{PORT}")
    else:
        print(f"    http://<这台电脑的局域网IP>:{PORT}")
    print()
    print("打开后可点 Safari 分享按钮 →「添加到主屏幕」。")
    print("此方式需要电脑保持开机并运行本窗口；要完全脱离电脑，请使用 Xcode 工程生成 IPA。")
    print("按 Ctrl+C 可停止服务器。")
    print("-" * 58)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n服务器已停止。")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
