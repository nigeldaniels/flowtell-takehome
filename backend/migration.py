"""
One-time migration to add analysis_method column to analysis_runs table
Run this once to update existing database schema
"""
from sqlalchemy import text
from sqlalchemy.engine import Connection
from database import engine
from logging_config import setup_logger

log = setup_logger(__name__)


def migrate_add_analysis_method() -> None:
    """Add analysis_method column to analysis_runs table"""
    
    conn: Connection
    with engine.connect() as conn:
        # Check if column exists
        result = conn.execute(text("""
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='analysis_runs' AND column_name='analysis_method'
        """))
        
        if result.fetchone():
            log.info("Column 'analysis_method' already exists. No migration needed.")
            return
        
        log.info("Adding 'analysis_method' column to analysis_runs table...")
        
        # Add column with default value
        conn.execute(text("""
            ALTER TABLE analysis_runs 
            ADD COLUMN analysis_method VARCHAR(50) DEFAULT 'regular'
        """))
        
        # Update existing records to 'regular'
        conn.execute(text("""
            UPDATE analysis_runs 
            SET analysis_method = 'regular' 
            WHERE analysis_method IS NULL
        """))
        
        conn.commit()
        
        log.info("Successfully added 'analysis_method' column!")
        log.info("Existing records set to 'regular'")


if __name__ == "__main__":
    log.info("="*60)
    log.info("Running migration: Add analysis_method column")
    log.info("="*60)
    migrate_add_analysis_method()
    log.info("="*60)
    log.info("Migration complete!")
    log.info("="*60)

