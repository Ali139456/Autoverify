import type { ReactNode } from "react";
import {
  getInspectionPhotoUrl,
  formatReportReference,
} from "@/lib/report-design";
import {
  INSPECTION_RECORD_ONLY_FOOTNOTE_WITH_STAR,
  isRecordOnlyInspectionPhoto,
  formatInspectionPhotoTileLabel,
  getInspectionAngleLabel,
} from "@/lib/inspection-angles";
import type { InspectionPhoto, VehicleReport } from "@/lib/types";
import { InspectionStarter } from "@/components/InspectionStarter";
import { ReportShell } from "./ReportShell";
import { InspectionPhotoEvidenceCaption } from "./InspectionPhotoEvidence";
import { ReportGuidedPhotoDisclaimer } from "./ReportGuidedPhotoDisclaimer";
import { chunkWalkaroundPhotosForPrint } from "@/lib/walkaround-photo-layout";
import {
  INSIGHTS_PLUS_MISSING_PHOTO_LABEL,
  buildInsightsPlusWalkaroundSlots,
  type InsightsPlusPhotoSlot,
} from "@/lib/insights-plus-photo-slots";

function PhotoTile({
  slot,
  showAngleLabel = true,
  showRecordOnlyTileMarker = true,
}: {
  slot: InsightsPlusPhotoSlot;
  showAngleLabel?: boolean;
  showRecordOnlyTileMarker?: boolean;
}) {
  const photo = slot.photo;
  const url = photo ? getInspectionPhotoUrl(photo) : null;
  const tileLabel = formatInspectionPhotoTileLabel(
    getInspectionAngleLabel(slot.angleId),
    slot.angleId,
    { recordOnlyMarker: showRecordOnlyTileMarker },
  );
  const imageAlt = showAngleLabel ? tileLabel : "Condition verification photo";
  return (
    <figure className="report-photo-tile overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="relative flex min-h-[180px] items-center justify-center bg-slate-100 sm:min-h-[220px]">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={imageAlt}
            className="max-h-[200px] w-full max-w-full object-contain object-center sm:max-h-[240px]"
          />
        ) : (
          <p className="report-photo-missing-label px-3 text-center text-[11px] font-medium leading-snug text-slate-500 sm:text-xs">
            {INSIGHTS_PLUS_MISSING_PHOTO_LABEL}
          </p>
        )}
      </div>
      <figcaption className="border-t border-slate-200 px-2 py-1.5">
        {showAngleLabel ? (
          <p className="text-[10px] font-bold leading-snug text-slate-900 sm:text-[11px]">
            {tileLabel}
          </p>
        ) : null}
        {photo ? <InspectionPhotoEvidenceCaption photo={photo} /> : null}
      </figcaption>
    </figure>
  );
}

function PhotoGroup({
  title,
  photos,
  slots,
  note,
  gridClassName,
  showAngleLabels = true,
  trailing,
  showRecordOnlyFootnote = true,
  showRecordOnlyTileMarker = true,
}: {
  title?: string;
  photos?: InspectionPhoto[];
  slots?: InsightsPlusPhotoSlot[];
  note?: string;
  gridClassName?: string;
  showAngleLabels?: boolean;
  trailing?: ReactNode;
  showRecordOnlyFootnote?: boolean;
  showRecordOnlyTileMarker?: boolean;
}) {
  const tiles: InsightsPlusPhotoSlot[] =
    slots ??
    (photos ?? []).map((photo) => ({
      angleId: photo.angle,
      photo,
    }));
  if (tiles.length === 0) return null;
  const hasRecordOnlyPhoto =
    showRecordOnlyFootnote &&
    tiles.some((tile) => isRecordOnlyInspectionPhoto(tile.angleId));
  return (
    <div className="report-inspection-photos">
      {title ? (
        <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-900">
          {title}
        </h3>
      ) : null}
      {note ? (
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{note}</p>
      ) : null}
      <div
        className={
          gridClassName ??
          "report-photo-grid mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
        }
      >
        {tiles.map((slot) => (
          <PhotoTile
            key={slot.photo ? `${slot.angleId}-${slot.photo.uploadedAt}` : slot.angleId}
            slot={slot}
            showAngleLabel={showAngleLabels}
            showRecordOnlyTileMarker={showRecordOnlyTileMarker}
          />
        ))}
      </div>
      {hasRecordOnlyPhoto ? (
        <p className="report-record-only-footnote mt-3 mb-2 max-w-full text-left text-[10px] leading-snug text-slate-500">
          {INSPECTION_RECORD_ONLY_FOOTNOTE_WITH_STAR}
        </p>
      ) : null}
      {trailing}
    </div>
  );
}

