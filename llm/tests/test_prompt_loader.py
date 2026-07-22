"""DISP-02 — loader tách system/user, hash đổi theo nội dung, registry sinh tự động."""

from pathlib import Path

import frontmatter
import pytest
import yaml

from llm.prompts.build_registry import build_registry
from llm.prompts.loader import file_sha256, render_prompt

REPO_ROOT = Path(__file__).resolve().parents[2]
PROMPTS_DIR = REPO_ROOT / "llm" / "prompts"
EXTRACT_UPDATE_MD = PROMPTS_DIR / "extract_update.md"

SAMPLE_VARS = {
    "source_id": "SRC-042",
    "source_type": "status_update",
    "author": "Minh",
    "team": "Truyền thông",
    "created_at": "2026-07-16T09:00:00+07:00",
    "source_text": "Poster đã xong, form đăng ký mở trong hôm nay.",
}


def test_render_splits_system_and_user_at_marker():
    rendered = render_prompt("extract_update", SAMPLE_VARS)

    assert rendered.prompt_id == "extract_update"
    assert rendered.prompt_version == "1.6.0"

    # system = phần tĩnh phía trên marker
    assert "# IDENTITY" in rendered.system
    assert "# RULES" in rendered.system
    assert "# USER TEMPLATE" not in rendered.system
    # {{output_schema}} đã được thay bằng JSON schema sinh từ pydantic
    assert "{{output_schema}}" not in rendered.system
    assert '"ExtractionResult"' in rendered.system
    assert '"missing_information"' in rendered.system

    # user = phần dưới marker, đã render biến
    assert rendered.user.count("<source") == 1
    assert 'id="SRC-042"' in rendered.user
    assert SAMPLE_VARS["source_text"] in rendered.user
    assert "{{" not in rendered.user
    assert "# IDENTITY" not in rendered.user


def test_missing_input_var_raises_clear_error():
    incomplete = {k: v for k, v in SAMPLE_VARS.items() if k != "source_text"}
    with pytest.raises(ValueError, match="source_text"):
        render_prompt("extract_update", incomplete)


def test_unknown_prompt_id_raises():
    with pytest.raises(FileNotFoundError):
        render_prompt("khong_ton_tai", SAMPLE_VARS)


def test_prompt_hash_changes_when_one_char_changes(tmp_path, monkeypatch):
    copy_path = tmp_path / "extract_update.md"
    copy_path.write_bytes(EXTRACT_UPDATE_MD.read_bytes())
    monkeypatch.setenv("PROMPT_DIR", str(tmp_path))

    h1 = render_prompt("extract_update", SAMPLE_VARS).prompt_hash
    assert h1 == file_sha256(EXTRACT_UPDATE_MD)  # bản copy nguyên vẹn → hash khớp bản gốc

    copy_path.write_bytes(EXTRACT_UPDATE_MD.read_bytes() + b".")
    h2 = render_prompt("extract_update", SAMPLE_VARS).prompt_hash
    assert h2 != h1


def test_build_registry_matches_extraction_md(tmp_path):
    registry_path = tmp_path / "registry.yaml"
    build_registry(prompts_dir=PROMPTS_DIR, registry_path=registry_path)

    written = yaml.safe_load(registry_path.read_text(encoding="utf-8"))
    entries = {e["id"]: e for e in written["prompts"]}
    assert "extract_update" in entries

    meta = frontmatter.loads(EXTRACT_UPDATE_MD.read_text(encoding="utf-8")).metadata
    entry = entries["extract_update"]
    assert entry["version"] == str(meta["version"])
    assert entry["sha256"] == file_sha256(EXTRACT_UPDATE_MD)
    assert entry["path"] == "llm/prompts/extract_update.md"


def test_committed_registry_is_in_sync():
    # registry.yaml trong repo phải do build_registry.py sinh và khớp .md hiện tại —
    # lệch nghĩa là ai đó sửa prompt mà chưa chạy lại script (hai nguồn sự thật).
    committed_path = PROMPTS_DIR / "registry.yaml"
    assert committed_path.is_file(), "chưa chạy: python llm/prompts/build_registry.py"
    committed = yaml.safe_load(committed_path.read_text(encoding="utf-8"))
    entries = {e["id"]: e for e in committed["prompts"]}
    assert entries["extract_update"]["sha256"] == file_sha256(EXTRACT_UPDATE_MD)
