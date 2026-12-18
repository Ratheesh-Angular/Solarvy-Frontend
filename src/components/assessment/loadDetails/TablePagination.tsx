import { getPaginationMeta, ROWS_PER_PAGE } from "./equipmentRows";

type TablePaginationProps = {
  totalRows: number;
  page: number;
  onPageChange: (page: number) => void;
};

export default function TablePagination({
  totalRows,
  page,
  onPageChange,
}: TablePaginationProps) {
  const { totalPages, safePage, showFrom, showTo } = getPaginationMeta(
    totalRows,
    page,
  );

  if (totalRows <= ROWS_PER_PAGE) return null;

  const label = `${showFrom}–${showTo} of ${totalRows}`;

  return (
    <div className="ass-table-pagination">
      <span className="ass-table-pagination__summary">{label}</span>
      {totalRows > ROWS_PER_PAGE && (
        <div className="ass-table-pagination__controls">
          <button
            type="button"
            className="ass-table-pagination__btn"
            disabled={safePage <= 1}
            aria-label="Previous page"
            onClick={() => onPageChange(safePage - 1)}
          >
            ‹
          </button>
          <span className="ass-table-pagination__page">
            {safePage}/{totalPages}
          </span>
          <button
            type="button"
            className="ass-table-pagination__btn"
            disabled={safePage >= totalPages}
            aria-label="Next page"
            onClick={() => onPageChange(safePage + 1)}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}
