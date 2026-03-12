from fastapi import APIRouter

from api.document import router as document_ns
from api.chat_ai import router as chat_ai_ns

api_router = APIRouter()


api_router.include_router(document_ns, prefix="/documents", tags=["Document API"])
api_router.include_router(chat_ai_ns, prefix="/prompt", tags=["Prompt API"])
