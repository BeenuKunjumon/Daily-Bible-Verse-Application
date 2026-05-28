import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Clock, Users, Play, Loader2, Save, Send, CheckCircle2, Eye, X } from "lucide-react";
import { useEffect, useState } from "react";

import { useSettings, useUpdateSettings, useSendVerseAdHoc, usePreview } from "@/hooks/use-settings";
import { useWhatsAppGroups } from "@/hooks/use-whatsapp";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";

const settingsFormSchema = z.object({
  groupId: z.string().optional().nullable(),
  postTime: z.string().min(1, "Post time is required"),
  isActive: z.boolean(),
});

type SettingsFormValues = z.infer<typeof settingsFormSchema>;

function PreviewDialog({ open, onClose, groupId }: { open: boolean; onClose: () => void; groupId?: string | null }) {
  const [draftVerses, setDraftVerses] = useState<Array<{ id?: number; text: string; reference: string; label?: string }>>([]);
  const [previewBody, setPreviewBody] = useState<{ verses: Array<{ id?: number; text: string; reference: string; label?: string }> } | undefined>(undefined);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const { data, isLoading, error, isFetching } = usePreview(open, previewBody);
  const sendVerse = useSendVerseAdHoc();

  useEffect(() => {
    if (data?.verses && data.verses.length > 0) {
      setDraftVerses(data.verses.map((verse) => ({
        id: verse.id,
        text: verse.text,
        reference: verse.reference,
        label: verse.label,
      })));
    } else if (!isLoading && draftVerses.length === 0) {
      // Ensure the user always has editable blocks available in the preview.
      // Default to a junior + senior placeholder if the preview response had no verses.
      setDraftVerses([
        { text: '', reference: '', label: 'Juniors' },
        { text: '', reference: '', label: 'Seniors' },
      ]);
    }
  }, [data?.verses]);

  useEffect(() => {
    if (!open) {
      setPreviewBody(undefined);
      setDraftVerses([]);
    }
  }, [open]);

  // Auto-refresh preview when draft changes while dialog is open (debounced)
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => {
      if (draftVerses.length > 0) setPreviewBody({ verses: draftVerses });
    }, 600);
    return () => clearTimeout(id);
  }, [draftVerses, open]);

  function handleSend() {
    if (groupId && draftVerses.length > 0) {
      sendVerse.mutate({ groupId, verses: draftVerses }, {
        onSuccess: () => onClose(),
      });
    }
  }

  function handleFieldChange(index: number, field: 'text' | 'reference' | 'label', value: string) {
    setDraftVerses((current) => current.map((verse, idx) => idx === index ? { ...verse, [field]: value } : verse));
  }

  function handleRefreshPreview() {
    if (draftVerses.length > 0) {
      setPreviewBody({ verses: draftVerses });
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg w-full p-0 overflow-auto rounded-2xl max-h-[40vh]">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border/40">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Eye className="h-4 w-4 text-primary" />
            Message Preview
          </DialogTitle>
        </DialogHeader>

        <div className="px-6 py-5 space-y-5">
          <>
            <div className="rounded-xl overflow-hidden border border-border/40 shadow-sm flex items-center justify-center bg-black/5">
              {data ? (
                <>
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="p-0 m-0 w-full flex items-center justify-center"
                    aria-label="Open full-size preview"
                  >
                    <img
                      src={data.imageDataUrl}
                      alt={`Verse preview`}
                      className="max-w-full max-h-[32vh] w-auto object-contain cursor-zoom-in"
                      data-testid="preview-image"
                    />
                  </button>

                  {lightboxOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6" onClick={() => setLightboxOpen(false)}>
                      <div className="relative max-w-full max-h-full overflow-auto" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setLightboxOpen(false)}
                          className="absolute right-2 top-2 z-50 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
                          aria-label="Close preview"
                        >
                          <X className="h-5 w-5" />
                        </button>
                        <img src={data.imageDataUrl} alt="Full verse preview" className="block max-w-none w-auto max-h-[90vh]" />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-12 text-sm text-muted-foreground">Preview not ready — generate a preview or adjust fields below and click Refresh Preview.</div>
              )}
            </div>

            <div className="grid gap-4">
              {draftVerses.length > 0 ? (
                draftVerses.map((verse, index) => (
                  <div key={`${verse.id ?? index}-${verse.reference}`} className="rounded-2xl border border-border/40 bg-secondary/10 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      <span>{verse.label || (draftVerses.length > 1 ? (index === 0 ? 'Junior verse' : 'Senior verse') : 'Verse')}</span>
                      <span className="text-muted-foreground/70">Editable preview block</span>
                    </div>

                    <div className="grid gap-3">
                      <Input
                        value={verse.reference}
                        onChange={(event) => handleFieldChange(index, 'reference', event.target.value)}
                        className="bg-white border-border/60"
                        placeholder="Reference"
                        aria-label={`Verse ${index + 1} reference`}
                      />
                      <Textarea
                        value={verse.text}
                        onChange={(event) => handleFieldChange(index, 'text', event.target.value)}
                        className="bg-white border-border/60 min-h-[120px]"
                        placeholder="Verse text"
                        aria-label={`Verse ${index + 1} text`}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-border/40 bg-secondary/10 p-4 text-sm text-muted-foreground">
                  No editable verse blocks available. Click Refresh Preview to load current verses.
                </div>
              )}
            </div>

            <div className="text-xs text-muted-foreground/80">
              Only the image will be sent to WhatsApp. Use the fields above to adjust the verse text and references before sending.
            </div>
          </>
        </div>

        <DialogFooter className="px-6 pb-6 gap-2 flex-col sm:flex-row justify-end">
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl"
            disabled={!data || draftVerses.length === 0 || isLoading}
            onClick={handleRefreshPreview}
          >
            Refresh Preview
          </Button>
          <DialogClose asChild>
            <Button variant="ghost" size="sm" className="rounded-xl" data-testid="button-preview-close">
              <X className="h-4 w-4 mr-1" /> Close
            </Button>
          </DialogClose>
          <Button
            size="sm"
            disabled={!data || sendVerse.isPending || !groupId}
            onClick={handleSend}
            className="rounded-xl shadow-sm"
            data-testid="button-preview-send"
          >
            {sendVerse.isPending ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Sending…</>
            ) : (
              <><Send className="h-4 w-4 mr-2" />Send Now</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SettingsForm() {
  const { data: settings, isLoading: isLoadingSettings } = useSettings();
  const { data: groups, isLoading: isLoadingGroups } = useWhatsAppGroups();
  const updateSettings = useUpdateSettings();
  const sendVerse = useSendVerseAdHoc();
  const [previewOpen, setPreviewOpen] = useState(false);

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: {
      groupId: "",
      postTime: "09:00",
      isActive: false,
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        groupId: settings.groupId || "",
        postTime: settings.postTime,
        isActive: settings.isActive,
      });
    }
  }, [settings, form]);

  function onSubmit(data: SettingsFormValues) {
    updateSettings.mutate(data);
  }

  function handleToggleActive(checked: boolean) {
    form.setValue('isActive', checked);
    updateSettings.mutate({ isActive: checked });
  }

  if (isLoadingSettings) {
    return (
      <Card className="subtle-shadow border-border/60">
        <CardContent className="p-12 flex justify-center items-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary/40" />
        </CardContent>
      </Card>
    );
  }

  const isActive = form.watch('isActive');
  const currentGroupId = form.watch('groupId');

  return (
    <>
      <PreviewDialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        groupId={currentGroupId}
      />

      <Card className="subtle-shadow border-border/60 bg-white/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-xl">Bot Configuration</CardTitle>
          <CardDescription>Manage where and when verses are posted</CardDescription>
        </CardHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-6">
              
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className={`flex flex-row items-center justify-between rounded-xl border p-5 shadow-sm transition-colors ${isActive ? 'border-emerald-300 bg-emerald-50/60' : 'border-border/60 bg-secondary/20'}`}>
                    <div className="space-y-1">
                      <FormLabel className="text-base font-semibold flex items-center gap-2">
                        <Play className={`h-4 w-4 ${isActive ? 'text-emerald-600' : 'text-primary'}`} />
                        Enable Automation
                        {updateSettings.isPending && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
                        {!updateSettings.isPending && isActive && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                      </FormLabel>
                      <FormDescription className={isActive ? 'text-emerald-700' : ''}>
                        {isActive ? 'Bot is active — sending daily messages at scheduled time.' : 'Turn on to allow the bot to send daily messages.'}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={handleToggleActive}
                        disabled={updateSettings.isPending}
                        className="data-[state=checked]:bg-emerald-500"
                        data-testid="switch-enable-automation"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="grid gap-6 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="postTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 font-medium">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        Daily Post Time
                      </FormLabel>
                      <FormControl>
                        <Input 
                          type="time" 
                          {...field} 
                          className="bg-white border-border/60 shadow-sm focus-visible:ring-primary/20 h-11"
                          data-testid="input-post-time"
                        />
                      </FormControl>
                      <FormDescription>Local time to send the verse</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="groupId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 font-medium">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        Target Group
                      </FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value || undefined}
                        value={field.value || undefined}
                      >
                        <FormControl>
                          <SelectTrigger className="bg-white border-border/60 shadow-sm h-11" data-testid="select-target-group">
                            <SelectValue placeholder="Select a WhatsApp group" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {isLoadingGroups ? (
                            <div className="p-2 text-sm text-muted-foreground flex items-center gap-2">
                              <Loader2 className="h-3 w-3 animate-spin" /> Loading groups...
                            </div>
                          ) : groups && groups.length > 0 ? (
                            groups.map((group) => (
                              <SelectItem key={group.id} value={group.id} data-testid={`option-group-${group.id}`}>
                                {group.name}
                              </SelectItem>
                            ))
                          ) : (
                            <div className="p-2 text-sm text-muted-foreground italic">
                              No groups found. Please connect WhatsApp.
                            </div>
                          )}
                        </SelectContent>
                      </Select>
                      <FormDescription>Select destination for daily posts</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>

            <CardFooter className="bg-secondary/10 pt-6 px-6 pb-6 mt-2 border-t border-border/40 gap-3 flex flex-wrap justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPreviewOpen(true)}
                className="px-6 h-11 rounded-xl"
                data-testid="button-preview"
              >
                <Eye className="mr-2 h-4 w-4" />
                Preview
              </Button>

              <Button 
                type="button"
                variant="outline"
                disabled={sendVerse.isPending || !currentGroupId}
                onClick={() => {
                  const groupId = form.getValues('groupId');
                  if (groupId) {
                    sendVerse.mutate({ groupId });
                  }
                }}
                className="px-6 h-11 rounded-xl"
                data-testid="button-send-now"
              >
                {sendVerse.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Now
                  </>
                )}
              </Button>

              <Button 
                type="submit" 
                disabled={updateSettings.isPending}
                className="px-8 h-11 rounded-xl shadow-md hover:-translate-y-0.5 transition-all"
                data-testid="button-save-configuration"
              >
                {updateSettings.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Configuration
                  </>
                )}
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </>
  );
}
