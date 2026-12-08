
from pathlib import Path
from langchain_chroma import Chroma


# Get the project root directory
PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Use one absolute ChromaDB directory everywhere
CHROMA_DIRECTORY = str(PROJECT_ROOT / "chroma_db")


def create_vector_store(chunks, embeddings, collection_name):

    vector_store = Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        collection_name=collection_name,
        persist_directory=CHROMA_DIRECTORY
    )

    return vector_store


def load_vector_store(embeddings, collection_name):

    vector_store = Chroma(
        collection_name=collection_name,
        embedding_function=embeddings,
        persist_directory=CHROMA_DIRECTORY
    )

    return vector_store

def add_documents_to_vector_store(chunks, embeddings, collection_name, document_id):
    vector_store = load_vector_store(
        embeddings=embeddings,
        collection_name=collection_name
    )

    from pathlib import Path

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
                "document_id": document_id
            }
        }
    )