from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


# Ticket Schemas
class TicketBase(BaseModel):
    title: str
    description: str


class TicketCreate(TicketBase):
    pass


class TicketBulkCreate(BaseModel):
    tickets: List[TicketCreate]


class Ticket(TicketBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# AnalysisRun Schemas
class AnalysisRunBase(BaseModel):
    summary: str


class AnalysisRunCreate(AnalysisRunBase):
    pass


class AnalysisRun(AnalysisRunBase):
    id: int
    created_at: datetime
    analysis_method: Optional[str] = 'regular'

    class Config:
        from_attributes = True


# TicketAnalysis Schemas
class TicketAnalysisBase(BaseModel):
    analysis_run_id: int
    ticket_id: int
    category: str
    priority: str
    notes: Optional[str] = None


class TicketAnalysisCreate(TicketAnalysisBase):
    pass


class TicketAnalysis(TicketAnalysisBase):
    id: int
    created_at: Optional[datetime] = None
    analysis_method: Optional[str] = None

    class Config:
        from_attributes = True


class TicketAnalysisWithRun(TicketAnalysis):
    """TicketAnalysis with the analysis run details"""
    
    class Config:
        from_attributes = True


# Extended schemas with relationships
class TicketWithAnalyses(Ticket):
    analyses: List[TicketAnalysis] = []


class AnalysisRunWithTickets(AnalysisRun):
    ticket_analyses: List[TicketAnalysis] = []


# Analysis trigger schemas
class AnalysisRequest(BaseModel):
    ticket_ids: List[int]


class AnalysisResponse(BaseModel):
    analysis_run: AnalysisRun
    ticket_analyses: List[TicketAnalysis]
    
    class Config:
        from_attributes = True

