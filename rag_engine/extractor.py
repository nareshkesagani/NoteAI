
import fitz
from embeddings import model


def extract_pdf(pdf_bytes: bytes):
    """
    Extract PDF text page by page.
    Split text into approximately 200-token chunks
    with 30-token overlap.
    """

    try:
        pdf = fitz.open(stream=pdf_bytes, filetype="pdf")

        if pdf.is_encrypted:
            raise ValueError("Encrypted PDFs are not supported.")

        chunks = []

        tokenizer = model.tokenizer

        chunk_size = 200
        overlap = 30
        step = chunk_size - overlap

        for page_index, page in enumerate(pdf):
            text = page.get_text("text").strip()

            if not text:
                continue

            # Convert page text into token IDs
            token_ids = tokenizer.encode(
                text,
                add_special_tokens=False
            )

            start = 0

            while start < len(token_ids):
                end = start + chunk_size

                chunk_tokens = token_ids[start:end]

                content = tokenizer.decode(
                    chunk_tokens,
                    skip_special_tokens=True
                ).strip()

                if content:
                    chunks.append({
                        "page_number": page_index + 1,
                        "content": content
                    })

                if end >= len(token_ids):
                    break

                start += step

        pdf.close()

        if not chunks:
            raise ValueError(
                "No readable text found. Scanned PDFs are not supported."
            )

        return chunks

    except ValueError:
        raise
    except Exception as error:
        raise ValueError("Could not read this PDF file.") from error
