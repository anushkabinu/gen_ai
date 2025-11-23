"""
Query Analyzer Agent - Intelligently parses natural language queries using Google Gemini
Extracts search intent, budget constraints, priorities, and requirements
"""
import json
import re
import logging
import os
from typing import Dict, Optional
try:
    import google.generativeai as genai
except ImportError:
    genai = None

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class QueryAnalyzerAgent:
    """Agent responsible for understanding natural language search queries using Gemini AI"""
    
    def __init__(self):
        self.model = None
        self.valid_priorities = [
            'Performance', 'Camera', 'Battery', 'Display', 
            'Value for Money', 'Gaming'
        ]
        
        # Initialize Gemini
        api_key = os.getenv('GOOGLE_API_KEY')
        if genai and api_key:
            try:
                genai.configure(api_key=api_key)
                self.model = genai.GenerativeModel('gemini-1.5-flash')
                logger.info("✅ Query Analyzer: Gemini AI initialized")
            except Exception as e:
                logger.error(f"❌ Query Analyzer: Failed to init Gemini: {e}")
                self.model = None
    
    def analyze_query(self, query: str) -> Dict:
        """
        Analyze natural language query and extract structured intent
        
        Args:
            query: User's natural language search query
            
        Returns:
            Dictionary with extracted intent including budget, priority, requirements, etc.
        """
        if not query or not query.strip():
            return self._get_default_intent()
        
        # Try LLM-based analysis first
        if self.model:
            try:
                intent = self._llm_analyze_query(query)
                if intent:
                    logger.info(f"✅ Query analyzed: {query} → {intent}")
                    return intent
            except Exception as e:
                logger.error(f"❌ LLM analysis failed: {e}")
        
        # Fallback to rule-based analysis
        logger.warning("⚠️ Using fallback rule-based query analysis")
        return self._rule_based_analyze_query(query)
    
    def _llm_analyze_query(self, query: str) -> Optional[Dict]:
        """Use Gemini to analyze query and extract structured intent"""
        
        prompt = f"""Analyze this smartphone search query and extract structured information.

Query: "{query}"

Extract the following information:
1. **Budget/Price Range**: Look for price mentions (e.g., "under 30000", "between 20k-30k", "around 25000")
2. **Primary Priority**: Determine what the user cares about most based on the query context:
   - **Performance**: If query mentions "fast", "speed", "multitasking", "smooth", "powerful"
   - **Camera**: If query mentions "camera", "photo", "photography", "selfie", "picture quality"
   - **Battery**: If query mentions "battery", "long lasting", "charging", "mah", "battery life"
   - **Display**: If query mentions "display", "screen", "amoled", "oled", "bright screen"
   - **Gaming**: If query mentions "gaming", "game", "pubg", "cod", "fortnite", "fps"
   - **General/Budget**: If query is generic like "best phone", "good phone", "phone under X" with no specific focus
   
   IMPORTANT: 
   - If the query mentions a specific feature (camera, gaming, battery), prioritize that
   - If the query is just about price/budget with no specific feature, use "Performance" as default
   - DO NOT use "Value for Money" unless the query explicitly mentions "value", "worth", or "money"
   
3. **Specific Requirements**: Extract any mentioned specs (RAM, storage, camera MP, battery mAh, processor brand, display size)
4. **Optimized Search Query**: Create a simplified, keyword-focused query for Flipkart search.
   - REMOVE superlatives ("best", "top", "greatest", "ever").
   - REMOVE time references ("existing", "all time", "2024", "latest") unless it's a specific model year.
   - REMOVE conversational filler ("show me", "looking for", "i want").
   - KEEP specific technical terms ("5g", "snapdragon", "gaming", "camera").
   - Example: "best gaming phone ever existing" -> "gaming smartphone high performance"

Valid priorities: {', '.join(self.valid_priorities)}

Return ONLY valid JSON (no markdown, no explanation):
{{
  "max_price": <number or null>,
  "min_price": <number or null>,
  "priority": "<one of the valid priorities>",
  "requirements": {{
    "min_ram": <number or null>,
    "min_storage": <number or null>,
    "min_camera": <number or null>,
    "min_battery": <number or null>,
    "min_display": <number or null>,
    "processor_brand": "<brand name or null>"
  }},
  "flipkart_query": "<optimized query string>",
  "confidence": <0.0 to 1.0>
}}

Examples:
Query: "best phone under 30000"
{{
  "max_price": 30000,
  "min_price": null,
  "priority": "Performance",
  "requirements": {{"min_ram": null, "min_storage": null, "min_camera": null, "min_battery": null, "min_display": null, "processor_brand": null}},
  "flipkart_query": "smartphone under 30000",
  "confidence": 0.9
}}

Query: "gaming phone with snapdragon and 8GB RAM"
{{
  "max_price": null,
  "min_price": null,
  "priority": "Gaming",
  "requirements": {{"min_ram": 8, "min_storage": null, "min_camera": null, "min_battery": null, "min_display": null, "processor_brand": "Snapdragon"}},
  "flipkart_query": "gaming smartphone snapdragon 8gb",
  "confidence": 0.95
}}

Query: "best camera phone"
{{
  "max_price": null,
  "min_price": null,
  "priority": "Camera",
  "requirements": {{"min_ram": null, "min_storage": null, "min_camera": 48, "min_battery": null, "min_display": null, "processor_brand": null}},
  "flipkart_query": "camera smartphone",
  "confidence": 0.92
}}

Now analyze: "{query}"
"""
        
        try:
            response = self.model.generate_content(prompt)
            response_text = response.text.strip()
            
            # Remove markdown code blocks if present
            response_text = re.sub(r'^```json\s*', '', response_text)
            response_text = re.sub(r'\s*```$', '', response_text)
            response_text = response_text.strip()
            
            # Parse JSON
            intent = json.loads(response_text)
            
            # Validate and sanitize
            intent = self._validate_intent(intent)
            
            return intent
            
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse LLM response as JSON: {e}")
            logger.error(f"Response was: {response_text[:200]}")
            return None
        except Exception as e:
            logger.error(f"LLM analysis error: {e}")
            return None
    
    def _rule_based_analyze_query(self, query: str) -> Dict:
        """Fallback rule-based query analysis using regex patterns"""
        
        query_lower = query.lower()
        intent = self._get_default_intent()
        
        # Extract price
        price_patterns = [
            r'under\s+(\d+)k',
            r'under\s+₹?(\d+)',
            r'below\s+(\d+)k',
            r'below\s+₹?(\d+)',
            r'less\s+than\s+(\d+)k',
            r'around\s+(\d+)k',
        ]
        
        for pattern in price_patterns:
            match = re.search(pattern, query_lower)
            if match:
                price = int(match.group(1))
                if price < 1000:  # Likely in thousands (e.g., "30k")
                    price *= 1000
                intent['max_price'] = price
                break
        
        # Detect priority based on keywords
        if any(word in query_lower for word in ['gaming', 'game', 'pubg', 'cod', 'fortnite', 'fps']):
            intent['priority'] = 'Gaming'
        elif any(word in query_lower for word in ['camera', 'photo', 'photography', 'selfie', 'picture']):
            intent['priority'] = 'Camera'
        elif any(word in query_lower for word in ['battery', 'charging', 'mah', 'long lasting']):
            intent['priority'] = 'Battery'
        elif any(word in query_lower for word in ['display', 'screen', 'amoled', 'oled', 'bright']):
            intent['priority'] = 'Display'
        elif any(word in query_lower for word in ['fast', 'speed', 'performance', 'powerful', 'smooth']):
            intent['priority'] = 'Performance'
        elif any(word in query_lower for word in ['value', 'worth', 'money', 'budget-friendly']):
            intent['priority'] = 'Value for Money'
        else:
            # Default to Performance for generic queries
            intent['priority'] = 'Performance'
        
        # Extract RAM
        ram_match = re.search(r'(\d+)\s*gb\s*ram', query_lower)
        if ram_match:
            intent['requirements']['min_ram'] = int(ram_match.group(1))
        
        # Extract storage
        storage_match = re.search(r'(\d+)\s*gb\s*storage', query_lower)
        if storage_match:
            intent['requirements']['min_storage'] = int(storage_match.group(1))
        
        # Extract battery
        battery_match = re.search(r'(\d+)\s*mah', query_lower)
        if battery_match:
            intent['requirements']['min_battery'] = int(battery_match.group(1))
        
        # Detect processor brand
        if 'snapdragon' in query_lower:
            intent['requirements']['processor_brand'] = 'Snapdragon'
        elif 'dimensity' in query_lower:
            intent['requirements']['processor_brand'] = 'Dimensity'
        elif 'bionic' in query_lower or 'apple' in query_lower:
            intent['requirements']['processor_brand'] = 'Bionic'
        
        # Generate optimized Flipkart query
        intent['flipkart_query'] = self._optimize_search_query(query)
        intent['confidence'] = 0.6  # Lower confidence for rule-based
        
        return intent
    
    def _optimize_search_query(self, query: str) -> str:
        """Simplify query for Flipkart search"""
        
        # Remove common filler words
        filler_words = [
            'best', 'good', 'great', 'top', 'latest', 'new', 'recommend', 'suggestion',
            'ever', 'existing', 'world', 'universe', 'all', 'time', 'available', 'market',
            'please', 'give', 'me', 'show', 'find', 'search', 'looking', 'for'
        ]

        words = query.lower().split()
        filtered_words = [w for w in words if w not in filler_words]
        
        # Ensure "smartphone" or "phone" is included
        if not any(word in filtered_words for word in ['phone', 'smartphone', 'mobile']):
            filtered_words.insert(0, 'smartphone')
        
        return ' '.join(filtered_words)
    
    def _validate_intent(self, intent: Dict) -> Dict:
        """Validate and sanitize extracted intent"""
        
        # Ensure priority is valid
        if intent.get('priority') not in self.valid_priorities:
            intent['priority'] = 'Value for Money'
        
        # Ensure requirements dict exists
        if 'requirements' not in intent:
            intent['requirements'] = {}
        
        # Ensure all required fields exist
        default_requirements = {
            'min_ram': None,
            'min_storage': None,
            'min_camera': None,
            'min_battery': None,
            'min_display': None,
            'processor_brand': None
        }
        
        for key, default_value in default_requirements.items():
            if key not in intent['requirements']:
                intent['requirements'][key] = default_value
        
        # Ensure numeric fields are valid
        for key in ['max_price', 'min_price']:
            if key in intent and intent[key] is not None:
                try:
                    intent[key] = int(intent[key])
                except (ValueError, TypeError):
                    intent[key] = None
        
        for key in ['min_ram', 'min_storage', 'min_camera', 'min_battery']:
            if intent['requirements'].get(key) is not None:
                try:
                    intent['requirements'][key] = int(intent['requirements'][key])
                except (ValueError, TypeError):
                    intent['requirements'][key] = None
        
        # Ensure confidence is between 0 and 1
        if 'confidence' not in intent or not isinstance(intent['confidence'], (int, float)):
            intent['confidence'] = 0.5
        else:
            intent['confidence'] = max(0.0, min(1.0, float(intent['confidence'])))
        
        # Ensure flipkart_query exists
        if 'flipkart_query' not in intent or not intent['flipkart_query']:
            intent['flipkart_query'] = 'smartphone'
        
        return intent
    
    def _get_default_intent(self) -> Dict:
        """Return default intent structure"""
        return {
            'max_price': None,
            'min_price': None,
            'priority': 'Performance',  # Default to Performance for generic queries
            'requirements': {
                'min_ram': None,
                'min_storage': None,
                'min_camera': None,
                'min_battery': None,
                'min_display': None,
                'processor_brand': None
            },
            'flipkart_query': 'smartphone',
            'confidence': 0.5
        }
