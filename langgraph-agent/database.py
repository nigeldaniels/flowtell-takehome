"""
Database utilities for LangGraph agent
"""
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import sessionmaker, declarative_base, relationship, Session
from sqlalchemy.sql import func
from typing import Generator
import os

DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@postgres:5432/flowtell_db")

engine = create_engine(DATABASE_URL, echo=False)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


# SQLAlchemy Models (shared schema with main backend)
class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(Text, nullable=False)
    description = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    analyses = relationship("TicketAnalysis", back_populates="ticket")


class AnalysisRun(Base):
    __tablename__ = "analysis_runs"

    id = Column(Integer, primary_key=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    summary = Column(Text, nullable=False)
    analysis_method = Column(String(50), nullable=True, default='langgraph')

    ticket_analyses = relationship("TicketAnalysis", back_populates="analysis_run")


class TicketAnalysis(Base):
    __tablename__ = "ticket_analysis"

    id = Column(Integer, primary_key=True, index=True)
    analysis_run_id = Column(Integer, ForeignKey("analysis_runs.id"), nullable=False)
    ticket_id = Column(Integer, ForeignKey("tickets.id"), nullable=False)
    category = Column(Text, nullable=False)
    priority = Column(Text, nullable=False)
    notes = Column(Text, nullable=True)

    analysis_run = relationship("AnalysisRun", back_populates="ticket_analyses")
    ticket = relationship("Ticket", back_populates="analyses")


def get_db() -> Generator[Session, None, None]:
    """Get database session"""
    db: Session = SessionLocal()
    try:
        yield db
    finally:
        db.close()

