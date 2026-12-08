from services.embedding_service import get_embedding_model
from services.vector_service import load_vector_store, get_document_retriever
from services.ingestion_service import UPLOAD_COLLECTION

embeddings = get_embedding_model()

vector_store = load_vector_store(
    embeddings=embeddings,
    collection_name=UPLOAD_COLLECTION
)

retriever = get_document_retriever(
    vector_store=vector_store,
    document_id="40956b0b-bf0b-4ad0-b8a5-562cc71463d1",
    k=10
)

results = retriever.invoke("What is the contact phone number?")

for i, doc in enumerate(results, start=1):
    print(f"\n--- RESULT {i} ---")
    print(doc.page_content)
    print("Metadata:", doc.metadata)