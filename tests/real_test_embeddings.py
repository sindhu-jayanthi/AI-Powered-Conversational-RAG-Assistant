
import uuid

from langchain_core.documents import Document

from services.embedding_service import get_embedding_model
from services.vector_service import (
    add_documents_to_vector_store,
    get_document_retriever
)


def test_real_embeddings():

    print("Loading Hugging Face embedding model...")

    embeddings = get_embedding_model()

    document_id = f"real-test-{uuid.uuid4().hex[:8]}"

    chunks = [
        Document(
            page_content=(
                "Retrieval Augmented Generation combines "
                "document retrieval with large language models. "
                "PostgreSQL pgvector stores embeddings "
                "and supports similarity search."
            ),
            metadata={
                "source": "rag_test.txt"
            }
        )
    ]

    print("Generating and storing real embeddings...")

    vector_store = add_documents_to_vector_store(
        chunks=chunks,
        embeddings=embeddings,
        collection_name="uploaded_documents",
        document_id=document_id
    )

    print("Searching Neon using semantic retrieval...")

    retriever = get_document_retriever(
        vector_store=vector_store,
        document_id=document_id,
        k=1
    )

    results = retriever.invoke(
        "What is retrieval augmented generation?"
    )

    if results:
        print("\nSUCCESS: Real embedding retrieval passed!")
        print("Retrieved content:", results[0].page_content)
        print("Metadata:", results[0].metadata)
    else:
        print("\nFAILED: No matching documents found.")


if __name__ == "__main__":
    test_real_embeddings()
