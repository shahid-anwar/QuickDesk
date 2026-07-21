"use client";

import { useState } from "react";

export function TicketForm({ onCreated }: { onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { createTicket } = await import("@/lib/tickets");
      await createTicket(title, description, attachmentName || undefined);
      setTitle("");
      setDescription("");
      setAttachmentName("");
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit ticket");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white p-6 shadow-sm"
    >
      <h2 className="text-lg font-semibold text-stone-800">Submit a Ticket</h2>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="mt-4">
        <label className="text-sm font-medium text-stone-600">Title</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-500 focus:ring-amber-500"
          placeholder="e.g. My VPN is not connecting"
        />
      </div>

      <div className="mt-3">
        <label className="text-sm font-medium text-stone-600">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          rows={4}
          className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-500 focus:ring-amber-500"
          placeholder="Describe the issue in detail..."
        />
      </div>

      <div className="mt-3">
        <label className="text-sm font-medium text-stone-600">
          Attachment (optional)
        </label>
        <input
          value={attachmentName}
          onChange={(e) => setAttachmentName(e.target.value)}
          className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-500 focus:ring-amber-500"
          placeholder="filename.pdf"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="mt-4 rounded-lg bg-amber-800 px-5 py-2 text-sm font-medium text-white hover:bg-amber-900 disabled:opacity-50 cursor-pointer"
      >
        {submitting ? "Submitting..." : "Submit Ticket"}
      </button>
    </form>
  );
}
