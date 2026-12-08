
def generate_chat_title(question: str) -> str:
    """
    Generate a short title from the user's first question.
    """

    title = " ".join(question.strip().split())

    title = title.rstrip("?.! ")

    if len(title) > 60:
        title = title[:57].rsplit(" ", 1)[0] + "..."

    return title or "New Chat"
