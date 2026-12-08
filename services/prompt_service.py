from langchain_core.prompts import ChatPromptTemplate
#Creates structured messages for the LLM.
def get_rag_prompt():

    prompt = ChatPromptTemplate.from_messages([

        (
            "system",
            """
            You are a helpful customer support assistant.

            Answer questions using only the provided context.

            If the answer is not available in the context,
            clearly say that you do not have enough information.

            Do not invent information.
            """
        ),

        (
            "human",
            """
            Context:
            {context}

            Question:
            {question}
            """
        )

    ])

    return prompt

