
import asyncio
from sqlalchemy import text
from database.connection import engine


async def test_connection():
    try:
        async with engine.connect() as connection:
            result = await connection.execute(
                text("SELECT version()")
            )
            print("Neon connection successful!")
            print(result.scalar())

            vector_result = await connection.execute(
                text("""
                    SELECT extname
                    FROM pg_extension
                    WHERE extname = 'vector'
                """)
            )

            print("pgvector:", vector_result.scalar())

    except Exception as error:
        print("Connection failed:", error)

    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(test_connection())
