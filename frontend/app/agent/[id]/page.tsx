"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useRequireAuth } from "@/lib/use-require-auth";
import {
  getTicket,
  getDraftReply,
  overrideCategory,
  overridePriority,
  sendReply,
  Ticket,
} from "@/lib/tickets";

const CATEGORIES = ["IT", "HR", "Finance", "Admin", "Other"];
const PRIORITIES = ["Low", "Medium", "High"];

export default function TicketDetailPage() {
  const { user, loading } = useRequireAuth("AGENT");
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [draftLoading, setDraftLoading] = useState(false);
  const [citations, setCitations] = useState<string[]>([]);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  const loadTicket = useCallback(async () => {
    const data = await getTicket(id);
    setTicket(data);
    setCitations(data.aiCitations ?? []);
    if (data.aiDraftReply) setReplyText(data.aiDraftReply);
  }, [id]);

  useEffect(() => {
    if (user) loadTicket();
  }, [user, loadTicket]);

  const handleGenerateDraft = async () => {
    setDraftLoading(true);
    try {
      const { draft, citations } = await getDraftReply(
        id,
        !!ticket?.aiDraftReply,
      );
      setReplyText(draft);
      setCitations(citations);
    } finally {
      setDraftLoading(false);
    }
  };

  const handleOverrideCategory = async (category: string) => {
    const updated = await overrideCategory(id, category);
    setTicket(updated);
    loadTicket(); // refetch to get updated overrideLogs
  };

  const handleOverridePriority = async (priority: string) => {
    const updated = await overridePriority(id, priority);
    setTicket(updated);
    loadTicket();
  };

  const handleSendReply = async () => {
    if (!replyText.trim()) return;
    setSending(true);
    try {
      await sendReply(id, replyText);
      router.push("/agent");
    } finally {
      setSending(false);
    }
  };

  if (loading || !user || !ticket) return null;

  return (
    <div className="min-h-screen bg-stone-50 p-6">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/agent"
          className="text-sm text-stone-400 hover:text-stone-600"
        >
          ← Back to dashboard
        </Link>

        <div className="mt-4 rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-semibold text-stone-800">
                {ticket.title}
              </h1>
              <p className="mt-1 text-sm text-stone-400">
                {ticket.submittedBy?.email} ·{" "}
                {new Date(ticket.createdAt).toLocaleString()}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${ticket.status === "OPEN" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"}`}
            >
              {ticket.status}
            </span>
          </div>

          <p className="mt-4 text-sm text-stone-600">{ticket.description}</p>
          {ticket.attachmentName && (
            <p className="mt-2 text-xs text-stone-400">
              📎 {ticket.attachmentName}
            </p>
          )}

          {/* Category / Priority override */}
          <div className="mt-6 grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-stone-500">
                Category{" "}
                {ticket.aiCategory && (
                  <span className="text-stone-400">
                    (AI: {ticket.aiCategory})
                  </span>
                )}
              </label>
              <select
                value={ticket.category}
                onChange={(e) => handleOverrideCategory(e.target.value)}
                disabled={ticket.status === "RESOLVED"}
                className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm disabled:bg-stone-50 text-amber-800 cursor-pointer"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-stone-500">
                Priority{" "}
                {ticket.aiPriority && (
                  <span className="text-stone-400">
                    (AI: {ticket.aiPriority})
                  </span>
                )}
              </label>
              <select
                value={ticket.priority}
                onChange={(e) => handleOverridePriority(e.target.value)}
                disabled={ticket.status === "RESOLVED"}
                className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm disabled:bg-stone-50 text-amber-800 cursor-pointer"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Draft reply */}
          {ticket.status === "OPEN" && (
            <div className="mt-6 border-t border-stone-100 pt-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-stone-700">
                  AI-Drafted Reply
                </h2>
                <button
                  onClick={handleGenerateDraft}
                  disabled={draftLoading}
                  className="mt-3 rounded-lg cursor-pointer bg-amber-800 px-5 py-2 text-sm font-medium text-white hover:bg-amber-900 disabled:opacity-50"
                >
                  {draftLoading
                    ? "Generating..."
                    : ticket.aiDraftReply
                      ? "Regenerate"
                      : "Generate draft"}
                </button>
              </div>

              {citations.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {citations.map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-stone-100 px-2 py-1 text-xs text-stone-500"
                    >
                      📄 {c}
                    </span>
                  ))}
                </div>
              )}

              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                rows={6}
                placeholder="Generate a draft, or write a reply from scratch..."
                className="mt-3 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-500 focus:ring-amber-500"
              />

              <button
                onClick={handleSendReply}
                disabled={sending || !replyText.trim()}
                className="mt-3 rounded-lg bg-amber-800 px-5 py-2 text-sm font-medium text-white hover:bg-amber-900 disabled:opacity-50 cursor-pointer"
              >
                {sending ? "Sending..." : "Send Reply"}
              </button>
            </div>
          )}

          {ticket.status === "RESOLVED" && ticket.finalReply && (
            <div className="mt-6 border-t border-stone-100 pt-6">
              <h2 className="text-sm font-semibold text-stone-700">
                Reply Sent
              </h2>
              <p className="mt-2 rounded-lg bg-stone-50 p-3 text-sm text-stone-600">
                {ticket.finalReply}
              </p>
            </div>
          )}

          {/* Override audit log */}
          {ticket.overrideLogs && ticket.overrideLogs.length > 0 && (
            <div className="mt-6 border-t border-stone-100 pt-6">
              <h2 className="text-sm font-semibold text-stone-700">
                Override History
              </h2>
              <div className="mt-2 space-y-2">
                {ticket.overrideLogs.map((log) => (
                  <p key={log.id} className="text-xs text-stone-400">
                    {log.changedBy} changed{" "}
                    <span className="font-medium">{log.field}</span> from{" "}
                    <span className="text-stone-600">{log.fromValue}</span> to{" "}
                    <span className="text-stone-600">{log.toValue}</span> ·{" "}
                    {new Date(log.changedAt).toLocaleString()}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
