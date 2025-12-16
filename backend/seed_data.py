"""
Script to seed the database with sample tickets for testing
"""
import requests
import json

BASE_URL = "http://localhost:8000"

# Sample tickets
sample_tickets = {
    "tickets": [
        {
            "title": "Cannot login to my account",
            "description": "I've been trying to login for the past hour but keep getting an error message saying 'Invalid credentials' even though I'm sure my password is correct. This is blocking me from accessing my work."
        },
        {
            "title": "Charged twice this month",
            "description": "I noticed on my credit card statement that I was charged $29.99 twice on the same day (Dec 15th). I should only have one subscription. Please refund the duplicate charge."
        },
        {
            "title": "Add export to CSV feature",
            "description": "It would be really helpful if we could export our data to CSV format. Currently, we can only view it in the app but can't analyze it in Excel or other tools."
        },
        {
            "title": "App crashes when uploading large files",
            "description": "Whenever I try to upload a file larger than 10MB, the application crashes and I have to restart. This is very frustrating when working with video files."
        },
        {
            "title": "Dark mode support",
            "description": "Please add a dark mode option. I work late at night and the bright white interface hurts my eyes. Many modern apps have this feature."
        },
        {
            "title": "Need help connecting to API",
            "description": "I'm a developer trying to integrate your API but I'm getting 401 errors. I've followed the documentation but still can't authenticate. Can someone help?"
        }
    ]
}

def seed_tickets():
    """Create sample tickets"""
    print("Creating sample tickets...")
    response = requests.post(f"{BASE_URL}/api/tickets/bulk", json=sample_tickets)
    
    if response.status_code == 200:
        tickets = response.json()
        print(f"✓ Created {len(tickets)} tickets")
        return [t["id"] for t in tickets]
    else:
        print(f"✗ Error creating tickets: {response.status_code}")
        print(response.text)
        return []

def run_analysis(ticket_ids):
    """Run AI analysis on tickets"""
    print(f"\nRunning AI analysis on {len(ticket_ids)} tickets...")
    response = requests.post(
        f"{BASE_URL}/api/analyze",
        json={"ticket_ids": ticket_ids}
    )
    
    if response.status_code == 200:
        result = response.json()
        print(f"✓ Analysis completed!")
        print(f"\nSummary: {result['analysis_run']['summary']}")
        print(f"\nTicket Analyses:")
        for ta in result['ticket_analyses']:
            print(f"  - Ticket {ta['ticket_id']}: {ta['category']} | {ta['priority']} priority")
            print(f"    Notes: {ta['notes']}")
        return result
    else:
        print(f"✗ Error running analysis: {response.status_code}")
        print(response.text)
        return None

if __name__ == "__main__":
    print("=" * 60)
    print("Flowtell Ticket Analysis - Seed Data Script")
    print("=" * 60)
    
    # Create tickets
    ticket_ids = seed_tickets()
    
    if ticket_ids:
        # Run analysis
        result = run_analysis(ticket_ids)
        
        if result:
            print("\n" + "=" * 60)
            print("✓ Seed data created successfully!")
            print(f"✓ View all tickets: {BASE_URL}/api/tickets")
            print(f"✓ View analysis: {BASE_URL}/api/analysis-runs/{result['analysis_run']['id']}")
            print(f"✓ API Docs: {BASE_URL}/docs")
            print("=" * 60)

