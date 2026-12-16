
from sentence_transformers import SentenceTransformer
import numpy as np


# Load the embedding model once when this file is imported
model = SentenceTransformer(
    "sentence-transformers/all-MiniLM-L6-v2",
    device="cpu"
)


def embed(texts):
    """
    Convert a list of text strings into numerical vectors.
    """

    if not texts:
        return np.empty((0, 384), dtype="float32")

    vectors = model.encode(
        texts,
        normalize_embeddings=True
    )

    return np.asarray(vectors, dtype="float32")
