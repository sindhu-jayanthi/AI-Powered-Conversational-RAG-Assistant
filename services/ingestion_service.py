
from pathlib import Path
from uuid import uuid4

from loaders.document_loader import load_document
from services.chunk_service import split_documents
from services.embedding_service import get_embedding_model
from services.vector_service import add_documents_to_vector_store
from services.active_document_service import set_active_document


UPLOAD_COLLECTION = "uploaded_documents"


def ingest_document(file_path: str, embeddings=None):
    file_path = Path(file_path)

    if not file_path.exists():
        raise FileNotFoundError(
            f"Document not found: {file_path}"
        )

    supported_extensions = {".pdf", ".txt", ".docx"}

    if file_path.suffix.lower() not in supported_extensions:
        raise ValueError("Unsupported document format")

    # 1. Load the document
    documents = load_document(str(file_path))

    if not documents:
        raise ValueError("No content found in document")

    # 2. Split the document into chunks
    chunks = split_documents(documents)

    if not chunks:
        raise ValueError("Document could not be split into chunks")

    # 3. Generate a unique document ID
    document_id = str(uuid4())

    # 4. Reuse embeddings if supplied
    if embeddings is None:
        embeddings = get_embedding_model()

    # 5. Store chunks in ChromaDB
    add_documents_to_vector_store(
        chunks=chunks,
        embeddings=embeddings,
        collection_name=UPLOAD_COLLECTION,
        document_id=document_id
    )

    # 6. Mark this document as active
    set_active_document(
        document_id=document_id,
        file_name=file_path.name
    )

    return {
        "document_id": document_id,
        "file_name": file_path.name,
        "total_chunks": len(chunks),
        "collection": UPLOAD_COLLECTION,
        "message": "Document successfully indexed in ChromaDB"
    }
