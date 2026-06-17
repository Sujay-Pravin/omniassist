import uuid
from datetime import datetime
from typing import List, Dict, Any, Optional
from database.db import get_supabase
from models.schemas import ChatRequest, ChatResponse, EventType, Channel, TrackEventRequest
from services import event_service, ai_service

# In-memory cache for product embeddings to support efficient local RAG
PRODUCT_EMBEDDINGS_CACHE: Dict[str, List[float]] = {}
PRODUCT_DETAILS_CACHE: Dict[str, Dict[str, Any]] = {}

async def initialize_product_embeddings_cache_if_needed():
    """
    Fetch all products, build their text representation, and get embeddings
    in a single batched call to avoid rate limits and minimize latency.
    """
    global PRODUCT_EMBEDDINGS_CACHE, PRODUCT_DETAILS_CACHE
    if PRODUCT_EMBEDDINGS_CACHE:
        return
    
    db = get_supabase()
    try:
        res = db.table("products").select("*").execute()
        products = res.data
        if not products:
            return
        
        texts = []
        product_ids = []
        
        for p in products:
            desc = p.get("description") or ""
            text = f"Name: {p['name']}. Category: {p['category']}. Description: {desc}. Tags: {', '.join(p.get('tags', []))}"
            texts.append(text)
            product_ids.append(p["id"])
            PRODUCT_DETAILS_CACHE[p["id"]] = p
            
        # Get embeddings in a batched call
        # We can split into chunks of 25 to be safe with Hugging Face payload sizes
        chunk_size = 25
        for i in range(0, len(texts), chunk_size):
            chunk_texts = texts[i:i+chunk_size]
            chunk_ids = product_ids[i:i+chunk_size]
            
            headers = {"Authorization": f"Bearer {ai_service.HF_API_TOKEN}"}
            url = "https://router.huggingface.co/hf-inference/models/BAAI/bge-small-en-v1.5"
            
            async with httpx_AsyncClient_fallback() as client:
                response = await client.post(url, headers=headers, json={"inputs": chunk_texts}, timeout=15.0)
                if response.status_code == 200:
                    embeddings = response.json()
                    if isinstance(embeddings, list) and len(embeddings) > 0:
                        for pid, emb in zip(chunk_ids, embeddings):
                            # Handle potential nested lists from HF response
                            if isinstance(emb, list):
                                # Some endpoints return structure [[e1...], [e2...]]
                                if len(emb) > 0 and isinstance(emb[0], list):
                                    PRODUCT_EMBEDDINGS_CACHE[pid] = emb[0]
                                else:
                                    PRODUCT_EMBEDDINGS_CACHE[pid] = emb
                else:
                    print(f"Failed to batch embed chunk: {response.text}")
                    
    except Exception as e:
        print(f"Error initializing product embeddings cache: {e}")


def httpx_AsyncClient_fallback():
    import httpx
    return httpx.AsyncClient()


def cosine_similarity(v1: List[float], v2: List[float]) -> float:
    """Calculate cosine similarity between two vectors"""
    if not v1 or not v2 or len(v1) != len(v2):
        return 0.0
    dot_product = sum(a * b for a, b in zip(v1, v2))
    norm_a = sum(a * a for a in v1) ** 0.5
    norm_b = sum(b * b for b in v2) ** 0.5
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot_product / (norm_a * norm_b)


