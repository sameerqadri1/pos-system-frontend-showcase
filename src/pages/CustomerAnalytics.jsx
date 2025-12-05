import React, { useMemo, useState, useEffect } from 'react';
import {
  Users,
  TrendingUp,
  AlertTriangle,
  Filter,
  Crown,
  Star,
  Heart,
  User,
  XCircle,
  Sparkles,
  Eye,
  Phone,
  Mail,
  ShoppingBag,
  RefreshCw,
} from 'lucide-react';
import {
  useGetSummaryQuery,
  useGetAnalyticsQuery,
  useLazyGetCustomerAnalyticsQuery,
} from '../store/services/customerAnalyticsApi';
import { formatCurrency } from '../utils/formatters';
import { LoadingPage, LoadingSpinner } from '../components/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { showErrorToast } from '../utils/errorHandler';
import { PageLayout } from '@/components/layout/PageLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import BaseModal from '../components/BaseModal';
import DateDisplay from '@/components/ui/DateDisplay';
import { getCustomerDisplayName } from '../utils/partyDisplay';
import { cn } from '@/lib/utils';
import PaginationControls from '../components/PaginationControls';

const SEGMENT_ORDER = ['VIP', 'champion', 'loyal', 'regular', 'new', 'at_risk', 'churned'];
const PAGE_SIZE_OPTIONS = [10, 50, 100, 500, 1000, 5000];

const segmentColors = {
  VIP: 'bg-purple-100 text-purple-800 border-purple-300',
  champion: 'bg-green-100 text-green-800 border-green-300',
  loyal: 'bg-blue-100 text-blue-800 border-blue-300',
  regular: 'bg-gray-100 text-gray-800 border-gray-300',
  new: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  at_risk: 'bg-orange-100 text-orange-800 border-orange-300',
  churned: 'bg-red-100 text-red-800 border-red-300',
};

const segmentIcons = {
  VIP: Crown,
  champion: Star,
  loyal: Heart,
  regular: User,
  new: Sparkles,
  at_risk: AlertTriangle,
  churned: XCircle,
};

const riskColors = {
  very_low: 'bg-green-100 text-green-800',
  low: 'bg-blue-100 text-blue-800',
  medium: 'bg-yellow-100 text-yellow-800',
  high: 'bg-orange-100 text-orange-800',
  very_high: 'bg-red-100 text-red-800',
};

function unwrapApiData(payload) {
  if (!payload) return {};
  if (payload.data && typeof payload.data === 'object') return payload.data;
  return payload;
}

function customerLabel(customer) {
  return getCustomerDisplayName(customer, customer?.name || '—');
}

function formatRiskLabel(level) {
  return String(level || '')
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ') || '—';
}

