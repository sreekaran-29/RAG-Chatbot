from typing import List
from sentence_transformers import SentenceTransformer
import chromadb
from chromadb.utils import embedding_functions

# Initialize ChromaDB client with persistent storage
client = chromadb.PersistentClient(path="./chroma_db")

# Get or create the collection to avoid "already exists" error
collection = client.get_or_create_collection(
    name="document_collection",
    embedding_function=embedding_functions.SentenceTransformerEmbeddingFunction(
        model_name="all-MiniLM-L6-v2"
    )
)

def embed_texts(texts: List[str]) -> List[List[float]]:
    """
    Generate embeddings for a list of texts using sentence-transformers.
    
    Args:
        texts (List[str]): List of text chunks to embed.
    
    Returns:
        List[List[float]]: List of embeddings for the input texts.
    """
    try:
        model = SentenceTransformer("all-MiniLM-L6-v2")
        embeddings = model.encode(texts, convert_to_numpy=True).tolist()
        return embeddings
    except Exception as e:
        raise Exception(f"Error generating embeddings: {str(e)}")