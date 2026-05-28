import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Plus, Loader2 } from "lucide-react";

import { useCreateVerse } from "@/hooks/use-verses";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const verseFormSchema = z.object({
  reference: z.string().min(2, "Reference is required (e.g., John 3:16)"),
  text: z.string().min(10, "Text must be at least 10 characters long"),
});

type VerseFormValues = z.infer<typeof verseFormSchema>;

export function AddVerseDialog() {
  const [open, setOpen] = useState(false);
  const createVerse = useCreateVerse();

  const form = useForm<VerseFormValues>({
    resolver: zodResolver(verseFormSchema),
    defaultValues: {
      reference: "",
      text: "",
    },
  });

  function onSubmit(data: VerseFormValues) {
    createVerse.mutate(data, {
      onSuccess: () => {
        form.reset();
        setOpen(false);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-xl shadow-md hover:-translate-y-0.5 transition-all">
          <Plus className="mr-2 h-4 w-4" /> Add Verse
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] rounded-2xl p-0 overflow-hidden border-border/50">
        <div className="bg-primary/5 p-6 border-b border-border/50">
          <DialogHeader>
            <DialogTitle className="text-xl">Add New Verse</DialogTitle>
            <DialogDescription>
              Add a verse to the rotation. The bot selects unused verses first.
            </DialogDescription>
          </DialogHeader>
        </div>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="p-6 space-y-5">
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
                onClick={() => setOpen(false)}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createVerse.isPending}
                className="rounded-xl px-6"
              >
                {createVerse.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adding...
                  </>
                ) : "Add Verse"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
