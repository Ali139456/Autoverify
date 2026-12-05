import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { LenderAssetVerificationReport } from "@/components/report/LenderAssetVerificationReport";
import { CarInsightsReport } from "@/components/report/CarInsightsReport";
import { InsightsPlusBodyReport } from "@/components/report/InsightsPlusBodyReport";
import { PpsrCertificateReportPages } from "@/components/report/PpsrCertificateReportPages";
import { PPSR_CERTIFICATE_SHEET_COUNT } from "@/lib/ppsr-certificate-public";
import { hasPpsrCertificate } from "@/lib/ppsr-certificate";
import { ReportPrintActions } from "@/components/report/ReportPrintActions";
import { ReportInsightsPoller } from "@/components/report/ReportInsightsPoller";
import { getReport } from "@/lib/store";
import { hasDamageAnalysis, resolveReportTier } from "@/lib/pricing";
import {
  getInspectionByReportId,
  getInspectionOwnerUrl,
  isInspectionExpired,
  attachInspectionPhotoWebUrls,
} from "@/lib/inspections";
import { getBaseUrl } from "@/lib/stripe";
import { PresentAndFutureValueReportPage } from "@/components/report/PresentAndFutureValueReportPage";
import { ReportGeneralDisclaimer } from "@/components/report/ReportGeneralDisclaimer";
import { CarBuyingChecklistReportPage } from "@/components/report/CarBuyingChecklistReportPage";
import {
  countVehicleReportPages,
  FACTORY_FEATURES_PER_PRINT_SHEET,
} from "@/lib/report-page-count";
import { countInsightsPlusWalkaroundSlots } from "@/lib/insights-plus-photo-slots";
import { countWalkaroundPrintSheets } from "@/lib/walkaround-photo-layout";
import { hasVehicleSpecContent } from "@/lib/vehicle-spec-sheet";
import { VehicleSpecReportPage } from "@/components/report/VehicleSpecReportPage";
import { buildCheckSearchUrl } from "@/lib/vehicle-identifier";
import {
  refreshPpsrCertificateSummary,
  refreshRegistrationIfMissing,
} from "@/lib/autograb";
import { applyRegistrationExpiryInference } from "@/lib/registration-info";
import { isRecordOnlyInspectionPhoto } from "@/lib/inspection-angles";
import { parseReportIdFromRouteParam } from "@/lib/ravin-report-trace";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Vehicle Report",
  robots: { index: false },
};

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = parseReportIdFromRouteParam(rawId);
  if (rawId !== id && id.length > 0) {
    redirect(`/report/${id}`);
  }
  const stored = await getReport(id);
  if (!stored) notFound();
  let registration = applyRegistrationExpiryInference(
    await refreshRegistrationIfMissing(stored.registration, stored.vehicle),
  );
  const ppsrRefresh = await refreshPpsrCertificateSummary(stored.vehicle);
  if (ppsrRefresh?.regoExpiry?.trim()) {
    registration = applyRegistrationExpiryInference({
      ...registration,
      expiryDate: registration.expiryDate?.trim() || ppsrRefresh.regoExpiry,
    });
  }
  if (
    ppsrRefresh?.certificateUrl?.trim() &&
    !registration.ppsrCertificateUrl?.trim()
  ) {
    registration = {
      ...registration,
      ppsrCertificateUrl: ppsrRefresh.certificateUrl,
    };
  }
  const report =
    registration === stored.registration
      ? stored
      : { ...stored, registration };
  const inspection = await getInspectionByReportId(id);
  const inspectionPhotos = attachInspectionPhotoWebUrls(
    id,
    inspection?.photos ?? [],
  );
  const inspectUrlForOwner =
    inspection && !isInspectionExpired(inspection)
      ? getInspectionOwnerUrl(inspection, getBaseUrl())
      : null;

  const { vehicle } = report;
  const tier = resolveReportTier(report.tier);
  const includesDamage = hasDamageAnalysis(tier);
  const hasPpsrAppendix = hasPpsrCertificate(report);
  const hasVehicleSpecSheet = hasVehicleSpecContent(report.vehicleSpec);
  const hasFactoryFeatures =
    (report.vehicleSpec?.factoryFeatures.length ?? 0) > 0;
  const hasAdditionalInspectionPhotos = inspectionPhotos.some(
    (photo) => isRecordOnlyInspectionPhoto(photo.angle),
  );
  const walkaroundPhotoCount = includesDamage
    ? countInsightsPlusWalkaroundSlots()
    : inspectionPhotos.filter(
        (photo) => !isRecordOnlyInspectionPhoto(photo.angle),
      ).length;
  const factoryFeatureCount = report.vehicleSpec?.factoryFeatures.length ?? 0;
  const pageCount = countVehicleReportPages(
    includesDamage,
    hasPpsrAppendix,
    hasVehicleSpecSheet,
    hasFactoryFeatures,
    hasAdditionalInspectionPhotos,
    undefined,
    factoryFeatureCount,
    walkaroundPhotoCount,
  );
  const walkaroundSheetCount = includesDamage
    ? countWalkaroundPrintSheets(walkaroundPhotoCount)
    : 0;
  let reportPage = 1;

  if (
    report.lavContext?.productKind === "lender_asset_verification" &&
    report.status === "paid"
  ) {
    const lavBodyPages = 2;
    const lavTotalPages = lavBodyPages;

    return (
      <div className="report-view min-h-screen bg-slate-100 dark:bg-ink-950">
        <div className="report-no-print mx-auto flex max-w-3xl justify-end px-4 pt-6">
          <ReportPrintActions />
        </div>
        <LenderAssetVerificationReport
          report={report}
          photos={inspectionPhotos}
          inspectUrl={inspectUrlForOwner}
          pageCount={{ body: lavBodyPages, total: lavTotalPages }}
        />
      </div>
    );
  }

  if (report.status !== "paid") {
    return (
      <div className="min-h-[calc(100vh-6rem)] bg-white dark:bg-ink-950">
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <Lock className="mx-auto h-10 w-10 text-slate-500" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
          This report hasn&apos;t been unlocked yet
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Complete payment to view the full report for{" "}
          {vehicle.rego || vehicle.vin || "this vehicle"}
          {vehicle.rego ? ` (${vehicle.state})` : ""}.
        </p>
        <Link
          href={buildCheckSearchUrl(vehicle)}
          className="mt-8 inline-block rounded-xl bg-accent-600 px-6 py-3 font-bold text-white hover:bg-accent-500"
        >
          Complete purchase
        </Link>
      </div>
      </div>
    );
  }

  return (
    <div className="report-view min-h-screen bg-slate-100 py-8 sm:py-12">
      <div id="report-print-area" className="mx-auto min-w-0 max-w-5xl space-y-6 px-3 sm:px-6">
        <div className="report-no-print w-full min-w-0 sm:flex sm:justify-end">
          <ReportPrintActions />
        </div>

        {includesDamage && inspectionPhotos.length > 0 && !report.damage ? (
          <ReportInsightsPoller reportId={report.id} enabled />
        ) : null}

        <CarInsightsReport
          report={report}
          showUpgrade={!includesDamage}
          pageLabel={`${reportPage++} / ${pageCount}`}
          deferValuations
        />

        <PresentAndFutureValueReportPage
          report={report}
          valuationsPageLabel={`${reportPage++} / ${pageCount}`}
          supplementsPageLabel={`${reportPage++} / ${pageCount}`}
        />

        {hasVehicleSpecSheet ? (
          <VehicleSpecReportPage
            report={report}
            pageLabel={`${reportPage++} / ${pageCount}`}
            factoryPageLabels={
              hasFactoryFeatures
                ? Array.from(
                    {
                      length: Math.ceil(
                        factoryFeatureCount / FACTORY_FEATURES_PER_PRINT_SHEET,
                      ),
                    },
                    () => `${reportPage++} / ${pageCount}`,
                  )
                : undefined
            }
          />
        ) : null}

        {includesDamage && (
          <InsightsPlusBodyReport
            report={report}
            photos={inspectionPhotos}
            inspectUrl={inspectUrlForOwner}
            showActions
            photosPageLabels={Array.from(
              { length: walkaroundSheetCount },
              () => `${reportPage++} / ${pageCount}`,
            )}
            additionalPhotosPageLabel={
              hasAdditionalInspectionPhotos
                ? `${reportPage++} / ${pageCount}`
                : undefined
            }
          />
        )}

        <div className="report-page-break report-sheet-pin-footer">
          <CarBuyingChecklistReportPage
            report={report}
            pageLabel={`${reportPage++} / ${pageCount}`}
            trailingContent={<ReportGeneralDisclaimer />}
          />
        </div>

        {hasPpsrAppendix ? (
          <PpsrCertificateReportPages
            report={report}
            pageLabels={Array.from(
              { length: PPSR_CERTIFICATE_SHEET_COUNT },
              (_, i) => `${reportPage + i} / ${pageCount}`,
            )}
          />
        ) : null}

        <p className="report-no-print text-center text-xs leading-relaxed text-slate-500">
          Generated {new Date(report.createdAt).toLocaleString("en-AU")}.
        </p>
      </div>
    </div>
  );
}
