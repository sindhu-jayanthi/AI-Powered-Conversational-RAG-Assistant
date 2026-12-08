import asyncio

from database.connection import engine
from database.base import Base
from database.models import User, ChatSession, ChatMessage


async def create_tables():
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    print("Database tables created successfully!")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(create_tables())