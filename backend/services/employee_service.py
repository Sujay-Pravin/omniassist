import uuid
from datetime import datetime
from typing import List, Dict, Any, Optional
from database.db import get_supabase
from models.schemas import (
    Employee, Assignment, EventType, Channel, TrackEventRequest,
    InsightResponse, AssignEmployeeResponse, AssignEmployeeRequest
)
from services import event_service, insight_service

async def assign_employee(request: AssignEmployeeRequest) -> AssignEmployeeResponse:
    """
    Scores and assigns the best employee at the store for a customer store visit.
    Formula:
    score = 0.4 * expertise_match + 0.3 * conversion_rate + 0.2 * (customer_rating / 5) + 0.1 * (1 - active_customers / max_active_customers)
    """
    db = get_supabase()
    
    # 1. Fetch employees at this store
    employees_res = db.table("employees").select("*").eq("store_id", request.store_id).execute()
    employees = employees_res.data
    
    if not employees:
        # Fallback if no employees exist at store
        # Fetch any employee or seed one
        all_emp_res = db.table("employees").select("*").limit(1).execute()
        if all_emp_res.data:
            employees = all_emp_res.data
        else:
            raise ValueError(f"No employees found to assign in store {request.store_id}")

    # 2. Get customer's latest predicted category
    predicted_category = None
    try:
        insight = await insight_service.get_latest_insight(request.customer_id)
        if insight:
            predicted_category = insight.predicted_category
    except Exception as e:
        print(f"Error fetching insight during assignment: {e}")

    # 3. Get customer's recently viewed/compared categories
    recent_categories = set()
    try:
        recent_events = (
            db.table("customer_events")
            .select("product_id")
            .eq("customer_id", request.customer_id)
            .in_("event_type", ["viewed_product", "compared_product"])
            .order("created_at", desc=True)
            .limit(10)
            .execute()
        )
        pids = [e["product_id"] for e in recent_events.data if e["product_id"]]
        if pids:
            prod_res = db.table("products").select("category").in_("id", pids).execute()
            recent_categories = {p["category"] for p in prod_res.data}
    except Exception as e:
        print(f"Error fetching recent event categories for assignment: {e}")

    # Calculate max active_customers among employees at this store for scoring
    max_active = max([emp.get("active_customers", 0) for emp in employees]) if employees else 1
    if max_active == 0:
        max_active = 1

    best_employee = None
    best_score = -1.0

    # 4. Score each employee
    for emp in employees:
        # Calculate expertise_match:
        # 1.0 if predicted_category matches employee expertise tags
        # 0.4 if there is partial overlap with recently viewed categories
        # 0 otherwise
        expertise_tags = emp.get("expertise_tags") or []
        expertise_tags_lower = [t.lower() for t in expertise_tags]
        
        expertise_match = 0.0
        if predicted_category and predicted_category.lower() in expertise_tags_lower:
            expertise_match = 1.0
        elif any(cat.lower() in expertise_tags_lower for cat in recent_categories):
            expertise_match = 0.4
            
        conversion_rate = float(emp.get("conversion_rate") or 0.0)
        customer_rating = float(emp.get("customer_rating") or 0.0)
        active_customers = int(emp.get("active_customers") or 0)
        
        score = (
            0.4 * expertise_match +
            0.3 * conversion_rate +
            0.2 * (customer_rating / 5.0) +
            0.1 * (1.0 - (active_customers / max_active))
        )
        
        if score > best_score:
            best_score = score
            best_employee = emp

    # 5. Assign employee and update active customers count
    assignment_id = str(uuid.uuid4())
    db.table("assignments").insert({
        "id": assignment_id,
        "customer_id": request.customer_id,
        "employee_id": best_employee["id"],
        "visit_id": request.visit_id,
        "score": round(best_score, 2),
        "assigned_at": datetime.utcnow().isoformat()
    }).execute()

    # Increment active customer count
    db.table("employees").update({
        "active_customers": best_employee.get("active_customers", 0) + 1
    }).eq("id", best_employee["id"]).execute()

    # 6. Fire employee_assigned event
    event_req = TrackEventRequest(
        customer_id=request.customer_id,
        event_type=EventType.EMPLOYEE_ASSIGNED,
        channel=Channel.STORE,
        metadata={
            "employee_id": best_employee["id"],
            "employee_name": best_employee["name"],
            "score": round(best_score, 2),
            "assignment_id": assignment_id
        }
    )
    await event_service.track_event(event_req)

    return AssignEmployeeResponse(
        employee_id=best_employee["id"],
        employee_name=best_employee["name"],
        score=round(best_score, 2)
    )


