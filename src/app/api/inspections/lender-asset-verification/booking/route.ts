import { NextRequest, NextResponse } from "next/server";
import { sendContactFormEmail } from "@/lib/email";
import {
  isLavBookingStoreConfigured,
  saveLavBooking,
  updateLavBooking,
} from "@/lib/lav/booking-store";
import { fulfillLavBooking } from "@/lib/lav/fulfill-booking";
import { allocateLavBookingRef } from "@/lib/lav/booking-ref";
import { parseLavBookingBody } from "@/lib/lav/parse-booking-body";
import { createLavStripeCheckoutSession } from "@/lib/lav/stripe-checkout";
import type { LavCaptureLink } from "@/lib/lav/types";
import { LAV_INVOICE_PROMO } from "@/lib/lav/types";
import { isStripeConfigured } from "@/lib/stripe";
import {
  guardBrowserPost,
  isProductionRuntime,
  readBoundedJson,
} from "@/lib/security";

function publicCaptureLinks(links: LavCaptureLink[]) {
  return links.map((link) => ({
    assetIndex: link.assetIndex,
    inspectUrl: link.inspectUrl,
    label: link.label,
  }));
}

function formatBookingMessage(payload: Record<string, unknown>): string {
  const assets = Array.isArray(payload.assets) ? payload.assets : [];
  return [
    `Booking ref: ${payload.bookingRef}`,
    `Inspection: ${payload.inspectionType}`,
    `Total: ${payload.subtotal} + GST ${payload.gst} = ${payload.estimate} inc GST`,
    "",
    ...assets.map((raw, i) => {
      const a = raw as Record<string, unknown>;
      return `Asset ${i + 1}: ${a.type} | ${a.year} ${a.make} ${a.model}`;
    }),
  ].join("\n");
}

export async function POST(req: NextRequest) {
  const blocked = guardBrowserPost(req, "lav-booking", 6, 60 * 60 * 1000);
  if (blocked) return blocked;

  try {
    const body = (await readBoundedJson(req)) as Record<string, unknown>;
    const parsed = parseLavBookingBody(body);
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const { payload: parsedPayload } = parsed;
    const bookingRef = await allocateLavBookingRef();
    const payload = { ...parsedPayload, bookingRef };
    const invoiceAccount = payload.promoCode === LAV_INVOICE_PROMO;

    if (!isLavBookingStoreConfigured()) {
      await sendContactFormEmail({
        name: payload.contactName,
        email: payload.contactEmail,
        phone: payload.contactPhone,
        subject: `Asset verification booking ${payload.bookingRef}`,
        message: formatBookingMessage(payload as unknown as Record<string, unknown>),
      });
      return NextResponse.json({
        ok: true,
        bookingRef: payload.bookingRef,
        fallback: true,
        message:
          "Booking emailed to Auto Verifi. Full capture links require Supabase on the server.",
      });
    }

    await saveLavBooking(
      payload,
      invoiceAccount ? "invoiced" : "pending_payment",
    );

    if (invoiceAccount) {
      try {
        const fulfillment = await fulfillLavBooking(payload.bookingRef);
        return NextResponse.json({
          ok: true,
          bookingRef: payload.bookingRef,
          invoiced: true,
          captureLinks: publicCaptureLinks(fulfillment.captureLinks),
        });
      } catch (err) {
        console.error("[lav-booking] invoiced fulfill failed:", err);
        await updateLavBooking(payload.bookingRef, { status: "failed" }).catch(
          () => {},
        );
        return NextResponse.json(
          {
            error:
              "We saved your booking but could not send confirmation. Please contact us with your reference.",
          },
          { status: 503 },
        );
      }
    }

    if (isStripeConfigured()) {
      const checkoutUrl = await createLavStripeCheckoutSession(payload);
      if (checkoutUrl) {
        return NextResponse.json({
          ok: true,
          bookingRef: payload.bookingRef,
          checkoutUrl,
        });
      }
    }

    if (isProductionRuntime()) {
      // Never hand out free bookings because Stripe is misconfigured or errored.
      console.error(
        "[lav-booking] Stripe checkout unavailable in production; booking left pending_payment:",
        payload.bookingRef,
      );
      return NextResponse.json(
        { error: "Online payment is temporarily unavailable. Please email us to book." },
        { status: 503 },
      );
    }

    // Local/dev demo mode only.
    await updateLavBooking(payload.bookingRef, { status: "paid" });
    try {
      const fulfillment = await fulfillLavBooking(payload.bookingRef);
      return NextResponse.json({
        ok: true,
        bookingRef: payload.bookingRef,
        demo: true,
        captureLinks: publicCaptureLinks(fulfillment.captureLinks),
      });
    } catch (err) {
      console.error("[lav-booking] demo fulfill failed:", err);
      await updateLavBooking(payload.bookingRef, { status: "failed" }).catch(
        () => {},
      );
      return NextResponse.json(
        { error: "Demo fulfillment failed." },
        { status: 503 },
      );
    }
  } catch (err) {
    console.error("[lav-booking]", err);
    return NextResponse.json(
      { error: "We could not submit your booking. Please email us directly." },
      { status: 503 },
    );
  }
}
