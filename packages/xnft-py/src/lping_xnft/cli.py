"""CLI for validating Coral xNFT / Swig xNFT v1 manifests."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from . import XNFT_PROGRAM_ID, validate_manifest


def main(argv: list[str] | None = None) -> int:
    args = list(sys.argv[1:] if argv is None else argv)
    if len(args) >= 1 and args[0] == "validate":
        target = Path(args[1] if len(args) > 1 else "xnft.json")
        data = json.loads(target.read_text(encoding="utf-8"))
        res = validate_manifest(data)
        print(json.dumps({"file": str(target), "program_id": XNFT_PROGRAM_ID, **res}, indent=2))
        return 0 if res["ok"] else 1
    print("Usage: lping-xnft validate [path/to/xnft.json]")
    return 0 if not args else 1


if __name__ == "__main__":
    raise SystemExit(main())
