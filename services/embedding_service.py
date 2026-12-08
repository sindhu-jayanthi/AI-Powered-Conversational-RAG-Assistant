"""HuggingFaceEmbeddings: LangChain integration for Hugging Face embedding models.



model_name: Specifies which embedding model to load.



return embeddings: Returns the initialized model for reuse."""
from langchain_huggingface import HuggingFaceEmbeddings


def get_embedding_model():

    embeddings = HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-MiniLM-L6-v2"
    )

    return embeddings