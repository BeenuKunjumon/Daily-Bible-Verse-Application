import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type SettingsUpdateInput } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function usePreview(enabled: boolean, body?: { verses?: Array<{ id?: number; text: string; reference: string; label?: string }> }) {
  return useQuery({
    queryKey: [api.send.preview.path, body],
    queryFn: async () => {
      const res = await fetch(api.send.preview.path, {
        method: api.send.preview.method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to load preview");
      }
      return api.send.preview.responses[200].parse(await res.json());
    },
    enabled,
    staleTime: 0,
    gcTime: 0,
  });
}

export function useSettings() {
  return useQuery({
    queryKey: [api.settings.get.path],
    queryFn: async () => {
      const res = await fetch(api.settings.get.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch settings");
      const data = await res.json();
      return api.settings.get.responses[200].parse(data);
    },
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (updates: SettingsUpdateInput) => {
      const res = await fetch(api.settings.update.path, {
        method: api.settings.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "include",
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to update settings");
      }
      return api.settings.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.settings.get.path] });
      toast({
        title: "Settings updated",
        description: "Your bot settings have been saved successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}

export function useSendVerseAdHoc() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (payload: { groupId: string; verses?: Array<{ id?: number; text: string; reference: string; label?: string }> }) => {
      const res = await fetch(api.send.sendVerse.path, {
        method: api.send.sendVerse.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to send verse");
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.verses.list.path], exact: true });
      queryClient.invalidateQueries({ queryKey: [api.send.preview.path] });
      toast({
        title: "Verse sent!",
        description: `Successfully sent ${Array.isArray(data.verseReferences) ? data.verseReferences.join(' & ') : ''}`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}
