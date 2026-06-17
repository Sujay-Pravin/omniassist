import os
import json
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from database.db import get_supabase
from models.schemas import AIInsight
import uuid

# Hugging Face API token from environment
HF_API_TOKEN = os.getenv("HUGGING_FACE_API_TOKEN", "")


async def generate_insight(customer_id: str) -> Optional[AIInsight]:
    """
    Generate AI insight for a customer based on their activity.
    
    Pipeline:
    1. Fetch recent events, purchases, and chat history
    2. Build structured context
    3. Call Mistral-7B-Instruct
    4. Parse response defensively with fallbacks
    5. Insert as append-only row
    """
    
    db = get_supabase()
    
    try:
        # Step 1: Fetch customer details
        customer_result = db.table("customers").select("*").eq("id", customer_id).execute()
        if not customer_result.data:
            return None
        customer = customer_result.data[0]
        
        # Step 2: Fetch recent events
        events_result = (
            db.table("customer_events")
            .select("event_type, product_id, created_at, metadata")
            .eq("customer_id", customer_id)
            .order("created_at", desc=True)
            .limit(50)
            .execute()
        )
        events = events_result.data
        
        # Step 3: Fetch purchases
        purchases_result = db.table("purchases").select("*").eq("customer_id", customer_id).execute()
        purchases = purchases_result.data
        
        # Step 4: Get product names for context
        viewed_products = []
        for event in events:
            if event.get("event_type") == "viewed_product" and event.get("product_id"):
                prod_result = db.table("products").select("name, category").eq("id", event["product_id"]).execute()
                if prod_result.data:
                    prod = prod_result.data[0]
                    viewed_products.append(f"{prod['name']} ({prod['category']})")
        
        # Step 5: Build context
        context = _build_context(customer, events, purchases, viewed_products)
        
        # Step 6: Call LLM (Mistral with fallback to Phi-3 and then rule-based)
        insight_data = await _call_llm_for_insight(context)
        
        if not insight_data:
            insight_data = _fallback_rule_based_insight(events)
        
        # Step 7: Insert as new row (never update)
        insight_id = str(uuid.uuid4())
        insert_result = db.table("ai_insights").insert({
            "id": insight_id,
            "customer_id": customer_id,
            "summary": insight_data.get("summary", ""),
            "predicted_category": insight_data.get("predicted_category"),
            "purchase_intent_score": float(insight_data.get("purchase_intent_score", 0.5)),
            "engagement_score": float(insight_data.get("engagement_score", 0.5)),
            "churn_risk_score": float(insight_data.get("churn_risk_score", 0.2)),
            "generated_at": datetime.utcnow().isoformat(),
        }).execute()
        
        if insert_result.data:
            result = insert_result.data[0]
            return AIInsight(**result)
        
        return None
        
    except Exception as e:
        print(f"Error generating insight: {e}")
        return None


def _build_context(customer: Dict, events: list, purchases: list, viewed_products: list) -> str:
    """Build a compact, structured context for the LLM"""
    
    # Summarize activity by type
    activity_types = {}
    for event in events:
        event_type = event.get("event_type", "unknown")
        activity_types[event_type] = activity_types.get(event_type, 0) + 1
    
    # Extract recent activity summary
    viewed_count = activity_types.get("viewed_product", 0)
    compared_count = activity_types.get("compared_product", 0)
    cart_count = activity_types.get("added_to_cart", 0)
    purchased_count = len(purchases)
    
    # Determine top category
    categories = {}
    for product_str in viewed_products:
        if "(" in product_str:
            category = product_str.split("(")[-1].rstrip(")")
            categories[category] = categories.get(category, 0) + 1
    
    top_category = max(categories, key=categories.get) if categories else "Electronics"
    
    context = f"""Customer Profile:
Name: {customer.get('full_name', 'Unknown')}
Category: {customer.get('customer_category', 'Unknown')}
Lifetime Value: ${customer.get('lifetime_value', 0):.2f}

Recent Activity (Last 50 events):
- Viewed products: {viewed_count} times
- Compared products: {compared_count} times
- Added to cart: {cart_count} times
- Purchases: {purchased_count}
- Top interest category: {top_category}

Top viewed products:
{', '.join(viewed_products[:5])}

Task: Analyze this customer's behavior and return a JSON object with:
- predicted_category: The product category most likely to purchase next
- purchase_intent_score: 0-1 confidence they will purchase in next 7 days
- engagement_score: 0-1 how engaged they are
- churn_risk_score: 0-1 risk they become inactive
- summary: Brief 1-2 sentence description of their behavior pattern
"""
    
    return context


