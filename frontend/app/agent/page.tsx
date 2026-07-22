"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/lib/use-require-auth";
import { getAllTickets, Ticket } from "@/lib/tickets";
import { useAuth } from "@/lib/auth-context";
import { useTicketEvents } from "@/lib/use-events";

const CATEGORIES = ["IT", "HR", "Finance", "Admin", "Other"];
const PRIORITIES = ["Low", "Medium", "High"];

const priorityStyles: Record<string, string> = {
  Low: "bg-stone-100 text-stone-500",
  Medium: "bg-amber-100 text-amber-800",
  High: "bg-red-100 text-red-700",
};

export default function AgentDashboard() {
  const { user, loading } = useRequireAuth("AGENT");
  const { logout } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [search, setSearch] = useState("");
  const [loadingTickets, setLoadingTickets] = useState(true);

  const load = useCallback(async () => {
    setLoadingTickets(true);
    try {
      const data = await getAllTickets({ status, category, priority, search });
      setTickets(data);
    } finally {
      setLoadingTickets(false);
    }
  }, [status, category, priority, search]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  useTicketEvents({
    onCreated: () => load(), // simplest correct approach: just reload the filtered list
  });

  if (loading || !user) return null;

  return (
    <div className="min-h-screen bg-stone-50 p-6">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-stone-800">
              Agent Dashboard
            </h1>
            <p className="text-sm text-stone-400">{user.email}</p>
          </div>
          <div className="flex gap-4">
            <Link
              href="/agent/metrics"
              className="text-white hover:text-stone-300 cursor-pointer mt-4 rounded-lg bg-amber-800 px-5 py-2 text-sm font-medium disabled:opacity-50 "
            >
              Metrics
            </Link>
            <button
              onClick={logout}
              className="text-white hover:text-stone-300 cursor-pointer mt-4 rounded-lg bg-amber-800 px-5 py-2 text-sm font-medium disabled:opacity-50 "
            >
              Sign out
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-wrap gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title..."
            className="rounded-lg border border-stone-200 px-3 py-2 text-sm text-amber-800"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-stone-200 px-3 py-2 text-sm text-amber-800 cursor-pointer"
          >
            <option value="">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="RESOLVED">Resolved</option>
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-stone-200 px-3 py-2 text-sm text-amber-800 cursor-pointer"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="rounded-lg border border-stone-200 px-3 py-2 text-sm text-amber-800 cursor-pointer"
          >
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {/* List */}
        {loadingTickets ? (
          <p className="mt-6 text-sm text-stone-400">Loading tickets...</p>
        ) : tickets.length === 0 ? (
          <p className="mt-6 text-sm text-stone-400">
            No tickets match these filters.
          </p>
        ) : (
          <div className="mt-6 space-y-3">
            {tickets.map((ticket) => (
              <Link
                key={ticket.id}
                href={`/agent/${ticket.id}`}
                className="block rounded-xl bg-white p-4 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-amber-800">{ticket.title}</p>
                    <p className="mt-1 text-xs text-stone-600">
                      {ticket.submittedBy?.email} · {ticket.category}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyles[ticket.priority] ?? "bg-stone-100 text-stone-500"}`}
                    >
                      {ticket.priority}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${ticket.status === "OPEN" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"}`}
                    >
                      {ticket.status}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
