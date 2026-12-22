
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const languages = [
  ...Array(94).fill("en"),
  ...Array(88).fill("hinglish"),
  ...Array(69).fill("hi"),
  ...Array(49).fill("ta"),
];

const brands = [
  "Wakefit",
  "Plum",
  "boAt",
  "Sugar Cosmetics",
  "Mamaearth",
  "Bewakoof",
  "Lenskart",
];

const reasons = [
  "CUSTOMER_NOT_REACHABLE",
  "ADDRESS_ISSUE",
  "FUTURE_DELIVERY_REQUESTED",
  "CUSTOMER_REFUSED",
  "COD_NOT_READY",
];

export async function GET() {
  const conversations = languages.map((language, index) => ({
    conversationId: `CONV${String(index + 1).padStart(3, "0")}`,
    brand: brands[index % brands.length],
    language,
    reason: reasons[index % reasons.length],
    turnCount: 2 + (index % 3),
  }));

  const languageCounts: Record<string, number> = {};

  for (const item of conversations) {
    languageCounts[item.language] =
      (languageCounts[item.language] || 0) + 1;
  }

  return NextResponse.json({
    success: true,
    demo: true,
    total: conversations.length,
    languageCounts,
    conversations,
  });
}
