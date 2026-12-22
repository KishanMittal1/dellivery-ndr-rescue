
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const languages = [
  ...Array(94).fill("en"),
  ...Array(88).fill("hinglish"),
  ...Array(69).fill("hi"),
  ...Array(49).fill("ta"),
];

const reasons = [
  "CUSTOMER_NOT_REACHABLE",
  "ADDRESS_ISSUE",
  "FUTURE_DELIVERY_REQUESTED",
  "CUSTOMER_REFUSED",
  "COD_NOT_READY",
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

const demoMessages: Record<string, string[]> = {
  en: [
    "Hello, I received a delivery notification. Can you help me?",
    "I would prefer another delivery attempt. Please share the available options.",
  ],
  hinglish: [
    "Hello, mera parcel deliver nahi hua. Kya aap help kar sakte ho?",
    "Please ek aur delivery attempt arrange kar dijiye.",
  ],
  hi: [
    "नमस्ते, मेरा पार्सल डिलीवर नहीं हुआ है। क्या आप मदद कर सकते हैं?",
    "कृपया डिलीवरी का एक और प्रयास करवाइए।",
  ],
  ta: [
    "வணக்கம், எனது பார்சல் இன்னும் கிடைக்கவில்லை. உதவ முடியுமா?",
    "மீண்டும் ஒரு டெலிவரி முயற்சி செய்ய முடியுமா?",
  ],
};

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!/^CONV\d{3}$/.test(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid conversation ID" },
        { status: 400 }
      );
    }

    const index = Number(id.slice(4)) - 1;

    if (index < 0 || index >= 300) {
      return NextResponse.json(
        { success: false, error: "Conversation not found" },
        { status: 404 }
      );
    }

    const language = languages[index];
    const conversation = {
      conversationId: id,
      brand: brands[index % brands.length],
      language,
      reason: reasons[index % reasons.length],
      customerTurns: demoMessages[language],
    };

    return NextResponse.json({
      success: true,
      demo: true,
      conversation,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to load conversation" },
      { status: 500 }
    );
  }
}
