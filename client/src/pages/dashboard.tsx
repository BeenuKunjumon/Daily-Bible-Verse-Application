import { WhatsAppStatus } from "@/components/whatsapp-status";
import { SettingsForm } from "@/components/settings-form";
import { ArrowRight, BookMarked, Sparkles } from "lucide-react";
import { useVerses } from "@/hooks/use-verses";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: verses } = useVerses();
  
  const activeCount = verses?.filter(v => !v.usedAt).length || 0;
  const archivedCount = verses?.filter(v => Boolean(v.usedAt)).length || 0;
  const totalCount = verses?.length || 0;

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto w-full space-y-8 animate-in fade-in duration-500 pb-20">
      
      {/* Hero Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-border/50">
        <div className="space-y-2">
          <div className="inline-flex items-center rounded-full border border-primary/10 bg-primary/5 px-3 py-1 text-sm text-primary mb-2">
            <Sparkles className="mr-2 h-3.5 w-3.5" />
            <span>Dashboard Overview</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
            Welcome back
          </h1>
          <p className="text-muted-foreground text-lg">
            Manage your automated daily Bible verse distributions.
          </p>
        </div>
        
        {/* Quick Stats */}
        <Card className="subtle-shadow border-border/60 bg-white/60">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <BookMarked className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Queue Status</p>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-foreground">{activeCount}</span>
                <span className="text-sm text-muted-foreground font-medium">/ {totalCount} total</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Archived: {archivedCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column - Priority Actions & Status */}
        <div className="lg:col-span-4 space-y-8">
          <WhatsAppStatus />
          
          <Card className="subtle-shadow border-primary/10 bg-gradient-to-br from-primary/5 to-transparent relative overflow-hidden group">
            <CardContent className="p-6">
              <h3 className="font-semibold text-lg mb-2 text-foreground">Manage Content</h3>
              <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
                Add new verses to ensure your group receives a fresh inspiring message every day.
              </p>
              <Link href="/verses" className="inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 hover:-translate-y-0.5 h-10 px-5 py-2 w-full group-hover:shadow-md">
                View Verses <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Settings */}
        <div className="lg:col-span-8">
          <SettingsForm />
        </div>
      </div>
      
    </div>
  );
}
