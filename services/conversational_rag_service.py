
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.output_parsers import StrOutputParser
from langchain_core.messages import HumanMessage, AIMessage
from services.active_document_service import get_active_document
from services.vector_service import (
    load_vector_store,
    get_document_retriever
)
from services.ingestion_service import UPLOAD_COLLECTION

from services.prompt_service import get_rag_prompt
from services.llm_service import get_llm
from services.chat_history_service import get_chat_history


def format_docs(documents):
    return "\n\n".join(
        document.page_content
        for document in documents
    )


def create_question_rewriter(llm):
    prompt = ChatPromptTemplate.from_messages([
        (
            "system",
            """
            You are a question rewriting assistant.

            Given the previous conversation and the latest question,
            rewrite the latest question as a standalone question.

            Do not answer the question.
            Preserve its original meaning.
            If it is already understandable, return it unchanged.
            """
        ),
        MessagesPlaceholder(variable_name="chat_history"),
        ("human", "Latest question: {question}")
    ])

    return prompt | llm | StrOutputParser()


async def conversational_rag(embeddings, session_id: str, question: str):
    active_document = get_active_document()

    if not active_document:
        raise ValueError(
            "No active document found. Please upload a document first."
        )

    document_id = active_document["document_id"]

    vector_store = load_vector_store(
        embeddings=embeddings,
        collection_name=UPLOAD_COLLECTION
    )

    retriever = get_document_retriever(
        vector_store=vector_store,
        document_id=document_id,
        k=3
    )

    history_store, connection = await get_chat_history(session_id)

    try:
        chat_history = await history_store.aget_messages()

        llm = get_llm()

        if chat_history:
            question_rewriter = create_question_rewriter(llm)

            standalone_question = await question_rewriter.ainvoke({
                "chat_history": chat_history[-6:],
                "question": question
            })
        else:
            standalone_question = question

        documents = await retriever.ainvoke(standalone_question)

        answer_prompt = get_rag_prompt()
        answer_chain = answer_prompt | llm | StrOutputParser()

        answer = await answer_chain.ainvoke({
            "context": format_docs(documents),
            "question": standalone_question
        })

        await history_store.aadd_messages([
            HumanMessage(content=question),
            AIMessage(content=answer)
        ])

        return {
            "question": question,
            "standalone_question": standalone_question,
            "answer": answer,
            "documents": documents
        }

    finally:
        await connection.close()