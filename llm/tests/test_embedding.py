# DISP-07 — embedding client: cache-first, NFC, batch, threshold, redaction.
# 100% offline: mọi test đi qua DeterministicStubEmbedder inject; test thiếu key
# dùng client thật nhưng raise TRƯỚC khi chạm httpx (không set base_url thật nào).
from __future__ import annotations

import json
import unicodedata

import pytest

from llm.adapter.errors import MissingCredentials, ProcessingFailure
from llm.embedding import (
    DeterministicStubEmbedder,
    cosine_similarity,
    embed_batch,
    embed_text,
    should_link,
)


# --- (a) cache-first -------------------------------------------------------------


def test_cache_second_call_skips_client(adapter_env):
    stub = DeterministicStubEmbedder()
    v1 = embed_text("Chuỗi mentoring kỳ 3", client=stub)
    v2 = embed_text("Chuỗi mentoring kỳ 3", client=stub)
    assert v1 == v2
    assert len(stub.calls) == 1  # lần 2 là cache hit, client không bị gọi

    embed_text("text khác hẳn", client=stub)
    assert len(stub.calls) == 2  # đổi text → miss


@pytest.mark.parametrize("var,value", [
    ("EMBEDDING_MODEL", "gemini-embedding-khac"),
    ("EMBEDDING_DIM", "64"),
])
def test_model_or_dim_change_is_cache_miss(adapter_env, monkeypatch, var, value):
    stub = DeterministicStubEmbedder()
    embed_text("cùng một text", client=stub)
    monkeypatch.setenv(var, value)
    embed_text("cùng một text", client=stub)
    assert len(stub.calls) == 2  # đổi model/dim → key khác → miss


# --- (b) NFC normalize -----------------------------------------------------------


def test_nfd_and_nfc_share_cache_key_and_vector(adapter_env):
    stub = DeterministicStubEmbedder()
    nfd = unicodedata.normalize("NFD", "Hà")
    nfc = "Hà"
    assert nfd != nfc  # tiền đề: hai dạng byte khác nhau thật
    v1 = embed_text(nfd, client=stub)
    v2 = embed_text(nfc, client=stub)
    assert v1 == v2
    assert len(stub.calls) == 1  # NFD về NFC trước khi cache/gọi → cùng key
    assert stub.calls[0] == [nfc]  # client chỉ nhìn thấy dạng NFC


# --- (c) shape + norm ------------------------------------------------------------


def test_stub_vector_has_default_dim_and_unit_norm(adapter_env):
    vector = embed_text("đêm gây quỹ", client=DeterministicStubEmbedder())
    assert len(vector) == 3072  # default EMBEDDING_DIM khớp .env.example
    assert sum(x * x for x in vector) == pytest.approx(1.0, abs=1e-9)


# --- (d) cosine + threshold ------------------------------------------------------


def test_cosine_similarity_basics():
    assert cosine_similarity([1.0, 0.0], [0.0, 1.0]) == pytest.approx(0.0)
    assert cosine_similarity([1.0, 0.0], [1.0, 0.0]) == pytest.approx(1.0)
    with pytest.raises(ValueError):
        cosine_similarity([1.0], [1.0, 0.0])


def test_should_link_reads_threshold_from_env(adapter_env, monkeypatch):
    assert should_link(0.8) is True  # default 0.75
    monkeypatch.setenv("EMBEDDING_LINK_THRESHOLD", "0.9")
    assert should_link(0.8) is False  # ngưỡng siết → không link


def test_same_text_links_different_text_does_not(adapter_env):
    stub = DeterministicStubEmbedder()
    a = embed_text("Xếp lịch mentor đứng lớp", client=stub)
    b = embed_text("  Xếp lịch mentor đứng lớp  ", client=stub)  # strip → cùng text
    c = embed_text("một câu không liên quan gì", client=stub)
    assert should_link(cosine_similarity(a, b)) is True   # cùng text → sim 1.0
    assert cosine_similarity(a, c) < 0.75                 # stub khác text → sim thấp


# --- (e) batch -------------------------------------------------------------------


def test_batch_calls_client_once_in_input_order(adapter_env):
    stub = DeterministicStubEmbedder()
    texts = ["thư mời tài trợ", "lịch phòng học", "danh sách mentee"]
    vectors = embed_batch(texts, client=stub)
    assert stub.calls == [texts]  # đúng MỘT lần batch, không loop từng text
    assert len(vectors) == 3
    for text, vector in zip(texts, vectors):
        fresh = DeterministicStubEmbedder()
        assert vector == fresh.embed([text])[0]  # đúng thứ tự input


def test_batch_partial_miss_only_sends_missing_texts(adapter_env):
    stub = DeterministicStubEmbedder()
    cached_vector = embed_text("lịch phòng học", client=stub)
    vectors = embed_batch(
        ["thư mời tài trợ", "lịch phòng học", "danh sách mentee"], client=stub
    )
    assert stub.calls[-1] == ["thư mời tài trợ", "danh sách mentee"]  # chỉ text miss
    assert vectors[1] == cached_vector  # phần hit lấy từ cache, đúng vị trí


def test_empty_batch_returns_empty(adapter_env):
    assert embed_batch([], client=DeterministicStubEmbedder()) == []


def test_api_returning_fewer_vectors_fails_closed(adapter_env):
    class ShortStub:  # trả thiếu 1 vector so với số text gửi đi
        def embed(self, texts):
            return [DeterministicStubEmbedder._vector(t, 8) for t in texts[:-1]]

    with pytest.raises(ProcessingFailure, match=r"2/3 vector"):
        embed_batch(["một", "hai", "ba"], client=ShortStub())


# --- (f) thiếu key ---------------------------------------------------------------


def test_missing_key_raises_with_var_name_not_value(adapter_env, monkeypatch):
    # client mặc định (thật) nhưng raise TRƯỚC khi chạm httpx — vẫn offline
    with pytest.raises(MissingCredentials, match="GEMINI_API_KEY"):
        embed_text("x")

    monkeypatch.setenv("GEMINI_API_KEY", "DIEN_KEY_THAT_VAO_.env_XYZSECRET")
    with pytest.raises(MissingCredentials) as exc_info:
        embed_text("y")
    assert "GEMINI_API_KEY" in str(exc_info.value)
    assert "XYZSECRET" not in str(exc_info.value)  # tên biến, không giá trị


# --- log redaction ---------------------------------------------------------------


def test_log_has_embedding_record_without_source_text(adapter_env):
    stub = DeterministicStubEmbedder()
    embed_text("nội dung seed nhạy cảm không được log", client=stub)

    log_file = adapter_env / "logs" / "calls.jsonl"
    content = log_file.read_text(encoding="utf-8")
    assert "nội dung seed nhạy cảm" not in content  # KHÔNG log text nguồn
    record = json.loads(content.strip().splitlines()[-1])
    assert record["kind"] == "embedding"
    assert record["n_texts"] == 1
    assert record["cached"] is False
    for field in ("ts", "model", "latency_ms"):
        assert field in record
