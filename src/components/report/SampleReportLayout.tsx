import { CarInsightsReport } from "@/components/report/CarInsightsReport";

import { InsightsPlusBodyReport } from "@/components/report/InsightsPlusBodyReport";

import { PresentAndFutureValueReportPage } from "@/components/report/PresentAndFutureValueReportPage";

import { ReportPrintActions } from "@/components/report/ReportPrintActions";

import { PpsrCertificateReportPages } from "@/components/report/PpsrCertificateReportPages";
import { PPSR_CERTIFICATE_SHEET_COUNT } from "@/lib/ppsr-certificate-public";

import { ReportGeneralDisclaimer } from "@/components/report/ReportGeneralDisclaimer";
import { CarBuyingChecklistReportPage } from "@/components/report/CarBuyingChecklistReportPage";

import { hasPpsrCertificate } from "@/lib/ppsr-certificate";

import {

  buildSampleInspectionPhotos,

  buildSampleReport,

} from "@/lib/build-sample-report";

import {
  countVehicleReportPages,
  FACTORY_FEATURES_PER_PRINT_SHEET,
} from "@/lib/report-page-count";
import { countInsightsPlusWalkaroundSlots } from "@/lib/insights-plus-photo-slots";
import { countWalkaroundPrintSheets } from "@/lib/walkaround-photo-layout";
import { hasVehicleSpecContent } from "@/lib/vehicle-spec-sheet";
import { VehicleSpecReportPage } from "@/components/report/VehicleSpecReportPage";

import { hasDamageAnalysis } from "@/lib/pricing";
import { isRecordOnlyInspectionPhoto } from "@/lib/inspection-angles";

import type { ReportTier } from "@/lib/types";



export function SampleReportLayout({ tier }: { tier: ReportTier }) {

  const report = buildSampleReport(tier);

  const includesDamage = hasDamageAnalysis(tier);

  const hasPpsrAppendix = hasPpsrCertificate(report);

  const hasVehicleSpecSheet = hasVehicleSpecContent(report.vehicleSpec);
  const hasFactoryFeatures =
    (report.vehicleSpec?.factoryFeatures.length ?? 0) > 0;
  const samplePhotos = buildSampleInspectionPhotos();
  const hasAdditionalInspectionPhotos = samplePhotos.some(
    (photo) => isRecordOnlyInspectionPhoto(photo.angle),
  );
  const walkaroundPhotoCount = includesDamage
    ? countInsightsPlusWalkaroundSlots()
    : samplePhotos.filter(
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


  return (

    <div className="report-view min-h-screen bg-slate-100 py-8 sm:py-12">

      <div
        id="report-print-area"
        className="report-is-sample mx-auto min-w-0 max-w-5xl space-y-6 px-3 sm:py-0 sm:px-6"
      >

        <div className="report-no-print w-full min-w-0 sm:flex sm:justify-end">

          <ReportPrintActions
            downloadPdfUrl={`/api/sample-report/pdf?tier=${tier}`}
          />

        </div>



        <CarInsightsReport

          report={report}

          showUpgrade={false}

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



        {includesDamage ? (
          <InsightsPlusBodyReport
            report={report}
            photos={samplePhotos}
            showActions={false}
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
        ) : null}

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

          Sample generated for demonstration. Real reports use live PPSR, market and

          valuation data for your vehicle.

        </p>

      </div>

    </div>

  );

}

