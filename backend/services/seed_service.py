import uuid
from datetime import datetime, timedelta
import random
from typing import List
from database.db import get_supabase
from models.schemas import Channel, EventType


SEED_PRODUCTS = [
    # Gaming Laptops
    {"name": "ASUS TUF Gaming A15", "category": "Gaming Laptops", "price": 899.99, "rating": 4.7, "review_count": 245, "tags": ["gaming", "amd", "high-performance"], "stock": 15},
    {"name": "Lenovo Legion 5 Pro", "category": "Gaming Laptops", "price": 1299.99, "rating": 4.8, "review_count": 312, "tags": ["gaming", "nvidia", "high-performance"], "stock": 12},
    {"name": "Dell G15", "category": "Gaming Laptops", "price": 799.99, "rating": 4.5, "review_count": 189, "tags": ["gaming", "nvidia"], "stock": 18},
    {"name": "MSI Stealth 15", "category": "Gaming Laptops", "price": 1199.99, "rating": 4.6, "review_count": 234, "tags": ["gaming", "nvidia", "thin"], "stock": 10},
    {"name": "HP Omen 16", "category": "Gaming Laptops", "price": 1099.99, "rating": 4.4, "review_count": 167, "tags": ["gaming", "nvidia", "large-screen"], "stock": 8},
    
    # Ultrabooks
    {"name": "Dell XPS 13 Plus", "category": "Ultrabooks", "price": 1299.99, "rating": 4.7, "review_count": 456, "tags": ["ultrabook", "portable", "premium"], "stock": 20},
    {"name": "MacBook Air M3", "category": "Ultrabooks", "price": 1199.99, "rating": 4.9, "review_count": 523, "tags": ["ultrabook", "apple", "premium"], "stock": 25},
    {"name": "ThinkPad X1 Carbon", "category": "Ultrabooks", "price": 1399.99, "rating": 4.6, "review_count": 234, "tags": ["ultrabook", "business"], "stock": 14},
    {"name": "ASUS ZenBook 14", "category": "Ultrabooks", "price": 799.99, "rating": 4.5, "review_count": 178, "tags": ["ultrabook", "portable", "value"], "stock": 22},
    {"name": "HP Spectre x360", "category": "Ultrabooks", "price": 1099.99, "rating": 4.6, "review_count": 289, "tags": ["ultrabook", "2-in-1", "premium"], "stock": 16},
    
    # Smartphones
    {"name": "iPhone 15 Pro Max", "category": "Smartphones", "price": 1199.99, "rating": 4.8, "review_count": 1234, "tags": ["iphone", "premium", "camera"], "stock": 30},
    {"name": "Samsung Galaxy S24 Ultra", "category": "Smartphones", "price": 1299.99, "rating": 4.7, "review_count": 892, "tags": ["android", "premium", "camera"], "stock": 28},
    {"name": "Google Pixel 9 Pro", "category": "Smartphones", "price": 999.99, "rating": 4.6, "review_count": 567, "tags": ["android", "google", "camera"], "stock": 25},
    {"name": "OnePlus 12", "category": "Smartphones", "price": 799.99, "rating": 4.5, "review_count": 345, "tags": ["android", "fast-charging"], "stock": 20},
    {"name": "Xiaomi 14 Ultra", "category": "Smartphones", "price": 699.99, "rating": 4.4, "review_count": 234, "tags": ["android", "budget-friendly", "camera"], "stock": 35},
    
    # Tablets
    {"name": "iPad Pro 12.9 M4", "category": "Tablets", "price": 1599.99, "rating": 4.8, "review_count": 456, "tags": ["ipad", "productivity", "premium"], "stock": 12},
    {"name": "Samsung Galaxy Tab S10", "category": "Tablets", "price": 899.99, "rating": 4.6, "review_count": 234, "tags": ["android", "productivity"], "stock": 18},
    {"name": "Microsoft Surface Pro 10", "category": "Tablets", "price": 1299.99, "rating": 4.7, "review_count": 345, "tags": ["windows", "productivity", "2-in-1"], "stock": 14},
    {"name": "iPad Air", "category": "Tablets", "price": 599.99, "rating": 4.5, "review_count": 234, "tags": ["ipad", "budget-friendly"], "stock": 22},
    
    # Accessories
    {"name": "Apple AirPods Pro", "category": "Accessories", "price": 249.99, "rating": 4.7, "review_count": 1234, "tags": ["earbuds", "wireless", "premium"], "stock": 50},
    {"name": "Sony WH-1000XM5", "category": "Accessories", "price": 399.99, "rating": 4.8, "review_count": 892, "tags": ["headphones", "noise-cancelling"], "stock": 35},
    {"name": "Anker PowerCore", "category": "Accessories", "price": 29.99, "rating": 4.6, "review_count": 2345, "tags": ["power-bank", "budget"], "stock": 100},
    
    # Monitors
    {"name": "Dell UltraSharp U2723DE", "category": "Monitors", "price": 299.99, "rating": 4.7, "review_count": 234, "tags": ["4k", "professional"], "stock": 12},
    {"name": "LG 27UP550", "category": "Monitors", "price": 349.99, "rating": 4.6, "review_count": 189, "tags": ["4k", "professional"], "stock": 10},
    {"name": "ASUS PG279QM", "category": "Monitors", "price": 499.99, "rating": 4.8, "review_count": 345, "tags": ["gaming", "240hz"], "stock": 8},
    
    # Keyboards
    {"name": "Keychron K8 Pro", "category": "Keyboards", "price": 99.99, "rating": 4.6, "review_count": 567, "tags": ["mechanical", "wireless"], "stock": 25},
    {"name": "Corsair K70 RGB PRO", "category": "Keyboards", "price": 149.99, "rating": 4.7, "review_count": 456, "tags": ["mechanical", "gaming"], "stock": 18},
    
    # Mice
    {"name": "Logitech MX Master 3S", "category": "Mice", "price": 99.99, "rating": 4.8, "review_count": 1234, "tags": ["wireless", "productivity"], "stock": 40},
    {"name": "Razer DeathAdder V3", "category": "Mice", "price": 69.99, "rating": 4.7, "review_count": 678, "tags": ["gaming", "wireless"], "stock": 35},
    
    # Audio
    {"name": "Sonos Arc", "category": "Audio", "price": 799.99, "rating": 4.7, "review_count": 234, "tags": ["soundbar", "smart"], "stock": 8},
    {"name": "Bose SoundLink Max", "category": "Audio", "price": 399.99, "rating": 4.6, "review_count": 289, "tags": ["bluetooth-speaker"], "stock": 15},
    
    # Smart Home
    {"name": "Apple HomePod Mini", "category": "Smart Home", "price": 99.99, "rating": 4.5, "review_count": 456, "tags": ["smart-speaker", "apple"], "stock": 30},
    {"name": "Amazon Echo Dot 5", "category": "Smart Home", "price": 49.99, "rating": 4.4, "review_count": 2345, "tags": ["smart-speaker", "budget"], "stock": 50},
    {"name": "Google Nest Hub Max", "category": "Smart Home", "price": 229.99, "rating": 4.6, "review_count": 345, "tags": ["smart-display", "google"], "stock": 12},
]

