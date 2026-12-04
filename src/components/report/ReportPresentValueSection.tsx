import type { VehicleReport } from "@/lib/types";
import {
  presentValuationNote,
  resolveValuation,
} from "@/lib/report-design";

export function ReportPresentValueSection({
  report,
}: {
  report: VehicleReport;
}) {
  const valuation = resolveValuation(report);
  const valuationNote = presentValuationNote(report);

  return (
    <div className="report-supplementary report-present-value rounded-xl border border-slate-200 bg-slate-50 p-5">
      <h3 className="report-section-heading">Present value — market valuation</h3>
      <div className="report-valuation-grid mt-3 grid gap-3 sm:grid-cols-3">
        {[
          ["Trade-in", valuation.tradeLow, valuation.tradeHigh],
          ["Private sale", valuation.privateLow, valuation.privateHigh],
          ["Dealer retail", valuation.retailLow, valuation.retailHigh],
        ].map(([label, low, high]) => (
          <div
            key={label as string}
            className="rounded-lg bg-white p-4 ring-1 ring-slate-200"
          >
            <p className="text-xs text-slate-500">{label}</p>
            <p className="report-currency mt-1">
              ${(low as number).toLocaleString("en-AU")} – $
              {(high as number).toLocaleString("en-AU")}
            </p>
          </div>
        ))}
      </div>
      {valuationNote ? (
        <p className="mt-3 text-xs leading-relaxed text-slate-600">
          {valuationNote}
        </p>
      ) : null}
    </div>
  );
}