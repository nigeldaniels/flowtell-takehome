from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(Text, nullable=False)
    description = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationship to ticket_analysis - eagerly load with analysis_run
    analyses = relationship("TicketAnalysis", back_populates="ticket", lazy="selectin")

    def __repr__(self):
        return f"<Ticket(id={self.id}, title='{self.title}')>"


class AnalysisRun(Base):
    __tablename__ = "analysis_runs"

    id = Column(Integer, primary_key=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    summary = Column(Text, nullable=False)
    analysis_method = Column(String(50), nullable=True, default='regular')  # 'regular' or 'langgraph'

    # Relationship to ticket_analysis
    ticket_analyses = relationship("TicketAnalysis", back_populates="analysis_run")

    def __repr__(self):
        return f"<AnalysisRun(id={self.id}, created_at='{self.created_at}', method='{self.analysis_method}')>"


class TicketAnalysis(Base):
    __tablename__ = "ticket_analysis"

    id = Column(Integer, primary_key=True, index=True)
    analysis_run_id = Column(Integer, ForeignKey("analysis_runs.id"), nullable=False)
    ticket_id = Column(Integer, ForeignKey("tickets.id"), nullable=False)
    category = Column(Text, nullable=False)
    priority = Column(Text, nullable=False)
    notes = Column(Text, nullable=True)

    # Relationships
    analysis_run = relationship("AnalysisRun", back_populates="ticket_analyses", lazy="joined")
    ticket = relationship("Ticket", back_populates="analyses")

    @property
    def created_at(self):
        """Get creation date from the analysis run"""
        return self.analysis_run.created_at if self.analysis_run else None
    
    @property
    def analysis_method(self):
        """Get analysis method from the analysis run"""
        return self.analysis_run.analysis_method if self.analysis_run else 'regular'

    def __repr__(self):
        return f"<TicketAnalysis(id={self.id}, ticket_id={self.ticket_id}, run_id={self.analysis_run_id})>"

