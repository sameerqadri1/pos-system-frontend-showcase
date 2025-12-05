import { useEffect } from 'react';
import { useGetCompanySettingsQuery } from '../store/services/settingsApi';
import {
  setDateFormat,
  normalizeDateFormat,
  getDateFnsFormat,
  getCompactDateFnsFormat,
  DATE_FORMAT_DEFAULT,
} from '../utils/dateFormatSettings';

/**
 * Syncs company date format from settings into the in-memory cache.
 * Mount once at app root so formatDate() and date pickers stay in sync.
 */
export function useDateFormat() {
  const { data: settingsResponse, isLoading } = useGetCompanySettingsQuery();
  const settings = settingsResponse?.data || settingsResponse;
  const dateFormat = normalizeDateFormat(settings?.dateFormat || DATE_FORMAT_DEFAULT);

  useEffect(() => {
    setDateFormat(dateFormat);
  }, [dateFormat]);

  return {
    dateFormat,
    dateFnsFormat: getDateFnsFormat(dateFormat),
    dateFnsFormatCompact: getCompactDateFnsFormat(dateFormat),
    isLoading,
  };
}

export default useDateFormat;
