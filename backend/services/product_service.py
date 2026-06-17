from database.db import get_supabase
from models.schemas import Product, ProductReview
from typing import List, Optional
import uuid


async def get_products(
    category: Optional[str] = None,
    search: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
) -> List[Product]:
    """Get products with optional filtering"""
    db = get_supabase()
    
    query = db.table("products").select("*")
    
    if category:
        query = query.eq("category", category)
    
    if min_price is not None:
        query = query.gte("price", min_price)
    
    if max_price is not None:
        query = query.lte("price", max_price)
    
    result = query.execute()
    
    products = [Product(**p) for p in result.data]
    
    # Client-side search filtering
    if search:
        search_lower = search.lower()
        products = [
            p for p in products
            if search_lower in p.name.lower() or search_lower in p.description.lower()
        ]
    
    return products


async def get_product_by_id(product_id: str) -> Optional[Product]:
    """Get a product by ID with its reviews and related products"""
    db = get_supabase()
    
    # Get product
    product_result = db.table("products").select("*").eq("id", product_id).execute()
    if not product_result.data:
        return None
    
    product_data = product_result.data[0]
    product = Product(**product_data)
    
    # Get reviews
    reviews_result = db.table("product_reviews").select("*").eq("product_id", product_id).execute()
    reviews = [ProductReview(**r) for r in reviews_result.data]
    
    # Get related products (same category, top-rated, excluding itself)
    related_result = (
        db.table("products")
        .select("*")
        .eq("category", product.category)
        .neq("id", product_id)
        .order("rating", desc=True)
        .limit(5)
        .execute()
    )
    related_products = [Product(**p) for p in related_result.data]
    
    return {
        "product": product,
        "reviews": reviews,
        "related_products": related_products,
    }


async def search_products_by_embedding(
    query: str,
    limit: int = 5,
) -> List[Product]:
    """Search products using text embedding similarity (stub for now)"""
    # This will be enhanced later with actual embedding similarity
    # For now, just search by name/description
    return await get_products(search=query)
