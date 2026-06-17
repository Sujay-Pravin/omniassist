from fastapi import APIRouter
from models.schemas import AnalyticsResponse
from services import analytics_service

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("", response_model=AnalyticsResponse)
async def get_analytics():
    """Get aggregate store, customer, employee, and channel analytics"""
    return await analytics_service.get_analytics_data()
