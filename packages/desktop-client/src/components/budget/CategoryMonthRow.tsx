import React, { useRef, useState } from 'react';
import type {
  ComponentProps,
  CSSProperties,
  MouseEvent,
  ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { SvgCheveronDown } from '@actual-app/components/icons/v1';
import { Popover } from '@actual-app/components/popover';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';

import { NotesButton } from '#components/NotesButton';

type CategoryMonthRowProps = {
  month: string;
  children: ReactNode;
};

export function CategoryMonthRow({ month, children }: CategoryMonthRowProps) {
  return (
    <View
      style={{
        flex: 1,
        flexDirection: 'row',
        backgroundColor: monthUtils.isCurrentMonth(month)
          ? theme.budgetCurrentMonth
          : theme.budgetOtherMonth,
        '& .hover-visible': {
          opacity: 0,
          transition: 'opacity .25s',
        },
        '&:hover .hover-visible, & .force-visible .hover-visible': {
          opacity: 1,
        },
        '& .hover-expand': {
          maxWidth: 0,
          overflow: 'hidden',
          transition: 'max-width 0s .25s',
        },
        '&:hover .hover-expand, & .hover-expand.force-visible': {
          maxWidth: '300px',
          overflow: 'visible',
          transition: 'max-width 0s linear 0s',
        },
      }}
    >
      {children}
    </View>
  );
}

export type CategoryMonthBudgetMenuActions = {
  onCopyLastMonthAverage: () => void;
  onSetMonthsAverage: (numberOfMonths: number) => void;
  onApplyBudgetTemplate: () => void;
  onCopyUntilYearEnd: () => void;
};

type CategoryMonthBudgetMenuProps = {
  month: string;
  categoryId: string;
  editing: boolean;
  placement: ComponentProps<typeof Popover>['placement'];
  popoverStyle?: CSSProperties;
  menuFlexShrink?: number;
  onBudgetAction: (
    month: string,
    action: string,
    arg: unknown,
    undoMessage?: string,
  ) => void;
  showUndoNotification: (notification: { message: string }) => void;
  renderMenu: (actions: CategoryMonthBudgetMenuActions) => ReactNode;
  children: ReactNode;
};

export function CategoryMonthBudgetMenu({
  month,
  categoryId,
  editing,
  placement,
  popoverStyle,
  menuFlexShrink = 1,
  onBudgetAction,
  showUndoNotification,
  renderMenu,
  children,
}: CategoryMonthBudgetMenuProps) {
  const { t } = useTranslation();
  const triggerRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({
    crossOffset: 0,
    offset: 0,
  });
  const resetMenuPosition = (crossOffset = 0, offset = 0) =>
    setMenuPosition({ crossOffset, offset });

  const handleContextMenu = (e: MouseEvent) => {
    // The menu is portalled but React events still bubble through it, so
    // leave right-clicks inside the open menu to the native context menu
    if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) {
      return;
    }
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    setMenuPosition({
      crossOffset: e.clientX - rect.left,
      offset: e.clientY - rect.bottom,
    });
    setMenuOpen(true);
  };

  const runMenuAction = (action: () => void) => {
    action();
    setMenuOpen(false);
  };

  const actions: CategoryMonthBudgetMenuActions = {
    onCopyLastMonthAverage: () => {
      runMenuAction(() =>
        onBudgetAction(month, 'copy-single-last', { category: categoryId }),
      );
      showUndoNotification({
        message: t(`Budget set to last month's budget.`),
      });
    },
    onSetMonthsAverage: numberOfMonths => {
      if (
        numberOfMonths !== 3 &&
        numberOfMonths !== 6 &&
        numberOfMonths !== 12
      ) {
        return;
      }

      runMenuAction(() =>
        onBudgetAction(month, `set-single-${numberOfMonths}-avg`, {
          category: categoryId,
        }),
      );
      showUndoNotification({
        message: t('Budget set to {{numberOfMonths}}-month average.', {
          numberOfMonths,
        }),
      });
    },
    onApplyBudgetTemplate: () => {
      runMenuAction(() =>
        onBudgetAction(month, 'apply-single-category-template', {
          category: categoryId,
        }),
      );
      showUndoNotification({ message: t(`Budget template applied.`) });
    },
    onCopyUntilYearEnd: () => {
      runMenuAction(() =>
        onBudgetAction(month, 'copy-until-year-end', {
          category: categoryId,
        }),
      );
      showUndoNotification({ message: t(`Budget copied until year end.`) });
    },
  };

  return (
    <View
      ref={triggerRef}
      style={{
        flex: 1,
        flexDirection: 'row',
      }}
      onContextMenu={e => {
        if (editing) return;
        handleContextMenu(e);
      }}
    >
      {!editing && (
        <>
          <View
            style={{
              paddingLeft: 3,
              alignItems: 'center',
              justifyContent: 'center',
              borderTopWidth: 1,
              borderBottomWidth: 1,
              borderColor: theme.tableBorder,
            }}
          >
            <NotesButton
              id={`${categoryId}-${month}`}
              defaultColor={theme.pageTextLight}
            />
          </View>
          <View
            className={`hover-expand ${menuOpen ? 'force-visible' : ''}`}
            style={{
              flexDirection: 'row',
              flexShrink: menuFlexShrink,
              paddingLeft: 3,
              alignItems: 'center',
              justifyContent: 'center',
              borderTopWidth: 1,
              borderBottomWidth: 1,
              borderColor: theme.tableBorder,
            }}
          >
            <Button
              variant="bare"
              onPress={() => {
                resetMenuPosition(2, -4);
                setMenuOpen(true);
              }}
              style={{
                padding: 3,
              }}
            >
              <SvgCheveronDown
                width={14}
                height={14}
                className="hover-visible"
              />
            </Button>
            <Popover
              triggerRef={triggerRef}
              placement={placement}
              isOpen={menuOpen}
              onOpenChange={() => setMenuOpen(false)}
              style={popoverStyle}
              isNonModal
              {...menuPosition}
            >
              {renderMenu(actions)}
            </Popover>
          </View>
        </>
      )}
      {children}
    </View>
  );
}
