#!/usr/bin/env python3
"""把浏览器导出的 Cookie 转成 @juzi/dsh-breeze 能用的登录态。

支持两种输入：
  - Cookie-Editor 导出的 JSON（数组，含 domain/name/value/httpOnly/expiresDate 等）
  - Get-cookies.txt LOCALLY 导出的 Netscape cookies.txt

用法：
  python import_cookies.py "D:\\path\\breeze-cookies.json"
  python import_cookies.py cookies.txt
  python import_cookies.py --text '[{"name":...}]'

输出：$DSH_HOME/breeze/auth.json（Playwright storage 兼容格式）
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path

AUTH_FILE = Path(os.environ.get("DSH_HOME", str(Path.home() / ".dsh"))) / "breeze" / "auth.json"
DOMAIN_HINTS = ("breezeblue", "breeze.blue", "supabase")
SAME_SITE = {"no_restriction": "None", "unspecified": "Lax", "none": "None", "lax": "Lax", "strict": "Strict"}


def from_cookie_editor(items: list[dict]) -> list[dict]:
    out = []
    for c in items:
        domain = str(c.get("domain") or "")
        if not any(h in domain for h in DOMAIN_HINTS):
            continue
        expires = c.get("expirationDate") or c.get("expires") or c.get("expiresDate")
        if isinstance(expires, str):
            try:
                expires = float(expires)
            except ValueError:
                expires = None
        if isinstance(expires, (int, float)) and expires > 1e12:
            expires = expires / 1000
        same_site_raw = str(c.get("sameSite") or "").strip()
        same_site = SAME_SITE.get(same_site_raw.lower(), "Lax")
        out.append({
            "name": c.get("name"),
            "value": c.get("value"),
            "domain": domain,
            "path": c.get("path") or "/",
            "expires": float(expires) if expires else -1,
            "httpOnly": bool(c.get("httpOnly", False)),
            "secure": bool(c.get("secure", True)),
            "sameSite": same_site,
        })
    return out


def from_netscape(text: str) -> list[dict]:
    out = []
    seen: set[tuple[str, str, str]] = set()
    for line in text.splitlines():
        line = line.strip()
        if not line or (line.startswith("#") and not line.startswith("#HttpOnly_")):
            continue
        parts = line.split("\t")
        if len(parts) != 7:
            continue
        raw_domain, _flag, path_, secure, expires, name, value = parts
        http_only = raw_domain.startswith("#HttpOnly_")
        domain = raw_domain[len("#HttpOnly_"):] if http_only else raw_domain
        if not any(h in domain for h in DOMAIN_HINTS):
            continue
        cookie_path = path_ or "/"
        dedup_key = (domain, cookie_path, name)
        if dedup_key in seen:
            continue
        seen.add(dedup_key)
        try:
            exp_val = float(expires)
            exp_num = exp_val if exp_val > 0 else -1
        except ValueError:
            exp_num = -1
        out.append({
            "name": name,
            "value": value,
            "domain": domain,
            "path": cookie_path,
            "expires": exp_num,
            "httpOnly": http_only,
            "secure": secure.upper() == "TRUE",
            "sameSite": "Lax",
        })
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("file", nargs="?", help="导出的 JSON 或 cookies.txt 路径")
    ap.add_argument("--text", help="直接传原始文本（JSON 数组）")
    args = ap.parse_args()

    raw = args.text or ""
    if args.file:
        raw = Path(args.file).read_text(encoding="utf-8", errors="ignore")
    if not raw.strip():
        print("用法：python import_cookies.py <导出的文件路径>", file=sys.stderr)
        return 2

    cookies: list[dict] = []
    try:
        data = json.loads(raw)
        if isinstance(data, dict) and "cookies" in data:
            data = data["cookies"]
        if isinstance(data, list):
            cookies = from_cookie_editor(data)
    except json.JSONDecodeError:
        cookies = from_netscape(raw)

    if not cookies:
        print("没有解析到 Breeze 相关 Cookie；请确认导出的是 breezeblue.ai 页面下的 Cookie（Cookie-Editor 选 JSON）。", file=sys.stderr)
        return 3

    AUTH_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp_auth = AUTH_FILE.with_suffix(f".{os.getpid()}.tmp")
    tmp_auth.write_text(json.dumps({
        "cookies": cookies,
        "exported_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "source": "browser-extension",
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp_auth, AUTH_FILE)

    names = ", ".join(c["name"] for c in cookies[:12])
    print(f"已写入 {AUTH_FILE}（{len(cookies)} 个 Cookie）")
    print(f"包含：{names}{' ...' if len(cookies) > 12 else ''}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
