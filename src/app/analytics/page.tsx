
"use client";

import { useEffect, useState } from "react";

type AnalyticsData = {
  total: number;
  loadedCount: number;
  reasonCounts: Record<string, number>;
};

type ConversationData = {
  total: number;
  languageCounts: Record<string, number>;
};

export default function AnalyticsPage() {
  const [shipmentData, setShipmentData] = useState<AnalyticsData | null>(null);
  const [conversationData, setConversationData] =
    useState<ConversationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const [shipmentResponse, conversationResponse] = await Promise.all([
          fetch("/api/shipments", { cache: "no-store" }),
          fetch("/api/conversations", { cache: "no-store" }),
        ]);

        if (!shipmentResponse.ok || !conversationResponse.ok) {
          throw new Error("Analytics data could not be loaded");
        }

        const shipmentResult = await shipmentResponse.json();
        const conversationResult = await conversationResponse.json();

        if (
          !shipmentResult.success ||
          !conversationResult.success
        ) {
          throw new Error("Invalid analytics response");
        }

        setShipmentData(shipmentResult);
        setConversationData(conversationResult);
      } catch {
        setError("Unable to load analytics. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    }

    loadAnalytics();
  }, []);

  const reasonEntries = Object.entries(shipmentData?.reasonCounts || {});
  const languageEntries = Object.entries(
    conversationData?.languageCounts || {}
  );

  const maxReason = Math.max(...reasonEntries.map((item) => item[1]), 1);
  const maxLanguage = Math.max(
    ...languageEntries.map((item) => item[1]),
    1
  );

  const languageNames: Record<string, string> = {
    en: "English",
    hi: "Hindi",
    hinglish: "Hinglish",
    ta: "Tamil",
  };

  const reasonTotal = reasonEntries.reduce(
    (sum, [, count]) => sum + count,
    0
  );

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white md:p-10">
      <div className="mx-auto max-w-6xl">
        <a href="/" className="text-sm text-blue-400 hover:text-blue-300">
          Back to Overview
        </a>

        <div className="mb-8 mt-5">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Operations Workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold">Analytics Dashboard</h1>
          <p className="mt-2 text-slate-400">
            Monitor TMS shipment trends and multilingual rescue operations.
          </p>
        </div>

        {loading && (
          <p className="text-slate-400">Loading analytics data...</p>
        )}

        {error && (
          <p className="rounded-xl bg-red-950 p-4 text-red-300">{error}</p>
        )}

        {!loading && !error && shipmentData && conversationData && (
          <>
            <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">
                  Total TMS NDR Shipments
                </p>
                <h2 className="mt-3 text-3xl font-bold">
                  {shipmentData.total.toLocaleString("en-IN")}
                </h2>
                <p className="mt-2 text-xs text-emerald-400">
                  TMS reported records
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">
                  Current Page Loaded
                </p>
                <h2 className="mt-3 text-3xl font-bold">
                  {shipmentData.loadedCount ?? reasonTotal}
                </h2>
                <p className="mt-2 text-xs text-slate-400">
                  Shipment records analyzed below
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">
                  Sample Conversations
                </p>
                <h2 className="mt-3 text-3xl font-bold">
                  {conversationData.total}
                </h2>
                <p className="mt-2 text-xs text-emerald-400">
                  Evaluation dataset
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">Confirmed Rescues</p>
                <h2 className="mt-3 text-2xl font-bold">Not measured</h2>
                <p className="mt-2 text-xs text-amber-400">
                  Requires confirmed delivery outcomes
                </p>
              </div>
            </section>

            <section className="mb-6 grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <h2 className="mb-2 text-xl font-semibold">
                  NDR Reason Breakdown
                </h2>
                <p className="mb-6 text-sm text-slate-400">
                  Distribution of {reasonTotal} loaded TMS records.
                  This is not the full 2,000-record breakdown.
                </p>

                {reasonEntries.length === 0 ? (
                  <p className="text-slate-400">No reason data available.</p>
                ) : (
                  <div className="space-y-5">
                    {reasonEntries.map(([reason, count]) => (
                      <div key={reason}>
                        <div className="mb-2 flex justify-between gap-3 text-sm">
                          <span className="text-slate-300">
                            {reason.replaceAll("_", " ")}
                          </span>
                          <span className="font-semibold">
                            {count} ({((count / reasonTotal) * 100).toFixed(1)}%)
                          </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-blue-500"
                            style={{
                              width: `${(count / maxReason) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <h2 className="mb-2 text-xl font-semibold">
                  Conversation Languages
                </h2>
                <p className="mb-6 text-sm text-slate-400">
                  Language distribution across {conversationData.total} sample
                  conversations.
                </p>

                <div className="space-y-5">
                  {languageEntries.map(([language, count]) => (
                    <div key={language}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="text-slate-300">
                          {languageNames[language] || language}
                        </span>
                        <span className="font-semibold">
                          {count} (
                          {(
                            (count / Math.max(conversationData.total, 1)) *
                            100
                          ).toFixed(1)}
                          %)
                        </span>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{
                            width: `${(count / maxLanguage) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-xl font-semibold">Business Impact</h2>
              <p className="mt-2 text-sm text-slate-400">
                Project targets from the challenge brief, not measured results.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-lg bg-slate-950 p-4">
                  <p className="text-sm text-slate-400">
                    RTO Cost per Shipment
                  </p>
                  <p className="mt-2 text-xl font-bold">₹150–₹200</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Estimate from project brief
                  </p>
                </div>

                <div className="rounded-lg bg-slate-950 p-4">
                  <p className="text-sm text-slate-400">
                    Re-attempt Success Target
                  </p>
                  <p className="mt-2 text-xl font-bold">Above 70%</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Four-week pilot target
                  </p>
                </div>

                <div className="rounded-lg bg-slate-950 p-4">
                  <p className="text-sm text-slate-400">
                    Cost per Rescued Shipment
                  </p>
                  <p className="mt-2 text-xl font-bold">Below ₹10</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Operations target
                  </p>
                </div>
              </div>

              <p className="mt-5 text-xs text-slate-500">
                Actual rescue rate, delivery success and savings are not
                calculated until confirmed TMS outcomes are available.
              </p>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
