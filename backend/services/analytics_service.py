from database.db import get_supabase
from models.schemas import AnalyticsResponse, CustomerMetrics, EmployeeMetrics, StoreMetrics
from typing import List, Dict, Any

async def get_analytics_data() -> AnalyticsResponse:
    """
    Gather and compute analytics metrics across customer profiles, insights,
    employee records, store locations, channels, and intent distributions.
    """
    db = get_supabase()
    
    # 1. Fetch Customers and calculate basic metrics
    cust_res = db.table("customers").select("id, lifetime_value").execute()
    customers = cust_res.data or []
    total_customers = len(customers)
    
    avg_ltv = 0.0
    if total_customers > 0:
        avg_ltv = sum(float(c.get("lifetime_value") or 0.0) for c in customers) / total_customers

    # 2. Fetch Latest Insights per Customer
    insights_res = db.table("ai_insights").select("*").order("generated_at", desc=True).execute()
    insights = insights_res.data or []
    
    # De-duplicate to keep only the latest insight per customer
    latest_insights = {}
    for ins in insights:
        cust_id = ins["customer_id"]
        if cust_id not in latest_insights:
            latest_insights[cust_id] = ins
            
    avg_intent = 0.0
    avg_engage = 0.0
    churn_risk_high = 0
    
    if latest_insights:
        avg_intent = sum(float(i.get("purchase_intent_score") or 0.0) for i in latest_insights.values()) / len(latest_insights)
        avg_engage = sum(float(i.get("engagement_score") or 0.0) for i in latest_insights.values()) / len(latest_insights)
        churn_risk_high = sum(1 for i in latest_insights.values() if float(i.get("churn_risk_score") or 0.0) > 0.6)
        
    cust_metrics = CustomerMetrics(
        total_customers=total_customers,
        avg_lifetime_value=round(avg_ltv, 2),
        avg_purchase_intent=round(avg_intent, 2),
        avg_engagement=round(avg_engage, 2),
        churn_risk_high=churn_risk_high
    )

    # 3. Fetch Employees and compute ratings / conversion rates
    emp_res = db.table("employees").select("*").execute()
    employees = emp_res.data or []
    
    top_performer = "N/A"
    top_conv_rate = 0.0
    avg_rating = 0.0
    total_active_custs = 0
    
    if employees:
        employees_sorted = sorted(employees, key=lambda e: float(e.get("conversion_rate") or 0.0), reverse=True)
        top_performer = employees_sorted[0].get("name", "N/A")
        top_conv_rate = float(employees_sorted[0].get("conversion_rate") or 0.0)
        avg_rating = sum(float(e.get("customer_rating") or 0.0) for e in employees) / len(employees)
        total_active_custs = sum(int(e.get("active_customers") or 0) for e in employees)
        
    emp_metrics = EmployeeMetrics(
        top_performer_name=top_performer,
        top_conversion_rate=round(top_conv_rate, 2),
        avg_rating=round(avg_rating, 2),
        total_active_customers=total_active_custs
    )

    # 4. Fetch Store Metrics
    stores_res = db.table("stores").select("id, name").execute()
    stores = stores_res.data or []
    
    # Fetch customer visits & assignments
    visits_res = db.table("customer_visits").select("store_id").execute()
    visits = visits_res.data or []
    
    assignments_res = db.table("assignments").select("id, score, employee_id").execute()
    assignments = assignments_res.data or []
    
    # Store IDs mapping
    store_metrics_list = []
    for st in stores:
        st_id = st["id"]
        # Count visits
        store_visits = sum(1 for v in visits if v.get("store_id") == st_id)
        
        # Get employees at store to match assignments
        store_emps_res = db.table("employees").select("id").eq("store_id", st_id).execute()
        store_emp_ids = {e["id"] for e in store_emps_res.data} if store_emps_res.data else set()
        
        store_scores = [float(a.get("score") or 0.0) for a in assignments if a.get("employee_id") in store_emp_ids]
        avg_score = sum(store_scores) / len(store_scores) if store_scores else 0.0
        
        store_metrics_list.append(
            StoreMetrics(
                store_name=st["name"],
                total_visits=store_visits,
                avg_assignment_score=round(avg_score, 2)
            )
        )

    # 5. Fetch events and compute totals / channels
    events_res = db.table("customer_events").select("event_type, channel").execute()
    events = events_res.data or []
    total_events = len(events)
    
    channel_counts = {}
    for ev in events:
        chan = ev.get("channel", "unknown")
        channel_counts[chan] = channel_counts.get(chan, 0) + 1
        
    # Purchases count
    purch_res = db.table("purchases").select("amount").execute()
    purchases = purch_res.data or []
    total_purchases = len(purchases)
    total_purchases_amount = sum(float(p.get("amount") or 0.0) for p in purchases)
    
    # Overall conversion rate (completed purchase events vs all visitors/views)
    conv_rate = 0.0
    if total_events > 0:
        conv_rate = (total_purchases / total_events) * 100.0
        
    totals = {
        "total_events": total_events,
        "total_purchases": total_purchases,
        "total_spend": round(total_purchases_amount, 2),
        "conversion_rate": round(conv_rate, 2)
    }

    # 6. Fetch products and calculate Top categories popularity
    products_res = db.table("products").select("id, category").execute()
    products_map = {p["id"]: p["category"] for p in products_res.data} if products_res.data else {}
    
    category_activity = {}
    for ev in events:
        pid = ev.get("product_id")
        if pid and pid in products_map:
            cat = products_map[pid]
            category_activity[cat] = category_activity.get(cat, 0) + 1
            
    top_categories = [
        {"category": cat, "count": count}
        for cat, count in sorted(category_activity.items(), key=lambda x: x[1], reverse=True)
    ]
    if not top_categories:
        # Default list so charts don't break
        top_categories = [{"category": "Gaming Laptops", "count": 1}]

    # 7. Calculate purchase intent distribution
    distribution = {
        "0.0-0.2": 0,
        "0.2-0.4": 0,
        "0.4-0.6": 0,
        "0.6-0.8": 0,
        "0.8-1.0": 0
    }
    for ins in latest_insights.values():
        score = float(ins.get("purchase_intent_score") or 0.0)
        if score <= 0.2:
            distribution["0.0-0.2"] += 1
        elif score <= 0.4:
            distribution["0.2-0.4"] += 1
        elif score <= 0.6:
            distribution["0.4-0.6"] += 1
        elif score <= 0.8:
            distribution["0.6-0.8"] += 1
        else:
            distribution["0.8-1.0"] += 1
            
    return AnalyticsResponse(
        customer_metrics=cust_metrics,
        employee_metrics=emp_metrics,
        store_metrics=store_metrics_list,
        channel_metrics=channel_counts,
        totals=totals,
        top_categories=top_categories[:5],
        purchase_intent_distribution=distribution
    )
