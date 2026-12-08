
from services.embedding_service import get_embedding_model
from services.vector_service import (
    load_vector_store,
    get_document_retriever
)
from services.ingestion_service import UPLOAD_COLLECTION
from services.active_document_service import get_active_document

# 1. Load the active document
active_document = get_active_document()

print("ACTIVE DOCUMENT:", active_document)

if not active_document:
    raise ValueError("No active document found")

document_id = active_document["document_id"]

# 2. Load embeddings and ChromaDB
embeddings = get_embedding_model()

vector_store = load_vector_store(
    embeddings=embeddings,
    collection_name=UPLOAD_COLLECTION
)

# 3. Create a filtered retriever
retriever = get_document_retriever(
    vector_store=vector_store,
    document_id=document_id,
    k=5
)

# 4. Retrieve only from the active document
results = retriever.invoke("What is the contact number?")

# 5. Display results
print("\nTOTAL RESULTS:", len(results))

for i, doc in enumerate(results, start=1):
    print(f"\n--- Result {i} ---")
    print("Metadata:", doc.metadata)
    print("Content:", doc.page_content)
