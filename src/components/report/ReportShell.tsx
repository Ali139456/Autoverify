import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { isSampleReportId } from "@/lib/ppsr-certificate-public";
import { formatReportDate } from "@/lib/report-design";

export function ReportShell({
  reportId,
  generatedAt,
  pageLabel,
  reportReference,
  reportTitle,
  showReportRefInFooter = true,
  className,
  children,
}: {
  reportId: string;
  generatedAt: string;
  pageLabel?: string;
  reportReference?: string;
  /** Shown in the header on every page (e.g. LAV digital inspection). */
  reportTitle?: string;
  showReportRefInFooter?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const shellClass = className ?? "";
  const showSampleWatermark = isSampleReportId(reportId);
  /** PPSR appendix uses full-bleed register pages (no branded footer band). */
  const pinFooterToSheetBottom = !shellClass.includes("report-shell-ppsr");
  const pinFooterFixedSheet = pinFooterToSheetBottom;

  return (
    <article
      className={`report-shell flex min-w-0 max-w-full flex-col overflow-x-clip overflow-y-visible rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 ${pinFooterToSheetBottom ? "report-shell-pin-footer " : ""}${pinFooterFixedSheet ? "report-shell-pin-footer--fixed " : ""}${shellClass}`}
    >
      <header className="report-shell-header border-b-2 border-[#0073E3] bg-white px-6 py-5 sm:px-8">
        <div className="report-shell-header-row flex items-start justify-between gap-6 sm:gap-8">
          <div className="report-shell-header-brand flex min-w-0 flex-col items-start">
            <Logo height={52} linked={false} variant="onLight" />
            {reportTitle ? (
              <p className="mt-2 max-w-md text-left text-[11px] font-bold leading-snug text-[#0f172a]">
                {reportTitle}
              </p>
            ) : (
              <p className="mt-1.5 w-full text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0073E3]">
                Past | Present | Future Vehicle Insights
              </p>
            )}
          </div>
          <div className="report-shell-header-meta shrink-0 space-y-1 text-right text-[10px] font-semibold uppercase leading-normal tracking-wide text-slate-500">
            <p className="m-0">Generated: {formatReportDate(generatedAt)}</p>
            {reportReference ? <p className="m-0">Report ref: {reportReference}</p> : null}
            <p className="m-0">Autoverifi.com.au</p>
          </div>
        </div>
      </header>

      <div className="report-shell-body flex min-h-0 min-w-0 flex-1 flex-col px-4 py-6 sm:px-8 sm:py-8">
        {children}
      </div>

      <footer className="report-shell-footer mt-auto flex shrink-0 items-end justify-between gap-4 border-t border-slate-200 px-6 py-4 sm:px-8">
        <Logo height={34} linked={false} variant="onLight" />
        <p className="text-right text-xs font-medium uppercase tracking-wide text-slate-400">
          {showReportRefInFooter && reportReference
            ? [reportReference, pageLabel].filter(Boolean).join(" | ")
            : (pageLabel ?? "")}
        </p>
      </footer>
      {showSampleWatermark ? (
        <div className="report-sample-watermark" aria-hidden>
          SAMPLE
        </div>
      ) : null}
    </article>
  );
}
