import React, { memo, useState, useEffect } from 'react';
import { Type, Calendar, Check } from 'lucide-react';
import { toast } from 'sonner';
import {
  useGetCompanySettingsQuery,
  useUpdateCompanySettingsMutation,
} from '../../store/services/settingsApi';
import { handleApiError } from '../../utils/errorHandler';
import {
  DATE_FORMAT_NUMERIC_OPTIONS,
  DATE_FORMAT_TEXT_OPTIONS,
  DATE_FORMAT_DEFAULT,
  normalizeDateFormat,
  setDateFormat,
} from '../../utils/dateFormatSettings';

const MODES = [
  {
    value: 'capitalize',
    label: 'Capitalize Each Word',
    example: 'Shah Auto Store',
  },
  {
    value: 'uppercase',
    label: 'UPPERCASE',
    example: 'SHAH AUTO STORE',
  },
  {
    value: 'lowercase',
    label: 'lowercase',
    example: 'shah auto store',
  },
  {
    value: 'sentence',
    label: 'Sentence case',
    example: 'Shah auto store',
  },
];

const PREVIEW_TEXTS = [
  'zaryab impex trading company',
  'city: karachi, country: pakistan',
  'premium quality led light (grp4040)',
  'customer: shah trading corporation',
  'note: urgent delivery required',
];

function SelectionCard({ active, onClick, label, example, name, hint }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        relative flex flex-col items-start gap-1.5 p-4 rounded-xl border-2 text-left transition-all duration-150
        ${active
          ? 'border-blue-500 bg-blue-50 shadow-sm ring-1 ring-blue-500/20'
          : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'}
      `}
    >
      <span className={`
        flex-shrink-0 flex items-center justify-center w-5 h-5 rounded-full border-2 transition-colors
        ${active ? 'border-blue-600 bg-blue-600' : 'border-gray-300 bg-white'}
      `}>
        {active && <Check className="w-3 h-3 text-white" />}
      </span>

      <span className={`text-sm font-semibold ${active ? 'text-blue-700' : 'text-gray-800'}`}>
        {label}
      </span>
      {hint ? (
        <span className="text-xs text-gray-500">{hint}</span>
      ) : null}
      <span className={`text-base ${active ? 'text-gray-900' : 'text-gray-500'}`}>
        {example}
      </span>
      <span className="sr-only">{name}</span>
    </button>
  );
}

export const TextFormatSettingsTab = memo(function TextFormatSettingsTab() {
  const { data: settingsResponse, refetch: refetchSettings } = useGetCompanySettingsQuery();
  const settings = settingsResponse?.data || settingsResponse;
  const [updateCompanySettings] = useUpdateCompanySettingsMutation();

  const [mode, setMode] = useState('capitalize');
  const [dateFormat, setDateFormatState] = useState(DATE_FORMAT_DEFAULT);
  const [isSaving, setIsSaving] = useState(false);

  const savedMode = settings?.textFormatSettings?.mode || 'capitalize';
  const savedDateFormat = normalizeDateFormat(settings?.dateFormat || DATE_FORMAT_DEFAULT);
  const hasUnsaved = savedMode !== mode || savedDateFormat !== dateFormat;

  useEffect(() => {
    if (settings?.textFormatSettings?.mode) {
      setMode(settings.textFormatSettings.mode);
    }
  }, [settings?.textFormatSettings?.mode]);

  useEffect(() => {
    setDateFormatState(normalizeDateFormat(settings?.dateFormat || DATE_FORMAT_DEFAULT));
  }, [settings?.dateFormat]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateCompanySettings({
        textFormatSettings: { mode },
        dateFormat,
      }).unwrap();
      setDateFormat(dateFormat);
      toast.success('Formatting settings saved. Text and dates across the system will use your selected styles.');
      refetchSettings();
    } catch (error) {
      handleApiError(error, 'Save Formatting Settings');
    } finally {
      setIsSaving(false);
    }
  };

  const previewFormat = (text) => {
    const trimmed = text.trim().replace(/\s+/g, ' ');
    if (!trimmed) return trimmed;
    switch (mode) {
      case 'uppercase':
        return trimmed.toUpperCase();
      case 'lowercase':
        return trimmed.toLowerCase();
      case 'sentence': {
        const lowered = trimmed.toLowerCase();
        const m = lowered.match(/^(\s*)(\S)/);
        return m ? m[1] + m[2].toUpperCase() + lowered.slice(m[0].length) : lowered;
      }
      case 'capitalize':
      default:
        return trimmed
          .split(' ')
          .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w))
          .join(' ');
    }
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="card-header">
          <div className="flex items-center space-x-2">
            <Type className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-semibold">Text Formatting</h2>
          </div>
          <p className="text-sm text-gray-600 mt-1">
            Choose how text is displayed throughout the system — products, customers,
            suppliers, invoices, reports, receipts, payments, and all other text fields.
          </p>
        </div>
        <div className="card-content">
          <div className="page-container">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MODES.map((m) => (
                <SelectionCard
                  key={m.value}
                  active={mode === m.value}
                  onClick={() => setMode(m.value)}
                  label={m.label}
                  example={m.example}
                  name={m.label}
                />
              ))}
            </div>

            <div className="mt-5 p-4 bg-gray-50 border border-gray-200 rounded-xl">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Text Preview</h3>
              <div className="space-y-1.5">
                {PREVIEW_TEXTS.map((text, i) => (
                  <div key={i} className="flex items-baseline gap-2 text-sm">
                    <span className="text-gray-400 text-xs w-4 text-right flex-shrink-0">{i + 1}.</span>
                    <span className="text-gray-700">{previewFormat(text)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="flex items-center space-x-2">
            <Calendar className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-semibold">Date Format</h2>
          </div>
          <p className="text-sm text-gray-600 mt-1">
            Choose how dates are shown in tables, reports, invoices, date pickers, and printouts.
          </p>
        </div>
        <div className="card-content space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-1">Numbers with /</h3>
            <p className="text-xs text-gray-500 mb-3">Month/day/year or day/month/year using numbers and slashes.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DATE_FORMAT_NUMERIC_OPTIONS.map((option) => (
                <SelectionCard
                  key={option.value}
                  active={dateFormat === option.value}
                  onClick={() => setDateFormatState(option.value)}
                  label={option.label}
                  example={option.example}
                  hint={option.hint}
                  name={option.label}
                />
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-1">Month name with commas</h3>
            <p className="text-xs text-gray-500 mb-3">Full month name with commas, e.g. July, 11, 2026 or 11, July, 2026.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DATE_FORMAT_TEXT_OPTIONS.map((option) => (
                <SelectionCard
                  key={option.value}
                  active={dateFormat === option.value}
                  onClick={() => setDateFormatState(option.value)}
                  label={option.label}
                  example={option.example}
                  hint={option.hint}
                  name={option.label}
                />
              ))}
            </div>
          </div>

          <p className="text-xs text-gray-500">
            Default is Month / Day / Year (07/11/2026). Internal storage and filters still use YYYY-MM-DD.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={isSaving || !hasUnsaved}
          className={`
            inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all
            ${isSaving || !hasUnsaved
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'}
          `}
        >
          {isSaving ? (
            <>
              <span className="animate-spin h-4 w-4 border-2 border-white/30 border-t-white rounded-full" />
              Saving…
            </>
          ) : (
            'Save Formatting'
          )}
        </button>
        {hasUnsaved && (
          <span className="text-xs text-amber-600 font-medium">You have unsaved changes</span>
        )}
      </div>
    </div>
  );
});

export default TextFormatSettingsTab;
