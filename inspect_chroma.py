
from pathlib import Path

import chromadb

from services.embedding_service import get_embedding_model
from services.vector_service import load_vector_store

PERSIST_DIRECTORY = str(Path("./chroma_db").resolve())
COLLECTION_NAME = "pdf_documents"

print("ChromaDB directory:", PERSIST_DIRECTORY)

# Connect to the existing ChromaDB database
client = chromadb.PersistentClient(
    path=PERSIST_DIRECTORY
)

# Display available collections
collections = client.list_collections()

print("\nAvailable collections:")

for collection in collections:
    print("Collection:", collection.name)
    print("Document count:", collection.count())

# Load our PDF collection
embeddings = get_embedding_model()

vector_store = load_vector_store(
    embeddings,
    collection_name=COLLECTION_NAME
)

print("\nSelected collection:", COLLECTION_NAME)
print("Total documents:", vector_store._collection.count())

# Test a direct similarity search
results = vector_store.similarity_search(
    "What is the maximum file upload size?",
    k=3
)

print("\nSimilarity search results:")

for doc in results:
    print("\nContent:", doc.page_content[:300])
    print("Metadata:", doc.metadata)