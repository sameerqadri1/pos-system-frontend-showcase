import React, { useState } from 'react';
import { formatCurrency } from '../utils/formatters';
import DateDisplay from '@/components/ui/DateDisplay';
import {
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Package,
  CreditCard,
  Users,
  Filter,
  RefreshCw,
  Eye,
  XCircle,
  AlertCircle,
  Info
} from 'lucide-react';
import { useGetAnomaliesQuery } from '../store/services/anomalyDetectionApi';
import { useGetOrderByIdQuery } from '../store/services/salesApi';
import { LoadingPage, LoadingInline } from '../components/LoadingSpinner';
import { showErrorToast } from '../utils/errorHandler';
import { Button } from '@/components/ui/button';
import { PageLayout } from '../components/layout/PageLayout';
import { PageHeader } from '../components/layout/PageHeader';
import DateFilter from '../components/DateFilter';
import BaseModal from '../components/BaseModal';

const SALE_ANOMALY_TYPES = [
  'large_transaction',
  'rapid_transactions',
  'unusual_discount',
  'price_anomaly',
  'quantity_anomaly',
  'customer_anomaly',
  'new_customer_large_transaction',
];

const AnomalyDetection = () => {
  const [filters, setFilters] = useState({
    type: '',
    severity: '',
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  const [selectedAnomaly, setSelectedAnomaly] = useState(null);

  const { data: anomaliesData, isLoading, error, refetch } = useGetAnomaliesQuery({
    startDate: filters.startDate,
    endDate: filters.endDate,
    type: filters.type || undefined,
    severity: filters.severity || undefined
  }, {
    pollingInterval: 60000,
  });

  const saleId =
    selectedAnomaly &&
    (selectedAnomaly.transactionType === 'sales' || SALE_ANOMALY_TYPES.includes(selectedAnomaly.type))
      ? selectedAnomaly.transactionId
      : null;

  const {
    data: saleResponse,
    isLoading: saleLoading,
    isError: saleError,
  } = useGetOrderByIdQuery(saleId, { skip: !saleId || !selectedAnomaly });

  const saleDetail = saleResponse?.data || saleResponse?.order || saleResponse?.sale || saleResponse;

  React.useEffect(() => {
    if (error) {
      showErrorToast(error);
    }
  }, [error]);

  const anomalies = anomaliesData?.data?.anomalies || anomaliesData?.anomalies || [];
  const summary = anomaliesData?.data?.summary || {
    critical: anomalies.filter((a) => a.severity === 'critical').length,
    high: anomalies.filter((a) => a.severity === 'high').length,
    medium: anomalies.filter((a) => a.severity === 'medium').length,
    low: anomalies.filter((a) => a.severity === 'low').length,
  };
  const totalCount = anomaliesData?.data?.total ?? anomalies.length;

  const getCustomerLabel = (customer) =>
    customer?.businessName ||
    customer?.business_name ||
    customer?.name ||
    'N/A';

  const openAnomalyModal = (anomaly) => setSelectedAnomaly(anomaly);
  const closeAnomalyModal = () => setSelectedAnomaly(null);

  const severityColors = {
    critical: 'bg-red-100 text-red-800 border-red-300',
    high: 'bg-orange-100 text-orange-800 border-orange-300',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    low: 'bg-blue-100 text-blue-800 border-blue-300'
  };

  const severityIcons = {
    critical: XCircle,
    high: AlertTriangle,
    medium: AlertCircle,
    low: Info
  };

  const typeLabels = {
    large_transaction: 'Large Transaction',
    rapid_transactions: 'Rapid Transactions',
    unusual_discount: 'Unusual Discount',
    price_anomaly: 'Price Anomaly',
    quantity_anomaly: 'Quantity Anomaly',
    customer_anomaly: 'Customer Anomaly',
    new_customer_large_transaction: 'New Customer Large Transaction',
    negative_stock: 'Negative Stock',
    sudden_stock_drop: 'Sudden Stock Drop',
    duplicate_payment: 'Duplicate Payment',
    large_payment: 'Large Payment'
  };

  const typeIcons = {
    large_transaction: TrendingUp,
    rapid_transactions: RefreshCw,
    unusual_discount: TrendingDown,
    price_anomaly: TrendingUp,
    quantity_anomaly: Package,
    customer_anomaly: Users,
    new_customer_large_transaction: Users,
    negative_stock: Package,
    sudden_stock_drop: Package,
    duplicate_payment: CreditCard,
    large_payment: CreditCard
  };

  if (isLoading) {
    return <LoadingPage useSpinningText={false} />;
  }

  const SeverityIconSelected = selectedAnomaly
    ? (severityIcons[selectedAnomaly.severity] || Info)
    : Info;

  let saleItems = [];
  if (Array.isArray(saleDetail?.items)) {
    saleItems = saleDetail.items;
  } else if (typeof saleDetail?.items === 'string') {
    try {
      saleItems = JSON.parse(saleDetail.items);
    } catch {
      saleItems = [];
    }
  }

  return (
    <PageLayout>
      <PageHeader
        title="Anomaly Detection & Fraud Prevention"
        subtitle="AI-powered detection of unusual patterns and potential fraud"
        icon={AlertTriangle}
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Critical Anomalies</p>
              <p className="text-2xl font-bold text-gray-900">{summary.critical || 0}</p>
            </div>
            <XCircle className="h-8 w-8 text-red-500" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-orange-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">High Priority</p>
              <p className="text-2xl font-bold text-gray-900">{summary.high || 0}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-orange-500" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-yellow-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Medium Priority</p>
              <p className="text-2xl font-bold text-gray-900">{summary.medium || 0}</p>
            </div>
            <AlertCircle className="h-8 w-8 text-yellow-500" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Anomalies</p>
              <p className="text-2xl font-bold text-gray-900">{totalCount}</p>
            </div>
            <Info className="h-8 w-8 text-blue-500" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">Filters:</span>
          </div>
          <div className="flex flex-col sm:flex-row flex-1 gap-3">
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              className="input text-sm"
            >
              <option value="">All Types</option>
              {Object.entries(typeLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <select
              value={filters.severity}
              onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
              className="input text-sm"
            >
              <option value="">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <div className="min-w-[220px] sm:min-w-[260px]">
              <DateFilter
                startDate={filters.startDate}
                endDate={filters.endDate}
                onDateChange={(start, end) => setFilters({ ...filters, startDate: start, endDate: end })}
                showPresets={false}
                size="sm"
                showLabel={false}
              />
            </div>
            <Button
              onClick={() => setFilters({
                type: '',
                severity: '',
                startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                endDate: new Date().toISOString().split('T')[0]
              })}
              variant="secondary"
              size="sm"
              className="w-full sm:w-auto py-2.5 px-4"
            >
              Clear Filters
            </Button>
            <Button
              onClick={() => refetch()}
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              title="Refresh"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {anomalies.length > 0 ? (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              Detected Anomalies ({anomalies.length})
            </h2>
          </div>
          <div className="divide-y divide-gray-200">
            {anomalies.map((anomaly, index) => {
              const TypeIcon = typeIcons[anomaly.type] || AlertTriangle;

              return (
                <div key={index} className="p-4 md:p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-2">
                        <TypeIcon className="h-5 w-5 text-gray-400 flex-shrink-0" />
                        <h3 className="text-base md:text-lg font-semibold text-gray-900 truncate">
                          {anomaly.title}
                        </h3>
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full border flex-shrink-0 ${severityColors[anomaly.severity] || severityColors.low}`}>
                          {anomaly.severity.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">{anomaly.description}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 text-sm">
                        {anomaly.amount != null && (
                          <div>
                            <span className="text-gray-500">Amount:</span>
                            <span className="ml-2 font-semibold text-gray-900">
                              {formatCurrency(anomaly.amount)}
                            </span>
                          </div>
                        )}
                        {anomaly.date && (
                          <div>
                            <span className="text-gray-500">Date:</span>
                            <DateDisplay date={anomaly.date} className="ml-2 font-semibold text-gray-900" />
                          </div>
                        )}
                        {anomaly.customer && (
                          <div>
                            <span className="text-gray-500">Customer:</span>
                            <span className="ml-2 font-semibold text-gray-900">
                              {getCustomerLabel(anomaly.customer)}
                            </span>
                          </div>
                        )}
                        {anomaly.product && (
                          <div>
                            <span className="text-gray-500">Product:</span>
                            <span className="ml-2 font-semibold text-gray-900">
                              {anomaly.product?.name || anomaly.product?.sku || 'N/A'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex sm:ml-4 justify-end sm:justify-start">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        title="View details"
                        onClick={() => openAnomalyModal(anomaly)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Anomalies Detected</h3>
          <p className="text-gray-600">
            {filters.type || filters.severity
              ? 'No anomalies match your current filters. Try adjusting your filters.'
              : 'Great! No suspicious activities detected in the selected period.'}
          </p>
        </div>
      )}

      <BaseModal
        isOpen={!!selectedAnomaly}
        onClose={closeAnomalyModal}
        title={selectedAnomaly?.title || 'Anomaly Details'}
        subtitle={
          selectedAnomaly ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              <span className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${severityColors[selectedAnomaly.severity] || severityColors.low}`}>
                {(selectedAnomaly.severity || 'low').toUpperCase()}
              </span>
              <span className="text-gray-500">
                {typeLabels[selectedAnomaly.type] || selectedAnomaly.type}
              </span>
            </span>
          ) : null
        }
        maxWidth="xl"
        variant="centered"
        zIndex={60}
        contentClassName="p-4 sm:p-5"
        footer={
          <div className="flex justify-end">
            <Button type="button" variant="secondary" onClick={closeAnomalyModal}>
              Close
            </Button>
          </div>
        }
      >
        {selectedAnomaly && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3">
              <SeverityIconSelected className="h-5 w-5 text-gray-500 mt-0.5 shrink-0" />
              <p className="text-sm text-gray-700">{selectedAnomaly.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {selectedAnomaly.amount != null && (
                <div className="rounded-lg border border-gray-200 bg-white px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Amount</p>
                  <p className="text-base font-bold tabular-nums text-gray-900 mt-0.5">
                    {formatCurrency(selectedAnomaly.amount)}
                  </p>
                </div>
              )}
              {selectedAnomaly.date && (
                <div className="rounded-lg border border-gray-200 bg-white px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Date</p>
                  <p className="text-base font-semibold text-gray-900 mt-0.5">
                    <DateDisplay date={selectedAnomaly.date} />
                  </p>
                </div>
              )}
              {selectedAnomaly.customer && (
                <div className="rounded-lg border border-gray-200 bg-white px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Customer</p>
                  <p className="text-base font-semibold text-gray-900 mt-0.5">
                    {getCustomerLabel(selectedAnomaly.customer)}
                  </p>
                </div>
              )}
              {selectedAnomaly.product && (
                <div className="rounded-lg border border-gray-200 bg-white px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Product</p>
                  <p className="text-base font-semibold text-gray-900 mt-0.5">
                    {selectedAnomaly.product?.name || selectedAnomaly.product?.sku || 'N/A'}
                  </p>
                </div>
              )}
              {selectedAnomaly.discountPercentage != null && (
                <div className="rounded-lg border border-gray-200 bg-white px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Discount</p>
                  <p className="text-base font-semibold text-gray-900 mt-0.5">
                    {selectedAnomaly.discountPercentage}%
                  </p>
                </div>
              )}
              {selectedAnomaly.quantity != null && (
                <div className="rounded-lg border border-gray-200 bg-white px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Quantity</p>
                  <p className="text-base font-semibold text-gray-900 mt-0.5">
                    {selectedAnomaly.quantity}
                  </p>
                </div>
              )}
              {selectedAnomaly.transactionId && (
                <div className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 sm:col-span-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Reference</p>
                  <p className="text-sm font-medium text-gray-900 mt-0.5 break-all">
                    {selectedAnomaly.metadata?.voucherCode || selectedAnomaly.transactionId}
                  </p>
                </div>
              )}
            </div>

            {selectedAnomaly.metadata && Object.keys(selectedAnomaly.metadata).length > 0 && (
              <div className="rounded-lg border border-gray-200 overflow-hidden">
                <div className="bg-gray-50 px-3 py-2 border-b border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-900">Extra Details</h4>
                </div>
                <div className="divide-y divide-gray-100">
                  {Object.entries(selectedAnomaly.metadata).map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-3 px-3 py-2 text-sm">
                      <span className="text-gray-500 capitalize shrink-0">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                      <span className="text-gray-900 text-right break-all">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {saleId && (
              <div className="rounded-lg border border-gray-200 overflow-hidden">
                <div className="bg-gray-50 px-3 py-2 border-b border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-900">Linked Sale Invoice</h4>
                </div>
                <div className="p-3">
                  {saleLoading && <LoadingInline message="Loading invoice..." />}
                  {saleError && (
                    <p className="text-sm text-red-600">Could not load linked invoice.</p>
                  )}
                  {!saleLoading && !saleError && saleDetail && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-gray-500">Invoice:</span>{' '}
                          <span className="font-semibold">
                            {saleDetail.order_number || saleDetail.orderNumber || '—'}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Total:</span>{' '}
                          <span className="font-semibold">
                            {formatCurrency(saleDetail.total)}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Payment:</span>{' '}
                          <span className="font-semibold capitalize">
                            {saleDetail.payment_status || saleDetail.paymentStatus || '—'}
                            {saleDetail.amount_paid != null || saleDetail.amountPaid != null
                              ? ` (${formatCurrency(saleDetail.amount_paid ?? saleDetail.amountPaid ?? 0)} paid)`
                              : ''}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Status:</span>{' '}
                          <span className="font-semibold capitalize">
                            {saleDetail.status || '—'}
                          </span>
                        </div>
                      </div>
                      {saleItems.length > 0 && (
                        <div className="table-scroll border border-gray-100 rounded-md">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-gray-50 text-left text-xs text-gray-500">
                                <th className="px-2 py-1.5">Item</th>
                                <th className="px-2 py-1.5 text-right">Qty</th>
                                <th className="px-2 py-1.5 text-right">Price</th>
                                <th className="px-2 py-1.5 text-right">Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              {saleItems.map((item, i) => (
                                <tr key={i} className="border-t border-gray-100">
                                  <td className="px-2 py-1.5">
                                    {item.name || item.product?.name || 'Item'}
                                  </td>
                                  <td className="px-2 py-1.5 text-right">{item.quantity}</td>
                                  <td className="px-2 py-1.5 text-right">
                                    {formatCurrency(item.unitPrice ?? item.unit_price)}
                                  </td>
                                  <td className="px-2 py-1.5 text-right">
                                    {formatCurrency(
                                      item.total ??
                                      ((Number(item.quantity) || 0) * (Number(item.unitPrice ?? item.unit_price) || 0))
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </BaseModal>
    </PageLayout>
  );
};

export default AnomalyDetection;
