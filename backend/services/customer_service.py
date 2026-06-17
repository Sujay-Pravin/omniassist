from database.db import get_supabase
from models.schemas import Customer
from typing import Optional


async def get_customer(customer_id: str) -> Optional[Customer]:
    """Get a customer by ID"""
    db = get_supabase()
    result = db.table("customers").select("*").eq("id", customer_id).execute()
    if result.data:
        return Customer(**result.data[0])
    return None


async def get_all_customers():
    """Get all customers"""
    db = get_supabase()
    result = db.table("customers").select("*").execute()
    return [Customer(**c) for c in result.data]
