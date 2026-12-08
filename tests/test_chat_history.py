import asyncio
import selectors

from langchain_core.messages import HumanMessage, AIMessage

from services.chat_history_service import (
    initialize_chat_history,
    get_chat_history
)

SESSION_ID = "550e8400-e29b-41d4-a716-446655440000"


async def save_messages():

    await initialize_chat_history()

    history, connection = await get_chat_history(SESSION_ID)

    try:
        await history.aadd_messages([
            HumanMessage(content="What is RAG?"),
            AIMessage(content="RAG stands for Retrieval-Augmented Generation.")
        ])

        print("Messages saved successfully!")

    finally:
        await connection.close()


if __name__ == "__main__":
    asyncio.run(
        save_messages(),
        loop_factory=lambda: asyncio.SelectorEventLoop(
            selectors.SelectSelector()
        )
    )