function InsightsPlusTitleBlock({ vehicleTitle }: { vehicleTitle: string }) {
  return (
    <div className="report-insights-plus-title">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        Auto Verifi Insights+ Report
      </h1>
      <p className="mt-2 text-lg font-bold text-[#0073E3]">{vehicleTitle}</p>
      <div className="mt-4 border-l-4 border-[#0073E3] pl-4">
        <h2 className="text-sm font-extrabold uppercase tracking-[0.16em] text-slate-900">
          Condition verification
        </h2>
      </div>
    </div>
  );
}

export function InsightsPlusBodyReport({
  report,
  photos,
  inspectUrl,
  showActions = false,
  photosPageLabels,
  additionalPhotosPageLabel,
  trailingContent,
}: {
  report: VehicleReport;
  photos: InspectionPhoto[];
  inspectUrl?: string | null;
  showActions?: boolean;
  /** One footer label per walkaround print sheet (split for pinned A4 layout). */
  photosPageLabels: string[];
  additionalPhotosPageLabel?: string;
  /** Rendered at the end of the last Insights+ sheet (e.g. general disclaimer). */
  trailingContent?: ReactNode;
}) {
  const { vehicle } = report;
  const vehicleTitle = `${vehicle.make} ${vehicle.model} ${vehicle.variant} ${vehicle.year}`.trim();

  const walkaroundSlots = buildInsightsPlusWalkaroundSlots(photos);
  const additionalPhotos = photos.filter((photo) =>
    isRecordOnlyInspectionPhoto(photo.angle),
  );
  const shellProps = {
    reportId: report.id,
    generatedAt: report.createdAt,
    reportReference: formatReportReference(report.vehicle),
  };
  const disclaimerOnLastSheet = additionalPhotos.length === 0;
  const walkaroundChunks = chunkWalkaroundPhotosForPrint(walkaroundSlots);

  return (
    <>
      {walkaroundChunks.map((chunk, index) => {
        const isFirst = index === 0;
        const isLastWalkaround = index === walkaroundChunks.length - 1;
        const pageLabel =
          photosPageLabels[index] ??
          photosPageLabels[photosPageLabels.length - 1] ??
          "";
        return (
          <div
            key={`walkaround-sheet-${index}`}
            className={`report-page-break report-sheet-pin-footer report-insights-plus-walkaround-sheet${
              isFirst ? "" : " report-insights-plus-walkaround-sheet--continued"
            }`}
          >
            <ReportShell
              {...shellProps}
              pageLabel={pageLabel}
              className={`report-shell-insights-plus report-shell-insights-plus-photos !overflow-visible${
                isFirst ? "" : " report-shell-insights-plus-walkaround-continued"
              }`}
            >
              <div
                className={`report-insights-plus-photos-body ${isFirst ? "space-y-6" : "space-y-4"}`}
              >
                {isFirst ? (
                  <>
                    <InsightsPlusTitleBlock vehicleTitle={vehicleTitle} />

                    {showActions ? (
                      <div className="report-no-print rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <InspectionStarter
                          reportId={report.id}
                          initialInspectUrl={inspectUrl}
                          customerPhone={report.customerPhone}
                          ownerPhone={report.ownerPhone}
                          autoShowQr={!inspectUrl}
                        />
                      </div>
                    ) : null}

                  </>
                ) : (
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    Auto Verifi Insights+ · {vehicleTitle}
                  </p>
                )}

                <PhotoGroup slots={chunk} showAngleLabels />

                {disclaimerOnLastSheet && isLastWalkaround ? (
                  <>
                    <ReportGuidedPhotoDisclaimer className="mt-6" />
                    {trailingContent}
                  </>
                ) : null}
              </div>
            </ReportShell>
          </div>
        );
      })}

      {additionalPhotos.length > 0 && additionalPhotosPageLabel ? (
        <div className="report-page-break report-sheet-pin-footer report-insights-plus-additional-sheet">
          <ReportShell
            {...shellProps}
            pageLabel={additionalPhotosPageLabel}
            className="report-shell-insights-plus report-shell-insights-plus-photos report-shell-insights-plus-photos-continued !overflow-visible"
          >
            <div className="report-insights-plus-photos-body space-y-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                Auto Verifi Insights+ · {vehicleTitle}
              </p>
              <PhotoGroup
                title="Additional photos"
                photos={additionalPhotos}
                note="Keys and Registration paper records from the guided inspection."
                gridClassName="report-photo-grid report-photo-grid-additional mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-3"
                showRecordOnlyFootnote={false}
                showRecordOnlyTileMarker={false}
                trailing={
                  <>
                    <ReportGuidedPhotoDisclaimer className="mt-6" />
                    {trailingContent}
                  </>
                }
              />
            </div>
          </ReportShell>
        </div>
      ) : null}
    </>
  );
}