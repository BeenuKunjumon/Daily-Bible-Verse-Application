import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import {
  Archive,
  Calendar,
  Edit3,
  Quote,
  RotateCcw,
  Trash2,
  LibraryBig,
  Send,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useVerses, useDeleteVerse, useUpdateVerse } from "@/hooks/use-verses";
import { useSettings, useSendVerseAdHoc } from "@/hooks/use-settings";
import { AddVerseDialog } from "@/components/add-verse-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import type { Verse } from "@shared/schema";

const editVerseSchema = z.object({
  reference: z.string().min(2, "Reference is required"),
  text: z.string().min(10, "Verse text must be at least 10 characters long"),
});

type EditVerseFormValues = z.infer<typeof editVerseSchema>;

export default function Verses() {
  const { data: verses, isLoading } = useVerses();
  const { data: settings } = useSettings();
  const sendVerse = useSendVerseAdHoc();
  const deleteVerse = useDeleteVerse();
  const updateVerse = useUpdateVerse();

  const [viewMode, setViewMode] = useState<'active' | 'archived' | 'all'>('active');
  const [editVerseItem, setEditVerseItem] = useState<Verse | null>(null);

  const form = useForm<EditVerseFormValues>({
    resolver: zodResolver(editVerseSchema),
    defaultValues: {
      reference: '',
      text: '',
    },
  });

  useEffect(() => {
    if (editVerseItem) {
      form.reset({
        reference: editVerseItem.reference,
        text: editVerseItem.text,
      });
    }
  }, [editVerseItem, form]);

  const groupId = settings?.groupId;

  const filteredVerses = useMemo(() => {
    if (!verses) return [];
    if (viewMode === 'active') {
      return verses.filter((verse) => !verse.usedAt);
    }
    if (viewMode === 'archived') {
      return verses.filter((verse) => Boolean(verse.usedAt));
    }
    return verses;
  }, [verses, viewMode]);

  const pairedVerses = filteredVerses.reduce((pairs, verse, index) => {
    if (index % 2 === 0) {
      pairs.push({ junior: verse, senior: undefined });
    } else {
      pairs[pairs.length - 1]!.senior = verse;
    }
    return pairs;
  }, [] as Array<{ junior: typeof filteredVerses[number]; senior?: typeof filteredVerses[number] }>);

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto w-full space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/50 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-3">
            <LibraryBig className="h-8 w-8 text-primary" />
            Verse Library
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">Manage the collection of verses to be posted.</p>
        </div>
        <AddVerseDialog />
      </div>

      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'active', label: 'Active' },
            { key: 'archived', label: 'Archived' },
            { key: 'all', label: 'All' },
          ].map((item) => (
            <Button
              key={item.key}
              variant={viewMode === item.key ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setViewMode(item.key as 'active' | 'archived' | 'all')}
              className="rounded-full"
            >
              {item.label}
            </Button>
          ))}
        </div>
        <div className="text-sm text-muted-foreground">
          {viewMode === 'active' && `${verses?.filter((verse) => !verse.usedAt).length ?? 0} active verses`}
          {viewMode === 'archived' && `${verses?.filter((verse) => Boolean(verse.usedAt)).length ?? 0} archived verses`}
          {viewMode === 'all' && `${verses?.length ?? 0} total verses`}
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="overflow-hidden">
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-4 w-1/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : verses?.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 text-center border-2 border-dashed border-border/60 rounded-2xl bg-secondary/20">
          <div className="h-20 w-20 bg-background rounded-full shadow-sm flex items-center justify-center mb-6">
            <Quote className="h-10 w-10 text-muted-foreground/50" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No verses yet</h3>
          <p className="text-muted-foreground max-w-md mb-8">Your library is empty. Add your first Bible verse to start the daily automation rotation.</p>
          <AddVerseDialog />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pairedVerses?.map((pair, index) => {
            const juniorLabel = 'Juniors';
            const seniorLabel = 'Seniors';
            const isUsed = Boolean(pair.junior.usedAt || pair.senior?.usedAt);
            const sendPayload = [
              {
                id: pair.junior.id,
                text: pair.junior.text,
                reference: pair.junior.reference,
                label: juniorLabel,
              },
              ...(pair.senior
                ? [
                    {
                      id: pair.senior.id,
                      text: pair.senior.text,
                      reference: pair.senior.reference,
                      label: seniorLabel,
                    },
                  ]
                : []),
            ];

            return (
              <Card key={pair.junior.id} className="subtle-shadow border-border/60 hover:border-primary/20 hover:shadow-md transition-all duration-300 group flex flex-col">
                <CardContent className="p-6 flex-1 flex flex-col">
                  <div className="flex flex-col gap-4 mb-4">
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex flex-col gap-2">
                        <Badge variant="secondary" className="font-semibold px-3 py-1 bg-primary/10 text-primary hover:bg-primary/15">
                          {pair.senior ? 'Junior + Senior Pair' : 'Junior Single'}
                        </Badge>
                        <span className="text-xs uppercase tracking-[0.24em] text-muted-foreground">
                          {pair.senior ? `${juniorLabel} & ${seniorLabel}` : juniorLabel}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 ml-auto">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="rounded-2xl">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Pair?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will remove {pair.senior ? 'both verses' : 'this verse'} from your library.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => {
                                  deleteVerse.mutate(pair.junior.id);
                                  if (pair.senior) {
                                    deleteVerse.mutate(pair.senior.id);
                                  }
                                }}
                                className="bg-destructive hover:bg-destructive/90 rounded-xl"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>

                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={!groupId || isUsed || sendVerse.isPending}
                          onClick={() => {
                            if (!groupId) return;
                            sendVerse.mutate({
                              groupId,
                              verses: sendPayload,
                            });
                          }}
                          className="h-8 w-8 text-muted-foreground hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="rounded-2xl bg-muted/5 p-4">
                        <div className="flex items-center justify-between gap-3 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold uppercase tracking-[0.24em] text-muted-foreground">Junior</span>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setEditVerseItem(pair.junior)}
                              className="h-8 w-8 text-muted-foreground hover:text-primary"
                              aria-label="Edit junior verse"
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                updateVerse.mutate({
                                  id: pair.junior.id,
                                  updates: {
                                    usedAt: pair.junior.usedAt ? null : new Date().toISOString(),
                                  },
                                });
                              }}
                              disabled={updateVerse.isPending}
                              className="h-8 w-8 text-muted-foreground hover:text-primary"
                              aria-label={pair.junior.usedAt ? "Restore junior verse" : "Archive junior verse"}
                            >
                              {pair.junior.usedAt ? (
                                <RotateCcw className="h-4 w-4" />
                              ) : (
                                <Archive className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                          <span className="text-xs text-muted-foreground">{pair.junior.reference}</span>
                        </div>
                        <p className="text-foreground/90 leading-relaxed">{pair.junior.text}</p>
                        {pair.junior.usedAt ? (
                          <p className="mt-3 text-xs text-muted-foreground">Sent on {format(new Date(pair.junior.usedAt), 'MMM d, yyyy')}</p>
                        ) : null}
                      </div>

                      {pair.senior ? (
                        <div className="rounded-2xl bg-muted/5 p-4">
                          <div className="flex items-center justify-between gap-3 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold uppercase tracking-[0.24em] text-muted-foreground">Senior</span>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setEditVerseItem(pair.senior!)}
                                className="h-8 w-8 text-muted-foreground hover:text-primary"
                                aria-label="Edit senior verse"
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  updateVerse.mutate({
                                    id: pair.senior!.id,
                                    updates: {
                                      usedAt: pair.senior!.usedAt ? null : new Date().toISOString(),
                                    },
                                  });
                                }}
                                disabled={updateVerse.isPending}
                                className="h-8 w-8 text-muted-foreground hover:text-primary"
                                aria-label={pair.senior?.usedAt ? "Restore senior verse" : "Archive senior verse"}
                              >
                                {pair.senior?.usedAt ? (
                                  <RotateCcw className="h-4 w-4" />
                                ) : (
                                  <Archive className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                            <span className="text-xs text-muted-foreground">{pair.senior.reference}</span>
                          </div>
                          <p className="text-foreground/90 leading-relaxed">{pair.senior.text}</p>
                          {pair.senior.usedAt ? (
                            <p className="mt-3 text-xs text-muted-foreground">Sent on {format(new Date(pair.senior.usedAt), 'MMM d, yyyy')}</p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center pt-4 border-t border-border/50 text-xs font-medium mt-auto">
                    {isUsed ? (
                      <span className="flex items-center text-muted-foreground gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {pair.senior ? (
                          pair.junior.usedAt && pair.senior.usedAt ?
                            `Pair sent on ${format(new Date(pair.senior.usedAt), 'MMM d, yyyy')}` :
                            'One or more verses in this pair have been sent'
                        ) : (
                          `Sent on ${format(new Date(pair.junior.usedAt!), 'MMM d, yyyy')}`
                        )}
                      </span>
                    ) : (
                      <span className="flex items-center text-emerald-600 gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-md">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Ready in queue
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(editVerseItem)} onOpenChange={(open) => { if (!open) setEditVerseItem(null); }}>
        <DialogContent className="sm:max-w-[520px] rounded-2xl p-0 overflow-hidden border-border/50">
          <div className="bg-primary/5 p-6 border-b border-border/50">
            <DialogHeader>
              <DialogTitle>Edit Verse</DialogTitle>
              <DialogDescription>Update the reference or text for this verse.</DialogDescription>
            </DialogHeader>
          </div>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((data) => {
                if (!editVerseItem) return;
                updateVerse.mutate(
                  { id: editVerseItem.id, updates: { reference: data.reference, text: data.text } },
                  {
                    onSuccess: () => {
                      setEditVerseItem(null);
                    },
                  }
                );
              })}
              className="p-6 space-y-5"
            >
              <FormField
                control={form.control}
                name="reference"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">Reference</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Philippians 4:13"
                        {...field}
                        className="h-11 shadow-sm border-border/60"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="text"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">Verse Text</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="I can do all this through him who gives me strength."
                        className="min-h-[120px] resize-none shadow-sm border-border/60 leading-relaxed"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditVerseItem(null)}
                  className="rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updateVerse.isPending}
                  className="rounded-xl px-6"
                >
                  {updateVerse.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
