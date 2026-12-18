import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { LoadTableRow } from "../../../types/assessment";
import type { EquipmentRowField, EquipmentTableProps } from "./EquipmentTable";
import {
  catalogNumericPrefill,
  defaultRowFromCatalog,
  getPaginationMeta,
  MAX_EQUIP_ROWS,
  MIN_EQUIP_ROWS,
  nextApplianceExcelRow,
  nextCustomExcelRow,
  parseOptionalNumberInput,
  rowFromCatalogItem,
  ROWS_PER_PAGE,
  visibleEquipmentRows,
  type ApplianceCatalogItem,
} from "./equipmentRows";

/** Row editing, paging and picker state for one Step 4 table (same rules as the form). */
export function useEquipmentTable({
  rows,
  setRows,
  isCustom,
  catalog,
  onEdit,
}: {
  rows: LoadTableRow[];
  setRows: Dispatch<SetStateAction<LoadTableRow[]>>;
  isCustom: boolean;
  catalog: ApplianceCatalogItem[];
  onEdit?: () => void;
}): Pick<
  EquipmentTableProps,
  | "entries"
  | "visibleCount"
  | "page"
  | "onPageChange"
  | "openRow"
  | "onOpenRowChange"
  | "onRowChange"
  | "onAdd"
  | "onRemove"
> {
  const [page, setPage] = useState(1);
  const [openRow, setOpenRow] = useState<number | null>(null);

  const rowsWithIndex = rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => !row.removed);
  const visibleCount = rowsWithIndex.length;
  const pagination = getPaginationMeta(visibleCount, page);
  const entries = rowsWithIndex.slice(
    pagination.startIndex,
    pagination.endIndex,
  );

  useEffect(() => {
    const count = visibleEquipmentRows(rows).length;
    setPage((currentPage) =>
      Math.min(
        currentPage,
        Math.max(1, Math.ceil(count / ROWS_PER_PAGE) || 1),
      ),
    );
  }, [rows]);

  const onRowChange = (
    index: number,
    field: EquipmentRowField,
    value: string,
  ) => {
    onEdit?.();
    setRows((prevRows) => {
      const updatedRows: LoadTableRow[] = [...prevRows];
      if (!updatedRows[index]) return prevRows;

      if (field === "qty" || field === "hours" || field === "power") {
        updatedRows[index] = {
          ...updatedRows[index],
          [field]: parseOptionalNumberInput(value),
          dailyKwhExcel: undefined,
        };
      } else if (field === "kind") {
        const nextKind = String(value);
        const next: LoadTableRow = {
          ...updatedRows[index],
          kind: nextKind,
          dailyKwhExcel: undefined,
        };
        // Changing kind on a template row moves it to A21+ so we do not
        // overwrite Appliance_Input name formulas.
        if (next.source === "template") {
          next.source = "user";
          next.addedByUser = true;
          const others = updatedRows.filter((_, i) => i !== index);
          next.excelRow = nextApplianceExcelRow(others) ?? undefined;
        } else {
          next.source = next.source || "user";
        }
        const catalogItem = catalog.find((entry) => entry.kind === nextKind);
        if (catalogItem) {
          Object.assign(next, catalogNumericPrefill(catalogItem));
        }
        updatedRows[index] = next;
      }
      return updatedRows;
    });
  };

  const onAdd = () => {
    onEdit?.();
    setRows((prev) => {
      const visible = visibleEquipmentRows(prev);
      if (visible.length >= MAX_EQUIP_ROWS) return prev;

      const usedKinds = new Set(visible.map((row) => row.kind));
      const nextUnused = catalog.find((item) => !usedKinds.has(item.kind));

      if (nextUnused) {
        const removedIndex = prev.findIndex(
          (row) => row.removed && row.kind === nextUnused.kind,
        );
        if (removedIndex >= 0) {
          const next = [...prev];
          next[removedIndex] = {
            ...next[removedIndex],
            removed: false,
            ...catalogNumericPrefill(nextUnused),
            dailyKwhExcel: undefined,
            ...(isCustom ? {} : { addedByUser: true }),
          };
          setPage(Math.ceil((visible.length + 1) / ROWS_PER_PAGE));
          return next;
        }
      }

      const excelRow = isCustom
        ? nextCustomExcelRow(prev)
        : nextApplianceExcelRow(prev);
      if (excelRow === null) return prev;

      const row = nextUnused
        ? rowFromCatalogItem(isCustom ? "ce" : "ap", nextUnused)
        : defaultRowFromCatalog(isCustom ? "ce" : "ap", catalog);

      setPage(Math.ceil((visible.length + 1) / ROWS_PER_PAGE));
      return [
        ...prev,
        {
          ...row,
          source: "user" as const,
          excelRow,
          ...(isCustom ? {} : { addedByUser: true }),
        },
      ];
    });
    setOpenRow(null);
  };

  const onRemove = (index: number) => {
    setRows((prev) => {
      const visibleCount = visibleEquipmentRows(prev).length;
      if (isCustom && visibleCount <= MIN_EQUIP_ROWS) return prev;
      if (!prev[index] || prev[index].removed) return prev;
      const next = [...prev];
      next[index] = {
        ...next[index],
        qty: 0,
        removed: true,
        dailyKwhExcel: undefined,
      };
      return next;
    });
    setOpenRow((open) => (open === index ? null : open));
  };

  return {
    entries,
    visibleCount,
    page,
    onPageChange: setPage,
    openRow,
    onOpenRowChange: setOpenRow,
    onRowChange,
    onAdd,
    onRemove,
  };
}
