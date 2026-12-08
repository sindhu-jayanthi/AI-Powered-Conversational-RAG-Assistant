
from services.embedding_service import get_embedding_model
from services.vector_service import create_vector_store
from services.retriever_service import get_retriever
from loaders.text_loader import load_txt
from services.chunk_service import split_documents

# Load documents
documents = load_txt("../data/rag_sample_knowledge_base.txt")

# Split documents
chunks = split_documents(documents)

# Load embedding model
embeddings = get_embedding_model()

# Create vector store
vector_store = create_vector_store(chunks, embeddings)

# Create retriever
retriever = get_retriever(vector_store)

# Ask a question
question = "What is the maximum file upload size?"

# Retrieve relevant documents
results = retriever.invoke(question)

# Print results
for index, doc in enumerate(results, start=1):
    print(f"\nDocument {index}:")
    print(doc.page_content)
