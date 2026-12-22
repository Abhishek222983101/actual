import { MemoryRouter } from 'react-router';

import type { ComponentType } from 'react';
import { initServer } from '@actual-app/core/platform/client/connection';
import type { CategoryEntity } from '@actual-app/core/types/models';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Cell } from '#components/table';
import { SchedulesProvider } from '#hooks/useCachedSchedules';
import { SheetNameProvider } from '#hooks/useSheetName';
import {
  configureTestAppStore,
  createTestQueryClient,
  TestProviders,
} from '#mocks';
import { mergeSyncedPrefs } from '#prefs/prefsSlice';

import { ExpenseCategoryMonth } from './envelope/EnvelopeBudgetComponents';
import { CategoryMonth } from './tracking/TrackingBudgetComponents';

vi.mock(
  '@actual-app/core/platform/client/connection',
  () => import('#mocks/connection'),
);

let sheetValues: Record<string, number | null> = {};

vi.mock('#hooks/useSheetValue', () => ({
  useSheetValue: (binding: string | { name: string }) => {
    const name = typeof binding === 'string' ? binding : binding.name;
    return sheetValues[name] ?? null;
  },
}));

const category: CategoryEntity = {
  id: 'groceries',
  name: 'Groceries',
  group: 'usual',
  is_income: false,
};

async function renderBudgetCategoryMonth(
  BudgetCategoryMonth: ComponentType<{
    category: CategoryEntity;
    month: string;
    editing: boolean;
    onEdit: (id: string | null, month: string) => void;
    onBudgetAction: (month: string, name: string, value: unknown) => void;
    onShowActivity: (id: string, month: string) => void;
  }>,
  { budgetType }: { budgetType: string },
) {
  const onEdit = vi.fn();
  const client = createTestQueryClient();
  const store = configureTestAppStore({ queryClient: client });
  store.dispatch(
    mergeSyncedPrefs({
      'flags.goalTemplatesEnabled': 'true',
      budgetType,
    }),
  );
  initServer({
    query: async () => ({ data: [], dependencies: [] }),
  });
  render(
    <TestProviders queryClient={client} store={store}>
      <MemoryRouter>
        <SchedulesProvider>
          <SheetNameProvider name="budget202401">
            <BudgetCategoryMonth
              category={category}
              month="2024-01"
              editing={false}
              onEdit={onEdit}
              onBudgetAction={vi.fn()}
              onShowActivity={vi.fn()}
            />
          </SheetNameProvider>
        </SchedulesProvider>
      </MemoryRouter>
    </TestProviders>,
  );
  // Flush the notes query started on mount
  await act(() => Promise.resolve());
  return { onEdit };
}

describe.each([
  ['envelope', ExpenseCategoryMonth],
  ['tracking', CategoryMonth],
] as const)('%s budget', (budgetType, BudgetCategoryMonth) => {
  it('makes the budgeted amount a button that Enter and Space open for editing', async () => {
    sheetValues = { 'budget-groceries': 40000 };
    const { onEdit } = await renderBudgetCategoryMonth(BudgetCategoryMonth, {
      budgetType,
    });

    const cell = screen.getByRole('button', {
      name: /Edit budgeted amount for Groceries/,
    });
    expect(cell).toHaveAttribute('tabindex', '0');

    await act(async () => {
      cell.focus();
    });
    expect(cell).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    expect(onEdit).toHaveBeenCalledWith('groceries', '2024-01');

    await userEvent.keyboard(' ');
    expect(onEdit).toHaveBeenCalledTimes(2);
  });
});

describe('a cell without onExpose', () => {
  it('is still not a button and stays out of the tab order', () => {
    render(<Cell name="spent" value="1,200.00" />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByTestId('spent')).not.toHaveAttribute('tabindex');
  });
});
