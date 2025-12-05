import { useState, useEffect, useMemo } from 'react';
import { useLazyGetSuppliersQuery } from '@/store/services/suppliersApi';

const DEBOUNCE_MS = 280;
const DEFAULT_LIMIT = 120;

function mergeSelected(list, selected) {
  const id = selected?.id || selected?._id;
  if (!id) return list;
  const has = list.some((s) => (s.id || s._id) === id);
  if (has) return list;
  return [selected, ...list];
}

function isActiveSupplier(supplier) {
  if (!supplier) return false;
  const status = String(
    supplier.status ?? (supplier.is_active === false || supplier.isActive === false ? 'inactive' : 'active')
  ).toLowerCase();
  if (status !== 'active') return false;
  if (supplier.isActive === false || supplier.is_active === false) return false;
  return true;
}

/**
 * Debounced server-side supplier list for dropdowns.
 */
export function useDebouncedSupplierSearch(searchTerm, options = {}) {
  const { selectedSupplier = null, enabled = true, limit = DEFAULT_LIMIT, activeOnly = true } = options;
  const [debounced, setDebounced] = useState('');
  const [trigger, result] = useLazyGetSuppliersQuery();

  useEffect(() => {
    const t = setTimeout(() => setDebounced(String(searchTerm ?? '').trim()), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [searchTerm]);

  useEffect(() => {
    if (!enabled) return;
    const params = { limit };
    if (debounced.length > 0) params.search = debounced;
    if (activeOnly) {
      params.isActive = 'true';
      params.status = 'active';
    }
    trigger(params, true);
  }, [debounced, enabled, limit, activeOnly, trigger]);

  const suppliers = useMemo(() => {
    const data = result.data;
    let list =
      data?.data?.suppliers ?? data?.suppliers ?? (Array.isArray(data) ? data : []);
    if (activeOnly) {
      list = list.filter(isActiveSupplier);
    }
    return mergeSelected(list, selectedSupplier);
  }, [result.data, selectedSupplier, activeOnly]);

  return {
    suppliers,
    isLoading: result.isLoading,
    isFetching: result.isFetching,
    refetch: result.refetch,
  };
}
