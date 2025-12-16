# API Usage Guide

## Overview
This API supports the following user story:
- Upload/create multiple support tickets
- Trigger AI analysis to summarize, categorize, and prioritize tickets
- Retrieve analysis results from PostgreSQL

## Base URL
```
http://localhost:8000
```

## Endpoints

### 1. Create Multiple Tickets (Bulk Upload)
**Endpoint:** `POST /api/tickets/bulk`

**Request Body:**
```json
{
  "tickets": [
    {
      "title": "Login page not loading",
      "description": "When I try to login, the page just shows a blank screen. This has been happening for the last 2 hours."
    },
    {
      "title": "Billing inquiry about refund",
      "description": "I was charged twice for my subscription last month. Can I get a refund for the duplicate charge?"
    },
    {
      "title": "Feature request: Dark mode",
      "description": "It would be great to have a dark mode option in the settings. Many users prefer dark themes."
    }
  ]
}
```

**Response:**
```json
[
  {
    "id": 1,
    "title": "Login page not loading",
    "description": "When I try to login...",
    "created_at": "2025-12-16T10:30:00Z"
  },
  {
    "id": 2,
    "title": "Billing inquiry about refund",
    "description": "I was charged twice...",
    "created_at": "2025-12-16T10:30:01Z"
  },
  {
    "id": 3,
    "title": "Feature request: Dark mode",
    "description": "It would be great...",
    "created_at": "2025-12-16T10:30:02Z"
  }
]
```

### 2. Trigger AI Analysis
**Endpoint:** `POST /api/analyze`

**Request Body:**
```json
{
  "ticket_ids": [1, 2, 3]
}
```

**Response:**
```json
{
  "analysis_run": {
    "id": 1,
    "created_at": "2025-12-16T10:31:00Z",
    "summary": "The tickets cover a mix of technical issues, billing concerns, and feature requests. One critical bug affects user login, one billing issue requires refund processing, and one enhancement request for dark mode."
  },
  "ticket_analyses": [
    {
      "id": 1,
      "analysis_run_id": 1,
      "ticket_id": 1,
      "category": "bug",
      "priority": "high",
      "notes": "Login functionality is critical and affects user access"
    },
    {
      "id": 2,
      "analysis_run_id": 1,
      "ticket_id": 2,
      "category": "billing",
      "priority": "medium",
      "notes": "Duplicate charge needs timely resolution but not blocking"
    },
    {
      "id": 3,
      "analysis_run_id": 1,
      "ticket_id": 3,
      "category": "feature_request",
      "priority": "low",
      "notes": "Enhancement request that can be prioritized for future sprints"
    }
  ]
}
```

### 3. Get All Tickets
**Endpoint:** `GET /api/tickets`

**Response:**
```json
[
  {
    "id": 1,
    "title": "Login page not loading",
    "description": "When I try to login...",
    "created_at": "2025-12-16T10:30:00Z"
  }
]
```

### 4. Get Analysis Run with Results
**Endpoint:** `GET /api/analysis-runs/{run_id}`

**Response:**
```json
{
  "id": 1,
  "created_at": "2025-12-16T10:31:00Z",
  "summary": "The tickets cover a mix of...",
  "ticket_analyses": [
    {
      "id": 1,
      "analysis_run_id": 1,
      "ticket_id": 1,
      "category": "bug",
      "priority": "high",
      "notes": "Login functionality is critical..."
    }
  ]
}
```

## Categories
The AI categorizes tickets into:
- `billing` - Payment, subscription, refund issues
- `bug` - Software defects, errors, crashes
- `feature_request` - New feature suggestions
- `account` - Account-related issues
- `technical_support` - Technical help needed
- `other` - Uncategorized

## Priority Levels
- `low` - Nice to have, not urgent
- `medium` - Should be addressed soon
- `high` - Critical, needs immediate attention

## Interactive Documentation
Visit http://localhost:8000/docs for full interactive API documentation (Swagger UI)

## Example Workflow

1. **Create tickets:**
```bash
curl -X POST http://localhost:8000/api/tickets/bulk \
  -H "Content-Type: application/json" \
  -d '{
    "tickets": [
      {"title": "Bug report", "description": "App crashes on startup"},
      {"title": "Need refund", "description": "Charged incorrectly"}
    ]
  }'
```

2. **Analyze tickets:** (use IDs from step 1)
```bash
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "ticket_ids": [1, 2]
  }'
```

3. **View results:**
```bash
curl http://localhost:8000/api/analysis-runs/1
```

