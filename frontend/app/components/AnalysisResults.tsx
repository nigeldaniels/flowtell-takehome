'use client';

import { useState, useEffect } from 'react';

interface TicketAnalysis {
  id: number;
  ticket_id: number;
  category: string;
  priority: string;
  notes: string;
  created_at?: string;
  analysis_method?: string;
}

interface AnalysisRun {
  id: number;
  summary: string;
  created_at: string;
}

interface Props {
  result: {
    analysis_run: AnalysisRun;
    ticket_analyses: TicketAnalysis[];
  } | null;
  tickets: any[];
  onClear?: () => void;
  langGraphResult?: {
    success: boolean;
    analysis_run_id: number | null;
    summary: string | null;
    tickets_analyzed: number;
    started_at: string | null;
    completed_at: string | null;
  } | null;
}

export default function AnalysisResults({ result, tickets, onClear, langGraphResult }: Props) {
  const [expandedTickets, setExpandedTickets] = useState<Set<number>>(new Set());
  const [showAnalyses, setShowAnalyses] = useState(true);
  const [lastResultId, setLastResultId] = useState<number | null>(null);
  
  const toggleExpanded = (ticketId: number) => {
    const newExpanded = new Set(expandedTickets);
    if (newExpanded.has(ticketId)) {
      newExpanded.delete(ticketId);
    } else {
      newExpanded.add(ticketId);
    }
    setExpandedTickets(newExpanded);
  };

  const handleClear = () => {
    setShowAnalyses(false);
    if (onClear) {
      onClear();
    }
  };

  // Get all tickets that have been analyzed (from tickets data)
  const analyzedTickets = tickets.filter(t => t.analyses && t.analyses.length > 0);

  // Only show analyses when a NEW result comes in (different from last time)
  useEffect(() => {
    if (result && result.analysis_run.id !== lastResultId) {
      setShowAnalyses(true);
      setLastResultId(result.analysis_run.id);
    }
  }, [result]);
  
  // Get the most recent analysis for each ticket
  const getAllAnalyses = () => {
    const analyses: any[] = [];
    analyzedTickets.forEach(ticket => {
      if (ticket.analyses && ticket.analyses.length > 0) {
        // Get most recent analysis
        const mostRecent = ticket.analyses[ticket.analyses.length - 1];
        analyses.push({
          ...mostRecent,
          ticket: ticket
        });
      }
    });
    // Sort by timestamp, most recent first
    return analyses.sort((a, b) => {
      if (!a.created_at || !b.created_at) return 0;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  };

  const allAnalyses = getAllAnalyses();

  // If cleared or no analyses exist at all, show empty state
  if (!showAnalyses || (allAnalyses.length === 0 && !result)) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center sticky top-8">
        <p className="text-gray-500 dark:text-gray-400 mb-2">
          No analyses yet
        </p>
        <p className="text-sm text-gray-400 dark:text-gray-500">
          Select tickets and run an analysis
        </p>
      </div>
    );
  }

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      bug: 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300 border border-red-200 dark:border-red-800',
      billing: 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300 border border-green-200 dark:border-green-800',
      feature_request: 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300 border border-blue-200 dark:border-blue-800',
      account: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800',
      technical_support: 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
      other: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700',
    };
    return colors[category] || colors.other;
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      high: 'bg-red-600 text-white dark:bg-red-600 dark:text-white',
      medium: 'bg-amber-500 text-white dark:bg-amber-500 dark:text-white',
      low: 'bg-green-600 text-white dark:bg-green-600 dark:text-white',
    };
    return colors[priority.toLowerCase()] || 'bg-gray-500 text-white';
  };

  const getPriorityIcon = (priority: string) => {
    const icons: Record<string, string> = {
      high: 'HIGH',
      medium: 'MED',
      low: 'LOW',
    };
    return icons[priority.toLowerCase()] || '·';
  };

  const getTicketById = (ticketId: number) => {
    return tickets.find(t => t.id === ticketId);
  };

  const justAnalyzedIds = result ? result.ticket_analyses.map(a => a.ticket_id) : [];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 sticky top-8 max-h-[calc(100vh-4rem)] overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Analysis Results
        </h2>
        {(result || allAnalyses.length > 0) && onClear && (
          <button
            onClick={handleClear}
            className="px-3 py-1.5 text-sm font-medium text-red-600 hover:text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* Latest Analysis Summary (if just analyzed) */}
      {result && (
        <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg border-l-2 border-gray-400">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-medium text-gray-900 dark:text-white">
              Latest Analysis
            </h3>
            <span className="px-2 py-0.5 bg-gray-700 dark:bg-gray-300 text-white dark:text-gray-900 text-xs font-medium rounded">
              NEW
            </span>
          </div>
          <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
            {result.analysis_run.summary}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            {new Date(result.analysis_run.created_at).toLocaleString()}
          </p>
        </div>
      )}

      {/* All Analyzed Tickets */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-gray-900 dark:text-white">
            All Analyzed Tickets ({allAnalyses.length})
          </h3>
        </div>
        
        {allAnalyses.length > 0 ? (
          <div className="space-y-3">
            {allAnalyses.map((analysis) => {
              const isNew = justAnalyzedIds.includes(analysis.ticket_id);
              const isExpanded = expandedTickets.has(analysis.ticket_id);
              const description = analysis.ticket.description || '';
              const shouldTruncate = description.length > 200;
              const displayDescription = shouldTruncate && !isExpanded 
                ? description.substring(0, 200) + '...' 
                : description;
              const isLangGraph = analysis.analysis_method === 'langgraph';

              return (
                <div
                  key={`${analysis.ticket_id}-${analysis.id}`}
                  className={`border rounded-lg p-4 transition-all ${
                    isNew 
                      ? 'border-gray-400 bg-gray-50 dark:bg-gray-700/30' 
                      : 'border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {/* Ticket Info */}
                  <div className="mb-3">
                    <div className="flex items-start justify-between">
                      <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-1 flex-1">
                        {analysis.ticket.title}
                      </h4>
                      {isNew && (
                        <span className="ml-2 px-2 py-0.5 bg-gray-700 dark:bg-gray-300 text-white dark:text-gray-900 text-xs font-medium rounded whitespace-nowrap">
                          NEW
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-xs text-gray-500 dark:text-gray-500">
                        ID: {analysis.ticket_id}
                      </p>
                      {analysis.ticket.analyses && analysis.ticket.analyses.length > 1 && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          • Analyzed {analysis.ticket.analyses.length} times
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Ticket Description */}
                  <div className="mb-3 pb-3 border-b border-gray-200 dark:border-gray-700">
                    <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                      {displayDescription}
                    </p>
                    {shouldTruncate && (
                      <button
                        onClick={() => toggleExpanded(analysis.ticket_id)}
                        className="mt-2 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        {isExpanded ? '▲ Show Less' : '▼ View Full Description'}
                      </button>
                    )}
                  </div>

                  {/* Category and Priority Badges */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${getCategoryColor(
                        analysis.category
                      )}`}
                    >
                      {analysis.category.replace('_', ' ').toUpperCase()}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded text-xs font-semibold ${getPriorityColor(
                        analysis.priority
                      )}`}
                    >
                      {getPriorityIcon(analysis.priority)}
                    </span>
                    {/* Analysis Method Badge */}
                    {isLangGraph ? (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600">
                        Graph · GPT-4
                      </span>
                    ) : (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700">
                        Standard · GPT-4o-mini
                      </span>
                    )}
                  </div>

                  {/* AI Notes */}
                  {analysis.notes && (
                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded p-3">
                      <p className="text-xs text-gray-700 dark:text-gray-300">
                        {analysis.notes}
                      </p>
                    </div>
                  )}

                  {/* LangGraph Metadata (if this analysis was from LangGraph and we have the result) */}
                  {isLangGraph && langGraphResult && langGraphResult.analysis_run_id === analysis.analysis_run_id && (
                    <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded border border-gray-200 dark:border-gray-600">
                      <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Graph Execution
                      </p>
                      <div className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                        <div>
                          <span className="text-gray-500 dark:text-gray-500">Workflow:</span>
                          <span className="ml-2 font-mono">fetch → analyze → save</span>
                        </div>
                        {langGraphResult.started_at && langGraphResult.completed_at && (
                          <div>
                            <span className="text-gray-500 dark:text-gray-500">Duration:</span>
                            <span className="ml-2 font-mono">
                              {((new Date(langGraphResult.completed_at).getTime() - new Date(langGraphResult.started_at).getTime()) / 1000).toFixed(2)}s
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Timestamp */}
                  {analysis.created_at && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                      Analyzed: {new Date(analysis.created_at).toLocaleString()}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center italic py-4">
            No tickets have been analyzed yet
          </p>
        )}
      </div>

      {/* Analysis Stats */}
      {allAnalyses.length > 0 && (
        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {allAnalyses.length}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">Total</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {allAnalyses.filter(a => a.priority === 'high').length}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">High Priority</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {new Set(allAnalyses.map(a => a.category)).size}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">Categories</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

