"""
LangGraph State Definition

This defines the state that flows through our graph nodes.
Each node can read from and write to this state.
"""
from typing import TypedDict, List, Optional
from datetime import datetime


class TicketData(TypedDict):
    """Individual ticket data"""
    id: int
    title: str
    description: str


class TicketAnalysisResult(TypedDict):
    """Analysis result for a single ticket"""
    ticket_id: int
    category: str
    priority: str
    notes: str


class AnalysisState(TypedDict):
    """
    The state that flows through our LangGraph workflow.
    
    This is the "context" that gets passed between nodes.
    Each node can read from and update this state.
    """
    # Input: Ticket IDs to analyze
    ticket_ids: List[int]
    
    # Fetched ticket data
    tickets: List[TicketData]
    
    # AI analysis results
    analysis_results: List[TicketAnalysisResult]
    
    # Overall summary
    summary: Optional[str]
    
    # Database IDs for tracking
    analysis_run_id: Optional[int]
    
    # Error handling
    error: Optional[str]
    
    # Metadata
    started_at: Optional[str]
    completed_at: Optional[str]

