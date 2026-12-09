from services.embedding_service import get_embedding_model
from services.vector_service import load_vector_store

DOCUMENT_ID = "7e68c6ce-c068-4756-8d33-0b39282bd8aa"

COLLECTION_NAME = "uploaded_documents"


if __name__ == "__main__":

    print("Loading embedding model...")
    embeddings = get_embedding_model()

    print("Connecting to Neon PGVector...")
    vector_store = load_vector_store(
        embeddings=embeddings,
        collection_name=COLLECTION_NAME
    )

    print("Searching for relevant document chunks...")

    retriever = vector_store.as_retriever(
        search_type="similarity",
        search_kwargs={
            "k": 3,
            "filter": {
                "document_id": {
                    "$eq": DOCUMENT_ID
                }
            }
        }
    )

    results = retriever.invoke(
        "What is Retrieval Augmented Generation and how does it work?"
    )

    print("\nRETRIEVAL RESULTS")
    print("-----------------")

    for index, document in enumerate(results, start=1):
        print(f"\nResult {index}:")
        print(document.page_content)
        print("Metadata:", document.metadata)

    print(f"\nTotal results retrieved: {len(results)}")