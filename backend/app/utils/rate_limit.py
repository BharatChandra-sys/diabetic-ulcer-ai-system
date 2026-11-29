"""
Per-client sliding-window rate limiting (in memory, no extra service needed).

Clients are identified by their real IP. Render sits behind Cloudflare, so request.client.host
is a proxy address shared by everyone; Cloudflare's CF-Connecting-IP / True-Client-IP headers
carry the visitor's address and are overwritten by Cloudflare, so they can't be spoofed through it.

Limits are per route group. Expensive work (AI analysis, PDF reports, the assistant) gets tight
limits; ordinary reads get a generous one. Health checks and CORS preflights are never limited,
so the keep-awake cron job and browsers are unaffected.

Tune with RATE_LIMIT_MULTIPLIER (e.g. 2 doubles every limit) or turn it off with RATE_LIMIT_ENABLED=false.
"""
import math
import os
import re
import threading
import time
from collections import deque

from starlette.responses import JSONResponse

ENABLED = os.getenv("RATE_LIMIT_ENABLED", "true").lower() not in ("0", "false", "no")
MULT = max(float(os.getenv("RATE_LIMIT_MULTIPLIER", "1")), 0.1)

# (name, method or None for any, path regex, [(max_requests, window_seconds), ...]); first match wins
RULES = [
    ("analyze", "POST", r"^/predictions/analyze/?$|^/predict/?$", [(8, 60), (60, 3600)]),
    ("report", "GET", r"^/reports/export-pdf/", [(10, 60), (60, 3600)]),
    ("chat", "POST", r"^/chat/", [(20, 60), (200, 3600)]),
    ("auth", None, r"^/(auth|api/auth)/", [(20, 60), (100, 3600)]),
    ("contact", "POST", r"^/contact", [(5, 600)]),
    ("feedback", "POST", r"^/feedback", [(20, 60)]),
    ("upload", "POST", r"^/upload/?$", [(20, 60)]),
    ("health_metrics", "POST", r"^/health-metrics/", [(30, 60)]),
    ("default", None, r"", [(120, 60)]),
]
RULES = [(n, m, re.compile(p), [(max(1, int(c * MULT)), w) for c, w in lim]) for n, m, p, lim in RULES]
EXEMPT = re.compile(r"^/(health|healthz|metrics)?/?$|^/health/|^/uploads/|^/docs|^/redoc|^/openapi\.json$")

_hits = {}            # (rule name, client) -> deque[timestamps]
_lock = threading.Lock()
_last_sweep = time.monotonic()


def client_id(request):
    h = request.headers
    ip = h.get("cf-connecting-ip") or h.get("true-client-ip")
    if not ip:
        xff = h.get("x-forwarded-for")
        ip = xff.split(",")[0].strip() if xff else None
    return ip or (request.client.host if request.client else "unknown")


def _rule_for(method, path):
    for name, m, rx, limits in RULES:
        if (m is None or m == method) and rx.search(path):
            return name, limits
    return None, None


def _sweep(now):
    """Drop idle clients so memory stays bounded."""
    global _last_sweep
    if now - _last_sweep < 300:
        return
    _last_sweep = now
    longest = max(w for _, _, _, lim in RULES for _, w in lim)
    for k in [k for k, q in _hits.items() if not q or now - q[-1] > longest]:
        del _hits[k]


def check(request):
    """Returns None when allowed, or (retry_after_seconds, limit, window) when the limit is hit."""
    if not ENABLED or request.method == "OPTIONS" or EXEMPT.search(request.url.path):
        return None
    name, limits = _rule_for(request.method, request.url.path)
    if not limits:
        return None
    key = (name, client_id(request))
    now = time.monotonic()
    longest = max(w for _, w in limits)
    with _lock:
        _sweep(now)
        q = _hits.setdefault(key, deque())
        while q and now - q[0] > longest:
            q.popleft()
        for count, window in limits:
            recent = sum(1 for t in q if now - t <= window) if window != longest else len(q)
            if recent >= count:
                oldest_in_window = next(t for t in q if now - t <= window)
                return math.ceil(window - (now - oldest_in_window)) or 1, count, window
        q.append(now)
    return None


async def rate_limit_middleware(request, call_next):
    blocked = check(request)
    if blocked:
        retry = blocked[0]
        wait = f"{retry} seconds" if retry < 120 else f"{math.ceil(retry / 60)} minutes"
        return JSONResponse(
            status_code=429,
            headers={"Retry-After": str(retry)},
            content={"detail": {
                "code": "rate_limited",
                "message": f"Too many requests. Please wait {wait} and try again.",
                "retry_after": retry,
            }},
        )
    return await call_next(request)
