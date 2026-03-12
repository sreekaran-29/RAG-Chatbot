from services.document_service import process_document, list_uploaded_files, delete_uploaded_file
from fastapi import Query
import os
from fastapi import APIRouter, UploadFile, File, Request
from fastapi.security import HTTPBearer
from model.response_model import ResponseModel as CommonResponse
from services.document_service import process_document

router = APIRouter()
security = HTTPBearer()

@router.post("/upload")
async def upload_file(request: Request, file: UploadFile = File(...)) -> CommonResponse:
    try:
        if not file:
            return CommonResponse(
                data=None,
                is_success=False,
                status_code=400,
                message="No file provided"
            )

        uploaded_file, status = await process_document(file)

        if status:
            return CommonResponse(
                data=uploaded_file,
                is_success=True,
                status_code=200,
                message="File uploaded and stored in vector DB successfully"
            )
        else:
            return CommonResponse(
                data=uploaded_file,
                is_success=False,
                status_code=400,
                message="Failed to upload file"
            )
    except Exception as e:
        return CommonResponse(
            data=None,
            is_success=False,
            status_code=500,
            message=str(e)
        )
    
@router.get("/getAllFiles")
async def get_uploaded_files() -> CommonResponse:
    try:
        files = await list_uploaded_files()
        if not files:
            return CommonResponse(
                data=[],
                is_success=True,
                status_code=200,
                message="No files found"
            )
        return CommonResponse(
            data=files,
            is_success=True,
            status_code=200,
            message="Files fetched successfully"
        )
    except Exception as e:
        return CommonResponse(
            data=None,
            is_success=False,
            status_code=500,
            message=str(e)
        )
    
@router.post("/deleteFile")
async def delete_file(unique_id: str = Query(...)) -> CommonResponse:
    try:
        result, status = await delete_uploaded_file(unique_id)
        if status:
            return CommonResponse(
                data=result,
                is_success=True,
                status_code=200,
                message="File and context deleted successfully"
            )
        else:
            return CommonResponse(
                data=result,
                is_success=False,
                status_code=400,
                message="Failed to delete file/context"
            )
    except Exception as e:
        return CommonResponse(
            data=None,
            is_success=False,
            status_code=500,
            message=str(e)
        )