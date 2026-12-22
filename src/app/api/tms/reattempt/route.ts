
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getISTDate() {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.TMS_API_KEY;
    const baseUrl = process.env.TMS_BASE_URL;

    if (!apiKey || !baseUrl) {
      return NextResponse.json(
        {
          success: false,
          error: "TMS configuration is missing",
          reattemptScheduled: false,
        },
        { status: 500 }
      );
    }

    let body: any;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid JSON request",
          reattemptScheduled: false,
        },
        { status: 400 }
      );
    }

    // Validate request body.
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        {
          success: false,
          error: "Request body must be a valid JSON object",
          reattemptScheduled: false,
        },
        { status: 400 }
      );
    }

    const { awb, date, slot, note, customerConsent } = body;

    // Customer consent is mandatory.
    if (customerConsent !== true) {
      return NextResponse.json(
        {
          success: false,
          error: "Customer consent is required before scheduling a reattempt",
          reattemptScheduled: false,
          consentRequired: true,
        },
        { status: 400 }
      );
    }

    // Validate AWB.
    if (
      typeof awb !== "string" ||
      !/^[a-zA-Z0-9-]{5,40}$/.test(awb)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid AWB number",
          reattemptScheduled: false,
        },
        { status: 400 }
      );
    }

    // Validate date format.
    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Date must be YYYY-MM-DD",
          reattemptScheduled: false,
        },
        { status: 400 }
      );
    }

    const selectedDate = new Date(`${date}T00:00:00.000Z`);

    if (
      Number.isNaN(selectedDate.getTime()) ||
      selectedDate.toISOString().slice(0, 10) !== date
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid calendar date",
          reattemptScheduled: false,
        },
        { status: 400 }
      );
    }

    // Allow today to the next 3 days only.
    const today = getISTDate();

    const maxDate = new Date(
      Date.parse(`${today}T00:00:00.000Z`) + 3 * 86400000
    )
      .toISOString()
      .slice(0, 10);

    if (date < today || date > maxDate) {
      return NextResponse.json(
        {
          success: false,
          error: "Choose today or a date within 3 days",
          reattemptScheduled: false,
        },
        { status: 400 }
      );
    }

    // Sunday is not allowed.
    if (selectedDate.getUTCDay() === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Sunday reattempt is not allowed",
          reattemptScheduled: false,
        },
        { status: 400 }
      );
    }

    // Validate delivery slot.
    const validSlots = ["morning", "afternoon", "evening"];

    if (
      typeof slot !== "string" ||
      !validSlots.includes(slot)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid delivery slot",
          reattemptScheduled: false,
        },
        { status: 400 }
      );
    }

    const safeNote =
      typeof note === "string"
        ? note.trim().slice(0, 200)
        : "Customer confirmed delivery reattempt";

    // Same AWB/date/slot uses the same idempotency key.
    const idempotencyKey = `${awb}-${date}-${slot}`;

    let response: Response | undefined;

    // Retry temporary TMS failures.
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await fetch(
          `${baseUrl}/v1/shipments/${encodeURIComponent(awb)}/reattempt`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
              Accept: "application/json",
              "Idempotency-Key": idempotencyKey,
            },
            body: JSON.stringify({
              date,
              slot,
              note: safeNote,
            }),
            cache: "no-store",
            signal: AbortSignal.timeout(15000),
          }
        );

        const retryable =
          response.status === 429 ||
          [500, 502, 503, 504].includes(response.status);

        if (!retryable || attempt === 3) {
          break;
        }

        const retryAfter = Number(
          response.headers.get("Retry-After") || "0"
        );

        const delay =
          response.status === 429 && retryAfter > 0
            ? Math.min(retryAfter * 1000, 10000)
            : attempt * 1000;

        await wait(delay);
      } catch (error) {
        if (attempt === 3) {
          throw error;
        }

        await wait(attempt * 1000);
      }
    }

    if (!response || !response.ok) {
      return NextResponse.json(
        {
          success: false,
          error: "TMS reattempt request failed",
          statusCode: response?.status || 500,
          reattemptScheduled: false,
          retryEnabled: true,
        },
        { status: response?.status || 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Reattempt request accepted by TMS",
      awb,
      date,
      slot,
      reattemptScheduled: true,
      source: "TMS Sandbox",
      retryEnabled: true,
      idempotencyEnabled: true,
      consentRequired: true,
    });
  } catch (error) {
    console.error("TMS reattempt error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to process reattempt request",
        reattemptScheduled: false,
      },
      { status: 500 }
    );
  }
}
