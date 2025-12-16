'use client';

import { useState } from 'react';

interface TicketAnalysis {
  id: number;
  category: string;
  priority: string;
  notes: string;
  analysis_run_id: number;
  created_at?: string;
}

interface Ticket {
  id: number;
  title: string;
  description: string;
  created_at: string;
  analyses?: TicketAnalysis[];
}

interface Props {
  tickets: Ticket[];
  selectedTickets: number[];
  onToggleSelection: (id: number) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
}

const getCategoryStyle = (category: string) => {
  const styles: Record<string, string> = {
    bug: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
    billing: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    feature_request: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
    account: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    technical_support: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
    other: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  };
  return styles[category] || styles.other;
};

const getPriorityStyle = (priority: string) => {
  const styles: Record<string, string> = {
    high: 'bg-red-600 text-white',
    medium: 'bg-amber-500 text-white',
    low: 'bg-green-600 text-white',
  };
  return styles[priority.toLowerCase()] || 'bg-gray-500 text-white';
};

const getPriorityIcon = (priority: string) => {
  const icons: Record<string, string> = {
    high: 'HIGH',
    medium: 'MED',
    low: 'LOW',
  };
  return icons[priority.toLowerCase()] || '·';
};

export default function TicketList({
  tickets,
  selectedTickets,
  onToggleSelection,
  onSelectAll,
  onClearSelection,
}: Props) {
  const [expandedTicket, setExpandedTicket] = useState<Ticket | null>(null);
  if (tickets.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
        <p className="text-gray-500 dark:text-gray-400">
          No tickets yet. Create your first ticket above.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Your Tickets ({tickets.length})
        </h2>
        <div className="space-x-2">
          <button
            onClick={onSelectAll}
            className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 font-medium"
          >
            Select All
          </button>
          <span className="text-gray-400">|</span>
          <button
            onClick={onClearSelection}
            className="text-sm text-gray-600 hover:text-gray-700 dark:text-gray-400 font-medium"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {tickets.map((ticket) => (
          <div
            key={ticket.id}
            onClick={() => onToggleSelection(ticket.id)}
            className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
              selectedTickets.includes(ticket.id)
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            <div className="flex items-start">
              <input
                type="checkbox"
                checked={selectedTickets.includes(ticket.id)}
                onChange={(e) => {
                  e.stopPropagation();
                  onToggleSelection(ticket.id);
                }}
                onClick={(e) => e.stopPropagation()}
                className="mt-1 mr-3 h-5 w-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex-1">
                <div className="flex items-start justify-between mb-1">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {ticket.title}
                    </h3>
                    {ticket.analyses && ticket.analyses.length > 0 && (
                      <div className="flex gap-1 mt-1">
                        <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs font-medium rounded">
                          Analyzed {ticket.analyses.length}x
                        </span>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedTicket(ticket);
                    }}
                    className="ml-2 px-3 py-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded transition-colors whitespace-nowrap"
                  >
                    View Full
                  </button>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                  {ticket.description}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                  ID: {ticket.id} • Created: {new Date(ticket.created_at).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {selectedTickets.length > 0 && (
        <div className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-center">
          <p className="text-sm font-medium text-blue-900 dark:text-blue-200">
            {selectedTickets.length} ticket{selectedTickets.length !== 1 ? 's' : ''} selected for analysis
          </p>
        </div>
      )}

      {/* Modal for expanded ticket view */}
      {expandedTicket && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => setExpandedTicket(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 text-xs font-semibold rounded">
                      ID: {expandedTicket.id}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(expandedTicket.created_at).toLocaleString()}
                    </span>
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {expandedTicket.title}
                  </h2>
                </div>
                <button
                  onClick={() => setExpandedTicket(null)}
                  className="ml-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-2xl leading-none"
                >
                  ×
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                Description
              </h3>
              <p className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap leading-relaxed mb-6">
                {expandedTicket.description}
              </p>

              {/* Analysis History */}
              {expandedTicket.analyses && expandedTicket.analyses.length > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 uppercase tracking-wide">
                    AI Analysis History ({expandedTicket.analyses.length})
                  </h3>
                  <div className="space-y-3">
                    {expandedTicket.analyses.map((analysis, index) => (
                      <div
                        key={analysis.id}
                        className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex gap-2">
                            <span className={`px-2 py-1 rounded text-xs font-semibold ${getCategoryStyle(analysis.category)}`}>
                              {analysis.category.replace('_', ' ').toUpperCase()}
                            </span>
                            <span className={`px-2 py-1 rounded text-xs font-semibold ${getPriorityStyle(analysis.priority)}`}>
                              {getPriorityIcon(analysis.priority)}
                            </span>
                          </div>
                          {analysis.created_at && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {new Date(analysis.created_at).toLocaleString()}
                            </span>
                          )}
                        </div>
                        {analysis.notes && (
                          <p className="text-sm text-gray-700 dark:text-gray-300 italic">
                            💡 {analysis.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {expandedTicket.analyses && expandedTicket.analyses.length === 0 && (
                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-sm text-gray-500 dark:text-gray-400 text-center italic">
                    This ticket has not been analyzed yet
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 p-6 flex gap-3">
              <button
                onClick={() => {
                  onToggleSelection(expandedTicket.id);
                  setExpandedTicket(null);
                }}
                className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-colors ${
                  selectedTickets.includes(expandedTicket.id)
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {selectedTickets.includes(expandedTicket.id) 
                  ? '✓ Selected - Click to Deselect' 
                  : 'Select for Analysis'}
              </button>
              <button
                onClick={() => setExpandedTicket(null)}
                className="px-6 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-lg font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

