/* eslint-disable jsx-a11y/alt-text -- @react-pdf/renderer Image has no alt prop */
import React from "react";
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { getCompanyDetails } from "./company";
import { getReportTierConfig, resolveReportTier } from "./pricing";
import {
  REPORT_LOGO_PNG_PATH,
  TAX_INVOICE_FOOTER_LOGO_HEIGHT,
  TAX_INVOICE_FOOTER_LOGO_WIDTH,
  TAX_INVOICE_HEADER_LOGO_HEIGHT,
  TAX_INVOICE_HEADER_LOGO_WIDTH,
  REPORT_LOGO_OBJECT_POSITION,
} from "./report-logo-size";
import { publicPdfImage } from "./pdf-local-image";
import { formatReportReference } from "./report-design";
import { PPI_CUSTOMER_BOOKING_HEADING } from "./pre-purchase/constants";
import type { PrePurchaseBookingPayload } from "./pre-purchase/types";
import type { VehicleReport } from "./types";

const BLUE = "#0073E3";
const NAVY = "#0f172a";
const GREY = "#64748b";
const BORDER = "#e2e8f0";
const BORDER_ROW = "#f1f5f9";
const HEADER_BG = "#f1f5f9";
const TABLE_PAD_V = 7;
const TABLE_PAD_H = 12;
const PDF_BORDER_OUTER = 0.75;
const PDF_BORDER_INNER = 0.5;
const LOGO = publicPdfImage(REPORT_LOGO_PNG_PATH);

export type TaxInvoicePdfProps = {
  report: VehicleReport;
  invoiceNumber: string;
  invoiceDate: Date;
  /** List price (inc. GST) before discount. */
  listPriceCents: number;
  amountPaidCents: number;
  promoCode?: string | null;
  currency?: string;
};

