"""
LangGraph Agent API

Separate FastAPI service that uses LangGraph for ticket analysis.
This demonstrates how to structure a graph-based agent service.
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any
from sqlalchemy.orm import Session
import os

from agent import run_analysis
from database import SessionLocal, AnalysisRun, TicketAnalysis
from state import AnalysisState

app = FastAPI(
    title="LangGraph Ticket Analysis Agent",
    description="Graph-based AI agent for ticket analysis using LangGraph",
    version="1.0.0"
)

# CORS configuration
origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalysisRequest(BaseModel):
    ticket_ids: List[int]


class AnalysisResponse(BaseModel):
    success: bool
    analysis_run_id: int | None = None
    summary: str | None = None
    tickets_analyzed: int
    error: str | None = None
    started_at: str | None = None
    completed_at: str | None = None


@app.get("/")
async def root():
    return {
        "service": "LangGraph Ticket Analysis Agent",
        "version": "1.0.0",
        "status": "running",
        "graph_nodes": ["fetch_tickets", "analyze_tickets", "save_results"],
        "endpoints": {
            "POST /agent/analyze": "Run graph-based ticket analysis",
            "GET /agent/runs": "Get all analysis runs",
            "GET /agent/runs/{run_id}": "Get specific analysis run with results"
        }
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "langgraph-agent"}


@app.post("/agent/analyze", response_model=AnalysisResponse)
async def analyze_with_graph(request: AnalysisRequest) -> AnalysisResponse:
    """
    Run ticket analysis using LangGraph workflow
    
    This endpoint demonstrates:
    - Triggering a graph execution
    - Handling graph state
    - Returning results from graph execution
    """
    if not request.ticket_ids:
        raise HTTPException(status_code=400, detail="No ticket IDs provided")
    
    try:
        # Run the LangGraph workflow
        final_state: AnalysisState = run_analysis(request.ticket_ids)
        
        # Check for errors
        if final_state.get('error'):
            return AnalysisResponse(
                success=False,
                analysis_run_id=None,
                summary=None,
                tickets_analyzed=0,
                error=final_state['error'],
                started_at=final_state.get('started_at'),
                completed_at=final_state.get('completed_at')
            )
        
        # Return success response
        return AnalysisResponse(
            success=True,
            analysis_run_id=final_state.get('analysis_run_id'),
            summary=final_state.get('summary'),
            tickets_analyzed=len(final_state.get('analysis_results', [])),
            error=None,
            started_at=final_state.get('started_at'),
            completed_at=final_state.get('completed_at')
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Graph execution failed: {str(e)}")


@app.get("/agent/runs")
async def get_all_runs() -> Dict[str, Any]:
    """Get all analysis runs created by the LangGraph agent"""
    db: Session = SessionLocal()
    try:
        runs = db.query(AnalysisRun).order_by(AnalysisRun.created_at.desc()).limit(100).all()
        return {
            "total": len(runs),
            "runs": [
                {
                    "id": run.id,
                    "summary": run.summary,
                    "created_at": run.created_at.isoformat(),
                    "ticket_count": len(run.ticket_analyses)
                }
                for run in runs
            ]
        }
    finally:
        db.close()


@app.get("/agent/runs/{run_id}")
async def get_run_details(run_id: int) -> Dict[str, Any]:
    """Get detailed results for a specific analysis run"""
    db: Session = SessionLocal()
    try:
        run = db.query(AnalysisRun).filter(AnalysisRun.id == run_id).first()
        if not run:
            raise HTTPException(status_code=404, detail="Analysis run not found")
        
        return {
            "id": run.id,
            "summary": run.summary,
            "created_at": run.created_at.isoformat(),
            "ticket_analyses": [
                {
                    "id": ta.id,
                    "ticket_id": ta.ticket_id,
                    "category": ta.category,
                    "priority": ta.priority,
                    "notes": ta.notes,
                    "ticket_title": ta.ticket.title if ta.ticket else None
                }
                for ta in run.ticket_analyses
            ]
        }
    finally:
        db.close()


@app.get("/agent/graph/structure")
async def get_graph_structure() -> Dict[str, Any]:
    """
    Return the graph structure for visualization/debugging
    
    This is useful for understanding how the graph is configured.
    """
    return {
        "nodes": [
            {
                "name": "fetch_tickets",
                "description": "Fetches ticket data from database",
                "inputs": ["ticket_ids"],
                "outputs": ["tickets", "error"]
            },
            {
                "name": "analyze_tickets",
                "description": "Analyzes tickets using LLM",
                "inputs": ["tickets"],
                "outputs": ["summary", "analysis_results", "error"]
            },
            {
                "name": "save_results",
                "description": "Saves analysis results to database",
                "inputs": ["summary", "analysis_results"],
                "outputs": ["analysis_run_id", "error"]
            }
        ],
        "edges": [
            {"from": "START", "to": "fetch_tickets"},
            {"from": "fetch_tickets", "to": "analyze_tickets", "condition": "no error"},
            {"from": "fetch_tickets", "to": "END", "condition": "error"},
            {"from": "analyze_tickets", "to": "save_results", "condition": "no error"},
            {"from": "analyze_tickets", "to": "END", "condition": "error"},
            {"from": "save_results", "to": "END"}
        ],
        "state_schema": {
            "ticket_ids": "List[int] - Input ticket IDs",
            "tickets": "List[TicketData] - Fetched ticket data",
            "analysis_results": "List[TicketAnalysisResult] - Analysis results",
            "summary": "str - Overall summary",
            "analysis_run_id": "int - Database run ID",
            "error": "str | None - Error message if any",
            "started_at": "str - Start timestamp",
            "completed_at": "str - Completion timestamp"
        }
    }

