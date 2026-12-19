import type { AssessmentResults } from "../types/assessment";
import {
  MISSING,
  formatNaira,
  formatOneDecimal,
  formatPaybackYears,
  toPercent,
} from "../lib/assessmentFormat";

type Props = {
  results: AssessmentResults | null;
  onViewInstallers: () => void;
  onGetFinanceHelp: () => void;
};

export default function ChatResultSummary({
  results,
  onViewInstallers,
  onGetFinanceHelp,
}: Props) {
  const hasResults = Boolean(results) && !results?.calculationError;

  const payback = formatPaybackYears(results?.simplePaybackYears);

  const systemTiles = [
    { label: "Solar PV", value: formatOneDecimal(results?.recommendedSolarKwp), unit: "kWp" },
    { label: "Battery", value: formatOneDecimal(results?.recommendedBatteryKwh), unit: "kWh" },
    { label: "Inverter", value: formatOneDecimal(results?.recommendedInverterKw), unit: "kW" },
  ];

  const financeRows = [
    { label: "Estimated system cost", value: formatNaira(results?.estimatedSystemCost) },
    { label: "Gross annual savings", value: formatNaira(results?.grossAnnualSavings) },
    { label: "Annual O&M allowance", value: formatNaira(results?.annualOmAllowance) },
    {
      label: "Net annual savings",
      value: formatNaira(results?.netAnnualSavings),
      strong: true,
    },
    {
      label: "Simple payback",
      value: payback === MISSING ? MISSING : `${payback} years`,
      strong: true,
    },
  ];

  const mixBars = [
    { label: "Solar share", pct: toPercent(results?.solarShare), tone: "solar" },
    { label: "Grid offset", pct: toPercent(results?.gridOffset), tone: "grid" },
    { label: "Diesel reduction", pct: toPercent(results?.dieselReduction), tone: "diesel" },
  ];

  return (
    <div className="sv-chatres">
      <div className="sv-chatres-card">
        {hasResults ? (
          <>
            <p className="sv-chatres-intro">
              Here is your Solarvy summary. These figures are indicative and
              meant to help you plan.
            </p>

            <section aria-label="Recommended system">
              <h3 className="sv-chatres-heading">Recommended system</h3>
              <div className="sv-chatres-tiles">
                {systemTiles.map((tile) => (
                  <div key={tile.label} className="sv-chatres-tile">
                    <span className="sv-chatres-tile-label">{tile.label}</span>
                    <span className="sv-chatres-tile-value">
                      {tile.value}
                      {tile.value !== MISSING && (
                        <small> {tile.unit}</small>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section aria-label="Financial summary">
              <h3 className="sv-chatres-heading">Financial summary</h3>
              <dl className="sv-chatres-rows">
                {financeRows.map((row) => (
                  <div
                    key={row.label}
                    className={`sv-chatres-row${row.strong ? " is-strong" : ""}`}
                  >
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-label="Your energy mix">
              <h3 className="sv-chatres-heading">Your energy mix</h3>
              <div className="sv-chatres-bars">
                {mixBars.map((bar) => (
                  <div key={bar.label} className="sv-chatres-bar">
                    <div className="sv-chatres-bar-top">
                      <span>{bar.label}</span>
                      <span>{bar.pct === null ? MISSING : `${bar.pct}%`}</span>
                    </div>
                    <div className="sv-chatres-track">
                      <span
                        className={`sv-chatres-fill is-${bar.tone}`}
                        style={{
                          width: `${Math.min(100, Math.max(0, bar.pct ?? 0))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : (
          <p className="sv-chatres-intro">
            Your results are ready. Open them to see the full breakdown.
          </p>
        )}
      </div>

      <div className="sv-chatres-next">
        <div className="sv-chatres-action">
          <p>Would you like to see installers who can build this system?</p>
          <button type="button" onClick={onViewInstallers}>
            View matched installers
          </button>
        </div>
        <div className="sv-chatres-action">
          <p>Need help paying for it? We can show you financing options.</p>
          <button type="button" onClick={onGetFinanceHelp}>
            Get finance help
          </button>
        </div>
      </div>
    </div>
  );
}
