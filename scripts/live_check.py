#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""라이브 실조작 검증 — https://changgi.github.io/passline/ 에서 직접 눌러 확인하고 1920 대표 화면을 저장한다.

사용법: python3 scripts/live_check.py [URL] [--shots DIR]
"""
from __future__ import annotations

import argparse
import os
import pathlib
import re
import sys
import time

for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

import sandbox_browser as sb  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")


def open_page(browser, url: str, wait_ready: bool = True, ctx_args: dict | None = None, tries: int = 3):
    last = None
    for _ in range(tries):
        ctx = browser.new_context(**(ctx_args or {"viewport": {"width": 1920, "height": 1080}, "accept_downloads": True}))
        try:
            page = ctx.new_page()
            page.goto(url, wait_until="load", timeout=45000)
            if wait_ready:
                page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=30000)
            return ctx, page
        except Exception as exc:  # noqa: BLE001
            last = exc
            try:
                ctx.close()
            except Exception:
                pass
            time.sleep(0.8)
    raise RuntimeError(f"페이지 열기 실패: {type(last).__name__}: {str(last)[:120]}")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("url", nargs="?", default="https://changgi.github.io/passline/")
    ap.add_argument("--shots", default="snapshots")
    args = ap.parse_args()
    url = args.url.rstrip("/") + "/"
    shots = pathlib.Path(args.shots)
    shots.mkdir(parents=True, exist_ok=True)

    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name, ok, detail=""):
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        b = sb.launch(p, attempts=5, retry_wait=(0.5, 1.0, 2.0, 3.0))
        ctx, page = open_page(b, url)
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        resp = page.request.get(url)
        check("응답 200", resp is not None and resp.status == 200, str(resp.status if resp else "none"))
        check("표본 73.0 · C", page.inner_text("#score") == "73.0" and page.inner_text("#grade") == "C", page.inner_text("#score"))
        check("지적 17건", page.locator("#findings li").count() == 17, str(page.locator("#findings li").count()))
        check("여덟 신호", page.locator("#axis-bars .axis").count() == 8)
        check("단계 판 10행", page.locator("#stage-grid .qrow").count() == 10)
        check("통지표 10행", page.locator("#due-table tbody tr").count() == 10)
        check("보고서 5문장", page.locator("#report-body li").count() == 5)
        page.screenshot(path=str(shots / "live-1920-ko.png"), full_page=True)
        page.click("#sample-clean")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '100.0'", timeout=20000)
        check("바로 선 표본 100.0", page.inner_text("#score") == "100.0", page.inner_text("#score"))
        page.goto(url, wait_until="load")
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=30000)

        ctx.close()
        b.close()
        b = sb.launch(p, attempts=5, retry_wait=(0.5, 1.0, 2.0, 3.0))
        en_ctx, en = open_page(b, url + "?lang=en")
        en.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        body = en.inner_text("body")
        ratio = len(HANGUL.findall(body)) / max(1, len(re.findall(r"[A-Za-z\uac00-\ud7af]", body)))
        check("영문판 한글 0.001 미만", ratio < 0.001, f"{ratio:.4f}")
        check("영문 표본 73.0", en.inner_text("#score") == "73.0", en.inner_text("#score"))
        check("영문 제목", "six months" in en.title(), en.title())
        en.screenshot(path=str(shots / "live-1920-en.png"), full_page=True)

        en_ctx.close()
        b.close()
        b = sb.launch(p, attempts=5, retry_wait=(0.5, 1.0, 2.0, 3.0))
        m, mp = open_page(b, url, wait_ready=False,
                          ctx_args={"viewport": {"width": 390, "height": 844}, "is_mobile": True, "has_touch": True})
        mp.wait_for_timeout(1500)
        over = mp.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
        check("390px 넘침 0", over <= 0, f"{over}px")
        mob = mp.evaluate("() => [...document.querySelectorAll('a,button')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 24); }).length")
        check("터치 타겟 44px", mob == 0, f"{mob} small")
        b.close()

    check("콘솔 오류 0", len([e for e in errors if "favicon" not in e.lower()]) == 0, "; ".join(errors[:2]))
    ok = sum(1 for _, passed, _ in results if passed)
    print(f"\n{ok}/{len(results)} 통과")
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
