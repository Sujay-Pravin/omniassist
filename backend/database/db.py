import os
from supabase import create_client, Client
from typing import Optional

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")

supabase: Optional[Client] = None


def init_supabase():
    global supabase
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise ValueError("SUPABASE_URL and SUPABASE_KEY must be set")
    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
    return supabase


def get_supabase() -> Client:
    global supabase
    if supabase is None:
        init_supabase()
    return supabase


# SQL to create tables
INIT_SQL = """
-- Enable pgcrypto for UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Customers table
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(255) NOT NULL,
    username VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(255),
    customer_category VARCHAR(255),
    lifetime_value DECIMAL(10, 2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    category VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    image_url TEXT,
    rating DECIMAL(3, 2) DEFAULT 3.5,
    review_count INT DEFAULT 0,
    tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    stock INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Product reviews table
CREATE TABLE IF NOT EXISTS product_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id),
    customer_id UUID NOT NULL REFERENCES customers(id),
    rating INT CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Customer events (append-only log)
CREATE TABLE IF NOT EXISTS customer_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id),
    event_type VARCHAR(50) NOT NULL,
    channel VARCHAR(50) NOT NULL,
    product_id UUID REFERENCES products(id),
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Stores table
CREATE TABLE IF NOT EXISTS stores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    location VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Employees table
CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES stores(id),
    name VARCHAR(255) NOT NULL,
    expertise_tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    conversion_rate DECIMAL(3, 2) DEFAULT 0,
    customer_rating DECIMAL(3, 2) DEFAULT 0,
    active_customers INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Customer visits table
CREATE TABLE IF NOT EXISTS customer_visits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id),
    store_id UUID NOT NULL REFERENCES stores(id),
    checked_in_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Assignments table
CREATE TABLE IF NOT EXISTS assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id),
    employee_id UUID NOT NULL REFERENCES employees(id),
    visit_id UUID REFERENCES customer_visits(id),
    score DECIMAL(5, 2),
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Purchases table
CREATE TABLE IF NOT EXISTS purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id),
    product_id UUID NOT NULL REFERENCES products(id),
    channel VARCHAR(50) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    purchased_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- AI Insights (append-only log)
CREATE TABLE IF NOT EXISTS ai_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id),
    summary TEXT,
    predicted_category VARCHAR(255),
    purchase_intent_score DECIMAL(3, 2),
    engagement_score DECIMAL(3, 2),
    churn_risk_score DECIMAL(3, 2),
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_customer_events_customer_created 
    ON customer_events(customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_insights_customer_generated 
    ON ai_insights(customer_id, generated_at DESC);

CREATE INDEX IF NOT EXISTS idx_products_category 
    ON products(category);
"""


def execute_init_sql(sql: str):
    """Execute raw SQL to set up database - for initial setup only"""
    try:
        db = get_supabase()
        # Use the admin API to execute SQL
        result = db.rpc("execute_sql", {"query": sql}).execute()
        return result
    except Exception as e:
        print(f"Error executing init SQL: {e}")
        # This is expected if using Supabase web interface to create tables manually
        return None
