
from langchain_core.runnables import (
    RunnablePassthrough,
    RunnableLambda
)
from langchain_core.output_parsers import StrOutputParser

from services.retriever_service import get_retriever
from services.prompt_service import get_rag_prompt
from services.llm_service import get_llm
from services.active_document_service import get_active_document


# Format retrieved documents into context
def format_docs(docs): ##Now the prompt receives one string instead of a list of Document objects.
    return "\n\n".join(
        doc.page_content for doc in docs
    )


def create_rag_chain(vector_store):
    active_document = get_active_document()

    if not active_document:
        raise ValueError("Please upload a document before asking questions.")

    document_id = active_document["document_id"]

    retriever = get_retriever(vector_store,document_id=document_id)

    prompt = get_rag_prompt()

    llm = get_llm()

    # Step 1: Retrieve documents and preserve them
    retrieval_chain = (
        RunnablePassthrough.assign(
            documents=RunnableLambda(
                lambda inputs: retriever.invoke(inputs["question"])
            )
        )
    )

    # Step 2: Generate answer using retrieved documents
    rag_chain = (
        retrieval_chain
        | RunnablePassthrough.assign(
            answer=(
                RunnableLambda(
                    lambda inputs: {
                        "context": format_docs(inputs["documents"]),
                        "question": inputs["question"]
                    }
                )
                | prompt
                | llm
                | StrOutputParser()
            )
        )
    )

    return rag_chain