const CustomerAnalytics = () => {
  const [filters, setFilters] = useState({
    segment: '',
    churnRisk: '',
    minOrders: 0,
  });
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [listTab, setListTab] = useState('top'); // 'top' | 'details'
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const {
    data: summaryData,
    isLoading: summaryLoading,
    isFetching: summaryFetching,
    refetch: refetchSummary,
    error: summaryError,
  } = useGetSummaryQuery(undefined, {
    pollingInterval: 300000,
  });

  const analyticsParams = useMemo(() => {
    const params = {};
    if (filters.segment) params.segment = filters.segment;
    if (filters.churnRisk) params.churnRisk = filters.churnRisk;
    if (filters.minOrders > 0) params.minOrders = filters.minOrders;
    return params;
  }, [filters]);

  const {
    data: analyticsData,
    isLoading: analyticsLoading,
    isFetching: analyticsFetching,
    refetch: refetchAnalytics,
    error: analyticsError,
  } = useGetAnalyticsQuery(analyticsParams, {
    pollingInterval: 300000,
  });

  const [fetchCustomerDetail, { data: detailData, isFetching: detailLoading, error: detailError }] =
    useLazyGetCustomerAnalyticsQuery();

  useEffect(() => {
    if (summaryError) showErrorToast(summaryError);
  }, [summaryError]);

  useEffect(() => {
    if (analyticsError) showErrorToast(analyticsError);
  }, [analyticsError]);

  useEffect(() => {
    if (detailError) showErrorToast(detailError);
  }, [detailError]);

  const summary = unwrapApiData(summaryData);
  const analytics = unwrapApiData(analyticsData);

  // Prefer dedicated summary; fall back to analytics payload / embedded summaryPayload
  const summaryStats = summary.summary || analytics.summaryPayload?.summary || analytics.summary || {};
  const totalCustomers =
    summary.totalCustomers ??
    analytics.summaryPayload?.totalCustomers ??
    analytics.totalCustomers ??
    0;
  const segmentCounts =
    summary.segmentCounts ||
    analytics.summaryPayload?.segmentCounts ||
    Object.fromEntries(
      SEGMENT_ORDER.map((key) => [key, analytics.segments?.[key]?.length || 0])
    );
  const topCustomers =
    summary.topCustomers ||
    analytics.summaryPayload?.topCustomers ||
    (analytics.customers || []).slice(0, 10).map((c) => ({
      customer: c.customer,
      clv: c.clv?.predictedCLV,
      clvConfidence: c.clv?.confidence,
      segment: c.segment?.segment,
      segmentName: c.segment?.segmentName,
      churnRisk: c.churnRisk?.riskLevel,
      riskScore: c.churnRisk?.riskScore,
      rfmScore: c.rfm?.rfmScore,
      rfmLabel: c.rfm?.rfmLabel,
      lastPurchaseDate: c.rfm?.lastPurchaseDate,
      totalOrders: c.rfm?.totalOrders,
      totalRevenue: c.rfm?.totalRevenue,
    }));

  const detail = unwrapApiData(detailData) || selectedRow || null;

  const customers = useMemo(() => analytics.customers || [], [analytics.customers]);

  const activeList = listTab === 'top' ? topCustomers : customers;
  const totalListItems = activeList.length;
  const totalPages = Math.max(1, Math.ceil(totalListItems / pageSize) || 1);
  const currentPage = Math.min(page, totalPages);

  const pagedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return activeList.slice(start, start + pageSize);
  }, [activeList, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [filters.segment, filters.churnRisk, filters.minOrders, listTab, pageSize]);

  const openCustomerDetail = async (row) => {
    setSelectedRow(row);
    setDetailOpen(true);
    const id = row?.customer?.id || row?.customer?._id;
    if (id) {
      try {
        await fetchCustomerDetail(id).unwrap();
      } catch {
        // toast handled in effect; keep list row as fallback
      }
    }
  };

  const closeDetail = () => {
    setDetailOpen(false);
    setSelectedRow(null);
  };

  const handleRefresh = () => {
    refetchSummary();
    refetchAnalytics();
  };

  const handlePageSizeChange = (value) => {
    setPageSize(Number(value) || 10);
    setPage(1);
  };

  if (summaryLoading || analyticsLoading) {
    return <LoadingPage useSpinningText={false} />;
  }

  return (
    <PageLayout>
      <PageHeader
        title="Customer Analytics"
        subtitle="RFM segmentation, predicted CLV, and churn risk"
        icon={Users}
        actions={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            disabled={summaryFetching || analyticsFetching}
            className="gap-2"
          >
            <RefreshCw className={cn('h-4 w-4', (summaryFetching || analyticsFetching) && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 border-l-4 border-l-purple-500">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-600 truncate">Total Customers</p>
              <p className="text-lg sm:text-2xl font-bold text-gray-900 tabular-nums">{totalCustomers}</p>
            </div>
            <Users className="h-6 w-6 sm:h-8 sm:w-8 text-purple-400 shrink-0" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 border-l-4 border-l-green-500">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-600 truncate">Total Predicted CLV</p>
              <p className="text-lg sm:text-2xl font-bold text-gray-900 tabular-nums truncate">
                {formatCurrency(summaryStats.totalCLV || 0)}
              </p>
            </div>
            <TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-green-400 shrink-0" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 border-l-4 border-l-orange-500">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-600 truncate">At-Risk Customers</p>
              <p className="text-lg sm:text-2xl font-bold text-gray-900 tabular-nums">
                {summaryStats.highRiskCount || 0}
              </p>
            </div>
            <AlertTriangle className="h-6 w-6 sm:h-8 sm:w-8 text-orange-400 shrink-0" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 border-l-4 border-l-red-500">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-600 truncate">Churned Customers</p>
              <p className="text-lg sm:text-2xl font-bold text-gray-900 tabular-nums">
                {summaryStats.churnedCount || 0}
              </p>
            </div>
            <XCircle className="h-6 w-6 sm:h-8 sm:w-8 text-red-400 shrink-0" />
          </div>
        </div>
      </div>

      {/* Segment Distribution — always show all segments */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">Customer Segments</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
          {SEGMENT_ORDER.map((segment) => {
            const Icon = segmentIcons[segment] || User;
            const count = segmentCounts?.[segment] ?? 0;
            return (
              <button
                key={segment}
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    segment: prev.segment === segment ? '' : segment,
                  }))
                }
                className={cn(
                  'p-4 rounded-lg border-2 text-left transition-shadow hover:shadow-sm',
                  segmentColors[segment] || segmentColors.regular,
                  filters.segment === segment && 'ring-2 ring-offset-1 ring-gray-400'
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <Icon className="h-5 w-5" />
                  <span className="text-2xl font-bold tabular-nums">{count}</span>
                </div>
                <p className="text-xs font-medium capitalize">{segment.replace('_', ' ')}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters — mainly for Customer Details */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4">
        <div className="flex flex-nowrap items-center gap-2 sm:gap-3 overflow-x-auto">
          <div className="flex items-center gap-2 shrink-0">
            <Filter className="h-5 w-5 text-gray-400" />
            <span className="text-sm font-medium text-gray-700 whitespace-nowrap">Filters</span>
          </div>
          <select
            value={filters.segment}
            onChange={(e) => setFilters({ ...filters, segment: e.target.value })}
            className="input h-9 min-w-[140px] w-[140px] sm:w-[160px] shrink-0"
          >
            <option value="">All Segments</option>
            {SEGMENT_ORDER.map((s) => (
              <option key={s} value={s}>
                {s.replace('_', ' ')}
              </option>
            ))}
          </select>
          <select
            value={filters.churnRisk}
            onChange={(e) => setFilters({ ...filters, churnRisk: e.target.value })}
            className="input h-9 min-w-[140px] w-[150px] sm:w-[170px] shrink-0"
          >
            <option value="">All Risk Levels</option>
            <option value="very_low">Very Low</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="very_high">Very High</option>
          </select>
          <Input
            type="number"
            placeholder="Min Orders"
            value={filters.minOrders || ''}
            onChange={(e) =>
              setFilters({ ...filters, minOrders: Math.max(0, parseInt(e.target.value, 10) || 0) })
            }
            min={0}
            className="h-9 w-[110px] shrink-0"
          />
          <Button
            type="button"
            onClick={() => setFilters({ segment: '', churnRisk: '', minOrders: 0 })}
            variant="secondary"
            size="sm"
            className="h-9 shrink-0 whitespace-nowrap"
          >
            Clear Filters
          </Button>
        </div>
      </div>

      {/* Top Customers / Customer Details tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-3 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex bg-gray-100 p-1 rounded-lg w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setListTab('top')}
              className={cn(
                'flex-1 sm:flex-none px-4 py-1.5 rounded-md text-sm font-medium transition-all',
                listTab === 'top'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              )}
            >
              Top by CLV
              <span className="ml-1.5 text-xs text-gray-400 tabular-nums">({topCustomers.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setListTab('details')}
              className={cn(
                'flex-1 sm:flex-none px-4 py-1.5 rounded-md text-sm font-medium transition-all',
                listTab === 'details'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              )}
            >
              All Customers
              <span className="ml-1.5 text-xs text-gray-400 tabular-nums">
                ({analytics.filteredCount ?? customers.length})
              </span>
            </button>
          </div>
          <div className="flex items-center gap-3 self-end sm:self-auto">
            {listTab === 'details' && analyticsFetching && <LoadingSpinner size="sm" inline />}
            <label htmlFor="analytics-page-size" className="text-sm text-gray-600 whitespace-nowrap">
              Show
            </label>
            <select
              id="analytics-page-size"
              value={pageSize}
              onChange={(e) => handlePageSizeChange(e.target.value)}
              className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 min-w-[88px]"
            >
              {PAGE_SIZE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>

        {listTab === 'top' ? (
          <div className="table-scroll">
            <table className="min-w-full divide-y divide-gray-200 text-[13px]">
              <thead className="bg-gray-50">
                <tr>
                  {['Customer', 'Segment', 'Predicted CLV', 'Churn Risk', 'RFM Score', 'Last Purchase', ''].map(
                    (h) => (
                      <th
                        key={h || 'actions'}
                        className="px-3 py-2.5 sm:px-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {pagedList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm text-gray-500">
                      No customer analytics yet. Sales history is required to score customers.
                    </td>
                  </tr>
                ) : (
                  pagedList.map((row, idx) => {
                    const segmentKey = row.segment || 'regular';
                    return (
                      <tr
                        key={String(row.customer?.id ?? row.customer?._id ?? `top-${idx}`)}
                        className="hover:bg-gray-50/80"
                      >
                        <td className="px-3 py-3 sm:px-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{customerLabel(row.customer)}</div>
                          <div className="text-xs text-gray-500 truncate">{row.customer?.email || '—'}</div>
                        </td>
                        <td className="px-3 py-3 sm:px-4 whitespace-nowrap">
                          <span
                            className={cn(
                              'px-2 inline-flex text-xs leading-5 font-semibold rounded-full border',
                              segmentColors[segmentKey] || segmentColors.regular
                            )}
                          >
                            {row.segmentName || String(segmentKey).replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-3 py-3 sm:px-4 whitespace-nowrap text-sm font-semibold tabular-nums text-gray-900">
                          {formatCurrency(row.clv || 0)}
                        </td>
                        <td className="px-3 py-3 sm:px-4 whitespace-nowrap">
                          <span
                            className={cn(
                              'px-2 inline-flex text-xs leading-5 font-semibold rounded-full',
                              riskColors[row.churnRisk] || riskColors.medium
                            )}
                          >
                            {formatRiskLabel(row.churnRisk)}
                          </span>
                        </td>
                        <td className="px-3 py-3 sm:px-4 whitespace-nowrap text-sm text-gray-700 tabular-nums">
                          {row.rfmLabel || row.rfmScore || '—'}
                        </td>
                        <td className="px-3 py-3 sm:px-4 whitespace-nowrap text-sm text-gray-600">
                          {row.lastPurchaseDate ? <DateDisplay date={row.lastPurchaseDate} /> : '—'}
                        </td>
                        <td className="px-3 py-3 sm:px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              openCustomerDetail({
                                customer: row.customer,
                                segment: { segment: segmentKey, segmentName: row.segmentName },
                                clv: { predictedCLV: row.clv, confidence: row.clvConfidence },
                                churnRisk: { riskLevel: row.churnRisk, riskScore: row.riskScore },
                                rfm: {
                                  rfmLabel: row.rfmLabel,
                                  rfmScore: row.rfmScore,
                                  lastPurchaseDate: row.lastPurchaseDate,
                                  totalOrders: row.totalOrders,
                                  totalRevenue: row.totalRevenue,
                                },
                              })
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-blue-600 hover:bg-blue-50 hover:text-blue-800"
                            title="View customer analytics"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="min-w-full divide-y divide-gray-200 text-[13px]">
              <thead className="bg-gray-50">
                <tr>
                  {['Customer', 'Segment', 'RFM', 'Predicted CLV', 'Churn Risk', 'Actions'].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-2.5 sm:px-4 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {pagedList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">
                      No customers match the current filters.
                    </td>
                  </tr>
                ) : (
                  pagedList.map((item, idx) => (
                    <tr
                      key={String(item.customer?.id ?? item.customer?._id ?? `detail-${idx}`)}
                      className="hover:bg-gray-50/80"
                    >
                      <td className="px-3 py-3 sm:px-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{customerLabel(item.customer)}</div>
                        <div className="text-xs text-gray-500 truncate">{item.customer?.email || '—'}</div>
                      </td>
                      <td className="px-3 py-3 sm:px-4">
                        <span
                          className={cn(
                            'px-2 inline-flex text-xs leading-5 font-semibold rounded-full border',
                            segmentColors[item.segment?.segment] || segmentColors.regular
                          )}
                        >
                          {item.segment?.segmentName ?? '—'}
                        </span>
                        <p className="text-xs text-gray-500 mt-1 max-w-[220px] truncate">
                          {item.segment?.description ?? ''}
                        </p>
                      </td>
                      <td className="px-3 py-3 sm:px-4 whitespace-nowrap">
                        <div className="text-sm font-medium tabular-nums">
                          {item.rfm?.rfmLabel ||
                            `R${item.rfm?.recencyScore ?? '—'} F${item.rfm?.frequencyScore ?? '—'} M${item.rfm?.monetaryScore ?? '—'}`}
                        </div>
                        <div className="text-xs text-gray-500">
                          {item.rfm?.recency == null ? 'No purchases' : `${item.rfm.recency} days ago`}
                        </div>
                      </td>
                      <td className="px-3 py-3 sm:px-4 whitespace-nowrap">
                        <div className="text-sm font-semibold tabular-nums text-gray-900">
                          {formatCurrency(item.clv?.predictedCLV ?? 0)}
                        </div>
                        <div className="text-xs text-gray-500 capitalize">
                          {item.clv?.confidence ?? '—'} confidence
                        </div>
                      </td>
                      <td className="px-3 py-3 sm:px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            'px-2 inline-flex text-xs leading-5 font-semibold rounded-full',
                            riskColors[item.churnRisk?.riskLevel] || riskColors.medium
                          )}
                        >
                          {formatRiskLabel(item.churnRisk?.riskLevel)}
                        </span>
                        <div className="text-xs text-gray-500 mt-1">
                          Score: {item.churnRisk?.riskScore ?? '—'}%
                        </div>
                      </td>
                      <td className="px-3 py-3 sm:px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openCustomerDetail(item)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-blue-600 hover:bg-blue-50 hover:text-blue-800"
                          title="View customer analytics"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {totalListItems > 0 && (
          totalPages > 1 ? (
            <PaginationControls
              page={currentPage}
              totalPages={totalPages}
              onPageChange={setPage}
              totalItems={totalListItems}
              limit={pageSize}
            />
          ) : (
            <div className="bg-white px-4 py-3 border-t border-gray-200 text-sm text-gray-700">
              Showing{' '}
              <span className="font-medium">{totalListItems}</span>{' '}
              customer{totalListItems !== 1 ? 's' : ''}
            </div>
          )
        )}
      </div>

      {/* Customer Detail Modal */}
      <BaseModal
        isOpen={detailOpen}
        onClose={closeDetail}
        title={detail ? customerLabel(detail.customer) : 'Customer Analytics'}
        subtitle={
          detail ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'px-2 inline-flex text-xs leading-5 font-semibold rounded-full border',
                  segmentColors[detail.segment?.segment] || segmentColors.regular
                )}
              >
                {detail.segment?.segmentName || '—'}
              </span>
              <span className="text-gray-500">
                {detail.segment?.description || 'RFM, CLV, and churn details'}
              </span>
            </span>
          ) : (
            'RFM, CLV, and churn details'
          )
        }
        maxWidth="xl"
        variant="centered"
        zIndex={60}
        contentClassName="p-4 sm:p-5"
        footer={
          <div className="flex justify-end">
            <Button type="button" variant="secondary" onClick={closeDetail}>
              Close
            </Button>
          </div>
        }
      >
        {!detail ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <div className="space-y-4 relative">
            {detailLoading && (
              <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10 rounded-lg">
                <LoadingSpinner size="md" />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-700 border border-gray-200 rounded-lg bg-gray-50 px-3 py-2.5">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Mail className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                <span className="truncate">{detail.customer?.email || 'No email'}</span>
              </span>
              <span className="hidden sm:inline text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                {detail.customer?.phone || 'No phone'}
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="rounded-lg border border-gray-200 bg-white px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">RFM</p>
                <p className="text-base font-bold tabular-nums text-gray-900 mt-0.5">
                  {detail.rfm?.rfmLabel ||
                    `R${detail.rfm?.recencyScore ?? '—'} F${detail.rfm?.frequencyScore ?? '—'} M${detail.rfm?.monetaryScore ?? '—'}`}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {detail.rfm?.recency == null ? 'No purchases' : `${detail.rfm.recency} days ago`}
                </p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-white px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Predicted CLV</p>
                <p className="text-base font-bold tabular-nums text-gray-900 mt-0.5">
                  {formatCurrency(detail.clv?.predictedCLV ?? 0)}
                </p>
                <p className="text-xs text-gray-500 mt-0.5 capitalize">
                  {detail.clv?.confidence || '—'} confidence
                </p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-white px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Churn Risk</p>
                <p className="mt-0.5">
                  <span
                    className={cn(
                      'px-2 inline-flex text-xs leading-5 font-semibold rounded-full',
                      riskColors[detail.churnRisk?.riskLevel] || riskColors.medium
                    )}
                  >
                    {formatRiskLabel(detail.churnRisk?.riskLevel)}
                  </span>
                </p>
                <p className="text-xs text-gray-500 mt-1">Score {detail.churnRisk?.riskScore ?? 0}%</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-white px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Orders</p>
                <p className="text-base font-bold tabular-nums text-gray-900 mt-0.5 inline-flex items-center gap-1.5">
                  <ShoppingBag className="h-3.5 w-3.5 text-gray-400" />
                  {detail.rfm?.totalOrders ?? 0}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Revenue {formatCurrency(detail.rfm?.totalRevenue ?? 0)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
              <div className="rounded-lg border border-gray-200 px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Last Purchase</p>
                <p className="font-medium text-gray-900 mt-0.5">
                  {detail.rfm?.lastPurchaseDate ? (
                    <DateDisplay date={detail.rfm.lastPurchaseDate} />
                  ) : (
                    '—'
                  )}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Avg order {formatCurrency(detail.rfm?.averageOrderValue ?? 0)}
                </p>
              </div>
              <div className="rounded-lg border border-gray-200 px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Risk Factors</p>
                {(detail.churnRisk?.riskFactors || []).length === 0 ? (
                  <p className="text-gray-500 text-xs mt-1">No major risk factors</p>
                ) : (
                  <ul className="mt-1 list-disc list-inside text-gray-700 space-y-0.5 text-xs">
                    {detail.churnRisk.riskFactors.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {(detail.churnRisk?.recommendedActions?.length > 0 ||
              detail.segment?.recommendations?.length > 0) && (
              <div className="rounded-lg border border-gray-200 px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-2">
                  Recommended Actions
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {(detail.churnRisk?.recommendedActions?.length
                    ? detail.churnRisk.recommendedActions
                    : detail.segment?.recommendations || []
                  ).map((action) => (
                    <li
                      key={action}
                      className="rounded-md bg-gray-50 border border-gray-100 px-2.5 py-1.5 text-xs text-gray-700"
                    >
                      {action}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </BaseModal>
    </PageLayout>
  );
};

export default CustomerAnalytics;
