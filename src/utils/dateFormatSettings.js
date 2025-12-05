/**
 * Company-wide date display format (from settings.dateFormat).
 * Default: MM/DD/YYYY (month/day/year with /).
 */

export const DATE_FORMAT_MDY = 'MM/DD/YYYY';
export const DATE_FORMAT_DMY = 'DD/MM/YYYY';
export const DATE_FORMAT_MONTH_DAY = 'MONTH_DAY_YEAR';
export const DATE_FORMAT_DAY_MONTH = 'DAY_MONTH_YEAR';
export const DATE_FORMAT_DEFAULT = DATE_FORMAT_MDY;

export const VALID_DATE_FORMATS = [
  DATE_FORMAT_MDY,
  DATE_FORMAT_DMY,
  DATE_FORMAT_MONTH_DAY,
  DATE_FORMAT_DAY_MONTH,
];

export const DATE_FORMAT_NUMERIC_OPTIONS = [
  {
    value: DATE_FORMAT_MDY,
    label: 'Month / Day / Year',
    example: '07/11/2026',
    hint: 'Numbers with /',
  },
  {
    value: DATE_FORMAT_DMY,
    label: 'Day / Month / Year',
    example: '11/07/2026',
    hint: 'Numbers with /',
  },
];

export const DATE_FORMAT_TEXT_OPTIONS = [
  {
    value: DATE_FORMAT_MONTH_DAY,
    label: 'Month, Day, Year',
    example: 'July, 11, 2026',
    hint: 'Month name first',
  },
  {
    value: DATE_FORMAT_DAY_MONTH,
    label: 'Day, Month, Year',
    example: '11, July, 2026',
    hint: 'Day first',
  },
];

export const DATE_FORMAT_OPTIONS = [
  ...DATE_FORMAT_NUMERIC_OPTIONS,
  ...DATE_FORMAT_TEXT_OPTIONS,
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

let activeDateFormat = DATE_FORMAT_DEFAULT;

export function normalizeDateFormat(format) {
  if (typeof format === 'string' && VALID_DATE_FORMATS.includes(format)) {
    return format;
  }
  return DATE_FORMAT_DEFAULT;
}

export function setDateFormat(format) {
  activeDateFormat = normalizeDateFormat(format);
}

export function getDateFormat() {
  return activeDateFormat;
}

export function getDateFnsFormat(format = activeDateFormat) {
  switch (normalizeDateFormat(format)) {
    case DATE_FORMAT_DMY:
      return 'dd/MM/yyyy';
    case DATE_FORMAT_MONTH_DAY:
      return 'MMMM, d, yyyy';
    case DATE_FORMAT_DAY_MONTH:
      return 'd, MMMM, yyyy';
    case DATE_FORMAT_MDY:
    default:
      return 'MM/dd/yyyy';
  }
}

export function getCompactDateFnsFormat(format = activeDateFormat) {
  switch (normalizeDateFormat(format)) {
    case DATE_FORMAT_DMY:
      return 'dd/MM/yy';
    case DATE_FORMAT_MONTH_DAY:
      return 'MMM, d, yy';
    case DATE_FORMAT_DAY_MONTH:
      return 'd, MMM, yy';
    case DATE_FORMAT_MDY:
    default:
      return 'MM/dd/yy';
  }
}

export function formatDateParts(year, month, day, format = activeDateFormat) {
  const monthStr = String(month).padStart(2, '0');
  const dayStr = String(day).padStart(2, '0');
  const monthName = MONTH_NAMES[month - 1] || String(month);

  switch (normalizeDateFormat(format)) {
    case DATE_FORMAT_DMY:
      return `${dayStr}/${monthStr}/${year}`;
    case DATE_FORMAT_MONTH_DAY:
      return `${monthName}, ${day}, ${year}`;
    case DATE_FORMAT_DAY_MONTH:
      return `${day}, ${monthName}, ${year}`;
    case DATE_FORMAT_MDY:
    default:
      return `${monthStr}/${dayStr}/${year}`;
  }
}
