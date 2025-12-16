'use client';

import { useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface Ticket {
  title: string;
  description: string;
}

interface Props {
  onTicketsCreated: (tickets: any[]) => void;
}

export default function TicketForm({ onTicketsCreated }: Props) {
  const [tickets, setTickets] = useState<Ticket[]>([{ title: '', description: '' }]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  const addTicketField = () => {
    setTickets([...tickets, { title: '', description: '' }]);
  };

  const removeTicketField = (index: number) => {
    if (tickets.length > 1) {
      setTickets(tickets.filter((_, i) => i !== index));
    }
  };

  const updateTicket = (index: number, field: 'title' | 'description', value: string) => {
    const newTickets = [...tickets];
    newTickets[index][field] = value;
    setTickets(newTickets);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setUploadSuccess('');

    // Validate file type
    if (!file.name.endsWith('.txt')) {
      setError('Only plain text files (.txt) are allowed');
      e.target.value = ''; // Reset input
      return;
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be less than 10MB');
      e.target.value = '';
      return;
    }

    try {
      const text = await file.text();
      const parsedTickets = parseTicketsFromText(text);

      if (parsedTickets.length === 0) {
        setError('No valid tickets found in file. Please check the format.');
        e.target.value = '';
        return;
      }

      // Add parsed tickets to the form
      setTickets([...tickets, ...parsedTickets]);
      setUploadSuccess(`✓ Successfully loaded ${parsedTickets.length} ticket(s) from file`);
      e.target.value = ''; // Reset input
    } catch (err) {
      setError('Failed to read file. Please ensure it is a valid text file.');
      console.error('Error reading file:', err);
      e.target.value = '';
    }
  };

  const parseTicketsFromText = (text: string): Ticket[] => {
    const tickets: Ticket[] = [];
    
    // Split by double newlines to separate tickets
    const sections = text.split(/\n\s*\n+/);
    
    for (const section of sections) {
      const lines = section.trim().split('\n');
      if (lines.length < 2) continue;

      // Look for "Title:" and "Description:" patterns
      let title = '';
      let description = '';
      let inDescription = false;

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        if (trimmed.toLowerCase().startsWith('title:')) {
          title = trimmed.substring(6).trim();
          inDescription = false;
        } else if (trimmed.toLowerCase().startsWith('description:')) {
          description = trimmed.substring(12).trim();
          inDescription = true;
        } else if (inDescription) {
          description += '\n' + trimmed;
        } else if (!title) {
          // If no "Title:" marker, treat first line as title
          title = trimmed;
          inDescription = true;
        } else {
          description += (description ? '\n' : '') + trimmed;
        }
      }

      if (title && description) {
        tickets.push({ title, description });
      }
    }

    return tickets;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setUploadSuccess('');

    // Filter out empty tickets
    const validTickets = tickets.filter(t => t.title.trim() && t.description.trim());

    if (validTickets.length === 0) {
      setError('Please fill in at least one ticket');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/tickets/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tickets: validTickets }),
      });

      if (response.ok) {
        const createdTickets = await response.json();
        onTicketsCreated(createdTickets);
        // Reset form
        setTickets([{ title: '', description: '' }]);
        setUploadSuccess('');
      } else {
        setError('Failed to create tickets');
      }
    } catch (err) {
      setError('Failed to connect to backend. Make sure it is running.');
      console.error('Error creating tickets:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
        Add Support Tickets
      </h2>

      {/* File Upload Section */}
      <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600">
        <label className="block mb-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Upload from Text File
          </span>
          <input
            type="file"
            accept=".txt"
            onChange={handleFileUpload}
            className="block w-full mt-2 text-sm text-gray-600 dark:text-gray-400
              file:mr-4 file:py-2 file:px-4
              file:rounded file:border-0
              file:text-sm file:font-medium
              file:bg-gray-800 file:text-white
              hover:file:bg-gray-700
              file:cursor-pointer cursor-pointer"
          />
        </label>
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
          Only .txt files accepted. Format: <code className="bg-gray-200 dark:bg-gray-700 px-1 rounded">Title: ...\nDescription: ...\n\n</code> or one ticket per paragraph
        </p>
        {uploadSuccess && (
          <p className="text-sm text-green-600 dark:text-green-400 mt-2 font-medium">
            {uploadSuccess}
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {tickets.map((ticket, index) => (
          <div key={index} className="border-2 border-gray-200 dark:border-gray-700 rounded-lg p-4 space-y-3 relative">
            {tickets.length > 1 && (
              <div className="flex items-end justify-end mb-2">
                <button
                  type="button"
                  onClick={() => removeTicketField(index)}
                  className="text-red-500 hover:text-red-700 text-sm font-medium"
                >
                  Remove
                </button>
              </div>
            )}

            <input
              type="text"
              placeholder="Ticket title (e.g., 'Login not working')"
              value={ticket.title}
              onChange={(e) => updateTicket(index, 'title', e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
            />

            <textarea
              placeholder="Ticket description (provide details about the issue)"
              value={ticket.description}
              onChange={(e) => updateTicket(index, 'description', e.target.value)}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
            />
          </div>
        ))}

        {error && (
          <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className={`w-full py-2.5 px-6 rounded font-medium transition-all ${
            isSubmitting
              ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
              : 'bg-gray-900 hover:bg-gray-800 dark:bg-gray-100 dark:hover:bg-gray-200 text-white dark:text-gray-900'
          }`}
        >
          {isSubmitting ? 'Creating...' : 'Create Tickets'}
        </button>
      </form>
    </div>
  );
}

