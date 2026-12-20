import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CircularActionButton } from '../../src/components/buttons/CircularActionButton';
import { CharacterSlot } from '../../src/components/common/CharacterSlot';
import { SyncBadge } from '../../src/components/common/SyncBadge';
import { WaterGlass } from '../../src/components/animations/WaterGlass';
import { ActivityTimelineItem } from '../../src/components/cards/ActivityTimelineItem';

describe('Core UI components', () => {
  it('renders CircularActionButton and invokes onClick', () => {
    const onClick = vi.fn();
    render(
      <CircularActionButton
        variant="food"
        label="I ATE! 🍓"
        subtitle="Log my food"
        icon={<span>🍓</span>}
        onClick={onClick}
      />
    );
    const btn = screen.getByRole('button', { name: /I ATE!/i });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders custom original mascot artwork images for Bubu and Dudu slots', () => {
    const { rerender } = render(<CharacterSlot pose="bubu-idle" showLabel />);
    expect(screen.getByRole('img', { name: /Bubu waving gently/i })).toHaveAttribute('src', '/characters/bubu-idle.png');

    rerender(<CharacterSlot pose="dudu-idle" showLabel />);
    expect(screen.getByRole('img', { name: /Dudu smiling softly/i })).toHaveAttribute('src', '/characters/dudu-love.png');
  });

  it('distinguishes all four sync states clearly in SyncBadge', () => {
    const { rerender } = render(<SyncBadge state="saved_locally" />);
    expect(screen.getByText('Saved locally')).toBeInTheDocument();

    rerender(<SyncBadge state="pending_sync" />);
    expect(screen.getByText('Pending sync')).toBeInTheDocument();

    rerender(<SyncBadge state="synced" />);
    expect(screen.getByText('Synced')).toBeInTheDocument();

    rerender(<SyncBadge state="failed" />);
    expect(screen.getByText('Sync failed')).toBeInTheDocument();
  });

  it('renders WaterGlass percentage accurately', () => {
    render(<WaterGlass currentMl={1000} goalMl={2000} />);
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('renders retrospective and corrected badges on ActivityTimelineItem', () => {
    render(
      <ActivityTimelineItem
        activity={{
          activityId: 'act1',
          type: 'food',
          mealType: 'lunch',
          description: 'Rice and dal',
          occurredAt: '2026-12-20T07:30:00Z',
          dateIST: '2026-12-20',
          status: 'active',
          isRetrospective: true,
          editCount: 2,
          _syncState: 'synced',
        }}
        canEdit={false}
      />
    );
    expect(screen.getByText('Lunch')).toBeInTheDocument();
    expect(screen.getByText('Rice and dal')).toBeInTheDocument();
    expect(screen.getByText(/Logged retroactively/i)).toBeInTheDocument();
    expect(screen.getByText(/Corrected/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Edit/i })).not.toBeInTheDocument();
  });
});
