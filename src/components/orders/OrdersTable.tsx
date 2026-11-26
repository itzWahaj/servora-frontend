"use client";

import React, { useState, useMemo } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  createColumnHelper,
  flexRender,
  SortingState,
} from "@tanstack/react-table";
import {
  Search,
  Eye,
  ArrowUpDown,
  Clock,
  Star,
} from "lucide-react";
import { useRestaurant } from "@/lib/store";
import {
  formatCurrency,
  formatDateTime,
  getStatusColor,
  getStatusLabel,
} from "@/lib/utils";
import { paymentMethodLabel } from "@/lib/payment-types";
import { Order } from "@/types";

const columnHelper = createColumnHelper<Order>();

export function OrdersTable() {
  const { orders, setSelectedOrderId } = useRestaurant();
  const [globalFilter, setGlobalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "placed_at", desc: true },
  ]);

  const filteredData = useMemo(() => {
    if (statusFilter === "all") return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("order_number", {
        header: "Order #",
        cell: (info) => (
          <span className="font-bold font-mono text-[#2B1A15] text-sm">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor((row) => row.customer?.name || "Guest", {
        id: "customer_name",
        header: "Customer",
        cell: (info) => {
          const row = info.row.original;
          return (
            <div>
              <p className="font-semibold text-[#2B1A15] text-sm">
                {info.getValue()}
              </p>
              <p className="text-xs text-[#806D63]">
                {row.customer?.phone || "—"}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor("placed_at", {
        header: "Placed",
        cell: (info) => (
          <div className="flex items-center gap-1.5 text-xs text-[#2B1A15]">
            <Clock className="w-3.5 h-3.5 text-[#806D63]" />
            <span>{formatDateTime(info.getValue())}</span>
          </div>
        ),
      }),
      columnHelper.accessor("items", {
        header: "Items",
        cell: (info) => {
          const items = info.getValue() || [];
          return (
            <div className="text-xs text-[#806D63] max-w-xs truncate">
              {items.map((i) => `${i.quantity}x ${i.item_name}`).join(", ") ||
                "—"}
            </div>
          );
        },
      }),
      columnHelper.accessor("total", {
        header: "Total",
        cell: (info) => {
          const row = info.row.original;
          return (
            <div>
              <span className="font-mono font-bold text-[#3A2018] text-sm">
                {formatCurrency(info.getValue())}
              </span>
              <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] font-semibold text-[#806D63]">
                {(row.tax_amount || 0) > 0 ? (
                  <span>Tax {formatCurrency(row.tax_amount)}</span>
                ) : null}
                {(row.delivery_fee || 0) > 0 ? (
                  <span>Delivery {formatCurrency(row.delivery_fee)}</span>
                ) : null}
                {(row.tip_amount || 0) > 0 ? (
                  <span className="text-[#D9A51C]">
                    Tip {formatCurrency(row.tip_amount)}
                  </span>
                ) : null}
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor((row) => row.rating?.score || 0, {
        id: "rating",
        header: "Rating",
        cell: (info) => {
          const score = info.getValue();
          if (!score) {
            return <span className="text-xs text-[#806D63]">—</span>;
          }
          return (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3A2018]">
              <Star className="w-3.5 h-3.5 text-[#D9A51C] fill-[#D9A51C]" />
              {score}
            </span>
          );
        },
      }),
      columnHelper.accessor("payment_method", {
        header: "Payment",
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="text-xs">
              <span className="font-semibold text-[#2B1A15]">
                {paymentMethodLabel(info.getValue())}
              </span>
              <span
                className={`ml-2 text-[10px] px-1.5 py-0.5 rounded ${
                  row.payment_status === "completed"
                    ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                    : "bg-[#D9A51C]/15 text-[#3A2018]"
                }`}
              >
                {row.payment_status || "pending"}
              </span>
            </div>
          );
        },
      }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => {
          const status = info.getValue();
          const style = getStatusColor(status);
          return (
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${style.bg} ${style.text} border ${style.border}`}
            >
              {getStatusLabel(status)}
            </span>
          );
        },
      }),
      columnHelper.display({
        id: "actions",
        header: "Action",
        cell: (info) => (
          <button
            onClick={() => setSelectedOrderId(info.row.original.id)}
            className="p-1.5 rounded-lg bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#806D63] hover:text-[#3A2018] transition-colors"
            title="View Details"
          >
            <Eye className="w-4 h-4" />
          </button>
        ),
      }),
    ],
    [setSelectedOrderId]
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const statuses = [
    { label: "All Orders", value: "all" },
    { label: "Pending", value: "pending" },
    { label: "Confirmed", value: "confirmed" },
    { label: "In Kitchen", value: "preparing" },
    { label: "Ready", value: "ready" },
    { label: "Delivered", value: "delivered" },
    { label: "Cancelled", value: "cancelled" },
  ];

  return (
    <div className="space-y-4">
      {/* Filters & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#E9DED5] shadow-sm">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {statuses.map((s) => (
            <button
              key={s.value}
              onClick={() => setStatusFilter(s.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                statusFilter === s.value
                  ? "bg-[#3A2018] text-white font-bold shadow-sm"
                  : "bg-[#F5EDE4] text-[#806D63] hover:text-[#3A2018] border border-[#E9DED5]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#806D63]" />
          <input
            type="text"
            value={globalFilter ?? ""}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search orders, names, phones..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white border border-[#E9DED5] text-xs text-[#2B1A15] placeholder:text-[#806D63] focus:outline-none focus:border-[#D9A51C] focus:ring-1 focus:ring-[#D9A51C]"
          />
        </div>
      </div>

      {/* Table Content */}
      <div className="rounded-2xl border border-[#E9DED5] bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr
                  key={headerGroup.id}
                  className="border-b border-[#E9DED5] bg-[#F5EDE4]"
                >
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#806D63] select-none"
                    >
                      {header.isPlaceholder ? null : (
                        <div
                          className={
                            header.column.getCanSort()
                              ? "flex items-center gap-1.5 cursor-pointer hover:text-[#3A2018]"
                              : ""
                          }
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          {header.column.getCanSort() && (
                            <ArrowUpDown className="w-3 h-3 text-[#806D63]" />
                          )}
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[#E9DED5]">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="p-8 text-center text-xs text-[#806D63]"
                  >
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-[#FFFCF7] transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3.5">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        <div className="p-3 border-t border-[#E9DED5] bg-[#F5EDE4] flex items-center justify-between text-xs text-[#806D63]">
          <span>
            Showing {table.getRowModel().rows.length} of {filteredData.length}{" "}
            orders
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="px-3 py-1 rounded-lg bg-white text-[#3A2018] border border-[#E9DED5] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#E9DED5]"
            >
              Previous
            </button>
            <span className="font-mono">
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {table.getPageCount() || 1}
            </span>
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="px-3 py-1 rounded-lg bg-white text-[#3A2018] border border-[#E9DED5] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#E9DED5]"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
