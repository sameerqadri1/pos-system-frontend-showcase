import React, { useEffect, useMemo, useState } from 'react';
import { Download, Package, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useGetProductsQuery } from '../store/services/productsApi';
import {
  useApplyMarketPriceImportMutation,
  useCreateManualMarketPriceMutation,
  useGetCurrentMarketPricesQuery,
  useGetMarketPriceHistoryQuery,
  usePreviewMarketPriceImportMutation,
} from '../store/services/marketPricesApi';
import { PageLayout } from '../components/layout/PageLayout';
import { PageHeader } from '../components/layout/PageHeader';
import DateFilter from '../components/DateFilter';
import { LineItemThumbnail } from '../components/order/CartLineItemAtoms';
import { formatCurrency, formatDate } from '../utils/formatters';
import DateDisplay from '@/components/ui/DateDisplay';
import { exportTemplate } from '../utils/excelExport';

const defaultMapping = {
  productName: 1,
  purchasePrice: 2,
  wholesalePrice: 3,
  retailPrice: 4,
  effectiveDate: 5,
};

const mappingLabels = {
  productName: 'Product Name',
  purchasePrice: 'Purchase Price',
  wholesalePrice: 'Wholesale Price',
  retailPrice: 'Retail Price',
  effectiveDate: 'Effective Date',
};

const formatPrice = (value) => {
  if (value == null || value === '') return '-';
  return formatCurrency(Number(value));
};

const formatPriceChange = (oldValue, newValue) => {
  if (newValue == null && oldValue == null) return '-';
  if (oldValue == null || oldValue === '') return `→ ${formatPrice(newValue)}`;
  if (newValue == null || newValue === '') return formatPrice(oldValue);
  return `${formatPrice(oldValue)} → ${formatPrice(newValue)}`;
};

function ProductImage({ src, alt = '', size = 'sm' }) {
  const dim = size === 'md' ? 'h-10 w-10' : 'h-8 w-8';
  if (!src) {
    return (
      <div className={`${dim} flex-shrink-0 rounded border border-gray-200 bg-gray-50 flex items-center justify-center`}>
        <Package className="h-4 w-4 text-gray-400" />
      </div>
    );
  }
  return <LineItemThumbnail src={src} alt={alt} size={size} variant="static" crossOrigin="anonymous" />;
}

