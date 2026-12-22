import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function GET() {
  try {
    const apiKey = process.env.TMS_API_KEY;
    const baseUrl = process.env.TMS_BASE_URL;

    if (!apiKey || !baseUrl) {
      return NextResponse.json(
        { success: false, error: "TMS configuration is missing" },
        { status: 500 }
      );
    }

    let response: Response | undefined;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await fetch(
          `${baseUrl}/v1/ndr?status=open&page=1&per_page=50`,
          {
            headers: {
              Authorization: `Bearer ${apiKey}`,
              Accept: "application/json",
            },
            cache: "no-store",
            signal: AbortSignal.timeout(15000),
          }
        );

        const retryable =
          response.status === 429 ||
          [500, 502, 503, 504].includes(response.status);

        if (!retryable || attempt === 3) break;

        const retryAfter = Number(
          response.headers.get("Retry-After") || "0"
        );

        await wait(
          response.status === 429 && retryAfter > 0
            ? Math.min(retryAfter * 1000, 10000)
            : attempt * 1000
        );
      } catch (error) {
        if (attempt === 3) throw error;
        await wait(attempt * 1000);
      }
    }

    if (!response || !response.ok) {
      return NextResponse.json(
        {
          success: false,
          error: "Unable to fetch shipments from TMS",
          statusCode: response?.status || 500,
        },
        { status: response?.status || 500 }
      );
    }

    const result = await response.json();

    // TMS response may use shipments, data or ndrs.
    const records = Array.isArray(result.shipments)
      ? result.shipments
      : Array.isArray(result.data)
      ? result.data
      : Array.isArray(result.ndrs)
      ? result.ndrs
      : [];

    const reasonCounts: Record<string, number> = {};

    const shipments = records.map((item: any) => {
      const reason =
        item.reason ??
        item.reasonCode ??
        item.reason_code ??
        "UNKNOWN";

      reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;

      return {
        awb: item.awb ?? "",
        brand: item.brand ?? "Unknown",
        reason,
        codAmount: item.codAmount ?? item.cod_amount ?? null,
        paymentMode: item.paymentMode ?? item.payment_mode ?? "N/A",
        attemptNo: item.attemptNo ?? item.attempt_no ?? null,
        attemptedAt: item.attemptedAt ?? item.attempted_at ?? null,
      };
    });

    return NextResponse.json({
      success: true,
      source: "TMS Sandbox",
      total: result.total ?? shipments.length,
      page: result.page ?? 1,
      nextPage: result.nextPage ?? result.next_page ?? null,
      loadedCount: shipments.length,
      reasonCounts,
      shipments,
      privacy: "Customer phone numbers and addresses are excluded.",
    });
  } catch (error) {
    console.error("Shipment API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to connect to TMS",
      },
      { status: 500 }
    );
  }
}