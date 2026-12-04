import Link from "next/link";
import { fulfillLavBooking } from "@/lib/lav/fulfill-booking";
import {
  getLavBookingByRef,
  getLavBookingByStripeSession,
  updateLavBooking,
} from "@/lib/lav/booking-store";
import { getStripe, isStripeConfigured } from "@/lib/stripe";

export default async function LavBookingSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; session_id?: string }>;
}) {
  // `?ref=` is untrusted and is NOT used to look anything up. The booking is identified
  // only through the Stripe Checkout session, which must be paid, must name the booking
  // in its (server-set) metadata, and must be the session we created for that booking.
  const { session_id: rawSessionId } = await searchParams;
  const sessionId = rawSessionId?.trim() ?? "";
  let bookingRef = "";
  let captureLinks: { label: string; inspectUrl: string; assetIndex: number }[] =
    [];

  if (sessionId && isStripeConfigured()) {
    try {
      const session = await getStripe().checkout.sessions.retrieve(sessionId);
      const metaRef = session.metadata?.lavBookingRef?.trim() ?? "";
      let record = metaRef ? await getLavBookingByStripeSession(session.id) : null;
      if (!record && metaRef) {
        record = await getLavBookingByRef(metaRef);
      }

      const verified =
        session.payment_status === "paid" &&
        record !== null &&
        record.bookingRef === metaRef &&
        (record.stripeSessionId === session.id || !record.stripeSessionId);

      if (verified && record) {
        bookingRef = record.bookingRef;
        if (record.status === "pending_payment" || !record.stripeSessionId) {
          await updateLavBooking(bookingRef, {
            status: "paid",
            stripeSessionId: session.id,
          });
        }
        let current = await getLavBookingByRef(bookingRef);
        if (current?.status === "paid" && !current.fulfillment) {
          try {
            await fulfillLavBooking(bookingRef);
            current = await getLavBookingByRef(bookingRef);
          } catch {
            // Webhook may fulfill shortly after redirect.
          }
        }
        captureLinks = current?.fulfillment?.captureLinks ?? [];
      }
    } catch {
      // Invalid session id or Stripe error — show the generic message only.
    }
  }

  return (
    <div className="lav min-h-[60vh] px-4 py-16">
      <div className="av-site-container mx-auto max-w-xl text-center">
        <h1 className="text-2xl font-extrabold text-white">Payment received</h1>
        <p className="mt-3 text-slate-400">
          {bookingRef ? (
            <>
              Booking reference <strong className="text-white">{bookingRef}</strong>.
              We&apos;ve emailed confirmation and capture links.
            </>
          ) : (
            "Your booking is being processed. We'll email your confirmation and capture links shortly."
          )}
        </p>
        {captureLinks.length > 0 ? (
          <ul className="mt-8 space-y-3 text-left text-sm text-slate-300">
            {captureLinks.map((link) => (
              <li
                key={link.inspectUrl}
                className="rounded-xl border border-white/10 bg-ink-800/80 p-4"
              >
                <p className="font-semibold text-white">
                  Asset {link.assetIndex}: {link.label}
                </p>
                <a
                  href={link.inspectUrl}
                  className="mt-2 inline-block text-accent-500 underline"
                >
                  Vendor capture link
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        <Link
          href="/inspections/lender-asset-verification#book"
          className="btn btn-light no-arrow mt-10 inline-flex"
        >
          Back to Lender Asset Verification
        </Link>
      </div>
    </div>
  );
}
