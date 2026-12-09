
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy.engine import make_url
from langchain_postgres import PGVector


load_dotenv()

# Embedding dimensions for all-MiniLM-L6-v2
EMBEDDING_DIMENSIONS = 384

# PostgreSQL collection configuration
USE_JSONB = True


def get_vector_connection_string():
    """
    Build a synchronous Psycopg connection URL
    from the existing Neon DATABASE_URL.
    """

    database_url = os.getenv("DATABASE_URL")

    if not database_url:
        raise ValueError("DATABASE_URL is not configured")

    url = make_url(database_url)

    # Use Psycopg 3 for LangChain PGVector
    sync_url = url.set(
        drivername="postgresql+psycopg"
    )

    return sync_url.render_as_string(
        hide_password=False
    )


def create_vector_store(chunks, embeddings, collection_name):

    vector_store = PGVector.from_documents(
        documents=chunks,
        embedding=embeddings,
        collection_name=collection_name,
        connection=get_vector_connection_string(),
        embedding_length=EMBEDDING_DIMENSIONS,
        use_jsonb=USE_JSONB
    )

    return vector_store


def load_vector_store(embeddings, collection_name):

    vector_store = PGVector(
        embeddings=embeddings,
        collection_name=collection_name,
        connection=get_vector_connection_string(),
        embedding_length=EMBEDDING_DIMENSIONS,
        use_jsonb=USE_JSONB
    )

    return vector_store


def add_documents_to_vector_store(
    chunks,
    embeddings,
    collection_name,
    document_id
):

    vector_store = load_vector_store(
        embeddings=embeddings,
        collection_name=collection_name
    )

    for chunk in chunks:
        chunk.metadata["document_id"] = document_id

        chunk.metadata["file_name"] = Path(
            chunk.metadata.get("source", "unknown")
        ).name

    ids = [
        f"{document_id}_{index}"
        for index in range(len(chunks))
    ]

    vector_store.add_documents(
        documents=chunks,
        ids=ids
    )

    return vector_store


def get_document_retriever(
    vector_store,
    document_id: str,
    k: int = 3
):

    return vector_store.as_retriever(
        search_type="similarity",
        search_kwargs={
            "k": k,
            "filter": {
                "document_id": {
                    "$eq": document_id
                }
            }
        }
    )
