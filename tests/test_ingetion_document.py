
from pathlib import Path

from services.ingestion_service import ingest_document
from services.embedding_service import get_embedding_model
from services.vector_service import load_vector_store
from services.ingestion_service import UPLOAD_COLLECTION


PROJECT_ROOT = Path(__file__).resolve().parent.parent

SAMPLE_FILE = (
    PROJECT_ROOT / "data" / "company_policy_sample.pdf"
)


def test_document_ingestion():
    # Ingest the document
    result = ingest_document(str(SAMPLE_FILE))

    print("\nINGESTION RESULT:")
    print(result)

    # Load the uploaded documents collection
    embeddings = get_embedding_model()

    vector_store = load_vector_store(
        embeddings=embeddings,
        collection_name=UPLOAD_COLLECTION
    )

    # Search for information from the uploaded document
    question = "What is the maximum file upload size?"

    retrieved_documents = vector_store.similarity_search(
        question,
        k=3
    )

    print("\nRETRIEVED DOCUMENTS:")

    for document in retrieved_documents:
        print("\nContent:")
        print(document.page_content)

        print("\nMetadata:")
        print(document.metadata)

    assert len(retrieved_documents) > 0

    print("\nDocument ingestion and retrieval test passed!")


if __name__ == "__main__":
    test_document_ingestion()
