
import uuid

from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings

from services.vector_service import (
    create_vector_store,
    get_document_retriever
)


# Temporary embedding implementation for database testing.
# This avoids downloading or loading the real embedding model.
class TestEmbeddings(Embeddings):

    def embed_documents(self, texts):
        return [[0.01] * 384 for _ in texts]

    def embed_query(self, text):
        return [0.01] * 384


def test_pgvector():

    embeddings = TestEmbeddings()

    document_id = f"test-{uuid.uuid4().hex[:8]}"

    chunks = [
        Document(
            page_content="Neon PostgreSQL with pgvector stores document embeddings.",
            metadata={
                "source": "test_document.pdf"
            }
        )
    ]

    print("Creating PGVector collection...")

    vector_store = create_vector_store(
        chunks=chunks,
        embeddings=embeddings,
        collection_name="rag_migration_test"
    )

    print("Inserting test document...")

    # Add the document ID metadata and test retrieval.
    chunks[0].metadata["document_id"] = document_id

    vector_store.add_documents(
        documents=chunks,
        ids=[document_id]
    )

    print("Testing document retrieval...")

    retriever = get_document_retriever(
        vector_store=vector_store,
        document_id=document_id,
        k=1
    )

    results = retriever.invoke(
        "How does pgvector store embeddings?"
    )

    if results:
        print("SUCCESS: Document retrieved!")
        print("Content:", results[0].page_content)
        print("Metadata:", results[0].metadata)
    else:
        print("FAILED: No documents retrieved.")


if __name__ == "__main__":
    test_pgvector()
