
import asyncio
import selectors

from uuid import uuid4

from services.embedding_service import get_embedding_model
from services.conversational_rag_service import conversational_rag


async def test_conversational_rag():

    print("Loading embedding model...")
    embeddings = get_embedding_model()

    session_id = str(uuid4())

    document_id = "7e68c6ce-c068-4756-8d33-0b39282bd8aa"

    print("\nTesting conversational RAG...")

    response = await conversational_rag(
        embeddings=embeddings,
        session_id=session_id,
        document_id=document_id,
        question="What is Retrieval Augmented Generation?"
    )

    print("\nRAG RESPONSE")
    print("------------")

    print("Question:", response["question"])
    print("Standalone question:", response["standalone_question"])
    print("\nGenerated answer:")
    print(response["answer"])

    print("\nRetrieved documents:", len(response["documents"]))

    assert response["answer"]
    assert len(response["documents"]) > 0

    print("\nSUCCESS: Complete conversational RAG test passed!")


if __name__ == "__main__":
    asyncio.run(
        test_conversational_rag(),
        loop_factory=lambda: asyncio.SelectorEventLoop(
            selectors.SelectSelector()
        )
    )
