"use client";

import { useEffect } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export function useTicketEvents(handlers: {
  onCreated?: (ticket: unknown) => void;
  onResolved?: (ticket: unknown) => void;
}) {
  useEffect(() => {
    const source = new EventSource(`${API_URL}/events/stream`);

    if (handlers.onCreated) {
      source.addEventListener("ticket.created", (e) => {
        handlers.onCreated?.(JSON.parse(e.data));
      });
    }

    if (handlers.onResolved) {
      source.addEventListener("ticket.resolved", (e) => {
        handlers.onResolved?.(JSON.parse(e.data));
      });
    }

    source.onerror = () => {
      // EventSource auto-reconnects on its own after a network drop —
      // this just means a browief blip is normal and expected, not a crash
    };

    return () => source.close();
  }, [handlers.onCreated, handlers.onResolved]);
}
