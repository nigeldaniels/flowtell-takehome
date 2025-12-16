"""
Direct database seeding - runs at startup before API is available
"""
from database import SessionLocal, init_db
from models import Ticket
from sqlalchemy.orm import Session
from typing import List
from logging_config import setup_logger
import os

log = setup_logger(__name__)


def seed_database() -> None:
    """Seed database with sample tickets if empty"""
    db: Session = SessionLocal()
    
    try:
        # Check if we already have tickets
        existing_tickets: int = db.query(Ticket).count()
        
        if existing_tickets > 0:
            log.info(f"Database already has {existing_tickets} tickets. Skipping seed.")
            return
        
        # Only seed if SEED_DATA env var is set to true
        if os.getenv("SEED_DATA", "false").lower() != "true":
            log.info("SEED_DATA not enabled. Skipping seed.")
            return
        
        log.info("Seeding database with sample tickets...")
        
        # Sample tickets
        sample_tickets: List[Ticket] = [
            Ticket(
                title="Cannot login to my account",
                description="I've been trying to login for the past hour but keep getting an error message saying 'Invalid credentials' even though I'm sure my password is correct. This is blocking me from accessing my work."
            ),
            Ticket(
                title="Charged twice this month",
                description="I noticed on my credit card statement that I was charged $29.99 twice on the same day (Dec 15th). I should only have one subscription. Please refund the duplicate charge."
            ),
            Ticket(
                title="Add export to CSV feature",
                description="It would be really helpful if we could export our data to CSV format. Currently, we can only view it in the app but can't analyze it in Excel or other tools."
            ),
            Ticket(
                title="App crashes when uploading large files",
                description="Whenever I try to upload a file larger than 10MB, the application crashes and I have to restart. This is very frustrating when working with video files."
            ),
            Ticket(
                title="Dark mode support",
                description="Please add a dark mode option. I work late at night and the bright white interface hurts my eyes. Many modern apps have this feature."
            ),
            Ticket(
                title="Need help connecting to API",
                description="I'm a developer trying to integrate your API but I'm getting 401 errors. I've followed the documentation but still can't authenticate. Can someone help?"
            )
        ]
        
        # Add all tickets
        for ticket in sample_tickets:
            db.add(ticket)
        
        db.commit()
        log.info(f"Successfully seeded {len(sample_tickets)} tickets!")
        
    except Exception as e:
        log.error(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    init_db()
    seed_database()

