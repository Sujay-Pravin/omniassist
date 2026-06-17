from fastapi import APIRouter
from typing import List, Dict, Any
from models.schemas import AssignEmployeeRequest, AssignEmployeeResponse
from services import employee_service

router = APIRouter(tags=["employees"])


@router.post("/assign-employee", response_model=AssignEmployeeResponse)
async def assign(request: AssignEmployeeRequest):
    """Assign an employee to a customer checked into a store"""
    return await employee_service.assign_employee(request)


@router.get("/employee-dashboard/{employee_id}", response_model=List[Dict[str, Any]])
async def get_dashboard(employee_id: str):
    """Get assigned customers and insights for the employee dashboard"""
    return await employee_service.get_employee_dashboard(employee_id)


@router.get("/stores")
async def get_stores():
    """Get all physical stores"""
    from database.db import get_supabase
    db = get_supabase()
    res = db.table("stores").select("*").execute()
    return res.data


@router.get("/employees")
async def list_employees():
    """Get all employees"""
    from database.db import get_supabase
    db = get_supabase()
    res = db.table("employees").select("*").execute()
    return res.data


@router.get("/active-assignment/{customer_id}")
async def get_active_assignment(customer_id: str):
    """Get the active employee assignment for a customer"""
    return await employee_service.get_active_assignment(customer_id)
