
import os
from dotenv import load_dotenv

from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import (
    create_async_engine,
    async_sessionmaker
)

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL is not configured")

# Parse the Neon connection URL
database_url = make_url(DATABASE_URL)

# Configure SQLAlchemy to use asyncpg
database_url = database_url.set(
    drivername="postgresql+asyncpg"
)

# Remove parameters unsupported by asyncpg
database_url = database_url.difference_update_query(
    ["sslmode", "channel_binding"]
)

# Create asynchronous database engine
engine = create_async_engine(
    database_url,
    echo=False,
    pool_pre_ping=True,
    connect_args={
        "ssl": "require"
    }
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    expire_on_commit=False
)
