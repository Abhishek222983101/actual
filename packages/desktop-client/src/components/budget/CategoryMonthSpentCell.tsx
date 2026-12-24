import React from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

type CategoryMonthSpentCellProps = {
  categoryName: string;
  showScheduleIndicator: boolean;
  onShowActivity: () => void;
  children: ReactNode;
};

export function CategoryMonthSpentCell({
  categoryName,
  showScheduleIndicator,
  onShowActivity,
  children,
}: CategoryMonthSpentCellProps) {
  const { t } = useTranslation();

  return (
    <View
      data-testid="category-month-spent"
      role="button"
      tabIndex={0}
      aria-label={t('Show transactions for {{categoryName}} category', {
        categoryName,
      })}
      onClick={onShowActivity}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        // Controls inside the cell, such as the schedule indicator, handle
        // their own keys.
        if (e.target !== e.currentTarget) {
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onShowActivity();
        }
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: showScheduleIndicator ? 'space-between' : 'flex-end',
        gap: 2,
        '&:focus-visible': {
          outline: `2px solid ${theme.formInputBorderSelected}`,
          outlineOffset: -2,
        },
      }}
    >
      {children}
    </View>
  );
}
