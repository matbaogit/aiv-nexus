# llm/embedding.py — client embedding Gemini cho CR-015 §2/§3: link blocker↔task
# + dedupe person/team. Phạm vi vector CHỈ cho linking/dedupe — similarity là TÍN HIỆU
# gợi ý, không bao giờ thay thế evidence (source_quote vẫn là căn cứ duy nhất của record).
# Hàm thuần, không import DB/backend. KHÔNG retry-loop ở đây — fail-soft là việc của
# backend (record vẫn auto-commit, link để null, retry sau).
from __future__ import annotations

import hashlib
import json
import math
import time
import unicodedata
from pathlib import Path

import httpx

from llm.adapter.cache import FileCache
from llm.adapter.errors import MissingCredentials, ProcessingFailure, classify
from llm.config import Config, load_config

# Cùng endpoint với llm/adapter/drivers/gemini.py — hằng số, .env.example không có
# biến base-url riêng cho Gemini.
_GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta"

# KHÔNG truyền tham số chỉnh số chiều output — dùng mặc định 3072 của
# gemini-embedding-2; vector trả về đã unit-normalize sẵn (cosine = dot,
# không cần normalize client-side).


def _nfc(text: str) -> str:
    """NFC-normalize + strip — landmine tiếng Việt NFD/NFC đã cắn backend một lần."""
    return unicodedata.normalize("NFC", text).strip()


def _cache_key(config: Config, text_nfc: str) -> str:
    # dim nằm trong key dù không truyền lên API — đổi dim là tự miss cache đúng cách.
    payload = {
        "kind": "embedding",
        "model": config.embedding_model,
        "dim": config.embedding_dim,
        "input_hash": hashlib.sha256(text_nfc.encode("utf-8")).hexdigest(),
    }
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _embedding_cache(config: Config) -> FileCache:
    cache = FileCache(config)
    # Embedding cache theo AI_CACHE, KHÔNG bị DEMO_LIVE bypass như LLM call —
    # demo/acceptance chạy bằng cache, không phụ thuộc mạng/Gemini (DISP-07).
    cache.enabled = config.ai_cache
    return cache


class GeminiEmbeddingClient:
    """Gọi thật (httpx). >1 text dùng batchEmbedContents một lần (rẻ hơn ~50%)."""

    def __init__(self, config: Config):
        self._config = config

    def embed(self, texts: list[str]) -> list[list[float]]:
        cfg = self._config
        if not cfg.gemini_api_key or cfg.gemini_api_key.startswith("DIEN_KEY_THAT"):
            raise MissingCredentials(
                "embedding thiếu biến env: GEMINI_API_KEY — điền vào .env"
            )
        model = cfg.embedding_model
        headers = {"x-goog-api-key": cfg.gemini_api_key}
        with httpx.Client(timeout=cfg.ai_timeout_seconds) as client:
            if len(texts) == 1:
                response = client.post(
                    f"{_GEMINI_ENDPOINT}/models/{model}:embedContent",
                    headers=headers,
                    json={"model": f"models/{model}",
                          "content": {"parts": [{"text": texts[0]}]}},
                )
                response.raise_for_status()
                return [response.json()["embedding"]["values"]]
            response = client.post(
                f"{_GEMINI_ENDPOINT}/models/{model}:batchEmbedContents",
                headers=headers,
                json={"requests": [
                    {"model": f"models/{model}", "content": {"parts": [{"text": t}]}}
                    for t in texts
                ]},
            )
            response.raise_for_status()
            return [e["values"] for e in response.json()["embeddings"]]


