#!/usr/bin/env python3
"""LocalSeed 最小插件（sidecar 形态）。

约定（见 API 设计文档 7.2）：
- 底座启动插件时注入随机端口与一次性 Token：`--port {port} --token {token}`；
- 插件必须暴露 `GET /health`，返回 200 即视为就绪；
- 工具调用走 `POST /tools/<name>`，请求体是工具入参 JSON，Authorization: Bearer <token>；
- 所有工具输出需自行限制大小（底座还会二次截断）。

仅用标准库，无需任何依赖，方便作为插件开发起点。
"""

from __future__ import annotations

import argparse
import json
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

MAX_BODY = 1 << 20  # 1MB，防止被塞爆
CJK = re.compile(r"[\u4e00-\u9fff]")


class Handler(BaseHTTPRequestHandler):
    server_version = "LocalSeedPluginHello/0.1.0"
    token: str = ""

    # ── 路由 ────────────────────────────────────────────────
    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/health":
            self._json({"ok": True, "name": "hello", "version": "0.1.0"})
        else:
            self._json({"ok": False, "error": "not_found"}, status=404)

    def do_POST(self) -> None:  # noqa: N802
        if not self._authorized():
            self._json({"ok": False, "error": "unauthorized"}, status=401)
            return

        try:
            payload = self._read_json()
        except ValueError as exc:
            self._json({"ok": False, "error": f"invalid_json: {exc}"}, status=400)
            return

        if self.path == "/tools/echo":
            self._tool_echo(payload)
        elif self.path == "/tools/word_count":
            self._tool_word_count(payload)
        else:
            self._json({"ok": False, "error": "not_found"}, status=404)

    # ── 工具实现 ────────────────────────────────────────────
    def _tool_echo(self, payload: dict[str, Any]) -> None:
        text = payload.get("text")
        if not isinstance(text, str):
            self._json({"ok": False, "error": "text 必须是字符串"}, status=422)
            return
        # 工具返回值放在 result 里，宿主据此喂给模型
        self._json({"ok": True, "result": text})

    def _tool_word_count(self, payload: dict[str, Any]) -> None:
        text = payload.get("text")
        if not isinstance(text, str):
            self._json({"ok": False, "error": "text 必须是字符串"}, status=422)
            return

        chars = len(text)
        words = len(text.split())
        cjk = len(CJK.findall(text))

        self._json(
            {
                "ok": True,
                "result": {
                    "chars": chars,
                    "words": words,
                    "cjk_chars": cjk,
                    "approx_tokens": max(1, cjk + words) if chars else 0,
                },
            }
        )

    # ── 基础设施 ────────────────────────────────────────────
    def _authorized(self) -> bool:
        header = self.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return False
        return header[7:].strip() == self.token

    def _read_json(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0:
            return {}
        if length > MAX_BODY:
            raise ValueError("body too large")
        raw = self.rfile.read(length)
        data = json.loads(raw.decode("utf-8"))
        if not isinstance(data, dict):
            raise ValueError("body must be an object")
        return data

    def _json(self, payload: dict[str, Any], status: int = 200) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt: str, *args: Any) -> None:  # 交给底座聚合日志
        print(f"[hello-plugin] {self.address_string()} {fmt % args}", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="LocalSeed hello plugin")
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--token", type=str, required=True)
    args = parser.parse_args()

    Handler.token = args.token
    httpd = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    print(f"[hello-plugin] listening on 127.0.0.1:{args.port}", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
