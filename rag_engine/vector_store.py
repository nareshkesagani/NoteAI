
import os
import faiss
import numpy as np

from embeddings import embed


# Location where the FAISS index will be saved
STORAGE_DIR = os.path.join(os.path.dirname(__file__), "storage")
INDEX_PATH = os.path.join(STORAGE_DIR, "index.faiss")

# Create an empty FAISS index with 384 dimensions
def create_empty_index():
    base_index = faiss.IndexFlatIP(384)
    return faiss.IndexIDMap2(base_index)


# Start with an empty index
index = create_empty_index()


def rebuild(chunks):
    """
    Replace the complete FAISS index using the supplied chunks.
    Each chunk must contain an id and content.
    """

    global index

    new_index = create_empty_index()

    if chunks:
        texts = [chunk["content"] for chunk in chunks]
        ids = np.array(
            [chunk["id"] for chunk in chunks],
            dtype="int64"
        )

        vectors = embed(texts)
        new_index.add_with_ids(vectors, ids)

    os.makedirs(STORAGE_DIR, exist_ok=True)

    temp_path = INDEX_PATH + ".tmp"

    try:
        faiss.write_index(new_index, temp_path)
        os.replace(temp_path, INDEX_PATH)
    except Exception:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        raise

    index = new_index

    return index.ntotal



def search(question, top_k=5, allowed_ids=None):
    """
    Find the most similar chunks for a question.
    Optionally restrict results to selected document chunk IDs.
    """

    if index.ntotal == 0:
        return []

    if allowed_ids is not None:
        allowed_set = set(allowed_ids)
        if not allowed_set:
            return []

        k = index.ntotal
    else:
        allowed_set = None
        k = min(max(1, top_k), index.ntotal)

    question_vector = embed([question])

    scores, ids = index.search(question_vector, k)

    results = []

    for chunk_id, score in zip(ids[0], scores[0]):
        if chunk_id == -1:
            continue

        if allowed_set is not None and int(chunk_id) not in allowed_set:
            continue

        results.append({
            "id": int(chunk_id),
            "score": float(score)
        })

        if len(results) >= top_k:
            break

    return results



# Load a previously saved index when available
if os.path.exists(INDEX_PATH):
    index = faiss.read_index(INDEX_PATH)
