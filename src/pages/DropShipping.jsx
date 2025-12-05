import React, { useState, useEffect, useMemo } from 'react';
import {
  Truck,
  Plus,
  Building,
  User,
  Search,
  Save,
  Trash2,
  TrendingUp,
  Package,
  RefreshCw,
  ArrowRight,
  Phone
} from 'lucide-react';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  useCreateTransactionMutation,
  useGetTransactionsQuery,
  useDeleteTransactionMutation,
} from '../store/services/dropShippingApi';
import { useDebouncedCustomerSearch } from '../hooks/useDebouncedCustomerSearch';
import { useDebouncedSupplierSearch } from '../hooks/useDebouncedSupplierSearch';
import { useGetProductsQuery } from '../store/services/productsApi';
import { SearchableDropdown } from '../components/SearchableDropdown';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { LoadingButton } from '../components/LoadingSpinner';
import { toast } from 'sonner';
import { PageHeader } from '../components/layout/PageHeader';
import { PageLayout } from '../components/layout/PageLayout';
import DateFilter from '../components/DateFilter';
import { formatDateForInput, getDatePresets } from '../utils/dateUtils';

const DropShipping = () => {
  // Supplier Section
  const [supplier, setSupplier] = useState(null);
  const [supplierSearchTerm, setSupplierSearchTerm] = useState('');
  const [supplierBalance, setSupplierBalance] = useState(0);
  const [billNumber, setBillNumber] = useState('');
  const [supplierDescription, setSupplierDescription] = useState('');
  const [supplierInvoiceAmount, setSupplierInvoiceAmount] = useState(0);
  const [supplierPaidAmount, setSupplierPaidAmount] = useState(0);

  // Customer Section
  const [customer, setCustomer] = useState(null);
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [customerBalance, setCustomerBalance] = useState(0);
  const [rateType, setRateType] = useState('wholesale');
  const [customerDescription, setCustomerDescription] = useState('');
  const [customerInvoiceAmount, setCustomerInvoiceAmount] = useState(0);
  const [customerReceivedAmount, setCustomerReceivedAmount] = useState(0);
  const [customerAmount, setCustomerAmount] = useState(0);

  // Product Section
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const debouncedProductSearch = useDebouncedValue(productSearchTerm, 300);
  const [quantity, setQuantity] = useState(1);
  const [supplierRate, setSupplierRate] = useState('');
  const [customerRate, setCustomerRate] = useState('');

  // Cart Items
  const [cartItems, setCartItems] = useState([]);

  // Date
  const [transactionDate, setTransactionDate] = useState(formatDateForInput(new Date()));

  // History list filters
  const presets = useMemo(() => getDatePresets(), []);
  const [listStartDate, setListStartDate] = useState(presets.today?.startDate || formatDateForInput(new Date()));
  const [listEndDate, setListEndDate] = useState(presets.today?.endDate || formatDateForInput(new Date()));
  const [listSearch, setListSearch] = useState('');
  const debouncedListSearch = useDebouncedValue(listSearch, 300);
  const [listPage, setListPage] = useState(1);

  const {
    suppliers: supplierList,
    isLoading: suppliersLoading,
    isFetching: suppliersFetching,
  } = useDebouncedSupplierSearch(supplierSearchTerm, { selectedSupplier: supplier, limit: 50 });

  const {
    customers,
    isLoading: customersLoading,
    isFetching: customersFetching,
  } = useDebouncedCustomerSearch(customerSearchTerm, { selectedCustomer: customer });

  const { data: productsData, isLoading: productsLoading } = useGetProductsQuery(
    {
      search: debouncedProductSearch || undefined,
      limit: 50,
      listMode: 'minimal',
    },
    { keepPreviousData: true }
  );
  const products = React.useMemo(() => {
    return productsData?.data?.products || productsData?.products || [];
  }, [productsData]);

  const listParams = useMemo(() => ({
    page: listPage,
    limit: 50,
    startDate: listStartDate || undefined,
    endDate: listEndDate || undefined,
    search: debouncedListSearch || undefined,
  }), [listPage, listStartDate, listEndDate, debouncedListSearch]);

  const {
    data: transactionsData,
    isLoading: listLoading,
    isFetching: listFetching,
  } = useGetTransactionsQuery(listParams);

  const transactions = transactionsData?.transactions || transactionsData?.data?.transactions || [];
  const pagination = transactionsData?.pagination || transactionsData?.data?.pagination || {};

  // Mutations
  const [createTransaction, { isLoading: creating }] = useCreateTransactionMutation();
  const [deleteTransaction, { isLoading: deleting }] = useDeleteTransactionMutation();

  const handleCreateTransaction = async (data) => {
    try {
      await createTransaction(data).unwrap();
      toast.success('Drop shipping saved — sales invoice & supplier bill posted (no stock deducted)');
      handleReset();
      setListPage(1);
    } catch (error) {
      toast.error(error?.data?.message || error?.message || 'Failed to create transaction');
    }
  };

  const handleDeleteTransaction = async (id) => {
    if (!id) return;
    if (!window.confirm('Delete this drop shipping transaction and reverse its accounting entries?')) return;
    try {
      await deleteTransaction(id).unwrap();
      toast.success('Drop shipping transaction deleted');
    } catch (error) {
      toast.error(error?.data?.message || error?.message || 'Failed to delete');
    }
  };

  // Handlers
  const handleSupplierSelect = (selectedSupplier) => {
    setSupplier(selectedSupplier);
    setSupplierSearchTerm(
      selectedSupplier?.companyName ||
        selectedSupplier?.company_name ||
        selectedSupplier?.name ||
        ''
    );
    setSupplierBalance(
      selectedSupplier.pendingBalance ?? selectedSupplier.pending_balance ?? 0
    );
  };

  const handleCustomerSelect = (selectedCustomer) => {
    setCustomer(selectedCustomer);
    setCustomerSearchTerm(
      selectedCustomer?.displayName ||
        selectedCustomer?.businessName ||
        selectedCustomer?.business_name ||
        selectedCustomer?.name ||
        ''
    );
    const receivables =
      selectedCustomer.pendingBalance ?? selectedCustomer.pending_balance ?? 0;
    const advance =
      selectedCustomer.advanceBalance ?? selectedCustomer.advance_balance ?? 0;
    setCustomerBalance(Number(receivables) - Number(advance));
  };

  const handleProductSelect = (product) => {
    setSelectedProduct(product);
    setProductSearchTerm(product.name || '');
    const cost =
      product.pricing?.cost ??
      product.costPrice ??
      product.cost_price ??
      0;
    const retail =
      product.pricing?.retail ??
      product.sellingPrice ??
      product.selling_price ??
      0;
    const wholesale =
      product.pricing?.wholesale ??
      product.wholesalePrice ??
      product.wholesale_price ??
      retail;

    setSupplierRate(cost);

    if (rateType === 'retail') {
      setCustomerRate(retail);
    } else if (rateType === 'wholesale') {
      setCustomerRate(wholesale);
    } else {
      setCustomerRate(wholesale);
    }
  };

  // Update customer rate when rate type changes
  useEffect(() => {
    if (!selectedProduct) return;
    const retail =
      selectedProduct.pricing?.retail ??
      selectedProduct.sellingPrice ??
      selectedProduct.selling_price ??
      0;
    const wholesale =
      selectedProduct.pricing?.wholesale ??
      selectedProduct.wholesalePrice ??
      selectedProduct.wholesale_price ??
      retail;
    if (rateType === 'retail') {
      setCustomerRate(retail);
    } else if (rateType === 'wholesale') {
      setCustomerRate(wholesale);
    }
  }, [rateType, selectedProduct]);

  const handleAddToCart = () => {
    if (!selectedProduct) {
      toast.error('Please select a product');
      return;
    }

    const supplierAmt = quantity * (supplierRate || 0);
    const customerAmt = quantity * (customerRate || 0);
    const profitAmt = customerAmt - supplierAmt;

    const newItem = {
      product: selectedProduct,
      quantity,
      supplierRate: supplierRate || 0,
      supplierAmount: supplierAmt,
      customerRate: customerRate || 0,
      customerAmount: customerAmt,
      profitAmount: profitAmt,
      profitMargin: customerAmt > 0 ? (profitAmt / customerAmt) * 100 : 0
    };

    setCartItems([...cartItems, newItem]);

    // Update totals
    const newSupplierTotal = [...cartItems, newItem].reduce((sum, item) => sum + item.supplierAmount, 0);
    const newCustomerTotal = [...cartItems, newItem].reduce((sum, item) => sum + item.customerAmount, 0);

    setSupplierInvoiceAmount(newSupplierTotal);
    setCustomerInvoiceAmount(newCustomerTotal);

    // Reset product selection
    setSelectedProduct(null);
    setProductSearchTerm('');
    setQuantity(1);
    setSupplierRate('');
    setCustomerRate('');
  };

  const handleRemoveItem = (index) => {
    const updatedItems = cartItems.filter((_, i) => i !== index);
    setCartItems(updatedItems);

    // Update totals
    const newSupplierTotal = updatedItems.reduce((sum, item) => sum + item.supplierAmount, 0);
    const newCustomerTotal = updatedItems.reduce((sum, item) => sum + item.customerAmount, 0);

    setSupplierInvoiceAmount(newSupplierTotal);
    setCustomerInvoiceAmount(newCustomerTotal);
  };

  const handleUpdateCartItem = (index, field, value) => {
    const updatedItems = cartItems.map((item, i) => {
      if (i === index) {
        const updatedItem = { ...item, [field]: value };

        // Recalculate amounts based on the changed field
        if (field === 'quantity' || field === 'supplierRate') {
          updatedItem.supplierAmount = updatedItem.quantity * updatedItem.supplierRate;
        }
        if (field === 'quantity' || field === 'customerRate') {
          updatedItem.customerAmount = updatedItem.quantity * updatedItem.customerRate;
        }

        // Recalculate profit
        updatedItem.profitAmount = updatedItem.customerAmount - updatedItem.supplierAmount;
        updatedItem.profitMargin = updatedItem.customerAmount > 0
          ? (updatedItem.profitAmount / updatedItem.customerAmount) * 100
          : 0;

        return updatedItem;
      }
      return item;
    });

    setCartItems(updatedItems);

    // Update totals
    const newSupplierTotal = updatedItems.reduce((sum, item) => sum + item.supplierAmount, 0);
    const newCustomerTotal = updatedItems.reduce((sum, item) => sum + item.customerAmount, 0);

    setSupplierInvoiceAmount(newSupplierTotal);
    setCustomerInvoiceAmount(newCustomerTotal);
  };

  const handleSave = () => {
    if (!supplier) {
      toast.error('Please select a supplier');
      return;
    }

    if (!customer) {
      toast.error('Please select a customer');
      return;
    }

    if (cartItems.length === 0) {
      toast.error('Please add at least one product');
      return;
    }

    const supplierId = supplier.id || supplier._id;
    const customerId = customer.id || customer._id;
    if (!supplierId || !customerId) {
      toast.error('Invalid supplier or customer selected');
      return;
    }

    const items = cartItems.map((item) => {
      const productId = item.product?.id || item.product?._id;
      return {
        product: productId,
        quantity: item.quantity,
        supplierRate: Number(item.supplierRate) || 0,
        customerRate: Number(item.customerRate) || 0,
        supplierAmount: Number(item.supplierAmount) || 0,
        customerAmount: Number(item.customerAmount) || 0,
        profitAmount: Number(item.profitAmount) || 0,
      };
    });

    if (items.some((i) => !i.product)) {
      toast.error('One or more cart products are missing an id');
      return;
    }

    const supplierTotal = items.reduce((sum, item) => sum + item.supplierAmount, 0);
    const customerTotal = items.reduce((sum, item) => sum + item.customerAmount, 0);

    const transactionData = {
      supplier: supplierId,
      customer: customerId,
      supplierInfo: {
        companyName: supplier.companyName || supplier.company_name || '',
        contactPerson:
          (typeof supplier.contactPerson === 'string'
            ? supplier.contactPerson
            : supplier.contactPerson?.name) ||
          supplier.contact_person ||
          '',
        email: supplier.email || '',
        phone: supplier.phone || '',
      },
      customerInfo: {
        displayName:
          customer.displayName ||
          customer.businessName ||
          customer.business_name ||
          customer.name ||
          '',
        businessName: customer.businessName || customer.business_name || '',
        email: customer.email || '',
        phone: customer.phone || '',
        businessType: customer.businessType || customer.business_type || '',
      },
      billNumber,
      supplierDescription,
      customerDescription,
      notes: customerDescription || supplierDescription || '',
      rateType,
      items,
      transactionDate,
      orderDate: transactionDate,
      subtotal: customerTotal,
      total: customerTotal,
      supplierTotal,
      profitAmount: customerTotal - supplierTotal,
      supplierPayment: {
        amount: Number(supplierPaidAmount) || 0,
        method:
          Number(supplierPaidAmount) >= supplierTotal && supplierTotal > 0
            ? 'cash'
            : 'account',
      },
      customerPayment: {
        amount: Number(customerReceivedAmount) || 0,
        method:
          Number(customerReceivedAmount) >= customerTotal && customerTotal > 0
            ? 'cash'
            : 'account',
      },
    };

    handleCreateTransaction(transactionData);
  };

  const handleReset = () => {
    setSupplier(null);
    setSupplierSearchTerm('');
    setSupplierBalance(0);
    setBillNumber('');
    setSupplierDescription('');
    setSupplierInvoiceAmount(0);
    setSupplierPaidAmount(0);

    setCustomer(null);
    setCustomerSearchTerm('');
    setCustomerBalance(0);
    setRateType('wholesale');
    setCustomerDescription('');
    setCustomerInvoiceAmount(0);
    setCustomerReceivedAmount(0);
    setCustomerAmount(0);

    setSelectedProduct(null);
    setProductSearchTerm('');
    setQuantity(1);
    setSupplierRate('');
    setCustomerRate('');

    setCartItems([]);
    setTransactionDate(formatDateForInput(new Date()));
  };

  return (
    <PageLayout>
      <PageHeader
        title="Drop Shipping"
        subtitle="Supplier ships to customer — no warehouse stock. Posts sales invoice + supplier bill to the ledger."
      />

      <div className="mb-4 max-w-xs">
        <DateFilter
          mode="single"
          label="Transaction Date"
          value={transactionDate}
          onChange={setTransactionDate}
          required
          size="sm"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Supplier Detail */}
        <div className="card">
          <div className="card-header">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center">
                <Building className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-blue-600" />
                Supplier Detail
              </h3>
              {supplier?.phone && (
                <div className="flex items-center space-x-1">
                  <Phone className="h-3 w-3 text-gray-400" />
                  <span className="text-xs sm:text-sm font-medium text-gray-700">{supplier.phone}</span>
                </div>
              )}
            </div>
          </div>
          <div className="card-content space-y-4">
            <div>
              <div className="flex items-center gap-4 mb-2 flex-wrap">
                <label className="text-xs sm:text-sm font-medium text-gray-700">Supplier</label>
                {supplier && (
                  <div className="flex items-center space-x-1 whitespace-nowrap">
                    <span className="text-xs text-gray-500">Outstanding Balance:</span>
                    <span className={`text-sm font-medium ${(supplierBalance || 0) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {Math.round(supplierBalance || 0)}
                    </span>
                  </div>
                )}
              </div>
              <SearchableDropdown
                placeholder="Select supplier..."
                items={supplierList}
                onSelect={handleSupplierSelect}
                onSearch={setSupplierSearchTerm}
                loading={suppliersLoading || suppliersFetching}
                serverSideSearch
                displayKey={(s) => s.companyName || s.company_name || s.name || 'Supplier'}
                selectedItem={supplier}
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Bill No</label>
              <Input
                type="text"
                value={billNumber}
                onChange={(e) => setBillNumber(e.target.value)}
                placeholder="Enter bill number"
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Description</label>
              <Textarea
                value={supplierDescription}
                onChange={(e) => setSupplierDescription(e.target.value)}
                rows={2}
                placeholder="Supplier description"
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Invoice Amount</label>
              <Input
                type="number"
                value={supplierInvoiceAmount}
                className="bg-yellow-50 border-yellow-200"
                disabled
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Paid Amount</label>
              <Input
                type="number"
                value={supplierPaidAmount}
                onChange={(e) => setSupplierPaidAmount(parseFloat(e.target.value) || 0)}
                placeholder="0"
              />
            </div>
          </div>
        </div>

        {/* Customer Detail */}
        <div className="card">
          <div className="card-header">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center">
                <User className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-green-600" />
                Customer Detail
              </h3>
              {customer?.phone && (
                <div className="flex items-center space-x-1">
                  <Phone className="h-3 w-3 text-gray-400" />
                  <span className="text-xs sm:text-sm font-medium text-gray-700">{customer.phone}</span>
                </div>
              )}
            </div>
          </div>
          <div className="card-content space-y-4">
            <div>
              <div className="flex items-center gap-4 mb-2 flex-wrap">
                <label className="text-xs sm:text-sm font-medium text-gray-700">Customer</label>
                {customer && (() => {
                  const netBalance = customerBalance || 0;
                  const isPayable = netBalance < 0;
                  const isReceivable = netBalance > 0;
                  const hasBalance = Math.abs(netBalance) > 0;
                  const currentBalance = customer.currentBalance || 0;
                  const pendingBalance = customer.pendingBalance || 0;
                  const totalOutstanding = currentBalance;
                  const creditLimit = customer.creditLimit || 0;
                  const availableCredit = creditLimit > 0 ? creditLimit - totalOutstanding : 0;

                  return (
                    <div className="flex items-center gap-x-4 gap-y-1 flex-wrap">
                      {hasBalance && (
                        <div className="flex items-center space-x-1 whitespace-nowrap">
                          <span className="text-xs text-gray-500">{isPayable ? 'Payables:' : 'Receivables:'}</span>
                          <span className={`text-sm font-medium ${isPayable ? 'text-red-600' : isReceivable ? 'text-green-600' : 'text-gray-600'
                            }`}>
                            {Math.abs(netBalance).toFixed(2)}
                          </span>
                        </div>
                      )}
                      {creditLimit > 0 && (
                        <>
                          <div className="flex items-center space-x-1 whitespace-nowrap">
                            <span className="text-xs text-gray-500">Credit Limit:</span>
                            <span className={`text-sm font-medium ${totalOutstanding >= creditLimit * 0.9
                                ? 'text-red-600'
                                : totalOutstanding >= creditLimit * 0.7
                                  ? 'text-yellow-600'
                                  : 'text-blue-600'
                              }`}>
                              {creditLimit.toFixed(2)}
                            </span>
                            {totalOutstanding >= creditLimit * 0.9 && (
                              <span className="text-xs text-red-600 font-bold ml-1">⚠️</span>
                            )}
                          </div>
                          <div className="flex items-center space-x-1 whitespace-nowrap">
                            <span className="text-xs text-gray-500">Available Credit:</span>
                            <span className={`text-sm font-medium ${availableCredit <= creditLimit * 0.1
                                ? 'text-red-600'
                                : availableCredit <= creditLimit * 0.3
                                  ? 'text-yellow-600'
                                  : 'text-green-600'
                              }`}>
                              {availableCredit.toFixed(2)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })()}
              </div>
              <SearchableDropdown
                placeholder="Select customer..."
                items={customers}
                onSelect={handleCustomerSelect}
                onSearch={setCustomerSearchTerm}
                value={customerSearchTerm}
                loading={customersLoading || customersFetching}
                serverSideSearch
                emptyMessage="No customers found"
                displayKey={(customer) => customer.displayName || customer.name}
                selectedItem={customer}
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Rate</label>
              <select
                value={rateType}
                onChange={(e) => setRateType(e.target.value)}
                className="input"
              >
                <option value="retail">Retail Price</option>
                <option value="wholesale">Wholesale Price</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Description</label>
              <Textarea
                value={customerDescription}
                onChange={(e) => setCustomerDescription(e.target.value)}
                rows={2}
                placeholder="Customer description"
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Invoice Amount</label>
              <Input
                type="number"
                value={customerInvoiceAmount}
                className="bg-yellow-50 border-yellow-200"
                disabled
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Received Amount</label>
              <Input
                type="number"
                value={customerReceivedAmount}
                onChange={(e) => setCustomerReceivedAmount(parseFloat(e.target.value) || 0)}
                placeholder="0"
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Customer Amount</label>
              <Input
                type="number"
                value={customerAmount}
                onChange={(e) => setCustomerAmount(parseFloat(e.target.value) || 0)}
                placeholder="0"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Product Details */}
      <div className="card mt-6">
        <div className="card-header">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center">
            <Package className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-purple-600" />
            Product Details
          </h3>
        </div>
        <div className="card-content space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3 sm:gap-4 items-end">
            <div className="sm:col-span-2 xl:col-span-4 min-w-0">
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Product</label>
              <div className="flex gap-2 items-end">
                <div className="flex-1 min-w-0">
                  <SearchableDropdown
                    placeholder="Search or select product..."
                    items={products}
                    onSelect={handleProductSelect}
                    onSearch={setProductSearchTerm}
                    loading={productsLoading}
                    serverSideSearch
                    displayKey={(product) => product.name}
                    selectedItem={selectedProduct}
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="default"
                  className="shrink-0 h-10 w-10 p-0 flex items-center justify-center"
                  title="Clear product"
                  onClick={() => {
                    setSelectedProduct(null);
                    setProductSearchTerm('');
                    setSupplierRate('');
                    setCustomerRate('');
                    setQuantity(1);
                  }}
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="xl:col-span-1 min-w-0">
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Quantity</label>
              <Input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
                min={1}
              />
            </div>
            <div className="xl:col-span-1 min-w-0">
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Supplier Rate</label>
              <Input
                type="number"
                value={supplierRate}
                onChange={(e) => setSupplierRate(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="xl:col-span-2 min-w-0">
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Supplier Amount</label>
              <Input
                type="number"
                value={quantity * (Number(supplierRate) || 0)}
                className="bg-gray-50"
                disabled
              />
            </div>
            <div className="xl:col-span-1 min-w-0">
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Customer Rate</label>
              <Input
                type="number"
                value={customerRate}
                onChange={(e) => setCustomerRate(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="xl:col-span-2 min-w-0">
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Customer Amount</label>
              <Input
                type="number"
                value={quantity * (Number(customerRate) || 0)}
                className="bg-gray-50"
                disabled
              />
            </div>
            <div className="xl:col-span-1 min-w-0">
              <Button
                type="button"
                onClick={handleAddToCart}
                variant="default"
                size="default"
                className="w-full bg-black text-white hover:bg-gray-900 border-black flex items-center justify-center gap-2"
                disabled={!selectedProduct}
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Cart Items */}
      {cartItems.length > 0 && (
        <div className="card mt-6">
          <div className="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900">Product List</h3>
            <p className="text-xs sm:text-sm text-gray-500">
              {cartItems.length} item{cartItems.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="card-content p-0 sm:p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-y border-gray-200">
                    <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 w-14">#</th>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Product</th>
                    <th className="px-3 py-2.5 text-center text-xs font-semibold uppercase tracking-wide text-gray-500 w-24">Qty</th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-gray-500 w-28">Supplier Rate</th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-gray-500 w-28">Supplier Amt</th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-gray-500 w-28">Customer Rate</th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-gray-500 w-28">Customer Amt</th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-gray-500 w-24">Profit</th>
                    <th className="px-3 py-2.5 text-center text-xs font-semibold uppercase tracking-wide text-gray-500 w-16">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {cartItems.map((item, index) => {
                    const profit = Number(item.customerAmount || 0) - Number(item.supplierAmount || 0);
                    return (
                      <tr key={index} className="border-b border-gray-100 hover:bg-gray-50/80">
                        <td className="px-3 py-2.5 text-sm text-gray-500 tabular-nums">{index + 1}</td>
                        <td className="px-3 py-2.5 text-sm font-medium text-gray-900">
                          {item.product?.name || 'Product'}
                        </td>
                        <td className="px-3 py-2.5">
                          <Input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => {
                              const newQuantity = parseFloat(e.target.value) || 1;
                              if (newQuantity <= 0) {
                                handleRemoveItem(index);
                              } else {
                                handleUpdateCartItem(index, 'quantity', newQuantity);
                              }
                            }}
                            className="h-9 text-center tabular-nums mx-auto max-w-[5.5rem]"
                            min="1"
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <Input
                            type="number"
                            step="0.01"
                            value={item.supplierRate}
                            onChange={(e) => handleUpdateCartItem(index, 'supplierRate', parseFloat(e.target.value) || 0)}
                            className="h-9 text-right tabular-nums ml-auto max-w-[7rem]"
                            min="0"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-sm text-right tabular-nums text-gray-800 font-medium">
                          {Number(item.supplierAmount || 0).toFixed(2)}
                        </td>
                        <td className="px-3 py-2.5">
                          <Input
                            type="number"
                            step="0.01"
                            value={item.customerRate}
                            onChange={(e) => handleUpdateCartItem(index, 'customerRate', parseFloat(e.target.value) || 0)}
                            className="h-9 text-right tabular-nums ml-auto max-w-[7rem]"
                            min="0"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-sm text-right tabular-nums text-gray-800 font-medium">
                          {Number(item.customerAmount || 0).toFixed(2)}
                        </td>
                        <td className={`px-3 py-2.5 text-sm text-right tabular-nums font-semibold ${profit >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                          {profit.toFixed(2)}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            title="Remove item"
                            onClick={() => handleRemoveItem(index)}
                            className="h-8 w-8 p-0 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 border-t border-gray-200">
                    <td colSpan={4} className="px-3 py-3 text-sm font-semibold text-gray-700 text-right">
                      Totals
                    </td>
                    <td className="px-3 py-3 text-sm font-bold text-right tabular-nums text-gray-900">
                      {cartItems.reduce((s, i) => s + Number(i.supplierAmount || 0), 0).toFixed(2)}
                    </td>
                    <td className="px-3 py-3" />
                    <td className="px-3 py-3 text-sm font-bold text-right tabular-nums text-gray-900">
                      {cartItems.reduce((s, i) => s + Number(i.customerAmount || 0), 0).toFixed(2)}
                    </td>
                    <td className="px-3 py-3 text-sm font-bold text-right tabular-nums text-green-700">
                      {cartItems
                        .reduce(
                          (s, i) => s + (Number(i.customerAmount || 0) - Number(i.supplierAmount || 0)),
                          0
                        )
                        .toFixed(2)}
                    </td>
                    <td className="px-3 py-3" />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-6 flex flex-col sm:flex-row gap-3 sm:gap-4">
        <LoadingButton
          onClick={handleSave}
          isLoading={creating}
          variant="default"
          size="default"
          className="bg-black text-white hover:bg-gray-900 border-black flex items-center justify-center gap-2 w-full sm:w-auto"
        >
          <Save className="h-4 w-4" />
          Save
        </LoadingButton>

        <Button
          onClick={handleReset}
          variant="secondary"
          size="default"
          className="flex items-center justify-center gap-2 w-full sm:w-auto"
        >
          <RefreshCw className="h-4 w-4" />
          Reset
        </Button>
      </div>

      {/* Transaction history */}
      <div className="card mt-8">
        <div className="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900">Drop Shipping Records</h3>
          <div className="flex flex-col sm:flex-row gap-2 sm:items-end w-full sm:w-auto">
            <div className="min-w-[220px] sm:min-w-[280px]">
              <DateFilter
                startDate={listStartDate}
                endDate={listEndDate}
                onDateChange={(start, end) => {
                  setListStartDate(start);
                  setListEndDate(end);
                  setListPage(1);
                }}
                showPresets={false}
                size="sm"
              />
            </div>
            <div className="relative min-w-[180px]">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                className="pl-8 h-9"
                placeholder="Search DS / party..."
                value={listSearch}
                onChange={(e) => {
                  setListSearch(e.target.value);
                  setListPage(1);
                }}
              />
            </div>
          </div>
        </div>
        <div className="card-content">
          {(listLoading || listFetching) && (
            <p className="text-sm text-gray-500 py-4">Loading records...</p>
          )}
          {!listLoading && transactions.length === 0 && (
            <p className="text-sm text-gray-500 py-4">No drop shipping records for this date range.</p>
          )}
          {transactions.length > 0 && (
            <div className="table-scroll">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-700">DS No</th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-700">Date</th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-700">Supplier</th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-700">Customer</th>
                    <th className="px-2 py-2 text-right text-xs font-medium text-gray-700">Supplier Total</th>
                    <th className="px-2 py-2 text-right text-xs font-medium text-gray-700">Customer Total</th>
                    <th className="px-2 py-2 text-right text-xs font-medium text-gray-700">Profit</th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-700">Status</th>
                    <th className="px-2 py-2 text-right text-xs font-medium text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((row) => {
                    const id = row.id || row._id;
                    const supplierInfo = typeof row.supplier_info === 'string'
                      ? (() => { try { return JSON.parse(row.supplier_info); } catch { return {}; } })()
                      : (row.supplier_info || row.supplierInfo || {});
                    const customerInfo = typeof row.customer_info === 'string'
                      ? (() => { try { return JSON.parse(row.customer_info); } catch { return {}; } })()
                      : (row.customer_info || row.customerInfo || {});
                    const orderDate = row.order_date || row.orderDate;
                    const dateLabel = orderDate
                      ? formatDateForInput(new Date(orderDate))
                      : '—';
                    return (
                      <tr key={id} className="border-b hover:bg-gray-50">
                        <td className="px-2 py-2 text-xs font-medium">
                          {row.transaction_number || row.transactionNumber}
                        </td>
                        <td className="px-2 py-2 text-xs">{dateLabel}</td>
                        <td className="px-2 py-2 text-xs">
                          {supplierInfo.companyName || supplierInfo.company_name || '—'}
                        </td>
                        <td className="px-2 py-2 text-xs">
                          {customerInfo.displayName || customerInfo.businessName || customerInfo.business_name || '—'}
                        </td>
                        <td className="px-2 py-2 text-xs text-right">
                          {Number(row.supplier_total ?? row.supplierTotal ?? 0).toFixed(2)}
                        </td>
                        <td className="px-2 py-2 text-xs text-right">
                          {Number(row.total ?? 0).toFixed(2)}
                        </td>
                        <td className="px-2 py-2 text-xs text-right text-green-700">
                          {Number(row.profit_amount ?? row.profitAmount ?? 0).toFixed(2)}
                        </td>
                        <td className="px-2 py-2 text-xs capitalize">{row.status || '—'}</td>
                        <td className="px-2 py-2 text-right">
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() => handleDeleteTransaction(id)}
                            className="text-red-600 hover:text-red-800 disabled:opacity-50"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4 inline" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {(pagination.pages > 1 || pagination.total > (pagination.limit || 50)) && (
            <div className="flex items-center justify-between mt-3 text-sm text-gray-600">
              <span>Total: {pagination.total || transactions.length}</span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={listPage <= 1}
                  onClick={() => setListPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </Button>
                <span className="self-center">
                  Page {pagination.current || listPage} / {pagination.pages || 1}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={(pagination.current || listPage) >= (pagination.pages || 1)}
                  onClick={() => setListPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default DropShipping;

