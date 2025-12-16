# Flowtell Take-Home Project

A full-stack application with FastAPI backend, Next.js frontend, and PostgreSQL database.

## Tech Stack

- **Backend**: FastAPI (Python)
- **Frontend**: Next.js 14 (React, TypeScript)
- **LangGraph Agent**: LangGraph + LangChain (Graph-based AI workflow)
- **Database**: PostgreSQL 15
- **Container Orchestration**: Docker Compose

## Important Notes

- **LangGraph Implementation**: Because the use of LangGraph seemed entirely unnecessary for the core task, I chose to implement the LangGraph demonstration as a standalone agent with its own API. This architectural decision provides a clear comparison between a simple direct approach and a graph-based workflow.

- **Future Extensibility**: Although time was limited, this architecture could be extended to support a system that continuously processes tickets by pulling them from a queue. For the purposes of this exercise, the LangGraph agent simply fetches tickets from the database, calls OpenAI, and stores the results. 

## Getting Started

### Prerequisites

- Docker and Docker Compose installed
- Ports 3000, 8000, and 5432 available

### Running the Application

1. Clone the repository and navigate to the project directory:

```bash
cd flowtell-takehome
```

2. Start all services:

```bash
docker-compose up --build
```

This will start:
- PostgreSQL database on `localhost:5432`
- FastAPI backend on `localhost:8000`
- **LangGraph Agent** on `localhost:8001` (graph-based analysis)
- Next.js frontend on `localhost:3000`

3. Access the services:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **LangGraph Agent API**: http://localhost:8001
- **Backend API Docs**: http://localhost:8000/docs
- **LangGraph API Docs**: http://localhost:8001/docs
- **Health Checks**: 
  - Backend: http://localhost:8000/health
  - LangGraph: http://localhost:8001/health

### Development

The setup includes hot-reload for both frontend and backend:

- **Backend**: Changes to Python files will automatically reload the FastAPI server
- **Frontend**: Changes to React/TypeScript files will trigger Next.js hot reload

### Stopping the Application

```bash
docker-compose down
```

To remove volumes (database data):

```bash
docker-compose down -v
```

## Project Structure

```
flowtell-takehome/
├── backend/              # FastAPI backend
│   ├── main.py          # API endpoints
│   ├── models.py        # SQLAlchemy models
│   ├── schemas.py       # Pydantic schemas
│   ├── ai_service.py    # OpenAI integration
│   ├── database.py      # DB connection
│   └── Dockerfile
├── langgraph-agent/     # LangGraph agent service
│   ├── agent.py         # Graph definition & nodes
│   ├── state.py         # State schema
│   ├── main.py          # Agent API endpoints
│   ├── database.py      # Shared DB models
│   └── Dockerfile
├── frontend/            # Next.js frontend
│   ├── app/
│   │   ├── page.tsx            # Main UI
│   │   └── components/
│   │       ├── TicketForm.tsx
│   │       ├── TicketList.tsx
│   │       └── AnalysisResults.tsx
│   └── Dockerfile
├── docker-compose.yml   # Service orchestration
├── example.env          # Environment template
└── README.md
```


## Database Connection

The backend connects to PostgreSQL using:
- Host: `postgres` (Docker service name)
- Port: `5432`
- Database: `flowtell_db`
- User: `postgres`
- Password: `postgres`

## Configuration

1. **Rename `example.env` to `.env`:**
   ```bash
   cp example.env .env
   ```

2. **Add your OpenAI API key:**
   ```bash
   # Edit .env and replace:
   OPENAI_API_KEY=your_openai_api_key_here
   ```
   
   Get your key from: https://platform.openai.com/api-keys

3. **Optional - Auto-load sample tickets:**
   ```bash
   # Uncomment this line in .env:
   SEED_DATA=true
   ```

**LangGraph Configuration:**
- The LangGraph agent shares the same `OPENAI_API_KEY` from `.env`
- Uses GPT-4 for higher quality analysis
- Graph state and execution logic in `langgraph-agent/agent.py`
- Database models shared via `langgraph-agent/database.py`

All services connect to the same PostgreSQL database. Schema migrations run automatically on startup.

## API Documentation

See [API_USAGE.md](./API_USAGE.md) for detailed API usage examples and the complete workflow.

Key endpoints:
- `POST /api/tickets/bulk` - Upload multiple tickets
- `POST /api/analyze` - Trigger AI analysis (regular method)
- `POST /agent/analyze` - Trigger AI analysis (LangGraph method)
- `GET /api/analysis/latest` - Get most recent analysis run
- `GET /api/analysis-runs/{id}` - View specific analysis results

## Analysis Methods

The system provides **two ways** to analyze tickets:

**Standard Analysis** (Port 8000) uses GPT-4o-mini for fast, cost-effective analysis in a simple function-based flow. **Graph-Based Analysis** (Port 8001) uses GPT-4 with LangGraph's 3-node workflow: fetch tickets → analyze with LLM → save results. The graph approach provides better observability and is easier to extend, while the standard approach is faster and simpler. Both methods store results in the same database and produce comparable analysis quality. In the UI, each analysis is tagged with its method (Standard · GPT-4o-mini or Graph · GPT-4) so you can see which approach was used. Use standard analysis for high-volume processing and graph-based for complex workflows that need orchestration.

## Additional Documentation

- [API_USAGE.md](./API_USAGE.md) - API endpoint examples
- [COMPARISON.md](./COMPARISON.md) - Technical comparison of analysis methods

## Time & Tradeoffs

**Estimated Time Spent:** ~3-4 hours

**Prioritization Decisions:**
- Focused on core functionality first (CRUD, analysis, persistence)
- Implemented both analysis approaches to demonstrate LangGraph properly
- Added UI polish for usability (file upload, ticket details, analysis history)
- Comprehensive type hints and logging for code quality

**Shortcuts Taken:**
- No authentication (per requirements)
- Limited error handling in frontend
- No automated tests
- Basic styling (professional but minimal)

**With More Time:**
- Add comprehensive test suite (pytest for backend, Jest for frontend)
- Implement webhook/queue system for async ticket processing
- Add more sophisticated error handling and retry logic
- Create graph execution visualization dashboard
- Add data export functionality (CSV/JSON)
- Implement pagination for large ticket lists
- Add user authentication and role-based access

