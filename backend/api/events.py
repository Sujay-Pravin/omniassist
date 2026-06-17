from fastapi import APIRouter
from models.schemas import (
    TrackEventRequest, CustomerEvent, TimelineResponse, TimelineEvent
)
from services import event_service
from typing import List

router = APIRouter(prefix="/events", tags=["events"])


@router.post("/track", response_model=CustomerEvent)
async def track_event(request: TrackEventRequest):
    """Track a customer event"""
    return await event_service.track_event(request)


@router.get("/history/{customer_id}", response_model=TimelineResponse)
async def get_customer_history(customer_id: str):
    """Get customer's event history as a timeline"""
    timeline = await event_service.get_customer_timeline(customer_id)
    return TimelineResponse(events=timeline)