async def handle_chat(request: ChatRequest) -> ChatResponse:
    """
    Handle a shopping assistant chat request.
    1. Immediately write an ai_query event to Supabase
    2. Classify message intent loosely by keywords
    3. Retrieve relevant products via embedding similarity and category keyword match
    4. Call Mistral / Phi-3 with a grounded prompt
    5. Write the reply as an ai_response event
    6. Return response Pydantic model
    """
    db = get_supabase()
    conv_id = request.conversation_id or f"conv_{int(datetime.utcnow().timestamp())}"
    
    # 1. Immediately log the query event
    query_event_request = TrackEventRequest(
        customer_id=request.customer_id,
        event_type=EventType.AI_QUERY,
        channel=Channel.ASSISTANT,
        metadata={"query": request.message, "conversation_id": conv_id}
    )
    await event_service.track_event(query_event_request)
    
    # 2. Classify intent
    message_lower = request.message.lower()
    if "vs" in message_lower or "compare" in message_lower or "comparison" in message_lower:
        intent = "comparison"
    elif any(k in message_lower for k in ["recommend", "best", "suggest", "whats good", "what's good"]):
        intent = "recommendation"
    else:
        intent = "general"
        
    # 3. Pull relevant products to ground the prompt
    await initialize_product_embeddings_cache_if_needed()
    
    referenced_products = []
    
    # Category matches
    categories = [
        "Gaming Laptops", "Ultrabooks", "Smartphones", "Tablets",
        "Accessories", "Monitors", "Keyboards", "Mice", "Audio", "Smart Home"
    ]
    matched_category = None
    for cat in categories:
        if cat.lower() in message_lower:
            matched_category = cat
            break
            
    # Vector similarity search if cache is initialized
    query_emb = await ai_service.get_embeddings(request.message)
    vector_matches = []
    if query_emb and PRODUCT_EMBEDDINGS_CACHE:
        for pid, emb in PRODUCT_EMBEDDINGS_CACHE.items():
            sim = cosine_similarity(query_emb, emb)
            vector_matches.append((pid, sim))
        vector_matches.sort(key=lambda x: x[1], reverse=True)
        
    # Combine category matched and top vector similarity matches
    added_ids = set()
    
    # Add category products first
    if matched_category:
        for pid, p in PRODUCT_DETAILS_CACHE.items():
            if p["category"] == matched_category:
                referenced_products.append(p)
                added_ids.add(pid)
                if len(referenced_products) >= 3:
                    break
                    
    # Add top vector similarity matches
    for pid, sim in vector_matches:
        if len(referenced_products) >= 5:
            break
        if pid not in added_ids and pid in PRODUCT_DETAILS_CACHE:
            referenced_products.append(PRODUCT_DETAILS_CACHE[pid])
            added_ids.add(pid)
            
    # 4. Ground the prompt with product context
    product_context_str = ""
    if referenced_products:
        product_context_str = "Grounding Products context:\n" + "\n".join([
            f"- {p['name']} ({p['category']}): ${p['price']}, Rating {p['rating']}/5. Description: {p['description']}"
            for p in referenced_products
        ])
        
    system_prompt = f"""You are OmniAssist, a helpful, context-aware AI shopping assistant for a premium electronics store.
Use the following grounding product catalog context to answer the user's questions. 
Ground your responses strictly in the specs, prices, and features of these products.
If recommending products, suggest the ones from the context. If comparing, compare their specs.
Keep your answer clear, helpful, professional, and concise.

{product_context_str}
"""

    prompt = f"<s>[INST] {system_prompt}\n\nUser Question: {request.message} [/INST]"
    
    # Call Mistral / Phi-3
    reply = await ai_service.call_llm(prompt, max_new_tokens=350)
    if not reply:
        # Static fallback if HF goes completely offline
        if intent == "comparison":
            reply = "I'm having trouble connecting to our AI server, but comparing our catalog, the ASUS TUF A15 offers excellent graphics value while the Lenovo Legion 5 Pro provides a more premium display and build."
        elif intent == "recommendation":
            reply = "I'm currently offline, but for gaming I highly recommend the ASUS TUF Gaming A15, and for portability the Dell XPS 13 or MacBook Air M3 are outstanding."
        else:
            reply = "I am OmniAssist. I can help you find products, compare options, and manage your cart. What kind of devices are you interested in today?"

    referenced_product_ids = list(added_ids)
    
    # 5. Log the response event
    response_event_request = TrackEventRequest(
        customer_id=request.customer_id,
        event_type=EventType.AI_RESPONSE,
        channel=Channel.ASSISTANT,
        metadata={
            "reply": reply,
            "conversation_id": conv_id,
            "intent": intent,
            "referenced_product_ids": referenced_product_ids
        }
    )
    await event_service.track_event(response_event_request)
    
    return ChatResponse(
        conversation_id=conv_id,
        reply=reply,
        referenced_product_ids=referenced_product_ids
    )
