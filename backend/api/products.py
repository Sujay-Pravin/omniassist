from fastapi import APIRouter, Query
from typing import List, Optional
from models.schemas import Product
from services import product_service

router = APIRouter(prefix="/products", tags=["products"])


@router.get("", response_model=List[Product])
async def list_products(
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
):
    """Get products with optional filtering by category, search term, or price range"""
    return await product_service.get_products(
        category=category,
        search=search,
        min_price=min_price,
        max_price=max_price,
    )


@router.get("/{product_id}")
async def get_product(product_id: str):
    """Get a product with its reviews and related products"""
    result = await product_service.get_product_by_id(product_id)
    if not result:
        return {"error": "Product not found"}
    return result
