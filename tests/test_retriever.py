from services.embedding_service import get_embedding_model
from services.vector_service import load_vector_store
from services.retriever_service import get_retriever


embeddings = get_embedding_model()

vector_store = load_vector_store(
    embeddings,
    collection_name="pdf_documents"
)

print("Collection count:", vector_store._collection.count())

retriever = get_retriever(vector_store)

documents = retriever.invoke(
    "What is the maximum file upload size?"
)

print("\nNumber of retrieved documents:", len(documents))

for doc in documents:
    print("\nContent:", doc.page_content[:500])
    print("Metadata:", doc.metadata)