import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type PaginationState,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { count, plural } from "@/lib/format";
import { COMPARATORS, matchesSearch, sortValue, type SortKind, type SortValue } from "@/lib/sorting";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export const PAGE_SIZE = 50;

/** One column: its heading, the value it sorts and searches by, and how it's drawn. */
export type DataColumn<T> = {
  id: string;
  header: string;
  /** The value for sorting and searching. Empty values sort last (TBL-4). */
  value: (row: T) => string | number | null | undefined;
  sort: SortKind;
  /** Whether the search looks in this column (TBL-2, TBL-3). */
  searchable?: boolean;
  /** Numbers, money and dates: right-aligned in JetBrains Mono (spec 2.8). */
  numeric?: boolean;
  /** How the cell is drawn; the value as text when left out. */
  cell?: (row: T) => ReactNode;
  /** Classes for the column's cells, such as a width. */
  className?: string;
};

export type DataTableProps<T> = {
  rows: readonly T[];
  columns: readonly DataColumn<T>[];
  rowId: (row: T) => number | string;
  /** "deal" and "deals", for the count and the empty-search message. */
  noun: { one: string; many: string };
  /** The starting sort (TBL-3). */
  defaultSort: { id: string; desc: boolean };
  /** Beside the search, such as the contacts' status filter. */
  toolbar?: ReactNode;
  /** The Edit and Delete buttons at the end of each row. */
  actions?: (row: T) => ReactNode;
  /** Shown when there are no rows at all. */
  empty?: ReactNode;
};

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

/**
 * A table that searches as you type, sorts by heading and shows 50 rows a page,
 * all in the browser (TBL-1, TBL-2, TBL-5). The search, sort and page are kept
 * in the address as `q`, `sort`, `dir` and `page`, so a reload keeps them.
 */
