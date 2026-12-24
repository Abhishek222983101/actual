import React from 'react';

import { initServer } from '@actual-app/core/platform/client/connection';
import type { ScheduleStatuses } from '@actual-app/core/shared/schedules';
import type {
  AccountEntity,
  PayeeEntity,
  ScheduleEntity,
} from '@actual-app/core/types/models';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { accountQueries } from '#accounts';
import {
  configureTestAppStore,
  createTestQueryClient,
  TestProviders,
} from '#mocks';
import { payeeQueries } from '#payees';

import { SchedulesTable } from './SchedulesTable';

vi.mock(
  '@actual-app/core/platform/client/connection',
  () => import('#mocks/connection'),
);

const account: AccountEntity = {
  id: 'account-1',
  name: 'Checking',
  offbudget: 0,
  closed: 0,
  sort_order: 0,
  last_reconciled: null,
  tombstone: 0,
  account_group_id: null,
  account_id: null,
  bank: null,
  bankName: null,
  bankId: null,
  mask: null,
  official_name: null,
  balance_current: null,
  balance_available: null,
  balance_limit: null,
  account_sync_source: null,
  last_sync: null,
  bank_sync_status: null,
};

const payee: PayeeEntity = {
  id: 'payee-1',
  name: 'Internet provider',
};

type NamedSchedule = ScheduleEntity & { name: string };

function makeSchedule(
  id: string,
  name: string,
  nextDate: string,
): NamedSchedule {
  return {
    id,
    name,
    rule: `rule-${id}`,
    next_date: nextDate,
    completed: false,
    posts_transaction: false,
    tombstone: false,
    _payee: payee.id,
    _account: account.id,
    _amount: -5000,
    _amountOp: 'is',
    _date: nextDate,
    _conditions: [],
    _actions: [],
  };
}

const schedules: NamedSchedule[] = [
  makeSchedule('schedule-1', 'Internet bill', '2024-02-01'),
  makeSchedule('schedule-2', 'Rent', '2024-02-02'),
];

function getSchedule(name: string) {
  const schedule = schedules.find(schedule => schedule.name === name);
  if (!schedule) {
    throw new Error(`Unknown schedule: ${name}`);
  }
  return schedule;
}

const statuses: ScheduleStatuses = new Map([
  [schedules[0].id, 'scheduled'],
  [schedules[1].id, 'scheduled'],
]);

describe('SchedulesTable row selection', () => {
  beforeEach(() => {
    initServer({
      'accounts-get': async () => [account],
      'payees-get': async () => [payee],
    });
  });

  async function renderTable() {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(accountQueries.list().queryKey, [account]);
    queryClient.setQueryData(payeeQueries.list().queryKey, [payee]);
    const store = configureTestAppStore({ queryClient });
    const onSelect = vi.fn();
    const onAction = vi.fn();

    render(
      <TestProviders store={store} queryClient={queryClient}>
        <SchedulesTable
          isLoading={false}
          schedules={schedules}
          statuses={statuses}
          filter=""
          allowCompleted={false}
          onSelect={onSelect}
          onAction={onAction}
          style={{}}
        />
      </TestProviders>,
    );

    await act(() => Promise.resolve());

    return { onSelect, onAction };
  }

  function getControl(name: string) {
    return screen.getByRole('button', { name: `Edit schedule for ${name}` });
  }

  it.each(schedules.map(({ name }) => name))(
    'names the %s row control for its row and reaches it by keyboard',
    async name => {
      const user = userEvent.setup();
      await renderTable();

      const control = getControl(name);
      expect(control).toHaveAttribute('tabindex', '0');

      screen.getByTestId('table').focus();
      await user.tab();
      expect(getControl(schedules[0].name)).toHaveFocus();

      if (name !== schedules[0].name) {
        await user.tab(); // first row's menu button
        await user.tab(); // second row's name control
        expect(control).toHaveFocus();
      }
    },
  );

  it.each([
    ['Internet bill', '{Enter}'],
    ['Internet bill', ' '],
    ['Rent', '{Enter}'],
    ['Rent', ' '],
  ])(
    'opens the %s schedule with %s and keeps focus on the control',
    async (name, key) => {
      const user = userEvent.setup();
      const { onSelect } = await renderTable();
      const control = getControl(name);
      const schedule = getSchedule(name);

      control.focus();
      await user.keyboard(key);

      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(onSelect).toHaveBeenCalledWith(schedule.id);
      expect(control).toHaveFocus();
    },
  );

  it('still opens the schedule with a click', async () => {
    const user = userEvent.setup();
    const { onSelect } = await renderTable();

    await user.click(getControl(schedules[0].name));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(schedules[0].id);
  });
});
