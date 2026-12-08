from langchain_community.document_loaders import TextLoader


def load_txt(file_path: str):

    loader = TextLoader(
        file_path,
        encoding="utf-8"
    )

    documents = loader.load() #Returns LangChain Document objects.

    return documents