function formatLongAuDate(date: Date): string {
  return date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatAbnDisplay(abn: string): string {
  const digits = abn.replace(/\D/g, "");
  if (digits.length !== 11) return abn.trim() || "—";
  return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 11)}`;
}

function formatMoney(cents: number, currency: string): string {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

function splitGstInclusive(totalCents: number): {
  exGstCents: number;
  gstCents: number;
} {
  const exGstCents = Math.round(totalCents / 1.1);
  const gstCents = totalCents - exGstCents;
  return { exGstCents, gstCents };
}

/** Ensures $0 checkouts still show list price + discount (e.g. AVFREE). */
export function resolveTaxInvoiceLineAmounts(input: {
  listPriceCents: number | null | undefined;
  amountPaidCents: number | null | undefined;
  fallbackListCents: number;
}): {
  listPriceCents: number;
  amountPaidCents: number;
  discountCents: number;
} {
  const fallback = Math.max(0, Math.round(input.fallbackListCents));
  let list =
    input.listPriceCents != null && input.listPriceCents > 0
      ? Math.round(input.listPriceCents)
      : fallback;
  let paid =
    input.amountPaidCents != null
      ? Math.max(0, Math.round(input.amountPaidCents))
      : list;
  if (list <= 0) list = fallback;
  if (paid === 0 && list < fallback) list = fallback;
  if (paid > list) list = paid;
  return {
    listPriceCents: list,
    amountPaidCents: paid,
    discountCents: Math.max(0, list - paid),
  };
}

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 9,
    fontFamily: "Helvetica",
    color: NAVY,
    backgroundColor: "#ffffff",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 28,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: BLUE,
  },
  logo: {
    width: TAX_INVOICE_HEADER_LOGO_WIDTH,
    height: TAX_INVOICE_HEADER_LOGO_HEIGHT,
    objectFit: "contain",
    objectPosition: REPORT_LOGO_OBJECT_POSITION,
    alignSelf: "flex-start",
  },
  tagline: {
    marginTop: 8,
    fontSize: 7,
    color: BLUE,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  taxTitle: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    color: NAVY,
    letterSpacing: 0.5,
  },
  twoCol: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 22,
  },
  box: {
    flex: 1,
    borderWidth: PDF_BORDER_OUTER,
    borderColor: BORDER,
  },
  boxHeader: {
    backgroundColor: HEADER_BG,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: PDF_BORDER_INNER,
    borderBottomColor: BORDER,
  },
  boxHeaderText: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: NAVY,
  },
  boxBody: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    lineHeight: 1.55,
    fontSize: 9,
  },
  boxLineBold: { fontFamily: "Helvetica-Bold" },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    marginBottom: 8,
    color: NAVY,
  },
  kvTable: {
    borderWidth: PDF_BORDER_OUTER,
    borderColor: BORDER,
    marginBottom: 22,
  },
  kvRow: {
    flexDirection: "row",
    borderBottomWidth: PDF_BORDER_INNER,
    borderBottomColor: BORDER_ROW,
  },
  kvLabel: {
    width: "32%",
    backgroundColor: HEADER_BG,
    paddingVertical: TABLE_PAD_V,
    paddingHorizontal: TABLE_PAD_H,
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
    borderRightWidth: PDF_BORDER_INNER,
    borderRightColor: BORDER,
  },
  kvValue: {
    flex: 1,
    paddingVertical: TABLE_PAD_V,
    paddingHorizontal: TABLE_PAD_H,
    fontSize: 8.5,
  },
  amountTable: {
    borderWidth: PDF_BORDER_OUTER,
    borderColor: BORDER,
  },
  amountHead: {
    flexDirection: "row",
    backgroundColor: HEADER_BG,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderBottomWidth: PDF_BORDER_INNER,
    borderBottomColor: BORDER,
  },
  amountHeadText: {
    color: NAVY,
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
  },
  amountRow: {
    flexDirection: "row",
    borderBottomWidth: PDF_BORDER_INNER,
    borderBottomColor: BORDER_ROW,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  amountTotalRow: {
    flexDirection: "row",
    borderTopWidth: 2,
    borderTopColor: NAVY,
    paddingVertical: 10,
    paddingHorizontal: 10,
    backgroundColor: HEADER_BG,
  },
  colDesc: { flex: 1 },
  colAmt: { width: 100, textAlign: "right" },
  totalLabel: { fontFamily: "Helvetica-Bold", fontSize: 9 },
  totalAmt: { fontFamily: "Helvetica-Bold", fontSize: 10 },
  pageFooter: {
    position: "absolute",
    bottom: 28,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: PDF_BORDER_INNER,
    borderTopColor: BORDER,
    paddingTop: 12,
    minHeight: 56,
  },
  footerLogo: {
    width: TAX_INVOICE_FOOTER_LOGO_WIDTH,
    height: TAX_INVOICE_FOOTER_LOGO_HEIGHT,
    objectFit: "contain",
    objectPosition: REPORT_LOGO_OBJECT_POSITION,
    alignSelf: "flex-start",
  },
  footerMeta: { fontSize: 8, color: GREY },
});

function KeyValueTable({
  rows,
}: {
  rows: { label: string; value: string }[];
}) {
  return (
    <View style={styles.kvTable}>
      {rows.map((row, i) => (
        <View
          key={row.label}
          style={[
            styles.kvRow,
            i === rows.length - 1 ? { borderBottomWidth: 0 } : {},
          ]}
        >
          <Text style={styles.kvLabel}>{row.label}</Text>
          <Text style={styles.kvValue}>{row.value}</Text>
        </View>
      ))}
    </View>
  );
}

export function TaxInvoicePdf({
  report,
  invoiceNumber,
  invoiceDate,
  listPriceCents,
  amountPaidCents,
  promoCode,
  currency = "aud",
}: TaxInvoicePdfProps) {
  const company = getCompanyDetails();
  const tier = resolveReportTier(report.tier);
  const tierConfig = getReportTierConfig(tier);
  const vehicleLabel = `${report.vehicle.year} ${report.vehicle.make} ${report.vehicle.model}`.trim();
  const regoLine = report.vehicle.rego
    ? `${report.vehicle.rego} (${report.vehicle.state})`
    : "—";
  const vinLine = report.vehicle.vin?.trim() || "—";
  const reportGenerated = formatLongAuDate(new Date(report.createdAt));
  const amounts = resolveTaxInvoiceLineAmounts({
    listPriceCents,
    amountPaidCents,
    fallbackListCents: tierConfig.priceCents,
  });
  const { gstCents } = splitGstInclusive(amounts.amountPaidCents);
  const productDescription = tierConfig.name;
  const discountLabel = promoCode?.trim()
    ? `Promotion / discount (${promoCode.trim().toUpperCase()})`
    : "Promotion / discount";

  return (
    <Document title={`Tax Invoice ${invoiceNumber}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.topRow}>
          <View style={{ alignItems: "flex-start" }}>
            <Image src={LOGO} style={styles.logo} />
            <Text style={styles.tagline}>
              Past | Present | Future Vehicle Insights
            </Text>
          </View>
          <Text style={styles.taxTitle}>TAX INVOICE</Text>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.box}>
            <View style={styles.boxHeader}>
              <Text style={styles.boxHeaderText}>Supplier</Text>
            </View>
            <View style={styles.boxBody}>
              <Text style={styles.boxLineBold}>{company.legalName}</Text>
              <Text>ABN: {formatAbnDisplay(company.abn || "76692062061")}</Text>
              <Text>{company.address}</Text>
              <Text>{company.website}</Text>
            </View>
          </View>
          <View style={styles.box}>
            <View style={styles.boxHeader}>
              <Text style={styles.boxHeaderText}>Invoice details</Text>
            </View>
            <View style={styles.boxBody}>
              <Text>Invoice no: {invoiceNumber}</Text>
              <Text>Invoice date: {formatLongAuDate(invoiceDate)}</Text>
              <Text style={styles.boxLineBold}>Payment status: PAID</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Supply details</Text>
        <KeyValueTable
          rows={[
            { label: "Description", value: productDescription },
            { label: "Vehicle", value: vehicleLabel },
            { label: "Registration", value: regoLine },
            { label: "VIN", value: vinLine },
            { label: "Report generated", value: reportGenerated },
            {
              label: "Report reference",
              value: formatReportReference(report.vehicle),
            },
          ]}
        />

        <Text style={styles.sectionTitle}>Amount</Text>
        <View style={styles.amountTable}>
          <View style={styles.amountHead}>
            <Text style={[styles.amountHeadText, styles.colDesc]}>
              Description
            </Text>
            <Text style={[styles.amountHeadText, styles.colAmt]}>
              Amount (inc. GST)
            </Text>
          </View>
          <View style={styles.amountRow}>
            <Text style={styles.colDesc}>{productDescription}</Text>
            <Text style={styles.colAmt}>
              {formatMoney(amounts.listPriceCents, currency)}
            </Text>
          </View>
          {amounts.discountCents > 0 ? (
            <View style={styles.amountRow}>
              <Text style={styles.colDesc}>{discountLabel}</Text>
              <Text style={styles.colAmt}>
                {formatMoney(-amounts.discountCents, currency)}
              </Text>
            </View>
          ) : null}
          <View style={styles.amountRow}>
            <Text style={styles.colDesc}>GST (10%)</Text>
            <Text style={styles.colAmt}>{formatMoney(gstCents, currency)}</Text>
          </View>
          <View style={styles.amountTotalRow}>
            <Text style={[styles.colDesc, styles.totalLabel]}>
              TOTAL PAID (INC. GST)
            </Text>
            <Text style={[styles.colAmt, styles.totalAmt]}>
              {formatMoney(amounts.amountPaidCents, currency)}
            </Text>
          </View>
        </View>

        <View style={styles.pageFooter} fixed>
          <Image src={LOGO} style={styles.footerLogo} />
          <Text style={styles.footerMeta}>{company.website}</Text>
        </View>
      </Page>
    </Document>
  );
}

