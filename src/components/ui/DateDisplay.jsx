import React from 'react';
import { cn } from '@/lib/utils';
import { formatDate, formatDateTime } from '../../utils/formatters';

/** Shared date text style — use everywhere dates are shown in the UI */
export const DATE_DISPLAY_CLASS = 'text-gray-900 dark:text-gray-100 tabular-nums';

/**
 * Renders a date using the company date format setting.
 */
export function DateDisplay({
  date,
  showTime = false,
  className,
  fallback = null,
  as: Component = 'span',
  ...props
}) {
  const formatted = showTime ? formatDateTime(date) : formatDate(date);

  if (!formatted) {
    return fallback != null ? (
      <Component className={cn(DATE_DISPLAY_CLASS, className)} {...props}>
        {fallback}
      </Component>
    ) : null;
  }

  return (
    <Component className={cn(DATE_DISPLAY_CLASS, className)} {...props}>
      {formatted}
    </Component>
  );
}

export default DateDisplay;
