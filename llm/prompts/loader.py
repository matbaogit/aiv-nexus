"""Prompt loader — python-frontmatter + Jinja2 (RESEARCH-AI-PROMPTS §4).

Mỗi prompt là 1 file Markdown trong PROMPT_DIR, tách tại dòng `# USER TEMPLATE`:
phía trên → system message (tĩnh, chỉ điền {{output_schema}} sinh từ pydantic model
mà frontmatter trỏ tới); phía dưới → user message, render Jinja2 mỗi request.

Trả kèm (prompt_id, prompt_version, prompt_hash) — 3 thành phần cache key của
adapter (LD-D-006). KHÔNG import llm.adapter — hai bên nối ở DISP sau.
"""

from __future__ import annotations

import hashlib
import importlib
import json
import os
import re
from dataclasses import dataclass
from pathlib import Path

import frontmatter
from jinja2 import Environment, StrictUndefined

# Default đúng .env.example: PROMPT_DIR=llm/prompts — chính là thư mục chứa file này,
# nên default không phụ thuộc CWD.
_DEFAULT_PROMPT_DIR = Path(__file__).resolve().parent

_USER_TEMPLATE_MARKER = re.compile(r"^# USER TEMPLATE\s*$", re.MULTILINE)
_OUTPUT_SCHEMA_PLACEHOLDER = "{{output_schema}}"

_jinja = Environment(undefined=StrictUndefined)


@dataclass(frozen=True)
class RenderedPrompt:
    prompt_id: str
    prompt_version: str
    prompt_hash: str  # sha256 hex của nguyên nội dung file — sửa 1 ký tự là đổi
    system: str
    user: str


def prompt_dir() -> Path:
    return Path(os.environ.get("PROMPT_DIR") or _DEFAULT_PROMPT_DIR)


def file_sha256(path: Path) -> str:
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def _resolve_schema_class(ref: str):
    """'llm/schemas/extraction.py::ExtractionResult' → class pydantic tương ứng."""
    module_path, sep, class_name = ref.partition("::")
    if not sep or not class_name:
        raise ValueError(f"schema ref không hợp lệ: {ref!r} — cần dạng 'path/to/file.py::ClassName'")
    module_name = module_path.removesuffix(".py").replace("/", ".")
    return getattr(importlib.import_module(module_name), class_name)


def render_prompt(prompt_id: str, variables: dict) -> RenderedPrompt:
    path = prompt_dir() / f"{prompt_id}.md"
    if not path.is_file():
        raise FileNotFoundError(f"không thấy prompt {prompt_id!r} tại {path}")

    raw = path.read_text(encoding="utf-8")
    post = frontmatter.loads(raw)
    meta = post.metadata

    parts = _USER_TEMPLATE_MARKER.split(post.content)
    if len(parts) != 2:
        raise ValueError(f"{path}: body phải có đúng một section '# USER TEMPLATE'")
    system_part, user_template = parts[0].strip(), parts[1].strip()

    # {{output_schema}} sinh từ model_json_schema() lúc render — sửa schema một chỗ,
    # prompt tự khớp, không drift (RESEARCH §4). Không dùng Jinja cho phần system để
    # JSON few-shot trong body không bị hiểu nhầm là template.
    if _OUTPUT_SCHEMA_PLACEHOLDER in system_part:
        schema_cls = _resolve_schema_class(str(meta["schema"]))
        schema_json = json.dumps(schema_cls.model_json_schema(), ensure_ascii=False, indent=2)
        system_part = system_part.replace(_OUTPUT_SCHEMA_PLACEHOLDER, schema_json)

    input_vars = list(meta.get("input_vars") or [])
    missing = sorted(set(input_vars) - set(variables))
    if missing:
        raise ValueError(f"{path}: thiếu input_vars {missing} — không render thiếu")
    user = _jinja.from_string(user_template).render(**variables)

    return RenderedPrompt(
        prompt_id=str(meta["id"]),
        prompt_version=str(meta["version"]),
        prompt_hash=file_sha256(path),
        system=system_part,
        user=user,
    )
