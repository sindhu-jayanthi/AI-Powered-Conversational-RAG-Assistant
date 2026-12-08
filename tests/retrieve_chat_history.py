import asyncio
import selectors

from services.chat_history_service import get_chat_history

SESSION_ID = "550e8400-e29b-41d4-a716-446655440000"


async def retrieve_messages():

    history, connection = await get_chat_history(SESSION_ID)

    try:
        messages = await history.aget_messages()

        print("\nPrevious conversation:")

        for message in messages:
            print(message.type, ":", message.content)

    finally:
        await connection.close()


if __name__ == "__main__":
    asyncio.run(
        retrieve_messages(),
        loop_factory=lambda: asyncio.SelectorEventLoop(
            selectors.SelectSelector()
        )
    )