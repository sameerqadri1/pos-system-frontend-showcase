import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SearchableDropdown } from './SearchableDropdown';
import { COUNTRIES } from '../constants/countries';

const COUNTRY_ITEMS = COUNTRIES.map((name) => ({ id: name, name }));

/**
 * Searchable country picker — type to filter the list; only commits on selection.
 */
export function CountrySearchableSelect({
  value,
  onChange,
  placeholder = 'Search or select country...',
  withinModal = false,
  className = '',
  disabled = false,
}) {
  const [inputText, setInputText] = useState(value ?? '');
  const valueRef = useRef(value);

  useEffect(() => {
    valueRef.current = value;
    setInputText(value ?? '');
  }, [value]);

  const selectedItem = useMemo(() => {
    if (!value) return null;
    return { id: value, name: value };
  }, [value]);

  const handleSearch = (term) => {
    setInputText(term);
    if (!term.trim()) {
      onChange('');
    }
  };

  const handleSelect = (item) => {
    const name = item?.name || '';
    setInputText(name);
    onChange(name);
  };

  const handleBlur = () => {
    window.setTimeout(() => {
      setInputText(valueRef.current ?? '');
    }, 150);
  };

  return (
    <SearchableDropdown
      className={className}
      items={COUNTRY_ITEMS}
      value={inputText}
      selectedItem={selectedItem}
      showSelected={false}
      displayKey="name"
      valueKey="id"
      placeholder={placeholder}
      emptyMessage="No countries found"
      withinModal={withinModal}
      maxInitialItems={30}
      disabled={disabled}
      onSearch={handleSearch}
      onSelect={handleSelect}
      onBlur={handleBlur}
    />
  );
}
