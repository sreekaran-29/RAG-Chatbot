import io
from typing import List, Tuple
from fastapi import Request
import fitz  
from docx import Document

def chunk_text(text: str, size: int = 1500, overlap: int = 300) -> List[str]:
    chunks = []
    start = 0
    while start < len(text):
        chunks.append(text[start:start + size].strip())
        start += size - overlap
    return chunks

async def extract_text_from_pdf(pdf_file: str | bytes,chunk_size: int = 1500,overlap: int = 300) -> Tuple[List[str], bool]:
    try:
        if isinstance(pdf_file, str):
            doc = fitz.open(pdf_file)
        else:
            doc = fitz.open(stream=pdf_file, filetype="pdf")

        pages_text = []

        for page_num, page in enumerate(doc):
            blocks = []
            for b in page.get_text("blocks"):
                text = b[4].strip()
                if text:
                    blocks.append((b[1], text)) 

            blocks.sort(key=lambda x: x[0])
            page_text = "\n\n".join(text for _, text in blocks)

            if page_text:
                pages_text.append(page_text)

        doc.close()
        chunks = []
        for page_text in pages_text:
            chunks.extend(chunk_text(page_text, chunk_size, overlap))

        return chunks, True

    except Exception as e:
        return [f"Error extracting text from PDF: {str(e)}"], False

async def extract_text_from_docx(docx_file: str | bytes,chunk_size: int = 1500,overlap: int = 300) -> Tuple[List[str], bool]:
    try:
        if isinstance(docx_file, str):
            document = Document(docx_file)
        else:
            document = Document(io.BytesIO(docx_file))

        paragraphs = []

        for para in document.paragraphs:
            text = para.text.strip()
            if text:
                paragraphs.append(text)

        if not paragraphs:
            return [], True

        full_text = "\n\n".join(paragraphs)
        chunks = chunk_text(full_text, chunk_size, overlap)

        return chunks, True

    except Exception as e:
        return [f"Error extracting text from DOCX: {str(e)}"], False