SEED_CUSTOMERS = [
    {"full_name": "John Gaming Enthusiast", "username": "john_gamer", "password": "pass123", "email": "john@example.com", "phone": "555-0001"},
    {"full_name": "Sarah Professional", "username": "sarah_pro", "password": "pass123", "email": "sarah@example.com", "phone": "555-0002"},
    {"full_name": "Mike Developer", "username": "mike_dev", "password": "pass123", "email": "mike@example.com", "phone": "555-0003"},
    {"full_name": "Emma Designer", "username": "emma_design", "password": "pass123", "email": "emma@example.com", "phone": "555-0004"},
    {"full_name": "Alex Student", "username": "alex_student", "password": "pass123", "email": "alex@example.com", "phone": "555-0005"},
    {"full_name": "Lisa Tech Junkie", "username": "lisa_tech", "password": "pass123", "email": "lisa@example.com", "phone": "555-0006"},
    {"full_name": "David Casual", "username": "david_casual", "password": "pass123", "email": "david@example.com", "phone": "555-0007"},
    {"full_name": "Sophie Minimalist", "username": "sophie_min", "password": "pass123", "email": "sophie@example.com", "phone": "555-0008"},
    {"full_name": "Tom Budget Hunter", "username": "tom_budget", "password": "pass123", "email": "tom@example.com", "phone": "555-0009"},
    {"full_name": "Rachel Premium", "username": "rachel_prem", "password": "pass123", "email": "rachel@example.com", "phone": "555-0010"},
]

