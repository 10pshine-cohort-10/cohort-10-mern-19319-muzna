import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NoteCard from './NoteCard';

const note = {
  id: 1,
  title: 'Groceries',
  content: '<ul><li>Milk</li><li>Eggs</li></ul>',
  isPinned: 0,
  updatedAt: new Date().toISOString(),
};

describe('NoteCard', () => {
  test('shows title and a plain-text excerpt', () => {
    render(<NoteCard note={note} onOpen={() => {}} onDelete={() => {}} onTogglePin={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Groceries' })).toBeInTheDocument();
    expect(screen.getByText('Milk Eggs')).toBeInTheDocument();
  });

  test('falls back to "Untitled note"', () => {
    render(<NoteCard note={{ ...note, title: '' }} onOpen={() => {}} onDelete={() => {}} onTogglePin={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Untitled note' })).toBeInTheDocument();
  });

  test('fires callbacks for open, pin and delete', async () => {
    const user = userEvent.setup();
    const onOpen = jest.fn();
    const onDelete = jest.fn();
    const onTogglePin = jest.fn();
    render(<NoteCard note={note} onOpen={onOpen} onDelete={onDelete} onTogglePin={onTogglePin} />);

    await user.click(screen.getByRole('button', { name: 'Open Groceries' }));
    await user.click(screen.getByRole('button', { name: 'Pin note' }));
    await user.click(screen.getByRole('button', { name: 'Delete Groceries' }));

    expect(onOpen).toHaveBeenCalledWith(note);
    expect(onTogglePin).toHaveBeenCalledWith(note);
    expect(onDelete).toHaveBeenCalledWith(note);
  });

  test('marks pinned notes', () => {
    const { container } = render(
      <NoteCard note={{ ...note, isPinned: 1 }} onOpen={() => {}} onDelete={() => {}} onTogglePin={() => {}} />,
    );
    expect(container.firstChild).toHaveClass('pinned');
    expect(screen.getByRole('button', { name: 'Unpin note' })).toBeInTheDocument();
  });
});
