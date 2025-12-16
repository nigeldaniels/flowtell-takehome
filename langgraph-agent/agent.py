"""
LangGraph Agent for Ticket Analysis

This demonstrates:
1. Graph structure with multiple nodes
2. State management and passing
3. Database I/O within the graph flow
"""
from langgraph.graph import StateGraph, END, CompiledGraph
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage
from typing import List, Optional
from sqlalchemy.orm import Session
import json
import os
from datetime import datetime

from state import AnalysisState, TicketData, TicketAnalysisResult
from database import SessionLocal, Ticket, AnalysisRun, TicketAnalysis
from logging_config import setup_logger

log = setup_logger(__name__)

# Initialize LLM - Using GPT-4 for LangGraph
llm: ChatOpenAI = ChatOpenAI(
    model="gpt-4",
    temperature=0.7,
    api_key=os.getenv("OPENAI_API_KEY")
)
log.info("LangGraph agent initialized with GPT-4")


def fetch_tickets_node(state: AnalysisState) -> AnalysisState:
    """
    Node 1: Fetch Tickets from Database
    
    This node demonstrates DB read operations within the graph.
    It takes ticket IDs from state and fetches full ticket data.
    """
    log.info(f"[FETCH_TICKETS] Processing {len(state['ticket_ids'])} ticket IDs")
    
    db: Session = SessionLocal()
    try:
        tickets_data: List[TicketData] = []
        
        for ticket_id in state['ticket_ids']:
            ticket: Optional[Ticket] = db.query(Ticket).filter(Ticket.id == ticket_id).first()
            if ticket:
                tickets_data.append({
                    'id': ticket.id,
                    'title': ticket.title,
                    'description': ticket.description
                })
        
        if not tickets_data:
            state['error'] = "No tickets found with provided IDs"
            return state
        
        # Update state with fetched data
        state['tickets'] = tickets_data
        state['started_at'] = datetime.utcnow().isoformat()
        
        log.info(f"[FETCH_TICKETS] Successfully fetched {len(tickets_data)} tickets")
        return state
        
    except Exception as e:
        log.error(f"[FETCH_TICKETS] Error fetching tickets: {str(e)}")
        state['error'] = f"Error fetching tickets: {str(e)}"
        return state
    finally:
        db.close()


def analyze_tickets_node(state: AnalysisState) -> AnalysisState:
    """
    Node 2: Analyze Tickets with LLM
    
    This node demonstrates:
    - Reading from state (tickets)
    - Calling external services (OpenAI)
    - Writing structured results back to state
    """
    log.info(f"[ANALYZE_TICKETS] Analyzing {len(state['tickets'])} tickets")
    
    if not state['tickets']:
        state['error'] = "No tickets to analyze"
        return state
    
    # Prepare prompt with ticket data from state
    tickets_json: str = json.dumps(state['tickets'], indent=2)
    
    system_prompt = """You are a support ticket analysis system. Analyze tickets and provide:
1. An overall summary of all tickets (2-3 sentences)
2. For each ticket, provide:
   - category: One of [billing, bug, feature_request, account, technical_support, other]
   - priority: One of [low, medium, high]
   - notes: Brief explanation of your categorization (1 sentence)

Return ONLY valid JSON with this structure:
{
  "summary": "overall summary here",
  "ticket_analyses": [
    {
      "ticket_id": 1,
      "category": "bug",
      "priority": "high",
      "notes": "explanation here"
    }
  ]
}"""

    user_prompt = f"""Analyze these support tickets:

{tickets_json}

Return the analysis as JSON."""

    try:
        # Call LLM through LangChain
        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt)
        ]
        
        response = llm.invoke(messages)
        
        # Parse response
        result = json.loads(response.content)
        
        # Update state with analysis results
        state['summary'] = result.get('summary', 'No summary provided')
        state['analysis_results'] = result.get('ticket_analyses', [])
        
        log.info(f"[ANALYZE_TICKETS] Analysis complete: {len(state['analysis_results'])} results")
        return state
        
    except Exception as e:
        log.error(f"[ANALYZE_TICKETS] Error: {str(e)}")
        state['error'] = f"Error analyzing tickets: {str(e)}"
        return state


