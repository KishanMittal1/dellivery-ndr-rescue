
import { NextResponse } from "next/server";
import { addOptOut } from "@/lib/opt-out";

export const dynamic = "force-dynamic";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request) {
  try {
    let body: any;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid JSON body",
          optedOut: false,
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
          optedOut: false,
        },
        { status: 400 }
      );
    }

    const { awb, customerMessage } = body;

    // Validate AWB.
    if (
      typeof awb !== "string" ||
      !/^[a-zA-Z0-9-]{5,40}$/.test(awb)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid AWB number",
          optedOut: false,
        },
        { status: 400 }
      );
    }

    // Only exact STOP confirmation is accepted.
    if (
      typeof customerMessage !== "string" ||
      customerMessage.trim().toUpperCase() !== "STOP"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Customer STOP confirmation is required",
          optedOut: false,
        },
        { status: 400 }
      );
    }

    // Block messaging locally before contacting TMS.
    await addOptOut(awb);

    const apiKey = process.env.TMS_API_KEY;
    const baseUrl = process.env.TMS_BASE_URL;

    if (!apiKey || !baseUrl) {
      return NextResponse.json({
        success: true,
        optedOut: true,
        tmsSynced: false,
        message:
          "Customer blocked locally. TMS configuration is missing.",
      });
    }

    let response: Response | undefined;

    // Retry temporary TMS failures.
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await fetch(
          `${baseUrl}/v1/shipments/${encodeURIComponent(awb)}/opt-out`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
              Accept: "application/json",
              "Idempotency-Key": `${awb}-opt-out`,
            },
            body: JSON.stringify({}),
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
      } catch {
        if (attempt === 3) {
          break;
        }

        await wait(attempt * 1000);
      }
    }

    return NextResponse.json({
      success: true,
      optedOut: true,
      tmsSynced: Boolean(response?.ok),
      message: response?.ok
        ? "Customer blocked locally and opt-out synced with TMS."
        : "Customer blocked locally. TMS sync is pending.",
    });
  } catch (error) {
    console.error("Opt-out processing error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to process opt-out request",
        optedOut: false,
      },
      { status: 500 }
    );
  }
}
