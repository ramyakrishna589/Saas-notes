import React, { useState, useEffect } from 'react';
import { AuthUser, signOut } from '../lib/auth';
import { getNotes, createNote, deleteNote, upgradeTenant } from '../lib/api';
import { Note } from '../lib/supabase';
import { NotesList } from './NotesList';
import { NoteEditor } from './NoteEditor';
import { LogOut, Plus, Crown, Building } from 'lucide-react';

interface DashboardProps {
  user: AuthUser;
  onLogout: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditor, setShowEditor] = useState(false);
  const [error, setError] = useState('');
  const [upgrading, setUpgrading] = useState(false);

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      const notesData = await getNotes();
      setNotes(notesData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notes');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNote = async (title: string, content: string) => {
    try {
      const newNote = await createNote(title, content);
      setNotes([newNote, ...notes]);
      setShowEditor(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create note');
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      await deleteNote(noteId);
      setNotes(notes.filter(note => note.id !== noteId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete note');
    }
  };

  const handleUpgrade = async () => {
    if (user.role !== 'admin') {
      setError('Only admins can upgrade subscriptions');
      return;
    }

    setUpgrading(true);
    try {
      await upgradeTenant(user.tenant.slug);
      // Refresh user data by reloading the page
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upgrade subscription');
    } finally {
      setUpgrading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      onLogout();
    } catch (err) {
      console.error('Logout failed:', err);
      onLogout(); // Force logout even if there's an error
    }
  };

  const canCreateNote = user.tenant.plan === 'pro' || notes.length < 3;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <div className="inline-flex items-center justify-center w-10 h-10 bg-blue-100 rounded-full">
                <Building className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">{user.tenant.name}</h1>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-500">{user.email}</span>
                  <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">
                    {user.role}
                  </span>
                  {user.tenant.plan === 'pro' ? (
                    <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
                      <Crown className="w-3 h-3 mr-1" />
                      Pro
                    </span>
                  ) : (
                    <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
                      Free
                    </span>
                  )}
                </div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600 text-sm">{error}</p>
            <button
              onClick={() => setError('')}
              className="mt-2 text-red-600 text-sm underline hover:no-underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Actions Bar */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">My Notes</h2>
            <p className="text-gray-600">
              {user.tenant.plan === 'free' 
                ? `${notes.length}/3 notes used (Free Plan)`
                : `${notes.length} notes (Pro Plan)`
              }
            </p>
          </div>
          <div className="flex space-x-3">
            {user.tenant.plan === 'free' && user.role === 'admin' && (
              <button
                onClick={handleUpgrade}
                disabled={upgrading}
                className="inline-flex items-center px-4 py-2 bg-yellow-600 text-white text-sm font-medium rounded-lg hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 disabled:opacity-50"
              >
                <Crown className="w-4 h-4 mr-2" />
                {upgrading ? 'Upgrading...' : 'Upgrade to Pro'}
              </button>
            )}
            <button
              onClick={() => setShowEditor(true)}
              disabled={!canCreateNote}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Note
            </button>
          </div>
        </div>

        {/* Free Plan Limit Warning */}
        {user.tenant.plan === 'free' && notes.length >= 3 && (
          <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-yellow-800">Note Limit Reached</h3>
                <p className="text-sm text-yellow-700 mt-1">
                  You've reached the 3-note limit for Free plans. Upgrade to Pro for unlimited notes.
                </p>
              </div>
              {user.role === 'admin' && (
                <button
                  onClick={handleUpgrade}
                  disabled={upgrading}
                  className="ml-4 px-4 py-2 bg-yellow-600 text-white text-sm font-medium rounded-lg hover:bg-yellow-700 disabled:opacity-50"
                >
                  {upgrading ? 'Upgrading...' : 'Upgrade Now'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Notes Content */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <NotesList notes={notes} onDelete={handleDeleteNote} />
        )}

        {/* Note Editor Modal */}
        {showEditor && (
          <NoteEditor
            onSave={handleCreateNote}
            onCancel={() => setShowEditor(false)}
          />
        )}
      </main>
    </div>
  );
};