export function DataTable<T extends RowData>({ rows, columns, rowId, noun, defaultSort, toolbar, actions, empty }: DataTableProps<T>) {
  const [params, setParams] = useSearchParams();

  // The address, read.
  const urlSearch = params.get("q") ?? "";
  const sortParam = params.get("sort");
  const sortId = sortParam && columns.some((column) => column.id === sortParam) ? sortParam : defaultSort.id;
  const desc = sortParam === sortId ? params.get("dir") === "desc" : defaultSort.desc;
  const requestedPage = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);

  // The search box keeps its own state so typing is never held up by the
  // address; the address follows it, and a change to the address (Back, a
  // link) is copied into it.
  const [search, setSearch] = useState(urlSearch);
  const written = useRef(urlSearch);
  useEffect(() => {
    if (urlSearch !== written.current) {
      written.current = urlSearch;
      setSearch(urlSearch);
    }
  }, [urlSearch]);

  function updateAddress(changes: Record<string, string | null>) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === "") next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace: true },
    );
  }

  function changeSearch(value: string) {
    setSearch(value);
    written.current = value;
    // A new search goes back to the first page (TBL-5).
    updateAddress({ q: value, page: null });
  }

  function changeSort(id: string) {
    // Once for ascending, again for descending (TBL-1).
    const nextDesc = id === sortId ? !desc : false;
    updateAddress({ sort: id, dir: nextDesc ? "desc" : "asc", page: null });
  }

  function changePage(page: number) {
    updateAddress({ page: page > 1 ? String(page) : null });
  }

  const tableColumns = useMemo(() => {
    const helper = createColumnHelper<typeof features, T>();
    return columns.map((column) =>
      helper.accessor((row: T): unknown => sortValue(column.value(row)), {
        id: column.id,
        // Empty values never reach the comparator: sortUndefined puts them last.
        sortFn: (a, b, id) => COMPARATORS[column.sort](a.getValue(id) as SortValue, b.getValue(id) as SortValue),
        sortUndefined: "last",
      }),
    );
  }, [columns]);

  const searchable = useMemo(() => new Set(columns.filter((column) => column.searchable).map((column) => column.id)), [columns]);
  const sorting: SortingState = useMemo(() => [{ id: sortId, desc }], [sortId, desc]);
  const pagination: PaginationState = useMemo(() => ({ pageIndex: requestedPage - 1, pageSize: PAGE_SIZE }), [requestedPage]);

  const table = useTable({
    features,
    columns: tableColumns,
    data: rows as T[],
    getRowId: (row: T) => String(rowId(row)),
    state: { sorting, globalFilter: search, pagination },
    onSortingChange: () => {},
    onGlobalFilterChange: () => {},
    onPaginationChange: () => {},
    autoResetPageIndex: false,
    enableSortingRemoval: false,
    getColumnCanGlobalFilter: (column) => searchable.has(column.id),
    globalFilterFn: (row, columnId, filterValue: string) => matchesSearch([row.getValue(columnId) as SortValue | undefined], filterValue),
  });

  const matching = table.getFilteredRowModel().rows.length;
  const pageCount = Math.max(1, Math.ceil(matching / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);

  // An address past the last page, after a delete or typed by hand, moves to the last page.
  useEffect(() => {
    if (requestedPage > pageCount) changePage(pageCount);
  });

  const pageRows =
    page === requestedPage
      ? table.getRowModel().rows
      : table.getPrePaginatedRowModel().rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const searching = search.trim() !== "";
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, matching);

  return (
    <section className="min-w-0 rounded-panel bg-panel px-6 pt-5 pb-6 shadow-panel">
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="relative w-[320px] max-w-full">
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted" />
          <Input
            type="search"
            aria-label={`Search ${noun.many}`}
            placeholder={`Search ${noun.many}`}
            value={search}
            onChange={(event) => changeSearch(event.target.value)}
            className="pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
          />
          {searching && (
            <button
              type="button"
              aria-label="Clear"
              onClick={() => changeSearch("")}
              className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-[6px] text-ink-muted hover:bg-line hover:text-ink"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="text-[13px] font-medium text-ink-muted" aria-live="polite" data-testid="result-count">
          {plural(matching, noun.one, noun.many)}
        </p>
        {toolbar && <div className="flex flex-wrap items-center gap-2">{toolbar}</div>}
      </div>

      {rows.length === 0 && !searching ? (
        empty
      ) : matching === 0 ? (
        <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
          <p className="text-[14px] text-ink-muted">
            No {noun.many} match '{search.trim()}'
          </p>
          <Button variant="quiet" size="sm" onClick={() => changeSearch("")}>
            Clear search
          </Button>
        </div>
      ) : (
        <>
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr>
                  {columns.map((column) => {
                    const sorted = column.id === sortId ? (desc ? "descending" : "ascending") : undefined;
                    return (
                      <th
                        key={column.id}
                        scope="col"
                        aria-sort={sorted ?? "none"}
                        className={cn("px-2 pb-2 align-bottom", column.numeric ? "text-right" : "text-left", column.className)}
                      >
                        <button
                          type="button"
                          onClick={() => changeSort(column.id)}
                          className={cn(
                            "group inline-flex items-center gap-1 rounded-[6px] text-[12px] leading-4 font-semibold whitespace-nowrap transition-colors duration-150 hover:text-ink",
                            sorted ? "text-ink" : "text-ink-muted",
                            column.numeric && "flex-row-reverse",
                          )}
                        >
                          {column.header}
                          {sorted === "ascending" && <ArrowUp size={13} aria-hidden="true" />}
                          {sorted === "descending" && <ArrowDown size={13} aria-hidden="true" />}
                          {!sorted && <ArrowUp size={13} aria-hidden="true" className="opacity-0 transition-opacity group-hover:opacity-40" />}
                        </button>
                      </th>
                    );
                  })}
                  {actions && (
                    <th scope="col" className="w-[84px] px-2 pb-2">
                      <span className="sr-only">Actions</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row) => (
                  <tr key={row.id} className="border-t border-line transition-colors duration-150 hover:bg-page/60">
                    {columns.map((column) => (
                      <td
                        key={column.id}
                        className={cn(
                          "px-2 py-3 align-middle",
                          column.numeric && "num text-right text-[13px] font-medium whitespace-nowrap",
                          column.className,
                        )}
                      >
                        {column.cell ? column.cell(row.original) : (column.value(row.original) ?? "")}
                      </td>
                    ))}
                    {actions && (
                      <td className="px-2 py-1.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">{actions(row.original)}</div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pageCount > 1 && (
            <nav aria-label="Pages" className="mt-4 flex items-center justify-end gap-3">
              <p className="num text-[13px] text-ink-muted">
                {count(first)}–{count(last)} of {count(matching)}
              </p>
              <Button variant="quiet" size="sm" disabled={page <= 1} onClick={() => changePage(page - 1)}>
                <ChevronLeft size={16} aria-hidden="true" />
                Previous
              </Button>
              <Button variant="quiet" size="sm" disabled={page >= pageCount} onClick={() => changePage(page + 1)}>
                Next
                <ChevronRight size={16} aria-hidden="true" />
              </Button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