SEED_STORES = [
    {"name": "Downtown Tech Hub", "location": "123 Main St, Downtown"},
    {"name": "Mall Tech Store", "location": "456 Park Ave, Shopping Mall"},
    {"name": "Airport Tech", "location": "789 Terminal Rd, Airport"},
    {"name": "Westside Electronics", "location": "321 West Ave, Westside"},
    {"name": "Central Station Tech", "location": "654 Central Park, Downtown"},
]

SEED_EMPLOYEES = [
    {"name": "Alex Chen", "expertise_tags": ["Gaming Laptops", "Smartphones", "Gaming"], "conversion_rate": 0.85, "customer_rating": 4.8},
    {"name": "Maria Garcia", "expertise_tags": ["Ultrabooks", "Accessories", "Professional"], "conversion_rate": 0.78, "customer_rating": 4.6},
    {"name": "James Wilson", "expertise_tags": ["Gaming Laptops", "Monitors", "Audio"], "conversion_rate": 0.82, "customer_rating": 4.7},
    {"name": "Priya Patel", "expertise_tags": ["Tablets", "Smartphones", "Smart Home"], "conversion_rate": 0.80, "customer_rating": 4.5},
    {"name": "Tom Anderson", "expertise_tags": ["Accessories", "Audio", "Smart Home"], "conversion_rate": 0.75, "customer_rating": 4.4},
    {"name": "Jessica Lee", "expertise_tags": ["Ultrabooks", "Gaming Laptops", "Professional"], "conversion_rate": 0.83, "customer_rating": 4.7},
    {"name": "Marcus Johnson", "expertise_tags": ["Smartphones", "Tablets", "Accessories"], "conversion_rate": 0.79, "customer_rating": 4.5},
    {"name": "Sofia Martinez", "expertise_tags": ["Gaming Laptops", "Ultrabooks", "Audio"], "conversion_rate": 0.81, "customer_rating": 4.6},
    {"name": "Chris Taylor", "expertise_tags": ["Smart Home", "Accessories", "Audio"], "conversion_rate": 0.76, "customer_rating": 4.4},
    {"name": "Emma White", "expertise_tags": ["Tablets", "Smartphones", "Gaming Laptops"], "conversion_rate": 0.84, "customer_rating": 4.8},
]


