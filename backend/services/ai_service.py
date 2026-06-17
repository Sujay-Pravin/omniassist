import os
import httpx
from typing import Optional, List, Dict, Any

HF_API_TOKEN = os.getenv("HUGGING_FACE_API_TOKEN", "")

async def get_embeddings(text: str) -> List[float]:
    """
    Generate text embeddings using BAAI/bge-small-en-v1.5 via HF Inference API
    """
    if not HF_API_TOKEN:
        print("Warning: HUGGING_FACE_API_TOKEN is empty. Cannot generate embeddings.")
        return []
    
    headers = {"Authorization": f"Bearer {HF_API_TOKEN}"}
    url = "https://router.huggingface.co/hf-inference/models/BAAI/bge-small-en-v1.5"
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(url, headers=headers, json={"inputs": text})
            if response.status_code == 200:
                result = response.json()
                if isinstance(result, list) and len(result) > 0:
                    # Some HF endpoints return a list containing the embedding list
                    if isinstance(result[0], list):
                        return result[0]
                    return result
            else:
                print(f"HF Embeddings Error {response.status_code}: {response.text}")
    except Exception as e:
        print(f"Error calling HF Embeddings: {e}")
    
    return []


async def call_llm(prompt: str, max_new_tokens: int = 512) -> Optional[str]:
    """
    Generate text using meta-llama/Meta-Llama-3-8B-Instruct via featherless-ai provider
    """
    if not HF_API_TOKEN:
        print("Warning: HUGGING_FACE_API_TOKEN is empty. Cannot generate text.")
        return None
    
    from huggingface_hub import InferenceClient
    
    try:
        client = InferenceClient(
            provider="featherless-ai",
            api_key=HF_API_TOKEN,
        )
        
        # We call chat completions because Meta-Llama-3-8B-Instruct is a conversational model
        # on featherless-ai and requires the conversational/chat task interface.
        response = client.chat.completions.create(
            model="meta-llama/Meta-Llama-3-8B-Instruct",
            messages=[
                {"role": "user", "content": prompt}
            ],
            max_tokens=max_new_tokens,
            temperature=0.1
        )
        
        reply = response.choices[0].message.content
        if reply:
            return reply
    except Exception as e:
        print(f"Llama-3-8B-Instruct via featherless-ai failed: {e}")
        
    return None
