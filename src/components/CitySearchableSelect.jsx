import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SearchableDropdown } from './SearchableDropdown';

function normalizeCityItem(city) {
  const name = city?.name || '';
  return {
    id: city?.id || city?._id || name,
    name,
    state: city?.state || '',
  };
}

function getCityLabel(city) {
  if (!city?.name) return '';
  return city.state ? `${city.name}, ${city.state}` : city.name;
}

/**
 * Searchable city picker — type to filter the list; only commits on selection.
 */
export function CitySearchableSelect({
  value,
  onChange,
  cities = [],
  placeholder = 'Search or select city...',
  withinModal = false,
  className = '',
  disabled = false,
  loading = false,
  emptyMessage = 'No cities found',
}) {
  const [inputText, setInputText] = useState(value ?? '');
  const valueRef = useRef(value);

  useEffect(() => {
    valueRef.current = value;
    setInputText(value ?? '');
  }, [value]);

  const items = useMemo(
    () => (cities || []).map(normalizeCityItem).filter((c) => c.name),
    [cities]
  );

  const selectedItem = useMemo(() => {
    if (!value) return null;
    const match = items.find(
      (c) => c.name.toLowerCase().trim() === value.toLowerCase().trim()
    );
    return match || { id: value, name: value, state: '' };
  }, [items, value]);

  const handleSearch = (term) => {
    setInputText(term);
    if (!term.trim()) {
      onChange('', null);
    }
  };

  const handleSelect = (item) => {
    const name = item?.name || '';
    setInputText(name);
    onChange(name, item);
  };

  const handleBlur = () => {
    window.setTimeout(() => {
      setInputText(valueRef.current ?? '');
    }, 150);
  };

  return (
    <SearchableDropdown
      className={className}
      items={items}
      value={inputText}
      selectedItem={selectedItem}
      showSelected={false}
      displayKey={(city) => getCityLabel(city)}
      valueKey="id"
      placeholder={loading ? 'Loading cities...' : placeholder}
      emptyMessage={emptyMessage}
      withinModal={withinModal}
      maxInitialItems={30}
      disabled={disabled || loading}
      loading={loading}
      onSearch={handleSearch}
      onSelect={handleSelect}
      onBlur={handleBlur}
    />
  );
}
