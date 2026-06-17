from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime
from enum import Enum


class EventType(str, Enum):
    VIEWED_PRODUCT = "viewed_product"
    SEARCHED_PRODUCT = "searched_product"
    COMPARED_PRODUCT = "compared_product"
    ADDED_TO_CART = "added_to_cart"
    REMOVED_FROM_CART = "removed_from_cart"
    WISHLIST_ADD = "wishlist_add"
    AI_QUERY = "ai_query"
    AI_RESPONSE = "ai_response"
    STORE_VISIT = "store_visit"
    EMPLOYEE_ASSIGNED = "employee_assigned"
    PURCHASE_COMPLETED = "purchase_completed"


class Channel(str, Enum):
    WEBSITE = "website"
    MOBILE = "mobile"
    STORE = "store"
    ASSISTANT = "assistant"


# Database Models (what comes back from DB)
class Customer(BaseModel):
    id: str
    full_name: str
    username: str
    password: str
    email: str
    phone: str
    customer_category: Optional[str] = None
    lifetime_value: float = 0.0
    created_at: datetime


class Product(BaseModel):
    id: str
    name: str
    category: str
    description: str
    price: float
    image_url: str
    rating: float
    review_count: int
    tags: List[str]
    stock: int
    created_at: datetime


class ProductReview(BaseModel):
    id: str
    product_id: str
    customer_id: str
    rating: int
    comment: str
    created_at: datetime


class CustomerEvent(BaseModel):
    id: str
    customer_id: str
    event_type: EventType
    channel: Channel
    product_id: Optional[str] = None
    metadata: Optional[dict] = None
    created_at: datetime


class Store(BaseModel):
    id: str
    name: str
    location: str
    created_at: datetime


class Employee(BaseModel):
    id: str
    store_id: str
    name: str
    expertise_tags: List[str]
    conversion_rate: float
    customer_rating: float
    active_customers: int
    created_at: datetime


class CustomerVisit(BaseModel):
    id: str
    customer_id: str
    store_id: str
    checked_in_at: datetime


class Assignment(BaseModel):
    id: str
    customer_id: str
    employee_id: str
    visit_id: Optional[str] = None
    score: float
    assigned_at: datetime


class Purchase(BaseModel):
    id: str
    customer_id: str
    product_id: str
    channel: Channel
    amount: float
    purchased_at: datetime


class AIInsight(BaseModel):
    id: str
    customer_id: str
    summary: str
    predicted_category: Optional[str] = None
    purchase_intent_score: float
    engagement_score: float
    churn_risk_score: float
    generated_at: datetime


class TimelineEvent(BaseModel):
    timestamp: datetime
    relative_label: str
    text: str
    event_type: EventType


# Request/Response Models
class TrackEventRequest(BaseModel):
    customer_id: str
    event_type: EventType
    channel: Channel
    product_id: Optional[str] = None
    metadata: Optional[dict] = None


class ChatRequest(BaseModel):
    customer_id: str
    message: str
    conversation_id: Optional[str] = None


class ChatResponse(BaseModel):
    conversation_id: str
    reply: str
    referenced_product_ids: List[str]


class TimelineResponse(BaseModel):
    events: List[TimelineEvent]


class InsightResponse(BaseModel):
    summary: str
    predicted_category: Optional[str] = None
    purchase_intent_score: float
    engagement_score: float
    churn_risk_score: float
    generated_at: datetime


class AssignEmployeeRequest(BaseModel):
    customer_id: str
    store_id: str
    visit_id: Optional[str] = None


class AssignEmployeeResponse(BaseModel):
    employee_id: str
    employee_name: str
    score: float


class RecommendedProduct(BaseModel):
    id: str
    name: str
    category: str
    price: float
    image_url: str
    rating: float
    reason: str


class CustomerMetrics(BaseModel):
    total_customers: int
    avg_lifetime_value: float
    avg_purchase_intent: float
    avg_engagement: float
    churn_risk_high: int


class EmployeeMetrics(BaseModel):
    top_performer_name: str
    top_conversion_rate: float
    avg_rating: float
    total_active_customers: int


class StoreMetrics(BaseModel):
    store_name: str
    total_visits: int
    avg_assignment_score: float


class AnalyticsResponse(BaseModel):
    customer_metrics: CustomerMetrics
    employee_metrics: EmployeeMetrics
    store_metrics: List[StoreMetrics]
    channel_metrics: dict
    totals: dict
    top_categories: List[dict]
    purchase_intent_distribution: dict
