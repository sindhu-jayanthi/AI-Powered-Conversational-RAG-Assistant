import os

import psycopg
from dotenv import load_dotenv

from langchain_postgres import PostgresChatMessageHistory
from langchain_core.messages import HumanMessage, AIMessage

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

# Convert SQLAlchemy's asyncpg URL into a standard psycopg URL.
PSYCOPG_URL = (
    DATABASE_URL
    .replace("postgresql+asyncpg://", "postgresql://")
    .replace("ssl=require", "sslmode=require")
)

TABLE_NAME = "langchain_chat_history"


async def initialize_chat_history():
    async with await psycopg.AsyncConnection.connect(
        PSYCOPG_URL
    ) as connection:

        await PostgresChatMessageHistory.acreate_tables(
            connection,
            TABLE_NAME
        )

    print("LangChain chat history table created!")


async def get_chat_history(session_id: str):
    connection = await psycopg.AsyncConnection.connect(PSYCOPG_URL)

    history = PostgresChatMessageHistory(
        TABLE_NAME,
        session_id,
        async_connection=connection
    )

    return history, connection