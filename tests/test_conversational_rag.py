
import asyncio
import selectors

from services.embedding_service import get_embedding_model
from services.vector_service import load_vector_store,create_vector_store
from services.conversational_rag_service import conversational_rag


SESSION_ID = "550e8400-e29b-41d4-a716-446655440000"


async def test_conversational_rag():

    embeddings = get_embedding_model()

    vector_store = load_vector_store(
        embeddings,
        collection_name="pdf_documents"
    )

    questions = [
        "What is the maximum file upload size?",
        "Can I upload a 30 MB file?"
    ]

    for question in questions:

        print("\nUSER QUESTION:")
        print(question)

        response = await conversational_rag(
            vector_store=vector_store,
            session_id=SESSION_ID,
            question=question
        )

        print("\nREWRITTEN QUESTION:")
        print(response["standalone_question"])

        print("\nCHATBOT ANSWER:")
        print(response["answer"])

        print("\nSOURCES:")

        for doc in response["documents"]:
            print("File:", doc.metadata.get("source"))
            print("Page:", doc.metadata.get("page"))


if __name__ == "__main__":
    asyncio.run(
        test_conversational_rag(),
        loop_factory=lambda: asyncio.SelectorEventLoop(
            selectors.SelectSelector()
        )
    )
