
import asyncio
import selectors

from services.chat_history_service import initialize_chat_history


if __name__ == "__main__":
    asyncio.run(
        initialize_chat_history(),
        loop_factory=lambda: asyncio.SelectorEventLoop(
            selectors.SelectSelector()
        )
    )
