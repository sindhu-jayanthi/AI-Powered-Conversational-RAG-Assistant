from pydantic import BaseModel
from services.conversational_rag_service import conversational_rag
from sqlalchemy import select
from uuid import UUID
from database.connection import AsyncSessionLocal
from database.models import User, ChatSession
from contextlib import asynccontextmanager
from pathlib import Path
from uuid import uuid4
from services.active_document_service import get_active_document, set_active_document
from services.title_service import generate_chat_title
from services.chat_history_service import get_chat_history
from fastapi import FastAPI, UploadFile, File, HTTPException, Request
from starlette.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from services.embedding_service import get_embedding_model
from services.ingestion_service import ingest_document


PROJECT_ROOT = Path(__file__).resolve().parent
UPLOAD_DIRECTORY = PROJECT_ROOT / "uploads"

SUPPORTED_EXTENSIONS = {".pdf", ".txt", ".docx"}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load the embedding model once when the application starts
    app.state.embeddings = get_embedding_model()

    UPLOAD_DIRECTORY.mkdir(parents=True, exist_ok=True)

    yield


app = FastAPI(
    title="Conversational RAG Chatbot",
    description="Upload documents and build a searchable knowledge base",
    version="1.0.0",
    lifespan=lifespan
)

app = FastAPI(
    title="AI-Powered Conversational RAG Assistant",
    description="AI-powered document question-answering application",
    version="1.0.0",
    lifespan=lifespan
)
class ChatRequest(BaseModel):
    session_id: str
    question: str


@app.get("/")
async def root():
    return {
        "message": "Conversational RAG API is running"
    }


@app.post("/documents/upload")
async def upload_document(
    request: Request,
    file: UploadFile = File(...)
):
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="No filename provided"
        )

    extension = Path(file.filename).suffix.lower()

    if extension not in SUPPORTED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only PDF, TXT and DOCX files are supported"
        )

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    # Give the stored file a unique name
    stored_filename = f"{uuid4()}{extension}"
    file_path = UPLOAD_DIRECTORY / stored_filename

    try:
        # Save the uploaded file
        file_path.write_bytes(content)

        # Reuse the embedding model loaded at startup
        result = await run_in_threadpool(
            ingest_document,
            str(file_path),
            request.app.state.embeddings
        )

        # Persist original filename alongside internal UUID file_name
        set_active_document(
            document_id=result["document_id"],
            file_name=result["file_name"],
            original_filename=file.filename
        )

        return {
            "success": True,
            "original_filename": file.filename,
            "result": result
        }

    except (ValueError, FileNotFoundError) as error:
        file_path.unlink(missing_ok=True)

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:
        file_path.unlink(missing_ok=True)

        raise HTTPException(
            status_code=500,
            detail="Document processing failed"
        )

    finally:
        await file.close()





@app.post("/chat")
async def chat_with_document(
    request: Request,
    chat_request: ChatRequest
):
    try:
        # Step 1: Validate the session ID
        try:
            session_uuid = UUID(chat_request.session_id)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail="Invalid session ID"
            )

        # Step 2: Verify that the session belongs to our guest user
        async with AsyncSessionLocal() as db:

            result = await db.execute(
                select(ChatSession)
                .join(User)
                .where(
                    ChatSession.id == session_uuid,
                    User.email == GUEST_EMAIL
                )
            )

            chat_session = result.scalar_one_or_none()


            if chat_session is None:
                raise HTTPException(
                    status_code=404,
                    detail="Chat session not found"
                )
            # Retrieve document associated with this session
            document_id = chat_session.document_id
            if not document_id:
                raise HTTPException(
                    status_code=409,
                    detail="No document is associated with this conversation."
                )

            current_title = chat_session.title
            session_document_name = chat_session.document_name

        # Step 3: Generate the conversational RAG response
        response = await conversational_rag(
            embeddings=request.app.state.embeddings,
            session_id=str(session_uuid),
            document_id=document_id,
            question=chat_request.question
        )

        # Step 4: Generate a title only for a new conversation
        if current_title == "New Chat":

            new_title = generate_chat_title(
                chat_request.question
            )

            async with AsyncSessionLocal() as db:

                result = await db.execute(
                    select(ChatSession).where(
                        ChatSession.id == session_uuid,
                        ChatSession.title == "New Chat"
                    )
                )

                chat_session = result.scalar_one_or_none()

                if chat_session:
                    chat_session.title = new_title
                    await db.commit()

                    current_title = new_title

        # Step 5: Prepare source information
        sources = []
        seen_sources = set()

        for document in response["documents"]:

            metadata = document.metadata

            file_name = session_document_name or metadata.get(
                "file_name",
                "Unknown"
            )

            page = metadata.get("page")

            # Convert zero-based PDF page to human-readable page
            if page is not None:
                page = int(page) + 1

            source_key = (file_name, page)

            # Avoid duplicate source references
            if source_key in seen_sources:
                continue

            seen_sources.add(source_key)

            sources.append({
                "file_name": file_name,
                "page": page
            })

        # Step 6: Return the chatbot response
        return {
            "success": True,
            "session_id": str(session_uuid),
            "title": current_title,
            "question": response["question"],
            "standalone_question": response["standalone_question"],
            "answer": response["answer"],
            "sources": sources
        }

    except HTTPException:
        raise

    except Exception as error:
        print(f"Chat error: {error}")

        raise HTTPException(
            status_code=500,
            detail="Unable to process your question"
        )

