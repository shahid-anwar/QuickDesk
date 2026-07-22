"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/lib/use-require-auth";
import { getMetrics, Metrics } from "@/lib/metrics";

export default function MetricsPage() {
  const { user, loading } = useRequireAuth("AGENT");
  const [metrics, setMetrics] = useState<Metrics | null>(null);

  useEffect(() => {
    if (user) getMetrics().then(setMetrics);
  }, [user]);

  if (loading || !user) return null;

  const totalTickets =
    metrics?.byStatus.reduce((sum, s) => sum + s.count, 0) ?? 0;
  const maxCategoryCount = Math.max(
    1,
    ...(metrics?.byCategory.map((c) => c.count) ?? [1]),
  );

  return (
    <div className="min-h-screen bg-stone-50 p-6">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/agent"
          className="text-sm text-stone-400 hover:text-stone-600"
        >
          ← Back to dashboard
        </Link>

        <h1 className="mt-4 text-2xl font-semibold text-stone-800">Metrics</h1>

        {!metrics ? (
          <p className="mt-6 text-sm text-stone-400">Loading metrics...</p>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Top stat cards */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {metrics.byStatus.map((s) => (
                <div
                  key={s.status}
                  className="rounded-xl bg-white p-4 shadow-sm"
                >
                  <p className="text-xs text-stone-400">{s.status}</p>
                  <p className="mt-1 text-2xl font-semibold text-stone-800">
                    {s.count}
                  </p>
                </div>
              ))}
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-xs text-stone-400">Median Resolution</p>
                <p className="mt-1 text-2xl font-semibold text-stone-800">
                  {metrics.medianResolutionHours !== null
                    ? `${metrics.medianResolutionHours}h`
                    : "—"}
                </p>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-xs text-stone-400">Category Override Rate</p>
                <p className="mt-1 text-2xl font-semibold text-stone-800">
                  {metrics.overridePercentage}%
                </p>
              </div>
            </div>

            {/* Category breakdown */}
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-stone-700">
                Tickets by Category
              </h2>
              <div className="mt-4 space-y-2">
                {metrics.byCategory.map((c) => (
                  <div key={c.category} className="flex items-center gap-3">
                    <span className="w-16 text-xs text-stone-500">
                      {c.category}
                    </span>
                    <div className="h-4 flex-1 rounded-full bg-stone-100">
                      <div
                        className="h-4 rounded-full bg-amber-800"
                        style={{
                          width: `${(c.count / maxCategoryCount) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="w-6 text-right text-xs text-stone-500">
                      {c.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-stone-400">
              {totalTickets} total ticket{totalTickets !== 1 ? "s" : ""}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
