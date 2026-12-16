import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import DashboardPage from './DashboardPage';
import { notesApi } from '../api/client';

jest.mock('../api/client', () => ({
  notesApi: { list: jest.fn(), remove: jest.fn(), update: jest.fn(), exportAll: jest.fn(), importAll: jest.fn() },
}));
jest.mock('../hooks/useNotesSocket', () => ({ useNotesSocket: jest.fn() }));
jest.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { name: 'Ada Lovelace' }, token: 'tok' }),
}));

const notes = [
  { id: 1, title: 'First', content: '<p>one</p>', isPinned: 0, updatedAt: new Date().toISOString() },
  { id: 2, title: 'Second', content: '<p>two</p>', isPinned: 1, updatedAt: new Date().toISOString() },
];

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/notes/:id" element={<h1>Editor</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    notesApi.list.mockResolvedValue({ notes });
  });

  test('loads and lists the user\'s notes', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: 'First' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Second' })).toBeInTheDocument();
    expect(screen.getByText('2 notes')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Hello, Ada' })).toBeInTheDocument();
  });

  test('shows an empty state when there are no notes', async () => {
    notesApi.list.mockResolvedValue({ notes: [] });
    renderPage();
    expect(await screen.findByRole('heading', { name: 'No notes yet' })).toBeInTheDocument();
  });

  test('passes the search term to the API', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole('heading', { name: 'First' });

    await user.type(screen.getByRole('searchbox', { name: 'Search notes' }), 'milk');

    await waitFor(() => expect(notesApi.list).toHaveBeenLastCalledWith({ search: 'milk', pinned: false }));
  });

  test('navigates to the editor for a new note', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole('heading', { name: 'First' });
    await user.click(screen.getByRole('button', { name: '+ New note' }));
    expect(screen.getByRole('heading', { name: 'Editor' })).toBeInTheDocument();
  });

  test('deletes a note after confirmation', async () => {
    const user = userEvent.setup();
    window.confirm = jest.fn(() => true);
    notesApi.remove.mockResolvedValue(null);
    renderPage();
    await screen.findByRole('heading', { name: 'First' });

    await user.click(screen.getByRole('button', { name: 'Delete First' }));

    expect(notesApi.remove).toHaveBeenCalledWith(1);
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'First' })).not.toBeInTheDocument());
  });

  test('does not delete when the user cancels', async () => {
    const user = userEvent.setup();
    window.confirm = jest.fn(() => false);
    renderPage();
    await screen.findByRole('heading', { name: 'First' });
    await user.click(screen.getByRole('button', { name: 'Delete First' }));
    expect(notesApi.remove).not.toHaveBeenCalled();
  });

  test('shows API errors', async () => {
    notesApi.list.mockRejectedValue(new Error('Server exploded'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded');
  });
});