GUEST_EMAIL = "guest@rag-chatbot.local"



@app.post("/sessions")
async def create_chat_session():

    # Step 1: Get the currently active document
    active_document = get_active_document()

    if not active_document:
        raise HTTPException(
            status_code=400,
            detail="Please upload a document before starting a conversation"
        )

    document_id = active_document.get("document_id")
    document_name = active_document.get("original_filename") or active_document.get("file_name")

    if not document_id or not document_name:
        raise HTTPException(
            status_code=400,
            detail="Active document information is incomplete"
        )

    async with AsyncSessionLocal() as db:
        try:
            # Step 2: Find the development guest user
            result = await db.execute(
                select(User).where(
                    User.email == GUEST_EMAIL
                )
            )

            guest_user = result.scalar_one_or_none()

            # Step 3: Create guest user if necessary
            if guest_user is None:
                guest_user = User(email=GUEST_EMAIL)
                db.add(guest_user)
                await db.flush()

            # Step 4: Create session with document association
            new_session = ChatSession(
                user_id=guest_user.id,
                title="New Chat",
                document_id=document_id,
                document_name=document_name
            )

            db.add(new_session)

            # Step 5: Save session
            await db.commit()
            await db.refresh(new_session)

            return {
                "success": True,
                "session_id": str(new_session.id),
                "title": new_session.title,
                "created_at": new_session.created_at.isoformat(),
                "document_id": new_session.document_id,
                "document_name": new_session.document_name
            }

        except Exception as error:
            await db.rollback()

            print(f"Session creation error: {error}")

            raise HTTPException(
                status_code=500,
                detail="Unable to create chat session"
            )


@app.get("/sessions")
async def get_sessions():
    async with AsyncSessionLocal() as db:
        # Find the development guest user
        result = await db.execute(
            select(User).where(User.email == GUEST_EMAIL)
        )
        guest_user = result.scalar_one_or_none()

        if guest_user is None:
            return {
                "success": True,
                "sessions": []
            }

        # Retrieve sessions, newest first
        result = await db.execute(
            select(ChatSession)
            .where(ChatSession.user_id == guest_user.id)
            .order_by(ChatSession.created_at.desc())
        )

        sessions = result.scalars().all()

        return {
            "success": True,
            "total_sessions": len(sessions),
            "sessions": [
                {
                    "session_id": str(session.id),
                    "title": session.title,
                    "document_id": session.document_id,
                    "document_name": session.document_name,
                    "created_at": session.created_at.isoformat()
                }
                for session in sessions
            ]
        }

@app.get("/sessions/{session_id}/messages")
async def get_session_messages(session_id: UUID):

    # 1. Verify that this session belongs to our guest user
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(ChatSession)
            .join(User)
            .where(
                ChatSession.id == session_id,
                User.email == GUEST_EMAIL
            )
        )

        chat_session = result.scalar_one_or_none()

        if chat_session is None:
            raise HTTPException(
                status_code=404,
                detail="Chat session not found"
            )
    document_id = chat_session.document_id
    document_name = chat_session.document_name
    title = chat_session.title

    # 2. Retrieve messages from LangChain PostgreSQL history
    history_store, connection = await get_chat_history(
        str(session_id)
    )

    try:
        messages = await history_store.aget_messages()

        return {
            "success": True,
            "session_id": str(session_id),
            "title": title,
            "document_id": document_id,
            "document_name": document_name,
            "total_messages": len(messages),
            "messages": [
                {
                    "role": message.type,
                    "content": message.content
                }
                for message in messages
            ]
        }

    finally:
        await connection.close()
