from fastapi import APIRouter, Query
from typing import List
from models.schemas import RecommendedProduct
from services import recommendation_service

router = APIRouter(prefix="/recommendations", tags=["recommendations"])


@router.get("/{customer_id}", response_model=List[RecommendedProduct])
async def get_recommendations(
    customer_id: str,
    limit: int = Query(12, ge=1, le=50),
):
    """Get personalized product recommendations for a customer"""
    return await recommendation_service.get_recommended_products(customer_id, limit)
