from database.db import get_supabase
from models.schemas import (
    CustomerEvent, EventType, Channel, TimelineEvent, TrackEventRequest
)
from typing import List, Optional
from datetime import datetime, timezone
import uuid


async def track_event(request: TrackEventRequest) -> CustomerEvent:
    """Track a customer event - append-only operation"""
    db = get_supabase()
    
    event_id = str(uuid.uuid4())
    
    event_data = {
        "id": event_id,
        "customer_id": request.customer_id,
        "event_type": request.event_type.value,
        "channel": request.channel.value,
        "product_id": request.product_id,
        "metadata": request.metadata or {},
        "created_at": datetime.utcnow().isoformat(),
    }
    
    result = db.table("customer_events").insert(event_data).execute()
    
    # Check if we should trigger AI insight generation
    # Milestones: added_to_cart, store_visit, purchase_completed
    milestones = ["added_to_cart", "store_visit", "purchase_completed"]
    should_generate = request.event_type.value in milestones
    
    if not should_generate:
        # Check event count for periodic update (every 5-10 events, let's use 8)
        try:
            count_res = db.table("customer_events").select("id", count="exact").eq("customer_id", request.customer_id).execute()
            count = count_res.count if count_res.count is not None else 0
            if count > 0 and count % 8 == 0:
                should_generate = True
        except Exception as e:
            print(f"Error fetching event count: {e}")
            
    if should_generate:
        from services.insight_service import generate_insight
        import asyncio
        asyncio.create_task(generate_insight(request.customer_id))
    
    if result.data:
        return CustomerEvent(**result.data[0])
    
    return CustomerEvent(**event_data)


async def get_customer_events(
    customer_id: str,
    limit: int = 50,
    days: int = 14,
) -> List[CustomerEvent]:
    """Get customer's recent events"""
    db = get_supabase()
    
    result = (
        db.table("customer_events")
        .select("*")
        .eq("customer_id", customer_id)
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
    )
    
    return [CustomerEvent(**e) for e in result.data]


async def get_customer_timeline(customer_id: str) -> List[TimelineEvent]:
    """Build human-readable timeline from events"""
    events = await get_customer_events(customer_id, limit=100)
    
    if not events:
        return []
    
    timeline = []
    now = datetime.now(timezone.utc)
    
    for event in events:
        event_time = event.created_at
        if event_time.tzinfo is None:
            event_time = event_time.replace(tzinfo=timezone.utc)
        # Calculate relative time label
        time_diff = now - event_time
        
        if time_diff.days == 0:
            if time_diff.seconds < 60:
                relative_label = "Just now"
            elif time_diff.seconds < 3600:
                minutes = time_diff.seconds // 60
                relative_label = f"{minutes} minute{'s' if minutes != 1 else ''} ago"
            else:
                hours = time_diff.seconds // 3600
                relative_label = f"{hours} hour{'s' if hours != 1 else ''} ago"
        elif time_diff.days == 1:
            relative_label = "Yesterday"
        else:
            relative_label = f"{time_diff.days} days ago"
        
        # Build event description
        text = _build_event_text(event)
        
        timeline.append(TimelineEvent(
            timestamp=event.created_at,
            relative_label=relative_label,
            text=text,
            event_type=event.event_type,
        ))
    
    return timeline


def _build_event_text(event: CustomerEvent) -> str:
    """Build human-readable description for an event"""
    event_type_map = {
        EventType.VIEWED_PRODUCT: "Viewed product",
        EventType.SEARCHED_PRODUCT: "Searched for products",
        EventType.COMPARED_PRODUCT: "Compared products",
        EventType.ADDED_TO_CART: "Added to cart",
        EventType.REMOVED_FROM_CART: "Removed from cart",
        EventType.WISHLIST_ADD: "Added to wishlist",
        EventType.AI_QUERY: "Asked AI assistant",
        EventType.AI_RESPONSE: "Got AI response",
        EventType.STORE_VISIT: "Visited store",
        EventType.EMPLOYEE_ASSIGNED: "Assigned to employee",
        EventType.PURCHASE_COMPLETED: "Completed purchase",
    }
    
    base_text = event_type_map.get(event.event_type, str(event.event_type))
    
    if event.product_id and event.metadata:
        product_name = event.metadata.get("product_name", "product")
        return f"{base_text} - {product_name}"
    
    return base_text
