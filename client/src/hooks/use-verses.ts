import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type VerseInput } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useVerses() {
  return useQuery({
    queryKey: [api.verses.list.path],
    queryFn: async () => {
      const res = await fetch(api.verses.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch verses");
      const data = await res.json();
      return api.verses.list.responses[200].parse(data);
    },
  });
}

export function useCreateVerse() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: VerseInput) => {
      const validated = api.verses.create.input.parse(data);
      const res = await fetch(api.verses.create.path, {
        method: api.verses.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to create verse");
      }
      return api.verses.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.verses.list.path] });
      toast({
        title: "Verse added",
        description: "The new Bible verse has been added to the queue.",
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

export function useDeleteVerse() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.verses.delete.path, { id });
      const res = await fetch(url, { 
        method: api.verses.delete.method,
        credentials: "include" 
      });
      
      if (!res.ok) {
        throw new Error("Failed to delete verse");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.verses.list.path] });
      toast({
        title: "Verse deleted",
        description: "The verse has been removed from your list.",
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

export function useUpdateVerse() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (payload: { id: number; updates: { reference?: string; text?: string; usedAt?: string | null } }) => {
      const url = buildUrl(api.verses.update.path, { id: payload.id });
      const res = await fetch(url, {
        method: api.verses.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload.updates),
        credentials: "include",
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to update verse");
      }

      return api.verses.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.verses.list.path] });
      toast({
        title: "Verse updated",
        description: "Your verse changes have been saved.",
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
