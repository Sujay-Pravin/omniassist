from database.db import get_supabase
from models.schemas import Product, RecommendedProduct
from typing import List
from services import insight_service

async def get_recommended_products(
    customer_id: str,
    limit: int = 12,
) -> List[RecommendedProduct]:
    """
    Get personalized product recommendations based on customer insights.
    
    Logic:
    1. Pull top-rated products in customer's predicted_category first (if exists in latest insight)
    2. Fill remaining slots using tags/category overlap with recently viewed/wishlisted/compared products weighted by recency
    3. Pad remaining slots with global trending products (rating * review_count)
    4. Exclude already-purchased products
    """
    db = get_supabase()
    
    recommended_ids = set()
    recommendations = []
    
    # 1. Fetch purchased products to exclude
    try:
        purchases_result = db.table("purchases").select("product_id").eq("customer_id", customer_id).execute()
        purchased_ids = {p["product_id"] for p in purchases_result.data}
    except Exception as e:
        print(f"Error fetching purchases: {e}")
        purchased_ids = set()

    # Get all products from database
    try:
        products_result = db.table("products").select("*").execute()
        all_products = {p["id"]: Product(**p) for p in products_result.data}
    except Exception as e:
        print(f"Error fetching products: {e}")
        return []

    # 2. Get customer's latest insight and predicted category
    predicted_category = None
    try:
        insight = await insight_service.get_latest_insight(customer_id)
        if insight and insight.predicted_category:
            predicted_category = insight.predicted_category
    except Exception as e:
        print(f"Error fetching latest insight: {e}")

    # 3. Pull top-rated products in predicted category first
    if predicted_category:
        category_products = [
            p for p in all_products.values()
            if p.category == predicted_category and p.id not in purchased_ids
        ]
        # Sort by rating descending
        category_products.sort(key=lambda p: p.rating, reverse=True)
        for prod in category_products:
            if len(recommendations) < limit:
                recommendations.append(
                    RecommendedProduct(
                        id=prod.id,
                        name=prod.name,
                        category=prod.category,
                        price=prod.price,
                        image_url=prod.image_url,
                        rating=prod.rating,
                        reason=f"Matches your interest in {predicted_category}",
                    )
                )
                recommended_ids.add(prod.id)

    # 4. Pull recently viewed, wishlisted, or compared products
    try:
        events_result = (
            db.table("customer_events")
            .select("product_id, event_type, created_at")
            .eq("customer_id", customer_id)
            .in_("event_type", ["viewed_product", "wishlist_add", "compared_product"])
            .order("created_at", desc=True)
            .limit(20)
            .execute()
        )
        recent_events = events_result.data
    except Exception as e:
        print(f"Error fetching recent events: {e}")
        recent_events = []

    if len(recommendations) < limit and recent_events:
        # Assign weights to items based on recency and action type
        # For simplicity, calculate a match score for each product in catalog
        catalog_scores = {}
        
        # Build profile from history
        history_categories = {}
        history_tags = {}
        
        for idx, event in enumerate(recent_events):
            pid = event.get("product_id")
            if not pid or pid not in all_products:
                continue
            
            prod = all_products[pid]
            recency_weight = 1.0 - (idx * 0.04) # Decay weight for older events
            action_weight = 1.5 if event["event_type"] == "wishlist_add" else 1.2 if event["event_type"] == "compared_product" else 1.0
            total_weight = recency_weight * action_weight
            
            # Category weight
            history_categories[prod.category] = history_categories.get(prod.category, 0.0) + total_weight
            
            # Tag weight
            for tag in prod.tags:
                history_tags[tag] = history_tags.get(tag, 0.0) + total_weight

        # Score remaining products
        for pid, prod in all_products.items():
            if pid in purchased_ids or pid in recommended_ids:
                continue
            
            score = 0.0
            # Category match score
            score += history_categories.get(prod.category, 0.0) * 2.0
            
            # Tag overlap score
            for tag in prod.tags:
                score += history_tags.get(tag, 0.0)
            
            if score > 0:
                catalog_scores[pid] = score

        # Sort candidate products by overlap score
        candidates = sorted(catalog_scores.items(), key=lambda x: x[1], reverse=True)
        for pid, score in candidates:
            if len(recommendations) < limit:
                prod = all_products[pid]
                recommendations.append(
                    RecommendedProduct(
                        id=prod.id,
                        name=prod.name,
                        category=prod.category,
                        price=prod.price,
                        image_url=prod.image_url,
                        rating=prod.rating,
                        reason=f"Similar to items you've checked out",
                    )
                )
                recommended_ids.add(prod.id)

    # 5. Pad the rest with global trending products (rating * review_count)
    if len(recommendations) < limit:
        trending = [
            (p.id, p.rating * p.review_count, p)
            for p in all_products.values()
            if p.id not in purchased_ids and p.id not in recommended_ids
        ]
        trending.sort(key=lambda x: x[1], reverse=True)
        
        for _, _, prod in trending:
            if len(recommendations) < limit:
                recommendations.append(
                    RecommendedProduct(
                        id=prod.id,
                        name=prod.name,
                        category=prod.category,
                        price=prod.price,
                        image_url=prod.image_url,
                        rating=prod.rating,
                        reason="Trending on OmniStore",
                    )
                )
                recommended_ids.add(prod.id)
                
    return recommendations
