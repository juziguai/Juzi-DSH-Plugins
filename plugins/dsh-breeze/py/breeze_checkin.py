#!/usr/bin/env python3
"""BreezeBlue 每日签到。

两种模式：
  auto     先尝试接管「日常 Chrome」（CDP 9222，登录态原样复用），失败再退回隔离配置
  attach   只接管日常 Chrome
  isolated 只用插件自己的持久化浏览器配置

用法：
  python breeze_checkin.py --mode auto --timeout 45
  python breeze_checkin.py --mode isolated --login        # 备用：打开窗口等登录
  python breeze_checkin.py --mode isolated --profile-dir "<dir>"

输出：最后一行 JSON，status ∈ ok / already / login_required / button_not_found /
logged_in / already_logged_in / login_timeout / no_chrome / error
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

APP_URL = "https://breezeblue.ai/zh/app/home"
CLAIM_TEXTS = ("立即领取", "领取积分", "领取每日", "领取")
DSH_HOME = Path(os.environ.get("DSH_HOME") or (Path.home() / ".dsh"))
IMPORT_DIR = DSH_HOME / "breeze" / "chrome-profile"
AUTH_FILE = DSH_HOME / "breeze" / "auth.json"
COOKIE_DOMAINS = ("breezeblue", "breeze.blue", "supabase")


def emit(payload: dict) -> None:
    try:
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa: BLE001
        pass
    print(json.dumps(payload, ensure_ascii=False))
    sys.stdout.flush()


def chrome_running() -> bool:
    try:
        out = subprocess.run(
            ["tasklist", "/FI", "IMAGENAME eq chrome.exe", "/FO", "CSV", "/NH"],
            capture_output=True, text=True, errors="ignore", timeout=10,
        )
        return "chrome.exe" in (out.stdout or "").lower()
    except Exception:  # noqa: BLE001
        return False


def import_chrome_profile() -> dict:
    """把日常 Chrome 的登录态复制成插件专用配置（需要 Chrome 已退出）。"""
    ud = chrome_user_data_dir()
    try:
        local_state = json.loads((ud / "Local State").read_text(encoding="utf-8"))
    except Exception as exc:  # noqa: BLE001
        return {"status": "error", "message": "chrome_local_state_unreadable: " + str(exc)[:200]}
    profile = local_state.get("profile", {}).get("last_used") or "Default"
    src = ud / profile
    target = IMPORT_DIR
    if target.exists():
        shutil.rmtree(target, ignore_errors=True)
    target.mkdir(parents=True, exist_ok=True)
    copies = [
        (ud / "Local State", target / "Local State"),
        (src / "Network" / "Cookies", target / profile / "Network" / "Cookies"),
        (src / "Preferences", target / profile / "Preferences"),
    ]
    for s, d in copies:
        if not s.exists():
            continue
        d.parent.mkdir(parents=True, exist_ok=True)
        try:
            shutil.copy2(s, d)
        except PermissionError as exc:
            return {"status": "chrome_running", "message": str(exc)[:200],
                    "hint": "日常 Chrome 还占用着登录数据库：请完全退出 Chrome（右上角菜单 → 退出 Chrome），再点一次「导入 Chrome 登录态」。"}
        except Exception as exc:  # noqa: BLE001
            return {"status": "error", "message": "copy_failed: " + str(exc)[:200]}
    for dirname in ("Local Storage", "Session Storage"):
        s = src / dirname
        if s.exists():
            try:
                shutil.copytree(s, target / profile / dirname, dirs_exist_ok=True)
            except Exception:  # noqa: BLE001
                pass
    return {"status": "copied", "profile": profile, "dir": str(target)}


def chrome_user_data_dir() -> Path:
    local = os.environ.get("LOCALAPPDATA") or str(Path.home() / "AppData" / "Local")
    return Path(local) / "Google" / "Chrome" / "User Data"


def chrome_debug_ws() -> str | None:
    """从真实 Chrome 的 DevToolsActivePort 取 CDP WebSocket 地址。"""
    port_file = chrome_user_data_dir() / "DevToolsActivePort"
    try:
        lines = port_file.read_text(encoding="utf-8").splitlines()
    except Exception:  # noqa: BLE001
        return None
    if len(lines) < 2:
        return None
    port, ws_path = lines[0].strip(), lines[1].strip()
    if not port.isdigit() or not ws_path.startswith("/"):
        return None
    return f"ws://127.0.0.1:{port}{ws_path}"


def classify(page) -> dict:
    """在已打开 Breeze 页面的情况下判定登录态并尝试领取。"""
    page.wait_for_timeout(2500)
    url = page.url
    authed = "/auth/" not in url and "login" not in url.lower()
    if not authed:
        return {"status": "login_required", "url": url, "hint": "日常 Chrome 里登录一次 Breeze 后即可自动复用"}

    clicked = ""
    try:
        page.get_by_role("button", name="立即领取").first.wait_for(state="visible", timeout=8000)
    except Exception:  # noqa: BLE001
        pass
    for text in CLAIM_TEXTS:
        locator = page.get_by_role("button", name=text)
        try:
            count = locator.count()
        except Exception:  # noqa: BLE001
            count = 0
        if count == 0:
            continue
        try:
            locator.first.click(timeout=5000)
            clicked = text
            break
        except Exception:  # noqa: BLE001
            continue

    page.wait_for_timeout(3000)
    try:
        body = page.locator("body").inner_text(timeout=10000)
    except Exception:  # noqa: BLE001
        body = ""
    snippet = body[:500]
    stamp = time.strftime("%Y-%m-%dT%H:%M:%S")

    if clicked:
        return {"status": "ok", "clicked": clicked, "url": page.url, "at": stamp, "snippet": snippet}
    if any(k in body for k in ("已领取", "后可领取", "明天", "每日奖励")):
        return {"status": "already", "url": page.url, "at": stamp, "snippet": snippet}
    return {"status": "not_available", "url": page.url, "at": stamp, "snippet": snippet,
            "hint": "当前页面没有可领取的奖励（可能已领取或未到时间）；登录态有效。"}


def run_attach(playwright) -> dict:
    ws = chrome_debug_ws()
    if not ws:
        return {"status": "no_chrome", "hint": "没有发现日常 Chrome 的调试端口"}
    browser = None
    try:
        browser = playwright.chromium.connect_over_cdp(ws, timeout=15000)
        contexts = browser.contexts
        if not contexts:
            return {"status": "no_chrome", "hint": "Chrome 没有可用的浏览器上下文"}
        page = contexts[0].new_page()
        try:
            page.goto(APP_URL, wait_until="domcontentloaded", timeout=60000)
            result = classify(page)
            result["mode"] = "attach"
            return result
        finally:
            try:
                page.close()
            except Exception:  # noqa: BLE001
                pass
    except Exception as exc:  # noqa: BLE001
        return {"status": "error", "mode": "attach", "message": str(exc)[:300]}
    finally:
        # 只断开连接，绝不关闭用户日常浏览器
        if browser is not None:
            try:
                browser.close()
            except Exception:  # noqa: BLE001
                pass


def run_isolated(playwright, profile_dir: str, login: bool, timeout: int, proxy: str | None) -> dict:
    profile = Path(profile_dir)
    profile.mkdir(parents=True, exist_ok=True)
    browser = playwright.chromium.launch_persistent_context(
        user_data_dir=str(profile),
        headless=not login,
        proxy={"server": proxy} if proxy else None,
        ignore_https_errors=os.environ.get("BREEZE_INSECURE_TLS") == "1",
        viewport={"width": 1280, "height": 900},
        args=["--disable-blink-features=AutomationControlled"],
    )
    try:
        page = browser.pages[0] if browser.pages else browser.new_page()
        page.set_default_timeout(30000)
        page.goto(APP_URL, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(2500)
        url = page.url
        authed = "/auth/" not in url and "login" not in url.lower()

        if login:
            if authed:
                return {"status": "already_logged_in", "url": url, "mode": "isolated"}
            try:
                page.wait_for_url(lambda u: "/app" in u, timeout=timeout * 1000)
                page.wait_for_timeout(2000)
                return {"status": "logged_in", "url": page.url, "mode": "isolated"}
            except Exception:  # noqa: BLE001
                return {"status": "login_timeout", "url": page.url, "mode": "isolated"}

        result = classify(page)
        result["mode"] = "isolated"
        return result
    finally:
        try:
            browser.close()
        except Exception:  # noqa: BLE001
            pass


def run_export(playwright) -> dict:
    """一次性：通过 CDP 只读导出你 Chrome 里的 Breeze 登录 Cookie（不写你的配置）。"""
    ws = chrome_debug_ws()
    if not ws:
        return {
            "status": "no_chrome",
            "hint": "未发现 Chrome 调试端口：请使用 --remote-debugging-port=9222 启动 Chrome 后再导出，或改用内置 Breeze Cookie Sync 扩展同步。",
        }
    browser = None
    try:
        browser = playwright.chromium.connect_over_cdp(ws, timeout=90000)
        contexts = browser.contexts
        if not contexts:
            return {"status": "no_chrome", "hint": "Chrome 没有可用的上下文"}
        ctx = contexts[0]
        cookies = ctx.cookies()
        kept = [c for c in cookies if any(d in str(c.get("domain", "")) for d in COOKIE_DOMAINS)]
        AUTH_FILE.parent.mkdir(parents=True, exist_ok=True)
        tmp_auth = AUTH_FILE.with_suffix(f".{os.getpid()}.tmp")
        tmp_auth.write_text(json.dumps({"cookies": kept, "exported_at": time.strftime("%Y-%m-%dT%H:%M:%S"), "source": "cdp-export"}, ensure_ascii=False, indent=2), encoding="utf-8")
        os.replace(tmp_auth, AUTH_FILE)
        page = ctx.new_page()
        verified = False
        try:
            page.goto(APP_URL, wait_until="domcontentloaded", timeout=60000)
            page.wait_for_timeout(2500)
            verified = "/auth/" not in page.url
            url = page.url
        finally:
            try:
                page.close()
            except Exception:  # noqa: BLE001
                pass
        return {
            "status": "exported",
            "cookies": len(kept),
            "verified": verified,
            "url": url,
            "file": str(AUTH_FILE),
        }
    except Exception as exc:  # noqa: BLE001
        return {"status": "error", "mode": "export", "message": str(exc)[:300]}
    finally:
        if browser is not None:
            try:
                browser.close()
            except Exception:  # noqa: BLE001
                pass


def run_cookie(playwright, profile_dir: str) -> dict:
    """用导出的 Cookie 在插件自己的隔离浏览器里签到。"""
    if not AUTH_FILE.exists():
        return {"status": "no_auth", "hint": "还没有导出登录态：先点一次「导出登录态」。"}
    try:
        data = json.loads(AUTH_FILE.read_text(encoding="utf-8"))
    except Exception as exc:  # noqa: BLE001
        return {"status": "error", "message": "auth_file_broken: " + str(exc)[:200]}
    profile = Path(profile_dir)
    profile.mkdir(parents=True, exist_ok=True)
    browser = playwright.chromium.launch_persistent_context(
        user_data_dir=str(profile),
        headless=True,
        ignore_https_errors=os.environ.get("BREEZE_INSECURE_TLS") == "1",
        viewport={"width": 1280, "height": 900},
        args=["--disable-blink-features=AutomationControlled"],
    )
    try:
        try:
            raw_cookies = data.get("cookies") or []
            valid_cookies = []
            same_site_map = {
                "lax": "Lax",
                "strict": "Strict",
                "none": "None",
                "no_restriction": "None",
                "unspecified": "Lax",
            }
            for c in raw_cookies:
                if not isinstance(c, dict) or not c.get("name") or not c.get("value"):
                    continue
                exp_val = c.get("expires")
                try:
                    exp_num = float(exp_val) if exp_val is not None else -1.0
                except Exception:  # noqa: BLE001
                    exp_num = -1.0
                valid_cookies.append({
                    "name": str(c["name"]),
                    "value": str(c["value"]),
                    "domain": str(c.get("domain") or ".breezeblue.ai"),
                    "path": str(c.get("path") or "/"),
                    "expires": exp_num if exp_num > 0 else -1,
                    "httpOnly": bool(c.get("httpOnly", False)),
                    "secure": bool(c.get("secure", True)),
                    "sameSite": same_site_map.get(str(c.get("sameSite", "")).lower(), "Lax"),
                })
            if valid_cookies:
                browser.add_cookies(valid_cookies)
        except Exception:  # noqa: BLE001
            pass
        page = browser.pages[0] if browser.pages else browser.new_page()
        page.set_default_timeout(30000)
        page.goto(APP_URL, wait_until="domcontentloaded", timeout=60000)
        result = classify(page)
        result["mode"] = "cookie"
        return result
    finally:
        try:
            browser.close()
        except Exception:  # noqa: BLE001
            pass


def run_imported(playwright, do_import: bool) -> dict:
    """用复制出来的 Chrome 配置（插件专享）签到；do_import=True 时先从日常 Chrome 复制。"""
    if do_import:
        copied = import_chrome_profile()
        if copied.get("status") != "copied":
            emit(copied)
            return copied
    if not IMPORT_DIR.exists():
        return {"status": "no_imported_profile", "hint": "先点「导入 Chrome 登录态」（需要先退出 Chrome 一次）"}
    try:
        local_state = json.loads((IMPORT_DIR / "Local State").read_text(encoding="utf-8"))
        profile = local_state.get("profile", {}).get("last_used") or "Default"
    except Exception:  # noqa: BLE001
        profile = "Default"
    if not (IMPORT_DIR / profile).exists():
        subs = [p.name for p in IMPORT_DIR.iterdir() if p.is_dir()]
        profile = subs[0] if subs else "Default"

    browser = playwright.chromium.launch_persistent_context(
        user_data_dir=str(IMPORT_DIR),
        channel="chrome",
        headless=True,
        args=[f"--profile-directory={profile}"],
        viewport={"width": 1280, "height": 900},
    )
    try:
        page = browser.pages[0] if browser.pages else browser.new_page()
        page.set_default_timeout(30000)
        page.goto(APP_URL, wait_until="domcontentloaded", timeout=60000)
        result = classify(page)
        result["mode"] = "imported"
        if do_import and result.get("status") == "login_required":
            return {
                "status": "imported_login_required",
                "hint": "复制到的配置里没有有效登录：请在日常 Chrome 里登录 Breeze，退出 Chrome 后再导入一次。",
                "mode": "imported",
            }
        return result
    finally:
        try:
            browser.close()
        except Exception:  # noqa: BLE001
            pass


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["auto", "attach", "imported", "import", "export", "cookie", "isolated"], default="auto")
    ap.add_argument("--profile-dir", default=str(DSH_HOME / "breeze" / "browser"))
    ap.add_argument("--login", action="store_true", help="仅 isolated 模式：打开窗口等待登录")
    ap.add_argument("--timeout", type=int, default=45)
    ap.add_argument("--proxy", default=os.environ.get("HTTPS_PROXY") or os.environ.get("HTTP_PROXY") or "")
    args = ap.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except Exception as exc:  # noqa: BLE001
        emit({"status": "error", "message": "playwright_missing: " + str(exc)})
        return 2

    ok = ("ok", "already", "not_available", "logged_in", "already_logged_in", "imported")

    with sync_playwright() as p:
        if args.mode == "export":
            result = run_export(p)
            emit(result)
            return 0 if result.get("status") == "exported" else 3

        if args.mode == "cookie":
            result = run_cookie(p, args.profile_dir)
            emit(result)
            return 0 if result.get("status") in ok else 3

        if args.mode == "import":
            result = run_imported(p, do_import=True)
            emit(result)
            return 0 if result.get("status") in ok else 3

        if args.mode == "imported":
            result = run_imported(p, do_import=False)
            emit(result)
            return 0 if result.get("status") in ok else 3

        if args.mode == "auto":
            if AUTH_FILE.exists():
                result = run_cookie(p, args.profile_dir)
                if result.get("status") in ("ok", "already", "not_available"):
                    emit(result)
                    return 0 if result.get("status") in ok else 3
            if IMPORT_DIR.exists():
                result = run_imported(p, do_import=False)
                if result.get("status") in ("ok", "already", "not_available"):
                    emit(result)
                    return 0 if result.get("status") in ok else 3
            result = run_isolated(p, args.profile_dir, args.login, args.timeout, args.proxy)
            if not AUTH_FILE.exists():
                result["hint"] = (result.get("hint") or "") + "（尚未导出登录态）"
            emit(result)
            return 0 if result.get("status") in ok else 3

        if args.mode == "attach":
            result = run_attach(p)
            emit(result)
            return 0 if result.get("status") in ok else 3

        result = run_isolated(p, args.profile_dir, args.login, args.timeout, args.proxy)
        emit(result)
        return 0 if result.get("status") in ok else 3


if __name__ == "__main__":
    sys.exit(main())