export default function MarketPrices() {
  const [search, setSearch] = useState('');
  const [listSearch, setListSearch] = useState('');
  const [listPage, setListPage] = useState(1);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [wholesalePriceInput, setWholesalePriceInput] = useState('');
  const [retailPriceInput, setRetailPriceInput] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [file, setFile] = useState(null);
  const [mapping, setMapping] = useState(defaultMapping);
  const [previewData, setPreviewData] = useState(null);
  const [rowEdits, setRowEdits] = useState({});
  const [savingRowId, setSavingRowId] = useState('');
  const [showProductImages, setShowProductImages] = useState(
    () => localStorage.getItem('showProductImagesUI') !== 'false'
  );

  useEffect(() => {
    const handleConfigChange = () => {
      setShowProductImages(localStorage.getItem('showProductImagesUI') !== 'false');
    };
    window.addEventListener('productImagesConfigChanged', handleConfigChange);
    return () => window.removeEventListener('productImagesConfigChanged', handleConfigChange);
  }, []);

  const { data: productsData } = useGetProductsQuery({ search, limit: 50, listMode: 'minimal' });
  const { data: currentData, refetch: refetchCurrent } = useGetCurrentMarketPricesQuery({
    search: listSearch,
    page: listPage,
    limit: 50,
  });
  const { data: historyData, refetch: refetchHistory } = useGetMarketPriceHistoryQuery({ page: 1, limit: 50 });
  const [manualUpdate, { isLoading: manualLoading }] = useCreateManualMarketPriceMutation();
  const [previewImport, { isLoading: previewLoading }] = usePreviewMarketPriceImportMutation();
  const [applyImport, { isLoading: applyLoading }] = useApplyMarketPriceImportMutation();

  const products = productsData?.products || [];
  const currentPrices = currentData?.prices || [];
  const currentPagination = currentData?.pagination || { page: 1, pages: 1, total: 0 };
  const history = historyData?.history || [];

  const selectedProduct = useMemo(
    () => products.find((p) => (p.id || p._id) === selectedProductId),
    [products, selectedProductId]
  );

  const selectedCurrentRow = useMemo(
    () => currentPrices.find((row) => row.productId === selectedProductId),
    [currentPrices, selectedProductId]
  );

  const wholesalePrice = selectedProduct?.pricing?.wholesale ?? selectedCurrentRow?.wholesalePrice ?? null;
  const retailPrice = selectedProduct?.pricing?.retail ?? selectedCurrentRow?.retailPrice ?? null;
  const currentMarketPrice = selectedCurrentRow?.marketPurchasePrice ?? null;

  useEffect(() => {
    setListPage(1);
  }, [listSearch]);

  useEffect(() => {
    if (!selectedProductId) {
      setPurchasePrice('');
      setWholesalePriceInput('');
      setRetailPriceInput('');
      return;
    }
    setPurchasePrice(
      selectedCurrentRow?.marketPurchasePrice != null
        ? String(selectedCurrentRow.marketPurchasePrice)
        : ''
    );
    setWholesalePriceInput(
      wholesalePrice != null ? String(wholesalePrice) : ''
    );
    setRetailPriceInput(
      retailPrice != null ? String(retailPrice) : ''
    );
  }, [selectedProductId, selectedCurrentRow, wholesalePrice, retailPrice]);

  const buildPricePayload = (productId, prices) => {
    const payload = { productId, effectiveDate };
    if (prices.purchasePrice !== '' && prices.purchasePrice != null) {
      payload.purchasePrice = Number(prices.purchasePrice);
    }
    if (prices.wholesalePrice !== '' && prices.wholesalePrice != null) {
      payload.wholesalePrice = Number(prices.wholesalePrice);
    }
    if (prices.retailPrice !== '' && prices.retailPrice != null) {
      payload.retailPrice = Number(prices.retailPrice);
    }
    return payload;
  };

  const savePrices = async (productId, prices, { clearForm = false, rowKey = '' } = {}) => {
    if (!productId) return toast.error('Please select a product');
    const payload = buildPricePayload(productId, prices);
    if (
      payload.purchasePrice == null
      && payload.wholesalePrice == null
      && payload.retailPrice == null
    ) {
      return toast.error('Please enter at least one price');
    }
    try {
      if (rowKey) setSavingRowId(rowKey);
      await manualUpdate(payload).unwrap();
      toast.success('Prices updated');
      if (clearForm) {
        setPurchasePrice('');
        setWholesalePriceInput('');
        setRetailPriceInput('');
      }
      setRowEdits((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
      await Promise.all([refetchHistory(), refetchCurrent()]);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update prices');
    } finally {
      if (rowKey) setSavingRowId('');
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    await savePrices(selectedProductId, {
      purchasePrice,
      wholesalePrice: wholesalePriceInput,
      retailPrice: retailPriceInput,
    }, { clearForm: false });
  };

  const getRowValues = (row) => {
    const edits = rowEdits[row.productId] || {};
    return {
      purchasePrice: edits.purchasePrice ?? (
        row.marketPurchasePrice != null ? String(row.marketPurchasePrice) : ''
      ),
      wholesalePrice: edits.wholesalePrice ?? String(row.wholesalePrice ?? ''),
      retailPrice: edits.retailPrice ?? String(row.retailPrice ?? ''),
    };
  };

  const updateRowEdit = (productId, field, value) => {
    setRowEdits((prev) => ({
      ...prev,
      [productId]: {
        ...(prev[productId] || {}),
        [field]: value,
      },
    }));
  };

  const handleRowSave = async (row) => {
    const values = getRowValues(row);
    await savePrices(row.productId, values, { rowKey: row.productId });
  };

  const buildFormData = () => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('mapping', JSON.stringify(mapping));
    return fd;
  };

  const handlePreview = async () => {
    if (!file) return toast.error('Please select an Excel file');
    try {
      const result = await previewImport(buildFormData()).unwrap();
      setPreviewData(result);
      toast.success('Preview generated');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to preview import');
    }
  };

  const handleApply = async () => {
    if (!file) return toast.error('Please select an Excel file');
    try {
      const result = await applyImport(buildFormData()).unwrap();
      toast.success(`Imported ${result.imported || 0} market prices`);
      setPreviewData(null);
      setFile(null);
      await Promise.all([refetchHistory(), refetchCurrent()]);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to import market prices');
    }
  };

  const handleDownloadTemplate = () => {
    exportTemplate({
      title: 'Market Price Import Template',
      filename: 'Market_Price_Template.xlsx',
      columns: [
        { header: 'Product Name', key: 'productName', width: 35 },
        { header: 'Purchase Price', key: 'purchasePrice', width: 15, type: 'currency' },
        { header: 'Wholesale Price', key: 'wholesalePrice', width: 15, type: 'currency' },
        { header: 'Retail Price', key: 'retailPrice', width: 15, type: 'currency' },
        { header: 'Effective Date', key: 'effectiveDate', width: 15 },
      ],
    });
  };

  return (
    <PageLayout className="space-y-4">
      <PageHeader
        title="Market Prices"
        subtitle="Manually set purchase, wholesale, and retail prices for products"
      />

      <div className="rounded-lg border bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Current Market Prices</h2>
            <p className="text-sm text-gray-600">
              Edit purchase, wholesale, and retail prices directly in the table and click Save.
            </p>
          </div>
          <input
            value={listSearch}
            onChange={(e) => setListSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full rounded border px-2 py-2 text-sm sm:w-64"
          />
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="py-2">Product</th>
                <th className="py-2">Market Purchase</th>
                <th className="py-2">Wholesale</th>
                <th className="py-2">Retail</th>
                <th className="py-2">Effective Date</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentPrices.map((row) => {
                const values = getRowValues(row);
                return (
                <tr key={row.productId} className="border-b">
                  <td className="py-2">
                    <div className="flex items-center gap-2">
                      {showProductImages ? (
                        <ProductImage src={row.imageUrl} alt={row.productName} />
                      ) : null}
                      <div>
                        <div className="font-medium">{row.productName}</div>
                        <div className="text-xs text-gray-500">{row.productSku || row.productBarcode || 'N/A'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={values.purchasePrice}
                      onChange={(e) => updateRowEdit(row.productId, 'purchasePrice', e.target.value)}
                      className="w-24 rounded border px-2 py-1 text-sm"
                      placeholder="Purchase"
                    />
                  </td>
                  <td className="py-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={values.wholesalePrice}
                      onChange={(e) => updateRowEdit(row.productId, 'wholesalePrice', e.target.value)}
                      className="w-24 rounded border px-2 py-1 text-sm"
                      placeholder="Wholesale"
                    />
                  </td>
                  <td className="py-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={values.retailPrice}
                      onChange={(e) => updateRowEdit(row.productId, 'retailPrice', e.target.value)}
                      className="w-24 rounded border px-2 py-1 text-sm"
                      placeholder="Retail"
                    />
                  </td>
                  <td className="py-2">
                    <DateDisplay date={row.marketEffectiveDate} fallback="-" />
                  </td>
                  <td className="py-2">
                    <button
                      type="button"
                      disabled={manualLoading || savingRowId === row.productId}
                      onClick={() => handleRowSave(row)}
                      className="rounded bg-black px-2 py-1 text-xs text-white disabled:opacity-60"
                    >
                      {savingRowId === row.productId ? 'Saving...' : 'Save'}
                    </button>
                  </td>
                </tr>
              );})}
              {currentPrices.length === 0 ? (
                <tr>
                  <td className="py-3 text-gray-500" colSpan={6}>No products found.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        {currentPagination.pages > 1 ? (
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="text-gray-500">
              Page {currentPagination.page} of {currentPagination.pages} ({currentPagination.total} products)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={listPage <= 1}
                onClick={() => setListPage((p) => Math.max(1, p - 1))}
                className="rounded border px-2 py-1 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={listPage >= currentPagination.pages}
                onClick={() => setListPage((p) => p + 1)}
                className="rounded border px-2 py-1 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="rounded-lg border bg-white p-4">
        <h2 className="text-lg font-semibold">Manual Update</h2>
        <p className="text-sm text-gray-600">Set purchase, wholesale, and retail prices for one product.</p>
        <form className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-7" onSubmit={handleManualSubmit}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product"
            className="rounded border px-2 py-2 text-sm"
          />
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="rounded border px-2 py-2 text-sm xl:col-span-2"
          >
            <option value="">Select product</option>
            {products.map((p) => (
              <option key={p.id || p._id} value={p.id || p._id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            step="0.01"
            min="0"
            value={purchasePrice}
            onChange={(e) => setPurchasePrice(e.target.value)}
            placeholder="Purchase price"
            className="rounded border px-2 py-2 text-sm"
          />
          <input
            type="number"
            step="0.01"
            min="0"
            value={wholesalePriceInput}
            onChange={(e) => setWholesalePriceInput(e.target.value)}
            placeholder="Wholesale price"
            className="rounded border px-2 py-2 text-sm"
          />
          <input
            type="number"
            step="0.01"
            min="0"
            value={retailPriceInput}
            onChange={(e) => setRetailPriceInput(e.target.value)}
            placeholder="Retail price"
            className="rounded border px-2 py-2 text-sm"
          />
          <DateFilter mode="single"
            value={effectiveDate}
            onChange={setEffectiveDate}
            showLabel={false}
            size="sm"
            className="min-w-[10rem]"
          />
          <button
            type="submit"
            disabled={manualLoading}
            className="rounded bg-black px-3 py-2 text-sm text-white disabled:opacity-60"
          >
            {manualLoading ? 'Saving...' : 'Save Prices'}
          </button>
        </form>
        {selectedProduct ? (
          <div className="mt-3 rounded border bg-gray-50 p-3 text-sm">
            <div className="flex items-start gap-3">
              {showProductImages ? (
                <ProductImage src={selectedProduct.imageUrl} alt={selectedProduct.name} size="md" />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="font-medium">{selectedProduct.name}</p>
                <p className="text-xs text-gray-500">{selectedProduct.sku || selectedProduct.barcode || 'N/A'}</p>
                <p className="mt-2 text-xs text-gray-500">
                  Current saved values — Purchase: {formatPrice(currentMarketPrice)} | Wholesale: {formatPrice(wholesalePrice)} | Retail: {formatPrice(retailPrice)}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div className="rounded-lg border bg-white p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Excel Import</h3>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs hover:bg-gray-50"
          >
            <Download className="h-4 w-4" /> Template
          </button>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Template columns: Product Name, Purchase Price, Wholesale Price, Retail Price, Effective Date.
          Leave any price blank to skip updating it.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="rounded border px-2 py-2 text-sm xl:col-span-2"
          />
          {Object.keys(mapping).map((key) => (
            <label key={key} className="text-xs">
              {mappingLabels[key] || key}
              <input
                type="number"
                min={1}
                value={mapping[key]}
                onChange={(e) => setMapping((prev) => ({ ...prev, [key]: Number(e.target.value || 1) }))}
                className="mt-1 w-full rounded border px-2 py-2 text-sm"
              />
            </label>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={handlePreview}
            disabled={previewLoading}
            className="inline-flex items-center gap-1 rounded border px-3 py-2 text-sm"
          >
            <Upload className="h-4 w-4" /> {previewLoading ? 'Previewing...' : 'Preview'}
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={applyLoading}
            className="rounded bg-black px-3 py-2 text-sm text-white disabled:opacity-60"
          >
            {applyLoading ? 'Applying...' : 'Apply Import'}
          </button>
        </div>

        {previewData ? (
          <div className="mt-4 rounded border p-3 text-sm">
            <p>Total: {previewData.summary?.totalRows || 0}</p>
            <p>Valid: {previewData.summary?.validRows || 0}</p>
            <p>Invalid: {previewData.summary?.invalidRows || 0}</p>
            <p>Duplicates: {previewData.summary?.duplicateRows || 0}</p>
            {previewData.errorReport?.length ? (
              <div className="mt-2 max-h-40 overflow-auto rounded border bg-red-50 p-2 text-xs">
                {previewData.errorReport.slice(0, 40).map((err) => (
                  <div key={err.rowNumber}>
                    Row {err.rowNumber}: {err.errors.join(', ')}
                  </div>
                ))}
              </div>
            ) : null}
            {previewData.rowsPreview?.length ? (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[700px] text-xs">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="py-1 pr-2">Product</th>
                      <th className="py-1 pr-2">Purchase</th>
                      <th className="py-1 pr-2">Wholesale</th>
                      <th className="py-1 pr-2">Retail</th>
                      <th className="py-1">Effective Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.rowsPreview.slice(0, 20).map((row) => (
                      <tr key={row.rowNumber} className="border-b">
                        <td className="py-1 pr-2">{row.productName}</td>
                        <td className="py-1 pr-2">{row.purchasePrice ?? '-'}</td>
                        <td className="py-1 pr-2">{row.wholesalePrice ?? '-'}</td>
                        <td className="py-1 pr-2">{row.retailPrice ?? '-'}</td>
                        <td className="py-1">
                          <DateDisplay date={row.effectiveDate} fallback="-" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="rounded-lg border bg-white p-4">
        <h3 className="text-lg font-semibold">Import / Update History</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[1000px] text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="py-2">Date</th>
                <th className="py-2">User</th>
                <th className="py-2">Product</th>
                <th className="py-2">Purchase</th>
                <th className="py-2">Wholesale</th>
                <th className="py-2">Retail</th>
                <th className="py-2">Source</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id} className="border-b">
                  <td className="py-2">{new Date(h.created_at).toLocaleString()}</td>
                  <td className="py-2">{h.changedByName}</td>
                  <td className="py-2">{h.product_name}</td>
                  <td className="py-2">
                    {formatPriceChange(h.oldPurchasePrice ?? h.old_purchase_price, h.newPurchasePrice ?? h.new_purchase_price)}
                  </td>
                  <td className="py-2">
                    {formatPriceChange(h.oldWholesalePrice ?? h.old_wholesale_price, h.newWholesalePrice ?? h.new_wholesale_price)}
                  </td>
                  <td className="py-2">
                    {formatPriceChange(h.oldRetailPrice ?? h.old_retail_price, h.newRetailPrice ?? h.new_retail_price)}
                  </td>
                  <td className="py-2">{h.source}</td>
                </tr>
              ))}
              {history.length === 0 ? (
                <tr>
                  <td className="py-3 text-gray-500" colSpan={7}>No history found.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </PageLayout>
  );
}
