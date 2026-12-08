
import json
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
ACTIVE_DOCUMENT_FILE = PROJECT_ROOT / "active_document.json"


def set_active_document(document_id: str, file_name: str, original_filename: str | None = None): #saves the latest uploaded document's ID, stored filename, and original filename.
    data = {
        "document_id": document_id,
        "file_name": file_name
    }
    if original_filename:
        data["original_filename"] = original_filename

    ACTIVE_DOCUMENT_FILE.write_text(
        json.dumps(data, indent=4),
        encoding="utf-8"
    )


def get_active_document(): # retrieves that information whenever a chat request arrives.
    if not ACTIVE_DOCUMENT_FILE.exists():
        return None

    return json.loads(
        ACTIVE_DOCUMENT_FILE.read_text(encoding="utf-8")
    )
