import { Trash2 } from "lucide-react";
import type { LoadTableRow } from "../../../types/assessment";
import ApplianceKindSelect from "./ApplianceKindSelect";
import TablePagination from "./TablePagination";
import {
  calculateRowDailyKwh,
  MIN_EQUIP_ROWS,
  type ApplianceCatalogItem,
} from "./equipmentRows";

export type EquipmentRowField = "kind" | "qty" | "hours" | "power";

export type EquipmentTableProps = {
  variant: "appliance" | "custom";
  entries: { row: LoadTableRow; index: number }[];
  visibleCount: number;
  page: number;
  onPageChange: (page: number) => void;
  catalog: ApplianceCatalogItem[];
  openRow: number | null;
  onOpenRowChange: (row: number | null) => void;
  onRowChange: (index: number, field: EquipmentRowField, value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  isPrefilling?: boolean;
  selectedTemplate?: string;
  error?: string;
};

/** Step 4 Appliance Calculator / Custom Equipment table body (shared by form and chat). */
export default function EquipmentTable({
  variant,
  entries,
  visibleCount,
  page,
  onPageChange,
  catalog,
  openRow,
  onOpenRowChange,
  onRowChange,
  onAdd,
  onRemove,
  isPrefilling = false,
  selectedTemplate = "",
  error,
}: EquipmentTableProps) {
  if (variant === "custom") {
    return (
      <div className="mt-4">
        <div className="table-container appliance-table-allow-dropdown">
          <table className="appliance-table">
            <thead>
              <tr>
                <th>EQUIPMENT</th>
                <th>RATED POWER (W)</th>
                <th>QTY</th>
                <th>Hrs/Day</th>
                <th>DAILY KWH</th>
                <th>ACTION</th>
                <th
                  className="appliance-table-th-actions"
                  scope="col"
                  aria-label="Remove row"
                />
              </tr>
            </thead>
            <tbody>
              {entries.map(({ row: item, index }) => (
                <tr
                  key={item.id}
                  className={
                    openRow === index ? "appliance-select-row-is-open" : undefined
                  }
                >
                  <td className="appliance-cell">
                    <ApplianceKindSelect
                      rowIndex={index}
                      catalog={catalog}
                      valueKind={item.kind}
                      onPick={(kind) => onRowChange(index, "kind", kind)}
                      openRow={openRow}
                      onOpenChange={onOpenRowChange}
                      allowCustomName
                    />
                  </td>

                  <td>
                    <input
                      className="form-control ass-field-control ass-field-control--table"
                      type="number"
                      value={item.power}
                      onChange={(e) =>
                        onRowChange(index, "power", e.target.value)
                      }
                    />
                  </td>

                  <td>
                    <input
                      className="form-control ass-field-control ass-field-control--table"
                      type="number"
                      value={item.qty}
                      onChange={(e) => onRowChange(index, "qty", e.target.value)}
                    />
                  </td>

                  <td>
                    <input
                      className="form-control ass-field-control ass-field-control--table"
                      type="number"
                      value={item.hours}
                      onChange={(e) =>
                        onRowChange(index, "hours", e.target.value)
                      }
                    />
                  </td>

                  <td className="col-md-2">
                    <div className="inputs-text-bluess inputs-text-bluess--computed">
                      {calculateRowDailyKwh(item, true)}
                    </div>
                  </td>

                  <td className="appliance-table-td-actions text-center align-middle">
                    <button
                      type="button"
                      className="ass-row-remove-btn"
                      disabled={visibleCount <= MIN_EQUIP_ROWS}
                      aria-label="Remove equipment row"
                      onClick={() => onRemove(index)}
                    >
                      <Trash2 size={18} strokeWidth={2} aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <TablePagination
          totalRows={visibleCount}
          page={page}
          onPageChange={onPageChange}
        />

        <div className="buttons-actions bottom-bttns d-flex flex-wrap gap-3 mt-3">
          <button type="button" className="dashed-btn" onClick={onAdd}>
            <span className="plus">+</span> Add Equipment
          </button>
        </div>
        {error && (
          <p className="ass-field-error mt-3 mb-0" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-1">
      {isPrefilling && (
        <div className="alert alert-info py-2 small" role="status">
          Loading typical appliances for {selectedTemplate}...
        </div>
      )}
      <div className="table-container appliance-table-allow-dropdown">
        <table className="appliance-table mt-2">
          <thead>
            <tr>
              <th>APPLIANCE</th>
              <th>QTY</th>
              <th>HRS/DAY</th>
              <th>POWER (W)</th>
              <th>DAILY KWH</th>
              <th>ACTION</th>
              <th
                className="appliance-table-th-actions"
                scope="col"
                aria-label="Remove row"
              />
            </tr>
          </thead>
          <tbody>
            {visibleCount === 0 && !isPrefilling && (
              <tr>
                <td colSpan={6} className="text-muted small py-3">
                  {selectedTemplate
                    ? "No appliances for this template yet. Use Add Equipment to add your own."
                    : "Select a property template first to load appliances from the calculator."}
                </td>
              </tr>
            )}
            {entries.map(({ row: item, index }) => (
              <tr
                key={item.id}
                className={
                  openRow === index ? "appliance-select-row-is-open" : undefined
                }
              >
                <td className="appliance-cell">
                  <ApplianceKindSelect
                    rowIndex={index}
                    catalog={catalog}
                    valueKind={item.kind}
                    onPick={(kind) => onRowChange(index, "kind", kind)}
                    openRow={openRow}
                    onOpenChange={onOpenRowChange}
                    allowCustomName
                  />
                </td>

                <td>
                  <input
                    className="form-control ass-field-control ass-field-control--table"
                    type="number"
                    value={item.qty}
                    onChange={(e) => onRowChange(index, "qty", e.target.value)}
                  />
                </td>

                <td>
                  <input
                    className="form-control ass-field-control ass-field-control--table"
                    type="number"
                    value={item.hours}
                    onChange={(e) => onRowChange(index, "hours", e.target.value)}
                  />
                </td>

                <td>
                  <div className="inputs-text-bluess">
                    <input
                      type="number"
                      className="form-control ass-field-control ass-field-control--table"
                      value={item.power}
                      onChange={(e) =>
                        onRowChange(index, "power", e.target.value)
                      }
                    />
                  </div>
                </td>

                <td className="col-md-2 ">
                  <div className="inputs-text-bluess inputs-text-bluess--computed">
                    {calculateRowDailyKwh(item, false)}
                  </div>
                </td>
                <td className="appliance-table-td-actions text-center align-middle">
                  <button
                    type="button"
                    className="ass-row-remove-btn"
                    disabled={visibleCount <= 0}
                    aria-label="Remove equipment row"
                    onClick={() => onRemove(index)}
                  >
                    <Trash2 size={18} strokeWidth={2} aria-hidden />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <TablePagination
        totalRows={visibleCount}
        page={page}
        onPageChange={onPageChange}
      />
      <div className="buttons-actions bottom-bttns d-flex flex-wrap gap-3 mt-3">
        <button type="button" className="dashed-btn" onClick={onAdd}>
          <span className="plus">+</span> Add Equipment
        </button>
      </div>
      {error && (
        <p className="ass-field-error mt-3 mb-0" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
