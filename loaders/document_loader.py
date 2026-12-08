from pathlib import Path

from loaders.text_loader import load_txt
from loaders.pdf_loader import load_pdf
from loaders.docx_loader import load_docx


def load_document(file_path: str):

    extension = Path(file_path).suffix.lower()

    if extension == ".txt":
        return load_txt(file_path)

    elif extension == ".pdf":
        return load_pdf(file_path)

    elif extension == ".docx":
        return load_docx(file_path)

    else:
        raise ValueError(
            f"Unsupported file format: {extension}"
        )



def get_collection_name(file_path: str):

    extension = Path(file_path).suffix.lower()

    collection_mapping = {
        ".txt": "txt_documents",
        ".pdf": "pdf_documents",
        ".docx": "docx_documents"
    }

    if extension not in collection_mapping:
        raise ValueError(f"Unsupported format: {extension}")

    return collection_mapping[extension]