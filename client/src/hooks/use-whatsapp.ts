import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useWhatsAppStatus() {
  return useQuery({
    queryKey: [api.whatsapp.status.path],
    queryFn: async () => {
      const res = await fetch(api.whatsapp.status.path, {
        credentials: "include",
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      if (!res.ok) throw new Error("Failed to fetch WhatsApp status");
      const data = await res.json();
      return api.whatsapp.status.responses[200].parse(data);
    },
    refetchInterval: 3000, // Poll every 3 seconds
  });
}

export function useWhatsAppGroups() {
  return useQuery({
    queryKey: [api.whatsapp.groups.path],
    queryFn: async () => {
      const res = await fetch(api.whatsapp.groups.path, {
        credentials: "include",
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      if (!res.ok) {
        // Return empty array instead of throwing to handle disconnected states gracefully
        return [];
      }
      const data = await res.json();
      return api.whatsapp.groups.responses[200].parse(data);
    },
    refetchInterval: 2000, // Poll every 2 seconds to get groups once connected
    retry: 3, // Retry 3 times before giving up
    retryDelay: 500,
  });
}
