from fastapi import APIRouter
from models.schemas import ChatRequest, ChatResponse
from services import chat_service

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Chat with the AI shopping assistant"""
    return await chat_service.handle_chat(request)
