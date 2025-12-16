'use client';

import { useState, useEffect } from 'react';
import TicketForm from './components/TicketForm';
import TicketList from './components/TicketList';
import AnalysisResults from './components/AnalysisResults';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const LANGGRAPH_URL = process.env.NEXT_PUBLIC_LANGGRAPH_URL || 'http://localhost:8001';

export default function Home() {
  const [tickets, setTickets] = useState([]);
  const [selectedTickets, setSelectedTickets] = useState<number[]>([]);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [langGraphResult, setLangGraphResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLangGraphAnalyzing, setIsLangGraphAnalyzing] = useState(false);
  const [error, setError] = useState('');

  // Fetch tickets on mount
  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const response = await fetch(`${API_URL}/api/tickets`);
      if (response.ok) {
        const data = await response.json();
        setTickets(data);
      }
    } catch (err) {
      console.error('Error fetching tickets:', err);
    }
  };

  const handleTicketsCreated = (newTickets: any[]) => {
    setTickets([...tickets, ...newTickets]);
    // Auto-select newly created tickets
    const newIds = newTickets.map(t => t.id);
    setSelectedTickets([...selectedTickets, ...newIds]);
    setError('');
  };

  const handleAnalyze = async () => {
    if (selectedTickets.length === 0) {
      setError('Please select at least one ticket to analyze');
      return;
    }

    setIsAnalyzing(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ticket_ids: selectedTickets,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setAnalysisResult(data);
        // Refetch tickets to update analysis badges
        fetchTickets();
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Analysis failed');
      }
    } catch (err) {
      setError('Failed to analyze tickets. Make sure the backend is running.');
      console.error('Error analyzing tickets:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLangGraphAnalyze = async () => {
    if (selectedTickets.length === 0) {
      setError('Please select at least one ticket to analyze');
      return;
    }

    setIsLangGraphAnalyzing(true);
    setError('');

    try {
      const response = await fetch(`${LANGGRAPH_URL}/agent/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ticket_ids: selectedTickets,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setLangGraphResult(data);
        // Small delay to ensure DB write is complete, then refetch tickets
        setTimeout(() => {
          fetchTickets();
        }, 500);
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'LangGraph analysis failed');
      }
    } catch (err) {
      setError('Failed to analyze tickets with LangGraph. Make sure the agent is running.');
      console.error('Error analyzing tickets with LangGraph:', err);
    } finally {
      setIsLangGraphAnalyzing(false);
    }
  };

  const toggleTicketSelection = (ticketId: number) => {
    setSelectedTickets(prev =>
      prev.includes(ticketId)
        ? prev.filter(id => id !== ticketId)
        : [...prev, ticketId]
    );
  };

  const selectAllTickets = () => {
    setSelectedTickets(tickets.map((t: any) => t.id));
  };

  const clearSelection = () => {
    setSelectedTickets([]);
  };

  const clearAnalysisResults = () => {
    setAnalysisResult(null);
    setLangGraphResult(null);
  };

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-semibold text-gray-900 dark:text-white mb-2">
            Ticket Analysis System
          </h1>
          <p className="text-base text-gray-600 dark:text-gray-400">
            Analyze and categorize support tickets
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Input & Tickets */}
          <div className="space-y-6">
            {/* Ticket Form */}
            <TicketForm onTicketsCreated={handleTicketsCreated} />

            {/* Ticket List */}
            <TicketList
              tickets={tickets}
              selectedTickets={selectedTickets}
              onToggleSelection={toggleTicketSelection}
              onSelectAll={selectAllTickets}
              onClearSelection={clearSelection}
            />

            {/* Analyze Buttons */}
            {tickets.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 space-y-3">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Analysis Method:
                </p>

                {/* Regular Analysis Button */}
                <button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || selectedTickets.length === 0}
                  className={`w-full py-3 px-4 rounded font-medium transition-all ${
                    isAnalyzing || selectedTickets.length === 0
                      ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                      : 'bg-gray-900 hover:bg-gray-800 dark:bg-gray-100 dark:hover:bg-gray-200 text-white dark:text-gray-900'
                  }`}
                >
                  {isAnalyzing ? (
                    <span className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-3 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Analyzing...
                    </span>
                  ) : (
                    `Standard Analysis (${selectedTickets.length} ticket${selectedTickets.length !== 1 ? 's' : ''})`
                  )}
                </button>

                {/* LangGraph Analysis Button */}
                <button
                  onClick={handleLangGraphAnalyze}
                  disabled={isLangGraphAnalyzing || selectedTickets.length === 0}
                  className={`w-full py-3 px-4 rounded font-medium transition-all ${
                    isLangGraphAnalyzing || selectedTickets.length === 0
                      ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                      : 'bg-gray-700 hover:bg-gray-600 dark:bg-gray-300 dark:hover:bg-gray-400 text-white dark:text-gray-900'
                  }`}
                >
                  {isLangGraphAnalyzing ? (
                    <span className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-3 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Analyzing...
                    </span>
                  ) : (
                    `Graph-Based Analysis (${selectedTickets.length} ticket${selectedTickets.length !== 1 ? 's' : ''})`
                  )}
                </button>

                {error && (
                  <p className="mt-3 text-red-600 dark:text-red-400 text-sm">
                    {error}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right Column - Analysis Results */}
          <div>
            <AnalysisResults 
              result={analysisResult} 
              tickets={tickets}
              onClear={clearAnalysisResults}
              langGraphResult={langGraphResult}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center text-gray-500 dark:text-gray-500">
          <p className="text-xs">
            FastAPI • Next.js • PostgreSQL • LangGraph
          </p>
        </div>
      </div>
    </main>
  );
}

