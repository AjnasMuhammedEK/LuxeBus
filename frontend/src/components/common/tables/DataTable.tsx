import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  getRowKey: (row: T) => string;
  loading?: boolean;
  error?: string;
  emptyMessage?: string;
  loadingMessage?: string;
  minWidth?: string;
}

function DataTable<T>({
  columns,
  data,
  getRowKey,
  loading = false,
  error = "",
  emptyMessage = "No records found",
  loadingMessage = "Loading...",
  minWidth = "640px",
}: DataTableProps<T>) {
  const showMessage = loading || !!error || data.length === 0;
  const message = loading ? loadingMessage : error || emptyMessage;

  // Mobile card layout:
  // - first column becomes the card title
  // - "actions" column goes to the bottom of the card
  // - every other column is shown as a label / value pair
  const [primaryColumn, ...restColumns] = columns;
  const actionColumns = restColumns.filter((column) => column.key === "actions");
  const detailColumns = restColumns.filter((column) => column.key !== "actions");

  return (
    <>
      {/* ===== Desktop / tablet: table ===== */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm" style={{ minWidth }}>
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {columns.map((column) => (
                <th key={column.key} className="px-6 py-3">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {showMessage ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className={`px-6 py-10 text-center ${
                    error ? "text-red-500" : "text-slate-400"
                  }`}
                >
                  {message}
                </td>
              </tr>
            ) : (
              data.map((row) => (
                <tr
                  key={getRowKey(row)}
                  className="transition-colors hover:bg-slate-50"
                >
                  {columns.map((column) => (
                    <td key={column.key} className="px-6 py-4">
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ===== Mobile: cards ===== */}
      <div className="space-y-3 p-4 md:hidden">
        {showMessage ? (
          <div
            className={`rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm ${
              error ? "text-red-500" : "text-slate-400"
            }`}
          >
            {message}
          </div>
        ) : (
          data.map((row) => (
            <div
              key={getRowKey(row)}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              {primaryColumn && (
                <div className="mb-3 border-b border-slate-100 pb-3">
                  {primaryColumn.render(row)}
                </div>
              )}

              {detailColumns.length > 0 && (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                  {detailColumns.map((column) => (
                    <div key={column.key} className="min-w-0">
                      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        {column.header}
                      </dt>
                      <dd className="mt-1 break-words text-sm">
                        {column.render(row)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {actionColumns.map((column) => (
                <div
                  key={column.key}
                  className="mt-4 border-t border-slate-100 pt-3"
                >
                  {column.render(row)}
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </>
  );
}

export default DataTable;