async def get_employee_dashboard(employee_id: str) -> List[Dict[str, Any]]:
    """
    Get all customers assigned to an employee with their latest insights and dynamically
    generated talking points from real events.
    """
    db = get_supabase()
    
    # 1. Fetch active assignments for this employee
    assignments_res = (
        db.table("assignments")
        .select("customer_id, score, assigned_at")
        .eq("employee_id", employee_id)
        .order("assigned_at", desc=True)
        .execute()
    )
    
    assignments = assignments_res.data
    if not assignments:
        return []
        
    # De-duplicate to show latest assignment per customer
    unique_assignments = {}
    for a in assignments:
        cust_id = a["customer_id"]
        if cust_id not in unique_assignments:
            unique_assignments[cust_id] = a
            
    dashboard_data = []
    
    for cust_id, assoc in unique_assignments.items():
        # Fetch customer details
        cust_res = db.table("customers").select("*").eq("id", cust_id).execute()
        if not cust_res.data:
            continue
        cust = cust_res.data[0]
        
        # Fetch latest insight
        insight = await insight_service.get_latest_insight(cust_id)
        
        # Fetch recent viewed & compared products
        events_res = (
            db.table("customer_events")
            .select("event_type, product_id, metadata, created_at")
            .eq("customer_id", cust_id)
            .in_("event_type", ["viewed_product", "compared_product", "added_to_cart"])
            .order("created_at", desc=True)
            .limit(15)
            .execute()
        )
        events = events_res.data
        
        # Pull recently viewed product items
        viewed_pids = [e["product_id"] for e in events if e["product_id"]]
        recently_viewed = []
        if viewed_pids:
            prod_res = db.table("products").select("id, name, price, category").in_("id", list(set(viewed_pids))).execute()
            recently_viewed = prod_res.data
            
        # Generate custom talking points from compared_product events & insights
        talking_points = await _generate_talking_points(cust_id, events, insight)
        
        dashboard_data.append({
            "id": cust_id,
            "name": cust["full_name"],
            "username": cust["username"],
            "intent": float(insight.purchase_intent_score) if insight else 0.5,
            "category": insight.predicted_category if insight else "Electronics",
            "summary": insight.summary if insight else "No active summary. Assist customer with general shopping.",
            "recently_viewed": recently_viewed[:3],
            "talking_points": talking_points
        })
        
    return dashboard_data


async def _generate_talking_points(customer_id: str, events: List[Dict], insight: Any) -> List[str]:
    """
    Generate contextual suggested talking points dynamically based on actual comparison events,
    views, and intent scores.
    """
    db = get_supabase()
    points = []
    
    # 1. Look for compared products
    compared_events = [e for e in events if e["event_type"] == "compared_product"]
    compare_product_names = []
    
    for ce in compared_events:
        metadata = ce.get("metadata") or {}
        # Try to pull product names from metadata if logged
        p1 = metadata.get("product_1_name") or metadata.get("product_name")
        p2 = metadata.get("product_2_name")
        if p1 and p2:
            compare_product_names.append((p1, p2))
            
    if compare_product_names:
        p1, p2 = compare_product_names[0]
        points.append(f"Customer compared {p1} and {p2} multiple times. Emphasize differences in performance vs battery.")
        points.append("Likely concerns: Warranty coverage or EMI options. Introduce financing terms.")
    else:
        # Generic comparison check based on views in same category
        viewed_pids = [e["product_id"] for e in events if e["event_type"] == "viewed_product" and e["product_id"]]
        if viewed_pids:
            prod_res = db.table("products").select("name, category").in_("id", list(set(viewed_pids))[:3]).execute()
            viewed_prods = prod_res.data
            if len(viewed_prods) >= 2:
                names = [p["name"] for p in viewed_prods]
                points.append(f"Customer is comparing {names[0]} and {names[1]} in {viewed_prods[0]['category']}. Walk them through specific spec sheets.")
            elif len(viewed_prods) == 1:
                points.append(f"Customer spent time looking at {viewed_prods[0]['name']}. Ask if they'd like a live demo of its features.")
                
    # 2. Add points based on purchase intent
    if insight:
        if insight.purchase_intent_score > 0.8:
            points.append(f"High purchase intent detected ({Math_round_percent(insight.purchase_intent_score)}%). Guide customer toward checkout and highlight return policy.")
        elif insight.purchase_intent_score > 0.5:
            points.append(f"Moderate interest in {insight.predicted_category or 'electronics'}. Ask about their primary use case (work vs gaming).")
        
        if insight.churn_risk_score > 0.6:
            points.append("High churn risk. Offer an instant in-store loyalty coupon to boost conversion.")
            
    # Fallback default talking points if history is too sparse
    if not points:
        points = [
            "Welcome the customer. Introduce current promotions in key computing sections.",
            "Ask if they are shopping for personal or business needs today.",
            "Offer to compare top-rated devices side-by-side."
        ]
        
    return points

def Math_round_percent(score: float) -> int:
    return int(round(score * 100))


async def get_active_assignment(customer_id: str) -> Optional[Dict[str, Any]]:
    """Get the active employee assignment for a customer"""
    db = get_supabase()
    
    # Query the latest assignment for the customer
    res = (
        db.table("assignments")
        .select("id, employee_id, score, assigned_at, employees(name, expertise_tags)")
        .eq("customer_id", customer_id)
        .order("assigned_at", desc=True)
        .limit(1)
        .execute()
    )
    
    if res.data:
        assignment = res.data[0]
        emp = assignment.get("employees") or {}
        return {
            "assignment_id": assignment["id"],
            "employee_id": assignment["employee_id"],
            "employee_name": emp.get("name", "Unknown Employee"),
            "expertise_tags": emp.get("expertise_tags", []),
            "score": float(assignment["score"] or 0.0),
            "assigned_at": assignment["assigned_at"]
        }
    return None
