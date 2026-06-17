from fastapi import APIRouter
from models.schemas import InsightResponse
from services import insight_service

router = APIRouter(prefix="/insights", tags=["insights"])


@router.get("/{customer_id}", response_model=InsightResponse)
async def get_customer_insight(customer_id: str):
    """Get the latest AI insight for a customer, generating if needed"""
    
    # Try to get existing insight
    insight = await insight_service.get_latest_insight(customer_id)
    
    # If none exists, generate one
    if not insight:
        insight = await insight_service.generate_insight(customer_id)
    
    if not insight:
        return {
            "summary": "Not enough data yet",
            "predicted_category": None,
            "purchase_intent_score": 0.0,
            "engagement_score": 0.0,
            "churn_risk_score": 0.0,
            "generated_at": "2024-01-01T00:00:00",
        }
    
    return InsightResponse(
        summary=insight.summary,
        predicted_category=insight.predicted_category,
        purchase_intent_score=insight.purchase_intent_score,
        engagement_score=insight.engagement_score,
        churn_risk_score=insight.churn_risk_score,
        generated_at=insight.generated_at,
    )


@router.post("/generate/{customer_id}", response_model=InsightResponse)
async def generate_insight(customer_id: str):
    """Manually trigger insight generation"""
    
    insight = await insight_service.generate_insight(customer_id)
    
    if not insight:
        return {
            "summary": "Failed to generate insight",
            "predicted_category": None,
            "purchase_intent_score": 0.0,
            "engagement_score": 0.0,
            "churn_risk_score": 0.0,
            "generated_at": "2024-01-01T00:00:00",
        }
    
    return InsightResponse(
        summary=insight.summary,
        predicted_category=insight.predicted_category,
        purchase_intent_score=insight.purchase_intent_score,
        engagement_score=insight.engagement_score,
        churn_risk_score=insight.churn_risk_score,
        generated_at=insight.generated_at,
    )
