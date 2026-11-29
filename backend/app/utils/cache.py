"""
Small in-process TTL + LRU cache.

The backend runs as a single process on Render, so an in-memory cache is enough and needs no
extra service. With several instances, each keeps its own copy, which is still correct because
everything cached here is either immutable (an analysis of identical bytes) or short-lived
(a verified sign-in token).
"""
import copy
import threading
import time
from collections import OrderedDict


class TTLCache:
    def __init__(self, maxsize=256, ttl=300.0, copy_values=False):
        self.maxsize, self.ttl, self.copy_values = maxsize, ttl, copy_values
        self._data = OrderedDict()   # key -> (expires_at, value)
        self._lock = threading.Lock()
        self.hits = self.misses = 0

    def get(self, key, default=None):
        now = time.monotonic()
        with self._lock:
            item = self._data.get(key)
            if item is None or item[0] <= now:
                if item is not None:
                    del self._data[key]
                self.misses += 1
                return default
            self._data.move_to_end(key)
            self.hits += 1
            value = item[1]
        return copy.deepcopy(value) if self.copy_values else value

    def set(self, key, value, ttl=None):
        ttl = self.ttl if ttl is None else ttl
        if ttl <= 0:
            return
        if self.copy_values:
            value = copy.deepcopy(value)
        with self._lock:
            self._data[key] = (time.monotonic() + ttl, value)
            self._data.move_to_end(key)
            while len(self._data) > self.maxsize:
                self._data.popitem(last=False)

    def delete(self, key):
        with self._lock:
            self._data.pop(key, None)

    def clear(self):
        with self._lock:
            self._data.clear()

    def stats(self):
        with self._lock:
            return {"size": len(self._data), "maxsize": self.maxsize, "hits": self.hits, "misses": self.misses}