async def _call_llm_for_insight(context: str) -> Optional[Dict[str, Any]]:
    """Call Mistral API with fallback to Phi-3 using ai_service"""
    from services import ai_service
    
    prompt = f"""<s>[INST] You are a customer behavior analyzer. Analyze the customer profile and activity data provided below.
Return a valid JSON object ONLY. Do not include conversational text, markdown wrapping (such as ```json), or explanations.

The JSON object must have exactly these keys:
- "predicted_category": One of "Gaming Laptops", "Ultrabooks", "Smartphones", "Tablets", "Accessories", "Monitors", "Keyboards", "Mice", "Audio", "Smart Home".
- "purchase_intent_score": A float between 0.0 and 1.0 representing purchase confidence.
- "engagement_score": A float between 0.0 and 1.0 representing activity level.
- "churn_risk_score": A float between 0.0 and 1.0 representing churn risk.
- "summary": A 1-2 sentence description of their current buying behavior.

Data:
{context}

JSON Output: [/INST]"""

    try:
        raw_text = await ai_service.call_llm(prompt, max_new_tokens=256)
        if not raw_text:
            return None
        
        # Clean response defensively
        cleaned = raw_text.strip()
        if "```json" in cleaned:
            cleaned = cleaned.split("```json")[1].split("```")[0].strip()
        elif "```" in cleaned:
            cleaned = cleaned.split("```")[1].split("```")[0].strip()
            
        # Parse JSON
        data = json.loads(cleaned)
        
        # Validate keys and types
        if all(k in data for k in ["predicted_category", "purchase_intent_score", "engagement_score", "churn_risk_score", "summary"]):
            return {
                "predicted_category": str(data["predicted_category"]),
                "purchase_intent_score": float(data["purchase_intent_score"]),
                "engagement_score": float(data["engagement_score"]),
                "churn_risk_score": float(data["churn_risk_score"]),
                "summary": str(data["summary"])
            }
    except Exception as e:
        print(f"Error calling LLM or parsing insight: {e}")
        
    return None


def _fallback_rule_based_insight(events: list) -> Dict[str, Any]:
    """Rule-based scoring when LLM fails"""
    
    # Count event types
    event_counts = {}
    for event in events:
        event_type = event.get("event_type", "unknown")
        event_counts[event_type] = event_counts.get(event_type, 0) + 1
    
    # Calculate scores
    viewed = event_counts.get("viewed_product", 0)
    compared = event_counts.get("compared_product", 0)
    cart = event_counts.get("added_to_cart", 0)
    purchases = event_counts.get("purchase_completed", 0)
    
    # Engagement: based on activity frequency
    engagement_score = min(1.0, (viewed + compared + cart) / 20)
    
    # Purchase intent: based on cart and compare actions
    purchase_intent_score = min(1.0, (compared + cart) / 10)
    
    # Churn risk: low activity = high churn risk
    churn_risk_score = max(0.0, 1.0 - engagement_score * 0.7)
    
    # Predict category as "Gaming Laptops" or "Electronics" based on viewed
    predicted_category = "Gaming Laptops" if viewed > 2 else "Electronics"
    
    summary = f"Customer has viewed {viewed} products and compared {compared} times, indicating moderate interest. Purchase intent is {'high' if purchase_intent_score > 0.6 else 'low'}."
    
    return {
        "summary": summary,
        "predicted_category": predicted_category,
        "purchase_intent_score": purchase_intent_score,
        "engagement_score": engagement_score,
        "churn_risk_score": churn_risk_score,
    }


async def get_latest_insight(customer_id: str) -> Optional[AIInsight]:
    """Get the latest insight for a customer"""
    db = get_supabase()
    
    result = (
        db.table("ai_insights")
        .select("*")
        .eq("customer_id", customer_id)
        .order("generated_at", desc=True)
        .limit(1)
        .execute()
    )
    
    if result.data:
        return AIInsight(**result.data[0])
    
    return None
