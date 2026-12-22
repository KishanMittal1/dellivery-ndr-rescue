
"use client";

import { useEffect, useState } from "react";

type Shipment = {
  awb: string;
  brand: string;
  reason: string;
  codAmount: number | null;
  paymentMode: string;
  attemptNo: number | null;
  attemptedAt: string | null;
};

type TimelineEvent = {
  status: string;
  timestamp: string | null;
  detail: string | null;
};

type ShipmentDetail = {
  awb: string;
  status: string;
  brand: string;
  paymentMode: string;
  codAmount: number | null;
  timeline: TimelineEvent[];
};

export default function TimelinePage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selectedAwb, setSelectedAwb] = useState("");
  const [detail, setDetail] = useState<ShipmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");

  useEffect(() => {
    async function loadShipments() {
      try {
        const response = await fetch("/api/shipments", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to load shipments");
        }

        const data = await response.json();
        const records = data.shipments || [];

        setShipments(records);

        if (records.length > 0) {
          setSelectedAwb(records[0].awb);
        }
      } catch {
        setError("Shipment data could not be loaded.");
      } finally {
        setLoading(false);
      }
    }

    loadShipments();
  }, []);

  useEffect(() => {
    if (!selectedAwb) return;

    async function loadTimeline() {
      setDetailLoading(true);
      setDetailError("");
      setDetail(null);

      try {
        const response = await fetch(
          `/api/tms/shipments/${encodeURIComponent(selectedAwb)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success || !data.shipment) {
          throw new Error("Unable to load TMS timeline");
        }

        setDetail(data.shipment);
      } catch {
        setDetailError(
          "Actual TMS shipment timeline could not be loaded."
        );
      } finally {
        setDetailLoading(false);
      }
    }

    loadTimeline();
  }, [selectedAwb]);

  const selectedShipment = shipments.find(
    (shipment) => shipment.awb === selectedAwb
  );

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white md:p-10">
      <div className="mx-auto max-w-5xl">
        <a href="/" className="text-sm text-blue-400 hover:text-blue-300">
          Back to Overview
        </a>

        <div className="mb-8 mt-5">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Operations Workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold">Rescue Timeline</h1>
          <p className="mt-2 text-slate-400">
            Track actual shipment events and rescue progress.
          </p>
        </div>

        {loading && (
          <p className="text-slate-400">Loading shipment data...</p>
        )}

        {error && (
          <p className="rounded-lg bg-red-950 p-4 text-red-300">
            {error}
          </p>
        )}

        {!loading && !error && (
          <>
            <section className="mb-6 rounded-xl border border-slate-800 bg-slate-900 p-5">
              <label className="mb-2 block text-sm text-slate-400">
                Select Shipment
              </label>

              <select
                value={selectedAwb}
                onChange={(event) => setSelectedAwb(event.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
              >
                {shipments.map((shipment) => (
                  <option key={shipment.awb} value={shipment.awb}>
                    {shipment.awb} - {shipment.brand}
                  </option>
                ))}
              </select>
            </section>

            {selectedShipment && (
              <>
                <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ["AWB Number", selectedShipment.awb],
                    ["Brand", selectedShipment.brand],
                    ["NDR Reason", selectedShipment.reason.replaceAll("_", " ")],
                    ["Attempt Number", selectedShipment.attemptNo ?? "N/A"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-slate-800 bg-slate-900 p-4"
                    >
                      <p className="text-sm text-slate-400">{label}</p>
                      <p className="mt-2 font-semibold">{value}</p>
                    </div>
                  ))}
                </section>

                <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                  <h2 className="mb-6 text-xl font-semibold">
                    Actual TMS Shipment Activity
                  </h2>

                  {detailLoading && (
                    <p className="text-slate-400">
                      Loading actual TMS events...
                    </p>
                  )}

                  {detailError && (
                    <p className="rounded-lg bg-red-950 p-4 text-red-300">
                      {detailError}
                    </p>
                  )}

                  {detail && (
                    <>
                      <div className="mb-5 text-sm text-slate-400">
                        TMS shipment status:{" "}
                        <span className="font-semibold text-white">
                          {detail.status}
                        </span>
                      </div>

                      {detail.timeline?.length > 0 ? (
                        <div className="space-y-7">
                          {detail.timeline.map((event, index) => (
                            <div key={`${event.status}-${index}`} className="flex gap-4">
                              <div className="flex flex-col items-center">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 font-bold">
                                  ✓
                                </div>
                                {index !== detail.timeline.length - 1 && (
                                  <div className="mt-2 h-10 w-0.5 bg-slate-700" />
                                )}
                              </div>

                              <div className="pb-2">
                                <h3 className="font-semibold">
                                  {event.status.replaceAll("_", " ")}
                                </h3>
                                <p className="mt-1 text-sm text-slate-400">
                                  {event.detail || "TMS event recorded"}
                                </p>
                                <p className="mt-2 text-xs text-emerald-400">
                                  {event.timestamp
                                    ? new Date(event.timestamp).toLocaleString("en-IN", {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                        timeZone: "Asia/Kolkata",
                                      }) + " IST"
                                    : "Timestamp unavailable"}
                                </p>
                                <span className="mt-2 inline-block text-xs font-semibold text-emerald-400">
                                  VERIFIED TMS EVENT
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-slate-400">
                          No shipment timeline events were returned by TMS.
                        </p>
                      )}
                    </>
                  )}
                </section>

                <section className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6">
                  <h2 className="mb-4 text-xl font-semibold">
                    Rescue Workflow Status
                  </h2>

                  <div className="space-y-3 text-sm">
                    <p>
                      <span className="text-emerald-400">✓</span>{" "}
                      TMS shipment data loaded
                    </p>
                    <p>
                      <span className="text-amber-400">•</span>{" "}
                      Customer contact: sample conversation workflow
                    </p>
                    <p>
                      <span className="text-amber-400">•</span>{" "}
                      Rescue action: requires confirmed customer consent and action result
                    </p>
                    <p>
                      <span className="text-amber-400">•</span>{" "}
                      TMS write-back: shown as complete only after confirmed TMS response
                    </p>
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
