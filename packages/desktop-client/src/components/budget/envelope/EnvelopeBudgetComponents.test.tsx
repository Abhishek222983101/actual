import { MemoryRouter } from 'react-router';

import { initServer } from '@actual-app/core/platform/client/connection';
import type { CategoryEntity } from '@actual-app/core/types/models';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SchedulesProvider } from '#hooks/useCachedSchedules';
import { SheetNameProvider } from '#hooks/useSheetName';
import {
  configureTestAppStore,
  createTestQueryClient,
  TestProviders,
} from '#mocks';

import { ExpenseCategoryMonth } from './EnvelopeBudgetComponents';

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

const foodCategory: CategoryEntity = {
  id: 'food',
  name: 'Food',
  group: 'usual',
  is_income: false,
};

async function renderExpenseCategoryMonth() {
  const onShowActivity = vi.fn();
  const client = createTestQueryClient();
  const store = configureTestAppStore({ queryClient: client });
  sheetValues = {
    'sum-amount-food': -25000,
    'budget-food': 30000,
  };
  initServer({
    query: async () => ({ data: [], dependencies: [] }),
  });
  render(
    <TestProviders queryClient={client} store={store}>
      <MemoryRouter>
        <SchedulesProvider>
          <SheetNameProvider name="budget202401">
            <ExpenseCategoryMonth
              category={foodCategory}
              month="2024-01"
              editing={false}
              onEdit={vi.fn()}
              onBudgetAction={vi.fn()}
              onShowActivity={onShowActivity}
            />
          </SheetNameProvider>
        </SchedulesProvider>
      </MemoryRouter>
    </TestProviders>,
  );
  // Flush the notes query started on mount
  await act(() => Promise.resolve());
  return { onShowActivity };
}

function getSpentControl() {
  return screen.getByRole('button', {
    name: 'Show transactions for Food category',
  });
}

describe('ExpenseCategoryMonth spent cell', () => {
  it('names the spent control for its category and reaches it by keyboard', async () => {
    await renderExpenseCategoryMonth();
    const control = getSpentControl();

    for (let i = 0; i < 10 && document.activeElement !== control; i++) {
      await userEvent.tab();
    }

    expect(control).toHaveFocus();
  });

  it('opens the category activity with Enter', async () => {
    const { onShowActivity } = await renderExpenseCategoryMonth();
    getSpentControl().focus();

    await userEvent.keyboard('{Enter}');

    expect(onShowActivity).toHaveBeenCalledWith('food', '2024-01');
  });

  it('opens the category activity with Space', async () => {
    const { onShowActivity } = await renderExpenseCategoryMonth();
    getSpentControl().focus();

    await userEvent.keyboard(' ');

    expect(onShowActivity).toHaveBeenCalledWith('food', '2024-01');
  });

  it('keeps opening the category activity with a click', async () => {
    const { onShowActivity } = await renderExpenseCategoryMonth();

    await userEvent.click(getSpentControl());

    expect(onShowActivity).toHaveBeenCalledWith('food', '2024-01');
  });
});
