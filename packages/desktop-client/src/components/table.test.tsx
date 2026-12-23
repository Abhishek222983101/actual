import React from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createTestAppStore, TestProviders } from '#mocks';

import { CellButton } from './table';

describe('CellButton', () => {
  const label = 'Open details for the selected row';

  function renderButton() {
    const onSelect = vi.fn();
    render(
      <TestProviders store={createTestAppStore()}>
        <CellButton aria-label={label} onSelect={onSelect}>
          Details
        </CellButton>
      </TestProviders>,
    );
    return { onSelect };
  }

  it('is a named button reachable by keyboard', async () => {
    const user = userEvent.setup();
    renderButton();

    const button = screen.getByRole('button', { name: label });
    expect(button).toHaveAttribute('tabindex', '0');

    await user.tab();
    expect(button).toHaveFocus();
  });

  it.each([
    ['Enter', 'Enter'],
    ['Space', ' '],
  ])('does what a click does on %s and keeps focus', (_, key) => {
    const { onSelect } = renderButton();
    const button = screen.getByRole('button', { name: label });

    button.focus();
    fireEvent.keyDown(button, { key });

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(button).toHaveFocus();
  });

  it.each([
    ['Enter', 'Enter'],
    ['Space', ' '],
  ])('handles %s without also activating a parent key handler', (_, key) => {
    const onSelect = vi.fn();
    const onParentKeyDown = vi.fn();
    render(
      <TestProviders store={createTestAppStore()}>
        <div onKeyDown={onParentKeyDown}>
          <CellButton aria-label={label} onSelect={onSelect}>
            Details
          </CellButton>
        </div>
      </TestProviders>,
    );
    const button = screen.getByRole('button', { name: label });

    fireEvent.keyDown(button, { key });

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onParentKeyDown).not.toHaveBeenCalled();
  });
});