def save_results_node(state: AnalysisState) -> AnalysisState:
    """
    Node 3: Save Results to Database
    
    This node demonstrates:
    - DB write operations within the graph
    - Transaction management
    - Creating related records (run + analyses)
    - Updating state with DB-generated IDs
    """
    log.info("[SAVE_RESULTS] Saving analysis to database")
    
    if not state['analysis_results']:
        state['error'] = "No analysis results to save"
        return state
    
    db: Session = SessionLocal()
    try:
        # Create AnalysisRun record and mark as langgraph
        analysis_run = AnalysisRun(summary=state['summary'], analysis_method='langgraph')
        db.add(analysis_run)
        db.flush()  # Get the ID without committing yet
        
        # Store run ID in state
        state['analysis_run_id'] = analysis_run.id
        log.info(f"[SAVE_RESULTS] Created AnalysisRun with ID: {analysis_run.id}")
        
        # Create TicketAnalysis records
        saved_count: int = 0
        for result in state['analysis_results']:
            ticket_analysis = TicketAnalysis(
                analysis_run_id=analysis_run.id,
                ticket_id=result['ticket_id'],
                category=result['category'],
                priority=result['priority'],
                notes=result.get('notes', '')
            )
            db.add(ticket_analysis)
            saved_count += 1
        
        # Commit transaction
        db.commit()
        
        state['completed_at'] = datetime.utcnow().isoformat()
        log.info(f"[SAVE_RESULTS] Successfully saved {saved_count} ticket analyses")
        
        return state
        
    except Exception as e:
        db.rollback()
        log.error(f"[SAVE_RESULTS] Error: {str(e)}")
        state['error'] = f"Error saving results: {str(e)}"
        return state
    finally:
        db.close()


def check_error_node(state: AnalysisState) -> str:
    """
    Conditional edge: Check if there's an error
    
    This demonstrates conditional routing in the graph.
    """
    if state.get('error'):
        log.warning(f"[CHECK_ERROR] Error detected: {state['error']}")
        return "error"
    return "continue"


def build_analysis_graph() -> CompiledGraph:
    """
    Build the LangGraph workflow
    
    Graph Structure:
    START → fetch_tickets → analyze_tickets → save_results → END
                ↓ (if error)        ↓ (if error)      ↓ (if error)
              ERROR ←──────────────────────────────────┘
    
    This demonstrates:
    - Sequential node execution
    - State passing between nodes
    - Conditional routing based on errors
    """
    # Create the graph
    workflow: StateGraph = StateGraph(AnalysisState)
    
    # Add nodes
    workflow.add_node("fetch_tickets", fetch_tickets_node)
    workflow.add_node("analyze_tickets", analyze_tickets_node)
    workflow.add_node("save_results", save_results_node)
    
    # Define the flow
    workflow.set_entry_point("fetch_tickets")
    
    # Add edges with error handling
    workflow.add_conditional_edges(
        "fetch_tickets",
        check_error_node,
        {
            "continue": "analyze_tickets",
            "error": END
        }
    )
    
    workflow.add_conditional_edges(
        "analyze_tickets",
        check_error_node,
        {
            "continue": "save_results",
            "error": END
        }
    )
    
    workflow.add_edge("save_results", END)
    
    # Compile the graph
    return workflow.compile()


# Create the compiled graph
analysis_graph: CompiledGraph = build_analysis_graph()


def run_analysis(ticket_ids: List[int]) -> AnalysisState:
    """
    Execute the analysis graph
    
    This is the main entry point that:
    1. Initializes state with input
    2. Runs the graph
    3. Returns final state
    """
    log.info("="*60)
    log.info(f"[GRAPH] Starting analysis for tickets: {ticket_ids}")
    log.info("="*60)
    
    # Initialize state
    initial_state: AnalysisState = {
        'ticket_ids': ticket_ids,
        'tickets': [],
        'analysis_results': [],
        'summary': None,
        'analysis_run_id': None,
        'error': None,
        'started_at': None,
        'completed_at': None
    }
    
    # Run the graph
    final_state = analysis_graph.invoke(initial_state)
    
    log.info("="*60)
    log.info(f"[GRAPH] Analysis complete")
    log.info(f"[GRAPH] Run ID: {final_state.get('analysis_run_id')}")
    log.info(f"[GRAPH] Error: {final_state.get('error', 'None')}")
    log.info("="*60)
    
    return final_state

