
from services.ingestion_service import ingest_document


if __name__ == "__main__":

    result = ingest_document(
        file_path="../test_rag_document.pdf"
    )

    print("\nPDF INGESTION RESULT")
    print("-------------------")

    for key, value in result.items():
        print(f"{key}: {value}")