class DeterministicStubEmbedder:
    """Client giả cho test/offline: vector sinh từ sha256(text_nfc) mở rộng đủ
    EMBEDDING_DIM chiều rồi unit-normalize — cùng text → cùng vector. Ghi lại
    các lần bị gọi để test cache/batch."""

    def __init__(self, config: Config | None = None):
        self._config = config
        self.calls: list[list[str]] = []

    def embed(self, texts: list[str]) -> list[list[float]]:
        self.calls.append(list(texts))
        dim = (self._config or load_config()).embedding_dim
        return [self._vector(t, dim) for t in texts]

    @staticmethod
    def _vector(text: str, dim: int) -> list[float]:
        seed = hashlib.sha256(text.encode("utf-8")).digest()
        values: list[float] = []
        counter = 0
        while len(values) < dim:
            block = hashlib.sha256(seed + counter.to_bytes(4, "big")).digest()
            values.extend(b / 255.0 - 0.5 for b in block)
            counter += 1
        values = values[:dim]
        norm = math.sqrt(sum(v * v for v in values))
        return [v / norm for v in values]


def embed_batch(
    texts: list[str], *, client=None, config: Config | None = None
) -> list[list[float]]:
    """Cache-first: chỉ những text miss mới đi qua client, MỘT lần cho cả batch."""
    if not texts:
        return []
    cfg = config or load_config()
    normalized = [_nfc(t) for t in texts]
    cache = _embedding_cache(cfg)

    started = time.perf_counter()
    results: list[list[float] | None] = []
    miss_indexes: list[int] = []
    for index, text in enumerate(normalized):
        hit = cache.get(_cache_key(cfg, text))
        if hit is not None:
            results.append(hit["vector"])
        else:
            results.append(None)
            miss_indexes.append(index)

    if miss_indexes:
        miss_texts = [normalized[i] for i in miss_indexes]
        if client is None:
            client = GeminiEmbeddingClient(cfg)
        try:
            vectors = client.embed(miss_texts)
        except MissingCredentials:
            raise  # tên biến, không giá trị — backend fail-soft (link null, retry sau)
        except Exception as exc:
            raise ProcessingFailure("EMBEDDING", str(exc), classify(exc)) from exc
        if len(vectors) != len(miss_texts):
            # fail-closed: thiếu vector mà lặng lẽ zip sẽ gán lệch text↔vector
            raise ProcessingFailure(
                "EMBEDDING", f"API trả {len(vectors)}/{len(miss_texts)} vector"
            )
        for index, vector in zip(miss_indexes, vectors):
            results[index] = vector
            cache.put(_cache_key(cfg, normalized[index]), {"vector": vector})

    _write_log(cfg, {
        "ts": time.time(),
        "kind": "embedding",
        "model": cfg.embedding_model,
        "n_texts": len(texts),
        "cached": not miss_indexes,
        "latency_ms": round((time.perf_counter() - started) * 1000, 3),
    })
    return results  # type: ignore[return-value]


def embed_text(text: str, *, client=None, config: Config | None = None) -> list[float]:
    return embed_batch([text], client=client, config=config)[0]


def cosine_similarity(a: list[float], b: list[float]) -> float:
    """Vector gemini-embedding-2 đã unit-norm → dot product là cosine."""
    if len(a) != len(b):
        raise ValueError(f"vector lệch chiều: {len(a)} vs {len(b)}")
    return sum(x * y for x, y in zip(a, b))


def should_link(sim: float, *, config: Config | None = None) -> bool:
    """Ngưỡng gợi Ý link/dedupe — similarity là tín hiệu, không phải evidence."""
    return sim >= (config or load_config()).embedding_link_threshold


def _write_log(config: Config, record: dict) -> None:
    """JSON-lines vào AI_LOG_DIR/calls.jsonl (format chung). Field whitelist cố định —
    KHÔNG log giá trị key, KHÔNG log text nguồn (text có thể chứa nội dung seed).
    Log hỏng không được làm hỏng luồng chính."""
    try:
        log_dir = Path(config.ai_log_dir)
        log_dir.mkdir(parents=True, exist_ok=True)
        with (log_dir / "calls.jsonl").open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(record, ensure_ascii=False) + "\n")
    except OSError:
        pass
