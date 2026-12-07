import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowLeft,
  Edit3,
  LayoutDashboard,
  Package,
  Plus,
  Settings,
  Shield,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { LuxuryImage } from '../../components/LuxuryImage';
import { useAuth } from '../../contexts/AuthContext';
import { useStore } from '../../contexts/StoreContext';
import { db } from '../../lib/firebase';
import { handleFirestoreError, OperationType } from '../../lib/firestoreError';
import { formatCurrency, formatDate } from '../../lib/formatters';
import type { Coupon, Order, Product, UserProfile } from '../../types/ecommerce';
import {
  AdminCategoriesPanel,
  AdminCouponsPanel,
  AdminCustomersPanel,
  AdminSettingsPanel,
} from './AdminCatalogPanels';
import { AdminOrdersSection } from './AdminOrdersSection';
import { AdminProductEditorModal } from './AdminProductEditorModal';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'coupons'
  | 'settings';

export function AdminDashboardPage() {
  const { user, isAdmin, authReady, signInWithGoogle } = useAuth();
  const { products, categories, settings, seedFirestoreCatalog } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(
    undefined
  );

  useEffect(() => {
    if (!isAdmin) return;

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders')),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Order), id: d.id }))
          .sort((a, b) => {
            const ta =
              a.createdAt &&
              typeof (a.createdAt as { toMillis?: () => number }).toMillis === 'function'
                ? (a.createdAt as { toMillis: () => number }).toMillis()
                : 0;
            const tb =
              b.createdAt &&
              typeof (b.createdAt as { toMillis?: () => number }).toMillis === 'function'
                ? (b.createdAt as { toMillis: () => number }).toMillis()
                : 0;
            return tb - ta;
          });
        setOrders(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const unsubUsers = onSnapshot(
      query(collection(db, 'users')),
      (snap) => {
        setCustomers(snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    const unsubCoupons = onSnapshot(
      query(collection(db, 'coupons')),
      (snap) => {
        setCoupons(snap.docs.map((d) => ({ ...(d.data() as Coupon), id: d.id })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'coupons')
    );

    return () => {
      unsubOrders();
      unsubUsers();
      unsubCoupons();
    };
  }, [isAdmin]);

  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
    const pendingOrders = orders.filter((o) => o.orderStatus === 'Pending').length;
    const lowStockItems: { product: Product; colorName: string; stock: number }[] = [];
    for (const p of products) {
      for (const v of p.variations) {
        if (v.stock <= 5) {
          lowStockItems.push({ product: p, colorName: v.colorName, stock: v.stock });
        }
      }
    }
    return {
      totalRevenue,
      totalOrders: orders.length,
      totalProducts: products.length,
      totalCustomers: customers.length,
      pendingOrders,
      lowStockItems,
    };
  }, [orders, products, customers]);

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteDoc(doc(db, 'products', productId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
    }
  };

  const handleTogglePublish = async (product: Product) => {
    try {
      await updateDoc(doc(db, 'products', product.id), {
        isPublished: !product.isPublished,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${product.id}`);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center text-sm text-[#7D7065]">
        Verifying Atelier Session...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-[#E4DDD3] bg-[#F3EFE8] p-8 text-center space-y-5">
          <Shield className="w-10 h-10 text-[#5D6351] mx-auto stroke-[1.5]" />
          <h1 className="font-serif text-3xl text-[#2B211B]">
            Atelier Admin Access
          </h1>
          {!user ? (
            <>
              <p className="text-sm text-[#5C4F45]">
                Sign in with your verified administrator Google account to manage handbags, colour variations, inventory, and orders.
              </p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full py-3.5 bg-[#2B211B] text-[#FAF8F5] text-xs uppercase tracking-widest cursor-pointer hover:bg-[#3F3129]"
              >
                Sign In with Google
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-[#5C4F45]">
                Signed in as <strong>{user.email}</strong>. This account does not have administrator privileges.
              </p>
              <Link
                to="/"
                className="inline-block px-6 py-3 bg-[#2B211B] text-[#FAF8F5] text-xs uppercase tracking-widest"
              >
                Return to Storefront
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Shades', icon: ShoppingBag },
    { id: 'categories', label: 'Categories', icon: Package },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'settings', label: 'Storefront Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#231B16] text-[#EDE6DA] shrink-0 flex flex-col justify-between">
        <div>
          <div className="px-6 py-6 border-b border-[#3A2E27]">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#B5A798]">
              Atelier Console
            </p>
            <h1 className="font-serif text-2xl text-[#FAF8F5] mt-1">
              {settings.brandName}
            </h1>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-3 px-4 py-2.5 text-xs tracking-wide whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FAF8F5] text-[#231B16] font-medium'
                      : 'text-[#C7BCB0] hover:bg-[#322720] hover:text-[#FAF8F5]'
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[1.6]" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-5 border-t border-[#3A2E27] hidden lg:block space-y-3">
          <p className="text-xs text-[#9C8F82] truncate">{user.email}</p>
          <Link
            to="/"
            className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#FAF8F5] hover:text-[#D5C1A8]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Live Storefront
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 sm:p-10 max-w-7xl w-full mx-auto">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#5D6351]">
                  Atelier Analytics
                </p>
                <h2 className="font-serif text-3xl text-[#2B211B]">
                  Dashboard Overview
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-5 py-2.5 bg-[#2B211B] text-[#FAF8F5] text-xs uppercase tracking-widest inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Handbag
              </button>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
              {[
                { label: 'Total Revenue', value: formatCurrency(metrics.totalRevenue) },
                { label: 'Total Orders', value: String(metrics.totalOrders) },
                { label: 'Products', value: String(metrics.totalProducts) },
                { label: 'Customers', value: String(metrics.totalCustomers) },
                { label: 'Pending Orders', value: String(metrics.pendingOrders) },
                { label: 'Low Stock Shades', value: String(metrics.lowStockItems.length) },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="border border-[#E4DDD3] bg-white p-4"
                >
                  <p className="text-[11px] uppercase tracking-wider text-[#7D7065]">
                    {kpi.label}
                  </p>
                  <p className="font-serif text-2xl font-medium text-[#2B211B] mt-2 tabular-nums">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Recent Orders & Low Stock */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 border border-[#E4DDD3] bg-white p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-2xl text-[#2B211B]">Recent Orders</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs uppercase tracking-wider underline cursor-pointer"
                  >
                    Manage All
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="text-sm text-[#7D7065]">No orders placed yet.</p>
                ) : (
                  <div className="divide-y divide-[#EFEAE2]">
                    {orders.slice(0, 5).map((o) => (
                      <div key={o.id} className="py-3 flex items-center justify-between text-sm">
                        <div>
                          <p className="font-mono text-xs font-medium text-[#2B211B]">
                            #{o.orderNumber} · {o.customerName}
                          </p>
                          <p className="text-xs text-[#7D7065]">
                            {formatDate(o.createdAt)} · {o.orderStatus}
                          </p>
                        </div>
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(o.totalAmount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 border border-[#E4DDD3] bg-[#F3EFE8] p-6 space-y-4">
                <h3 className="font-serif text-2xl text-[#2B211B] flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-[#9A6324]" />
                  Low Stock Alerts
                </h3>
                {metrics.lowStockItems.length === 0 ? (
                  <p className="text-sm text-[#5C4F45]">
                    All colour variations have healthy inventory (&gt; 5 units).
                  </p>
                ) : (
                  <div className="space-y-3">
                    {metrics.lowStockItems.map((entry, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-xs border-b border-[#DED5C9] pb-2"
                      >
                        <div>
                          <p className="font-medium text-[#2B211B]">
                            {entry.product.name}
                          </p>
                          <p className="text-[#7D7065]">Shade: {entry.colorName}</p>
                        </div>
                        <span className="font-mono font-semibold text-[#8E3B2E] tabular-nums">
                          {entry.stock} left
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-serif text-3xl text-[#2B211B]">
                Products & Colour Variations
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-5 py-2.5 bg-[#2B211B] text-[#FAF8F5] text-xs uppercase tracking-widest inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Product
              </button>
            </div>

            <div className="border border-[#E4DDD3] bg-white overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F3EFE8] border-b border-[#E4DDD3] text-xs uppercase tracking-wider text-[#5C4F45]">
                  <tr>
                    <th className="py-3.5 px-4">Product</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Price</th>
                    <th className="py-3.5 px-4">Colour Variations</th>
                    <th className="py-3.5 px-4">Total Stock</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE2]">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-[#FAF8F5]">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-10 bg-[#F3EFE8] border border-[#E4DDD3] shrink-0 overflow-hidden">
                            <LuxuryImage
                              src={product.variations?.[0]?.images?.[0] || ''}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <div className="font-medium text-[#2B211B]">{product.name}</div>
                            <div className="text-[11px] text-[#7D7065]">
                              {product.isBestseller ? 'Bestseller · ' : ''}
                              {product.isNewArrival ? 'New Arrival' : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#5C4F45]">
                        {product.categoryName}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums">
                        <div className="font-medium">
                          {formatCurrency(product.discountPrice || product.price)}
                        </div>
                        {product.discountPrice && (
                          <div className="text-xs text-[#8C7E70] line-through">
                            {formatCurrency(product.price)}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-2">
                          {product.variations.map((v) => (
                            <span
                              key={v.variationId}
                              className="inline-flex items-center gap-1.5 text-xs text-[#4A3E36]"
                            >
                              <span
                                className="w-3 h-3 rounded-full border border-[#CFC5B8]"
                                style={{ backgroundColor: v.colorCode }}
                              />
                              {v.colorName} ({v.stock})
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 tabular-nums font-medium">
                        {product.totalStock}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => void handleTogglePublish(product)}
                          className={`text-xs underline cursor-pointer ${
                            product.isPublished ? 'text-[#4B533E]' : 'text-[#8C7E70]'
                          }`}
                        >
                          {product.isPublished ? 'Published' : 'Draft'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingProduct(product)}
                          aria-label={`Edit ${product.name}`}
                          className="p-1.5 text-[#2B211B] hover:text-[#5D6351] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(product.id)}
                          aria-label={`Delete ${product.name}`}
                          className="p-1.5 text-[#8E3B2E] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'categories' && (
          <AdminCategoriesPanel categories={categories} />
        )}

        {activeTab === 'orders' && <AdminOrdersSection orders={orders} />}

        {activeTab === 'customers' && (
          <AdminCustomersPanel customers={customers} orders={orders} />
        )}

        {activeTab === 'coupons' && <AdminCouponsPanel coupons={coupons} />}

        {activeTab === 'settings' && (
          <AdminSettingsPanel
            settings={settings}
            onReseed={() => seedFirestoreCatalog(true)}
          />
        )}
      </main>

      {editingProduct !== undefined && (
        <AdminProductEditorModal
          product={editingProduct}
          categories={categories}
          onClose={() => setEditingProduct(undefined)}
        />
      )}
    </div>
  );
}
