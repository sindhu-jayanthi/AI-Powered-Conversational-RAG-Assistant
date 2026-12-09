
from pypdf import PdfReader

pdf_path = "../test_rag_document.pdf"

reader = PdfReader(pdf_path)

print("Total pages:", len(reader.pages))

for index, page in enumerate(reader.pages):
    text = page.extract_text() or ""

    print(f"\nPage {index + 1}")
    print("Text length:", len(text))
    print("Preview:", repr(text[:300]))