async def seed_database():
    """Seed database with initial data (idempotent - only seeds if empty)"""
    db = get_supabase()
    
    try:
        # Check if products already exist
        existing = db.table("products").select("id").limit(1).execute()
        if existing.data:
            print("Database already seeded, skipping...")
            return
    except Exception as e:
        print(f"Error checking for existing data: {e}")
        return
    
    try:
        # Seed products
        for product_data in SEED_PRODUCTS:
            product_id = str(uuid.uuid4())
            db.table("products").insert({
                "id": product_id,
                "name": product_data["name"],
                "category": product_data["category"],
                "description": f"{product_data['name']} - High quality product",
                "price": product_data["price"],
                "image_url": f"https://via.placeholder.com/300x300?text={product_data['name'][:20]}",
                "rating": product_data["rating"],
                "review_count": product_data["review_count"],
                "tags": product_data["tags"],
                "stock": product_data["stock"],
            }).execute()
        
        print(f"Seeded {len(SEED_PRODUCTS)} products")
        
        # Seed customers
        customer_ids = []
        for i, customer_data in enumerate(SEED_CUSTOMERS):
            if i == 0:
                customer_id = "238b8094-c999-4937-89b9-098dbacda3fc"
            else:
                customer_id = str(uuid.uuid4())
            customer_ids.append(customer_id)
            db.table("customers").insert({
                "id": customer_id,
                **customer_data,
                "customer_category": random.choice(["Gaming", "Professional", "Student", "Casual"]),
                "lifetime_value": random.randint(100, 5000),
            }).execute()
        
        print(f"Seeded {len(SEED_CUSTOMERS)} customers")
        
        # Seed stores
        store_ids = []
        for store_data in SEED_STORES:
            store_id = str(uuid.uuid4())
            store_ids.append(store_id)
            db.table("stores").insert({
                "id": store_id,
                **store_data,
            }).execute()
        
        print(f"Seeded {len(SEED_STORES)} stores")
        
        # Seed employees
        for i, employee_data in enumerate(SEED_EMPLOYEES):
            store_id = store_ids[i % len(store_ids)]
            db.table("employees").insert({
                "id": str(uuid.uuid4()),
                "store_id": store_id,
                **employee_data,
                "active_customers": random.randint(0, 5),
            }).execute()
        
        print(f"Seeded {len(SEED_EMPLOYEES)} employees")
        
        # Seed customer events and purchases for realistic data
        products = db.table("products").select("id, category, price").execute().data
        product_by_id = {p["id"]: p for p in products}
        
        for customer_id in customer_ids[:5]:  # Focus on first 5 customers for dense activity
            # Generate ~20-30 events per "hot" customer
            for _ in range(random.randint(20, 30)):
                event_type = random.choice([
                    EventType.VIEWED_PRODUCT,
                    EventType.SEARCHED_PRODUCT,
                    EventType.COMPARED_PRODUCT,
                    EventType.ADDED_TO_CART,
                    EventType.WISHLIST_ADD,
                ])
                product = random.choice(products)
                
                db.table("customer_events").insert({
                    "id": str(uuid.uuid4()),
                    "customer_id": customer_id,
                    "event_type": event_type,
                    "channel": random.choice([Channel.WEBSITE, Channel.MOBILE, Channel.ASSISTANT]),
                    "product_id": product["id"],
                    "metadata": None,
                    "created_at": (datetime.utcnow() - timedelta(days=random.randint(0, 14))).isoformat(),
                }).execute()
            
            # Add some purchases
            for _ in range(random.randint(0, 3)):
                product = random.choice(products)
                db.table("purchases").insert({
                    "id": str(uuid.uuid4()),
                    "customer_id": customer_id,
                    "product_id": product["id"],
                    "channel": random.choice([Channel.WEBSITE, Channel.MOBILE]),
                    "amount": float(random.choice(products)["price"]) if hasattr(random.choice(products), "__getitem__") else 100.00,
                    "purchased_at": (datetime.utcnow() - timedelta(days=random.randint(1, 30))).isoformat(),
                }).execute()
        
        print(f"Seeded customer events and purchases")
        
        print("Database seeding complete!")
        
    except Exception as e:
        print(f"Error seeding database: {e}")
        raise


async def reset_database():
    """Clear all data from all tables and run seed_database to re-seed"""
    db = get_supabase()
    
    tables = [
        "assignments",
        "customer_visits",
        "customer_events",
        "product_reviews",
        "purchases",
        "ai_insights",
        "employees",
        "stores",
        "customers",
        "products"
    ]
    
    # Delete all rows in correct order (dependency order)
    for table in tables:
        try:
            db.table(table).delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()
            print(f"Cleared table {table}")
        except Exception as e:
            print(f"Error clearing table {table}: {e}")
            
    # Now run seed_database to reseed all items!
    await seed_database()
