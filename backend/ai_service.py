from openai import OpenAI
import os
import json
from typing import List, Dict, Any, Optional
from models import Ticket
from logging_config import setup_logger

log = setup_logger(__name__)

# Initialize OpenAI client
api_key: Optional[str] = os.getenv("OPENAI_API_KEY")
client: Optional[OpenAI] = None

if not api_key:
    log.warning("OPENAI_API_KEY not set. AI analysis will return fallback responses.")
else:
    client = OpenAI(api_key=api_key)
    log.info("OpenAI client initialized successfully")


def analyze_tickets(tickets: List[Ticket]) -> Dict[str, Any]:
    """
    Use OpenAI to analyze a list of tickets and return:
    - An overall summary
    - Category and priority for each ticket
    """
    
    if not tickets:
        return {
            "summary": "No tickets to analyze",
            "ticket_analyses": []
        }
    
    # Prepare ticket information for the prompt
    ticket_info: List[Dict[str, Any]] = []
    for ticket in tickets:
        ticket_info.append({
            "id": ticket.id,
            "title": ticket.title,
            "description": ticket.description
        })
    
    prompt = f"""You are a support ticket analysis system. Analyze the following support tickets and provide:

1. An overall summary of all tickets (2-3 sentences)
2. For each ticket, provide:
   - category: One of [billing, bug, feature_request, account, technical_support, other]
   - priority: One of [low, medium, high]
   - notes: Brief explanation of your categorization (1 sentence)

Tickets to analyze:
{json.dumps(ticket_info, indent=2)}

Return your response as a valid JSON object with this exact structure:
{{
  "summary": "overall summary here",
  "ticket_analyses": [
    {{
      "ticket_id": 1,
      "category": "bug",
      "priority": "high",
      "notes": "explanation here"
    }}
  ]
}}

Be concise and accurate. Return ONLY the JSON, no other text."""

    if not client:
        # Return fallback response when API key is not configured
        return {
            "summary": "AI analysis unavailable: OpenAI API key not configured. Please add OPENAI_API_KEY to your .env file.",
            "ticket_analyses": [
                {
                    "ticket_id": ticket.id,
                    "category": "other",
                    "priority": "medium",
                    "notes": "OpenAI API key not configured - demo mode"
                }
                for ticket in tickets
            ]
        }
    
    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": "You are a helpful assistant that analyzes support tickets. You always respond with valid JSON."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.7,
            response_format={"type": "json_object"}
        )
        
        result: Dict[str, Any] = json.loads(response.choices[0].message.content)
        return result
        
    except Exception as e:
        log.error(f"Error calling OpenAI API: {e}")
        # Return a fallback response
        return {
            "summary": f"Error analyzing tickets: {str(e)}",
            "ticket_analyses": [
                {
                    "ticket_id": ticket.id,
                    "category": "other",
                    "priority": "medium",
                    "notes": "Unable to analyze due to AI service error"
                }
                for ticket in tickets
            ]
        }