export type PpiTaxInvoicePdfProps = {
  payload: PrePurchaseBookingPayload;
  invoiceDate: Date;
  listPriceCents: number;
  amountPaidCents: number;
  currency?: string;
};

export function PpiTaxInvoicePdf({
  payload,
  invoiceDate,
  listPriceCents,
  amountPaidCents,
  currency = "aud",
}: PpiTaxInvoicePdfProps) {
  const company = getCompanyDetails();
  const invoiceNumber = payload.bookingRef;
  const vehicleLabel =
    `${payload.vehicleYear} ${payload.vehicleMake} ${payload.vehicleModel}`.trim();
  const regoLine = payload.vehicleRego
    ? `${payload.vehicleRego} (${payload.vehicleState})`
    : "—";
  const vinLine = payload.vehicleVin?.trim() || "—";
  const amounts = resolveTaxInvoiceLineAmounts({
    listPriceCents,
    amountPaidCents,
    fallbackListCents: listPriceCents,
  });
  const { gstCents } = splitGstInclusive(amounts.amountPaidCents);
  const promoCode = payload.promoCode?.trim();
  const discountLabel = promoCode
    ? `Promotion / discount (${promoCode.toUpperCase()})`
    : "Promotion / discount";

  return (
    <Document title={`Tax Invoice ${invoiceNumber}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.topRow}>
          <View style={{ alignItems: "flex-start" }}>
            <Image src={LOGO} style={styles.logo} />
            <Text style={styles.tagline}>
              Past | Present | Future Vehicle Insights
            </Text>
          </View>
          <Text style={styles.taxTitle}>TAX INVOICE</Text>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.box}>
            <View style={styles.boxHeader}>
              <Text style={styles.boxHeaderText}>Supplier</Text>
            </View>
            <View style={styles.boxBody}>
              <Text style={styles.boxLineBold}>{company.legalName}</Text>
              <Text>ABN: {formatAbnDisplay(company.abn || "76692062061")}</Text>
              <Text>{company.address}</Text>
              <Text>{company.website}</Text>
            </View>
          </View>
          <View style={styles.box}>
            <View style={styles.boxHeader}>
              <Text style={styles.boxHeaderText}>Invoice details</Text>
            </View>
            <View style={styles.boxBody}>
              <Text>Invoice no: {invoiceNumber}</Text>
              <Text>Invoice date: {formatLongAuDate(invoiceDate)}</Text>
              <Text style={styles.boxLineBold}>Payment status: PAID</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Supply details</Text>
        <KeyValueTable
          rows={[
            { label: "Description", value: PPI_CUSTOMER_BOOKING_HEADING },
            { label: "Customer", value: payload.contactName.trim() || "—" },
            { label: "Vehicle", value: vehicleLabel || "—" },
            { label: "Registration", value: regoLine },
            { label: "VIN", value: vinLine },
            { label: "Booking reference", value: payload.bookingRef },
          ]}
        />

        <Text style={styles.sectionTitle}>Amount</Text>
        <View style={styles.amountTable}>
          <View style={styles.amountHead}>
            <Text style={[styles.amountHeadText, styles.colDesc]}>
              Description
            </Text>
            <Text style={[styles.amountHeadText, styles.colAmt]}>
              Amount (inc. GST)
            </Text>
          </View>
          <View style={styles.amountRow}>
            <Text style={styles.colDesc}>{PPI_CUSTOMER_BOOKING_HEADING}</Text>
            <Text style={styles.colAmt}>
              {formatMoney(amounts.listPriceCents, currency)}
            </Text>
          </View>
          {amounts.discountCents > 0 ? (
            <View style={styles.amountRow}>
              <Text style={styles.colDesc}>{discountLabel}</Text>
              <Text style={styles.colAmt}>
                {formatMoney(-amounts.discountCents, currency)}
              </Text>
            </View>
          ) : null}
          <View style={styles.amountRow}>
            <Text style={styles.colDesc}>GST (10%)</Text>
            <Text style={styles.colAmt}>{formatMoney(gstCents, currency)}</Text>
          </View>
          <View style={styles.amountTotalRow}>
            <Text style={[styles.colDesc, styles.totalLabel]}>
              TOTAL PAID (INC. GST)
            </Text>
            <Text style={[styles.colAmt, styles.totalAmt]}>
              {formatMoney(amounts.amountPaidCents, currency)}
            </Text>
          </View>
        </View>

        <View style={styles.pageFooter} fixed>
          <Image src={LOGO} style={styles.footerLogo} />
          <Text style={styles.footerMeta}>{company.website}</Text>
        </View>
      </Page>
    </Document>
  );
}
