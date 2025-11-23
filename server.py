import os
import logging
from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
from dotenv import load_dotenv

# Import Agents
from agents.fetch_data import DataFetchAgent
from agents.recommend import RecommenderAgent
from agents.chat_agent import ChatAdvisorAgent
from agents.query_analyzer import QueryAnalyzerAgent

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI
app = FastAPI(title="Smart Gadget Advisor API", version="1.0.0")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Agents
data_agent = DataFetchAgent()
recommender_agent = RecommenderAgent()
chat_agent = ChatAdvisorAgent()
query_analyzer = QueryAnalyzerAgent()

# Store last search results for chat context
last_search_results = []

# Data Models
class SearchRequest(BaseModel):
    query: str
    # Filters
    min_ram: Optional[int] = None
    min_storage: Optional[int] = None
    min_camera: Optional[int] = None
    min_battery: Optional[int] = None
    min_display: Optional[float] = None
    max_price: Optional[int] = None
    processor_brand: Optional[str] = None

class ChatRequest(BaseModel):
    message: str
    history: List[Dict[str, str]] = []

# Endpoints
@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.post("/search")
async def search_phones(request: SearchRequest):
    try:
        logger.info(f"🔍 Search request: {request}")
        
        # 1. ANALYZE QUERY using LLM
        logger.info(f"🤖 Analyzing query: {request.query}")
        query_intent = query_analyzer.analyze_query(request.query)
        logger.info(f"✅ Query intent: {query_intent}")
        
        # 2. MERGE FILTERS (UI filters + LLM-extracted filters)
        # LLM-extracted filters take precedence if UI filters are None
        merged_filters = {
            'min_ram': request.min_ram if request.min_ram else query_intent['requirements'].get('min_ram'),
            'min_storage': request.min_storage if request.min_storage else query_intent['requirements'].get('min_storage'),
            'min_camera': request.min_camera if request.min_camera else query_intent['requirements'].get('min_camera'),
            'min_battery': request.min_battery if request.min_battery else query_intent['requirements'].get('min_battery'),
            'min_display': request.min_display if request.min_display else query_intent['requirements'].get('min_display'),
            'max_price': request.max_price if request.max_price else query_intent.get('max_price'),
            'processor_brand': request.processor_brand if request.processor_brand else query_intent['requirements'].get('processor_brand'),
        }
        
        # Use LLM-detected priority
        detected_priority = query_intent.get('priority', 'Value for Money')
        
        logger.info(f"📊 Merged filters: {merged_filters}")
        logger.info(f"🎯 Detected priority: {detected_priority}")
        
        # 3. SCRAPE with optimized query
        optimized_query = query_intent.get('flipkart_query', request.query)
        logger.info(f"🔎 Optimized Flipkart query: {optimized_query}")
        
        phones_df = data_agent.scrape_live_phones(
            query=optimized_query,
            max_phones=6,
            max_budget=merged_filters['max_price']
        )


        
        if phones_df.empty:
            logger.warning("⚠️ Scraper returned no phones!")
            return {
                "phones": [], 
                "message": "No phones found.",
                "query_understanding": query_intent
            }
        
        logger.info(f"✅ Scraper found {len(phones_df)} phones")

        # 4. APPLY FILTERS
        filtered_df = phones_df.copy()
        
        if merged_filters['min_ram']:
            filtered_df = filtered_df[filtered_df['ram'] >= merged_filters['min_ram']]
        
        if merged_filters['min_storage']:
            filtered_df = filtered_df[filtered_df['storage'] >= merged_filters['min_storage']]
            
        if merged_filters['min_camera']:
            filtered_df = filtered_df[filtered_df['camera_mp'] >= merged_filters['min_camera']]
            
        if merged_filters['min_battery']:
            filtered_df = filtered_df[filtered_df['battery_mah'] >= merged_filters['min_battery']]
            
        if merged_filters['min_display']:
            filtered_df = filtered_df[filtered_df['display_inches'] >= merged_filters['min_display']]
            
        if merged_filters['max_price']:
            filtered_df = filtered_df[filtered_df['price'] <= merged_filters['max_price']]
            
        if merged_filters['processor_brand']:
            filtered_df = filtered_df[filtered_df['processor'].str.contains(merged_filters['processor_brand'], case=False, na=False)]

        if filtered_df.empty:
            return {
                "phones": [], 
                "message": "No phones match your specific filters.",
                "query_understanding": query_intent,
                "filters_applied": merged_filters
            }

        # 5. RANK with detected priority
        recommendations = recommender_agent.recommend_phones(
            filtered_df,
            priority=detected_priority,
            top_n=10
        )
        
        # 6. FORMAT RESPONSE
        results = []
        for _, phone in recommendations.iterrows():
            phone_dict = phone.to_dict()
            # Add AI insight with detected priority (temporarily disabled for speed)
            # phone_dict['ai_insight'] = recommender_agent.get_ai_recommendation_reason(phone_dict, detected_priority)
            phone_dict['ai_insight'] = f"Great choice for {detected_priority}!"
            # Add image_url if not present
            if 'image_url' not in phone_dict or not phone_dict.get('image_url'):
                phone_dict['image_url'] = f"https://via.placeholder.com/300x400/667eea/ffffff?text={phone_dict.get('brand', 'Phone')}"
            results.append(phone_dict)
        
        # Store results for chat context
        global last_search_results
        last_search_results = results
        logger.info(f"💾 Stored {len(results)} phones for chat context")
            
        return {
            "phones": results,
            "query_understanding": query_intent,
            "filters_applied": merged_filters,
            "priority_used": detected_priority
        }
        
    except Exception as e:
        logger.error(f"Search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/chat")
async def chat_advisor(request: ChatRequest):
    try:
        # Pass last search results to chat agent for context
        global last_search_results
        logger.info(f"💬 Chat request with {len(last_search_results)} phones in context")
        response = chat_agent.chat(request.message, recommendations=last_search_results)
        return {"response": response}
    except Exception as e:
        logger.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
