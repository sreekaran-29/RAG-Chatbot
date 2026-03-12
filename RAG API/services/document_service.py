import os
import datetime
import datetime
from fastapi import UploadFile
import os
from typing import Tuple, Dict, Any
from helper.document_helper import chunk_text, extract_text_from_pdf, extract_text_from_docx
from helper.chroma_helper import collection, embed_texts
import uuid
import logging

logging.basicConfig(filename='document_service.log', level=logging.INFO)

async def process_document(file: UploadFile) -> Tuple[Dict[str, Any], bool]:
    try:
        if not file or "." not in file.filename:
            return {"error": "Invalid file"}, False

        file_extension = file.filename.rsplit(".", 1)[-1].lower()
        if file_extension not in {"pdf", "docx", "txt"}:
            return {"error": f"Unsupported file type: {file_extension}"}, False

        upload_dir = "uploaded_files"
        os.makedirs(upload_dir, exist_ok=True)

        unique_id = str(uuid.uuid4())
        file_path = os.path.join(upload_dir, f"{unique_id}_{file.filename}")

        with open(file_path, "wb") as f:
            f.write(await file.read())

        if file_extension == "pdf":
            content, status = await extract_text_from_pdf(file_path)
        elif file_extension == "docx":
            content, status = await extract_text_from_docx(file_path)
        else:  
            with open(file_path, "r", encoding="utf-8") as f:
                text = f.read()
            content = chunk_text(text)  
            status = True

        if not status:
            return {"error": content[0] if content else "Extraction failed"}, False

        ids = [f"{unique_id}_{i}" for i in range(len(content))]
        metadatas = [
            {
                "file": file.filename,
                "unique_id": unique_id,
                "chunk_index": i,
                "timestamp": datetime.datetime.now().isoformat()
            }
            for i in range(len(content))
        ]

        collection.add(
            documents=content,
            embeddings=embed_texts(content),
            ids=ids,
            metadatas=metadatas
        )

        return {
            "file": file.filename,
            "unique_id": unique_id,
            "chunks_stored": len(content)
        }, True

    except Exception as e:
        logging.error(f"Document processing failed: {e}")
        return {"error": str(e)}, False
  
async def list_uploaded_files(directory="uploaded_files"):
    files = []
    try:
        abs_dir = os.path.abspath(directory)
        if not os.path.exists(abs_dir):
            return files
        for fname in os.listdir(abs_dir):
            fpath = os.path.join(abs_dir, fname)
            if os.path.isfile(fpath):
                parts = fname.split("_", 1)
                original_filename = parts[1] if len(parts) > 1 else fname
                stat = os.stat(fpath)
                files.append({
                    "id": parts[0],
                    "modified_name": fname,
                    "file_name": original_filename,
                    "file_type": os.path.splitext(original_filename)[1][1:],
                    "created_by": "Sree Karan",
                    "size": round(stat.st_size / (1024 * 1024), 2),
                    "created_at": datetime.date.fromtimestamp(stat.st_ctime).isoformat(),
                    "modified_at": datetime.date.fromtimestamp(stat.st_mtime).isoformat()
                })
        return files
    except Exception as e:
        logging.error(f"Error listing files: {str(e)}")
        return []
    
async def delete_uploaded_file(unique_id: str) -> Tuple[Dict[str, Any], bool]:
    try:
        # Delete all chunk IDs from ChromaDB
        all_ids = collection.get()["ids"]
        chunk_ids = [id for id in all_ids if id.startswith(f"{unique_id}_")]
        if chunk_ids:
            collection.delete(ids=chunk_ids)
        # Delete all files matching the unique_id pattern in uploaded_files
        upload_dir = "uploaded_files"
        deleted_files = []
        for fname in os.listdir(upload_dir):
            if fname.startswith(f"{unique_id}"):
                file_path = os.path.join(upload_dir, fname)
                try:
                    os.remove(file_path)
                    deleted_files.append(fname)
                    logging.info(f"Deleted file at {file_path}")
                except Exception as fe:
                    logging.warning(f"Failed to delete file {file_path}: {str(fe)}")
        if not deleted_files:
            logging.warning(f"No files found for unique_id {unique_id}")
        return {
            "message": "File(s) and context deleted successfully",
            "chunks_deleted": len(chunk_ids),
            "files_deleted": deleted_files
        }, True
    except Exception as e:
        logging.error(f"Error deleting file with unique ID {unique_id}: {str(e)}")
        return {"error": f"Error deleting file: {str(e)}"}, False