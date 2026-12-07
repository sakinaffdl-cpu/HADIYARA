import { useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Eye, X } from 'lucide-react';
import { LuxuryImage } from '../../components/LuxuryImage';
import { db } from '../../lib/firebase';
import { handleFirestoreError, OperationType } from '../../lib/firestoreError';
import { formatCurrency, formatDate } from '../../lib/formatters';
import type { Order, OrderStatus } from '../../types/ecommerce';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function AdminOrdersSection({ orders }: { orders: Order[] }) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filteredOrders =
    statusFilter === 'ALL'
      ? orders
      : orders.filter((o) => o.orderStatus === statusFilter);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        orderStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-3xl text-[#2B211B]">Order Management</h2>
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', ...ORDER_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs border cursor-pointer ${
                statusFilter === status
                  ? 'bg-[#2B211B] text-[#FAF8F5] border-[#2B211B]'
                  : 'bg-[#FAF8F5] text-[#5C4F45] border-[#DED5C9]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="border border-[#E4DDD3] bg-[#F3EFE8] p-10 text-center text-sm text-[#7D7065]">
          No customer orders match this status filter yet.
        </div>
      ) : (
        <div className="border border-[#E4DDD3] bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F3EFE8] border-b border-[#E4DDD3] text-xs uppercase tracking-wider text-[#5C4F45]">
              <tr>
                <th className="py-3.5 px-4">Order ID</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Items & Colours</th>
                <th className="py-3.5 px-4">Total</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4">Order Status</th>
                <th className="py-3.5 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE2]">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-[#FAF8F5]">
                  <td className="py-3.5 px-4 font-mono text-xs font-medium text-[#2B211B]">
                    {order.orderNumber}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-[#2B211B]">{order.customerName}</div>
                    <div className="text-xs text-[#7D7065]">{order.email}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#5C4F45] whitespace-nowrap">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="space-y-1">
                      {order.items.map((item, i) => (
                        <div key={i} className="text-xs text-[#4A3E36] flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-[#CFC5B8] shrink-0"
                            style={{ backgroundColor: item.colorCode }}
                          />
                          <span className="truncate max-w-[200px]">
                            {item.productName} ({item.colorName}) × {item.quantity}
                          </span>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-semibold tabular-nums whitespace-nowrap">
                    {formatCurrency(order.totalAmount)}
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    <div>{order.paymentMethod}</div>
                    <div className="text-[#7D7065] capitalize">{order.paymentStatus}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={order.orderStatus}
                      disabled={updatingId === order.id}
                      onChange={(e) =>
                        void handleStatusChange(order.id, e.target.value as OrderStatus)
                      }
                      aria-label={`Order status for ${order.orderNumber}`}
                      className="border border-[#DED5C9] bg-[#FAF8F5] px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#2B211B] cursor-pointer"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="p-1.5 text-[#5C4F45] hover:text-[#2B211B] cursor-pointer"
                      aria-label={`Inspect order ${order.orderNumber}`}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#2B211B]/50 backdrop-blur-xs"
            onClick={() => setSelectedOrder(null)}
          />
          <div className="relative z-10 max-w-2xl w-full bg-[#FAF8F5] border border-[#E4DDD3] p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl">
            <div className="flex items-start justify-between pb-4 border-b border-[#E4DDD3]">
              <div>
                <p className="font-mono text-xs text-[#7D7065]">
                  Order #{selectedOrder.orderNumber}
                </p>
                <h3 className="font-serif text-2xl text-[#2B211B]">
                  {selectedOrder.customerName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1 text-[#5C4F45] hover:text-[#2B211B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#7D7065] mb-1">
                  Shipping Address
                </p>
                <p className="text-[#2B211B]">
                  {selectedOrder.shippingAddress.line1}
                  {selectedOrder.shippingAddress.line2
                    ? `, ${selectedOrder.shippingAddress.line2}`
                    : ''}
                  <br />
                  {selectedOrder.shippingAddress.city},{' '}
                  {selectedOrder.shippingAddress.state}{' '}
                  {selectedOrder.shippingAddress.pinCode}
                  <br />
                  {selectedOrder.shippingAddress.country}
                </p>
                <p className="text-xs text-[#5C4F45] mt-1">
                  Phone: {selectedOrder.phone}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-[#7D7065] mb-1">
                  Payment & Status
                </p>
                <p>Method: {selectedOrder.paymentMethod}</p>
                <p className="capitalize">Payment Status: {selectedOrder.paymentStatus}</p>
                <p>Order Status: {selectedOrder.orderStatus}</p>
                {selectedOrder.razorpayPaymentId && (
                  <p className="font-mono text-xs text-[#7D7065] mt-1">
                    RZP ID: {selectedOrder.razorpayPaymentId}
                  </p>
                )}
              </div>
            </div>

            <div className="divide-y divide-[#EFEAE2] border-y border-[#E4DDD3]">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center gap-4">
                  <div className="w-14 h-12 bg-[#F3EFE8] border border-[#E4DDD3] shrink-0 overflow-hidden">
                    <LuxuryImage
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-[#2B211B]">{item.productName}</p>
                    <p className="text-xs text-[#7D7065]">
                      Colour: {item.colorName} · Qty {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-medium text-sm tabular-nums">
                    {formatCurrency(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="text-sm space-y-1.5">
              <div className="flex justify-between text-[#5C4F45]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatCurrency(selectedOrder.subtotal)}</span>
              </div>
              {selectedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-[#4B533E]">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatCurrency(selectedOrder.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5C4F45]">
                <span>Shipping</span>
                <span className="tabular-nums">{formatCurrency(selectedOrder.shippingFee)}</span>
              </div>
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-[#E4DDD3]">
                <span>Total</span>
                <span className="tabular-nums">{formatCurrency(selectedOrder.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
