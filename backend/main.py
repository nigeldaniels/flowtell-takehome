from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Dict, Any
import os

from database import get_db, init_db
from models import Ticket as TicketModel, AnalysisRun as AnalysisRunModel, TicketAnalysis as TicketAnalysisModel
import schemas
from ai_service import analyze_tickets

app = FastAPI(title="Flowtell API")

# CORS configuration
origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event() -> None:
    """Initialize database tables on startup"""
    init_db()
    
    # Run migration to add analysis_method column if needed
    try:
        from migration import migrate_add_analysis_method
        migrate_add_analysis_method()
    except Exception as e:
        print(f"Migration error (may be safe to ignore): {e}")
    
    # Optionally seed database if SEED_DATA=true
    from seed_db import seed_database
    seed_database()


@app.get("/")
async def root() -> Dict[str, str]:
    return {"message": "Welcome to Flowtell API"}


@app.get("/health")
async def health_check() -> Dict[str, str]:
    return {"status": "healthy"}


# Ticket endpoints
@app.post("/api/tickets", response_model=schemas.Ticket)
def create_ticket(ticket: schemas.TicketCreate, db: Session = Depends(get_db)) -> TicketModel:
    db_ticket = TicketModel(**ticket.model_dump())
    db.add(db_ticket)
    db.commit()
    db.refresh(db_ticket)
    return db_ticket


@app.post("/api/tickets/bulk", response_model=List[schemas.Ticket])
def create_tickets_bulk(bulk_data: schemas.TicketBulkCreate, db: Session = Depends(get_db)) -> List[TicketModel]:
    """Create multiple tickets at once"""
    created_tickets: List[TicketModel] = []
    for ticket_data in bulk_data.tickets:
        db_ticket = TicketModel(**ticket_data.model_dump())
        db.add(db_ticket)
        created_tickets.append(db_ticket)
    
    db.commit()
    for ticket in created_tickets:
        db.refresh(ticket)
    
    return created_tickets


@app.get("/api/tickets", response_model=List[schemas.TicketWithAnalyses])
def get_tickets(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)) -> List[TicketModel]:
    tickets = db.query(TicketModel).offset(skip).limit(limit).all()
    return tickets


@app.get("/api/tickets/{ticket_id}", response_model=schemas.TicketWithAnalyses)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)) -> TicketModel:
    ticket = db.query(TicketModel).filter(TicketModel.id == ticket_id).first()
    if ticket is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


# AnalysisRun endpoints
@app.post("/api/analysis-runs", response_model=schemas.AnalysisRun)
def create_analysis_run(analysis_run: schemas.AnalysisRunCreate, db: Session = Depends(get_db)) -> AnalysisRunModel:
    db_run = AnalysisRunModel(**analysis_run.model_dump())
    db.add(db_run)
    db.commit()
    db.refresh(db_run)
    return db_run


@app.get("/api/analysis-runs", response_model=List[schemas.AnalysisRun])
def get_analysis_runs(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)) -> List[AnalysisRunModel]:
    runs = db.query(AnalysisRunModel).offset(skip).limit(limit).all()
    return runs


@app.get("/api/analysis-runs/{run_id}", response_model=schemas.AnalysisRunWithTickets)
def get_analysis_run(run_id: int, db: Session = Depends(get_db)) -> AnalysisRunModel:
    run = db.query(AnalysisRunModel).filter(AnalysisRunModel.id == run_id).first()
    if run is None:
        raise HTTPException(status_code=404, detail="Analysis run not found")
    return run


@app.get("/api/analysis/latest", response_model=schemas.AnalysisRunWithTickets)
def get_latest_analysis(db: Session = Depends(get_db)) -> AnalysisRunModel:
    """Get the latest analysis run with all ticket analyses"""
    run = db.query(AnalysisRunModel).order_by(AnalysisRunModel.created_at.desc()).first()
    if run is None:
        raise HTTPException(status_code=404, detail="No analysis runs found")
    return run


# TicketAnalysis endpoints
@app.post("/api/ticket-analysis", response_model=schemas.TicketAnalysis)
def create_ticket_analysis(ticket_analysis: schemas.TicketAnalysisCreate, db: Session = Depends(get_db)) -> TicketAnalysisModel:
    # Verify ticket and analysis run exist
    ticket = db.query(TicketModel).filter(TicketModel.id == ticket_analysis.ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    run = db.query(AnalysisRunModel).filter(AnalysisRunModel.id == ticket_analysis.analysis_run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Analysis run not found")
    
    db_analysis = TicketAnalysisModel(**ticket_analysis.model_dump())
    db.add(db_analysis)
    db.commit()
    db.refresh(db_analysis)
    return db_analysis


@app.get("/api/ticket-analysis", response_model=List[schemas.TicketAnalysis])
def get_ticket_analyses(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)) -> List[TicketAnalysisModel]:
    analyses = db.query(TicketAnalysisModel).offset(skip).limit(limit).all()
    return analyses


# AI Analysis endpoint
@app.post("/api/analyze", response_model=schemas.AnalysisResponse)
def analyze_tickets_endpoint(request: schemas.AnalysisRequest, db: Session = Depends(get_db)) -> Dict[str, Any]:
    """
    Main endpoint for AI analysis of tickets.
    Takes a list of ticket IDs, analyzes them, and stores results.
    """
    # Fetch the tickets
    tickets: List[TicketModel] = db.query(TicketModel).filter(TicketModel.id.in_(request.ticket_ids)).all()
    
    if not tickets:
        raise HTTPException(status_code=404, detail="No tickets found with provided IDs")
    
    if len(tickets) != len(request.ticket_ids):
        found_ids: set[int] = {t.id for t in tickets}
        missing_ids: set[int] = set(request.ticket_ids) - found_ids
        raise HTTPException(
            status_code=404, 
            detail=f"Some tickets not found: {missing_ids}"
        )
    
    # Call AI service to analyze tickets
    ai_result = analyze_tickets(tickets)
    
    # Create AnalysisRun with the summary and mark as regular
    analysis_run = AnalysisRunModel(summary=ai_result["summary"], analysis_method='regular')
    db.add(analysis_run)
    db.commit()
    db.refresh(analysis_run)
    
    # Create TicketAnalysis entries for each ticket
    ticket_analyses: List[TicketAnalysisModel] = []
    for ticket_analysis_data in ai_result["ticket_analyses"]:
        ticket_analysis = TicketAnalysisModel(
            analysis_run_id=analysis_run.id,
            ticket_id=ticket_analysis_data["ticket_id"],
            category=ticket_analysis_data["category"],
            priority=ticket_analysis_data["priority"],
            notes=ticket_analysis_data.get("notes", "")
        )
        db.add(ticket_analysis)
        ticket_analyses.append(ticket_analysis)
    
    db.commit()
    for ta in ticket_analyses:
        db.refresh(ta)
    
    return {
        "analysis_run": analysis_run,
        "ticket_analyses": ticket_analyses
    }

