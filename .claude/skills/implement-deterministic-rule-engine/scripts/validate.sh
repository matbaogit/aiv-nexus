#!/usr/bin/env bash
set -euo pipefail
skill_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
pack_root="$(cd "$skill_dir/../../.." && pwd)"
artifact="${1:-}"
python "$pack_root/tools/validate_skill_pack.py" --skill "implement-deterministic-rule-engine"
python -m pytest -q --import-mode=importlib "$skill_dir/tests"
if [[ -n "$artifact" ]]; then
  python "$pack_root/tools/validate_artifact.py" "$skill_dir/schemas/artifact.schema.json" "$artifact"
fi
echo "PASS: implement-deterministic-rule-engine"
