import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, PlugZap, Plus } from "lucide-react";
import { getApplianceIconSrc } from "../../../lib/applianceIcons";
import {
  resolveApplianceIconSrc,
  type ApplianceCatalogItem,
} from "./equipmentRows";

export default function ApplianceKindSelect({
  rowIndex,
  catalog,
  valueKind,
  onPick,
  openRow,
  onOpenChange,
  allowCustomName = false,
}: {
  rowIndex: number;
  catalog: ApplianceCatalogItem[];
  valueKind: string;
  onPick: (kind: string) => void;
  openRow: number | null;
  onOpenChange: (row: number | null) => void;
  allowCustomName?: boolean;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const customNameRef = useRef<HTMLInputElement>(null);
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    minWidth: number;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [customNameDraft, setCustomNameDraft] = useState("");
  const selected = catalog.find((o) => o.kind === valueKind);
  const isCustomKind = Boolean(allowCustomName && valueKind && !selected);
  const isOpen = openRow === rowIndex;
  const triggerIconSrc = resolveApplianceIconSrc(valueKind, catalog);
  const triggerLabel = selected?.label ?? (valueKind?.trim() || "—");

  const filteredCatalog = (() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.kind.toLowerCase().includes(q),
    );
  })();

  const commitCustomName = () => {
    const trimmed = customNameDraft.trim();
    if (!trimmed) return;
    onPick(trimmed);
    setCustomNameDraft("");
    onOpenChange(null);
  };

  useLayoutEffect(() => {
    if (!isOpen) {
      setMenuPos(null);
      setSearchQuery("");
      setCustomNameDraft(isCustomKind ? valueKind : "");
      return;
    }
    const update = () => {
      const el = triggerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const margin = 16;
      const maxMenuW = Math.min(420, vw - margin * 2);
      const minWidth = Math.min(Math.max(r.width, 260), maxMenuW);
      let left = r.left;
      if (left + minWidth > vw - margin) {
        left = vw - margin - minWidth;
      }
      left = Math.max(margin, left);
      setMenuPos({
        top: r.bottom + 4,
        left,
        minWidth,
      });
    };
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [isOpen, isCustomKind, valueKind]);

  useEffect(() => {
    if (!isOpen) return;
    const id = window.requestAnimationFrame(() => {
      searchRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [isOpen]);

  return (
    <div
      className={`appliance-select-cell position-relative${isOpen ? " appliance-select-cell--open" : ""}`}
    >
      <button
        ref={triggerRef}
        type="button"
        className="appliance-select-trigger"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        title={triggerLabel !== "—" ? triggerLabel : undefined}
        onClick={(e) => {
          e.stopPropagation();
          onOpenChange(isOpen ? null : rowIndex);
        }}
      >
        <span className="appliance-select-trigger-inner">
          <span className="tables-icon-box-custom appliance-select-icon-wrap">
            {triggerIconSrc ? (
              <img
                src={triggerIconSrc}
                alt=""
                className="appliance-select-trigger-icon"
                aria-hidden
              />
            ) : (
              <PlugZap
                size={18}
                strokeWidth={2}
                aria-hidden
                className="appliance-select-trigger-icon"
              />
            )}
          </span>
          <span className="appliance-select-label">{triggerLabel}</span>
          <ChevronDown
            className="appliance-select-chevron"
            size={18}
            aria-hidden
          />
        </span>
      </button>
      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <div
              className="appliance-select-backdrop"
              role="presentation"
              onPointerDown={() => onOpenChange(null)}
            />
            {menuPos ? (
              <div
                className="appliance-select-menu appliance-select-menu--portal"
                style={{
                  position: "fixed",
                  top: menuPos.top,
                  left: menuPos.left,
                  minWidth: menuPos.minWidth,
                  width: menuPos.minWidth,
                  maxWidth: "min(420px, calc(100vw - 32px))",
                  zIndex: 1000000,
                }}
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <div className="appliance-select-search w-100">
                  <input
                    ref={searchRef}
                    type="search"
                    className="appliance-select-search-input w-100"
                    placeholder="Search appliances…"
                    value={searchQuery}
                    aria-label="Search appliances"
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        e.stopPropagation();
                        onOpenChange(null);
                      }
                    }}
                  />
                </div>
                <ul className="appliance-select-menu-list" role="listbox">
                  {filteredCatalog.length === 0 ? (
                    <li className="appliance-select-empty" role="presentation">
                      No matches
                    </li>
                  ) : (
                    filteredCatalog.map((opt) => {
                      const optionIconSrc =
                        opt.iconSrc ?? getApplianceIconSrc(opt.kind);
                      const active = opt.kind === valueKind;
                      return (
                        <li key={opt.kind} role="none">
                          <button
                            type="button"
                            role="option"
                            aria-selected={active}
                            className={`appliance-select-option${active ? " is-active" : ""}`}
                            title={opt.label}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              onPick(opt.kind);
                              onOpenChange(null);
                            }}
                          >
                            <span className="tables-icon-box-custom appliance-select-icon-wrap">
                              {optionIconSrc ? (
                                <img
                                  src={optionIconSrc}
                                  alt=""
                                  aria-hidden
                                />
                              ) : (
                                <PlugZap
                                  size={18}
                                  strokeWidth={2}
                                  aria-hidden
                                />
                              )}
                            </span>
                            <span className="appliance-select-option-label">
                              {opt.label}
                            </span>
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
                {allowCustomName && (
                  <div className="appliance-select-custom">
                    <input
                      ref={customNameRef}
                      type="text"
                      className="appliance-select-search-input"
                      placeholder="custom"
                      aria-label="Custom equipment name"
                      value={customNameDraft}
                      onChange={(e) => setCustomNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.stopPropagation();
                          onOpenChange(null);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="appliance-select-custom-add"
                      aria-label="Add custom equipment"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        commitCustomName();
                      }}
                    >
                      <Plus size={18} strokeWidth={2} aria-hidden />
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </>,
          document.body,
        )}
    </div>
  );
}
