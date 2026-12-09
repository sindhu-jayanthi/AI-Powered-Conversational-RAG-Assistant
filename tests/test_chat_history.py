
import asyncio
import selectors
from uuid import uuid4

from langchain_core.messages import HumanMessage, AIMessage
from services.chat_history_service import get_chat_history


async def test_history():

    session_id = str(uuid4())

    history, connection = await get_chat_history(session_id)

    try:
        await history.aadd_messages([
            HumanMessage(content="What is RAG?"),
            AIMessage(content="RAG combines retrieval with generation.")
        ])

        messages = await history.aget_messages()

        print("CHAT HISTORY TEST")
        print("-----------------")
        print("Session ID:", session_id)

        for message in messages:
            print(f"{message.type}: {message.content}")

        assert len(messages) == 2
        print("\nSUCCESS: Chat history saved and retrieved!")

    finally:
        await connection.close()


if __name__ == "__main__":
    asyncio.run(
        test_history(),
        loop_factory=lambda: asyncio.SelectorEventLoop(
            selectors.SelectSelector()
        )
    )
