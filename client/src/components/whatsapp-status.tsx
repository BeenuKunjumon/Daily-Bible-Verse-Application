import { useWhatsAppStatus } from "@/hooks/use-whatsapp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, QrCode, Smartphone, Wifi, WifiOff } from "lucide-react";

export function WhatsAppStatus() {
  const { data, isLoading, isError } = useWhatsAppStatus();

  return (
    <Card className="subtle-shadow border-border/60 bg-white/50 backdrop-blur-sm overflow-hidden relative">
      {/* Decorative gradient background */}
      <div className="absolute top-0 right-0 -mt-16 -mr-16 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none" />
      
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-xl flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-primary" />
              Connection Status
            </CardTitle>
            <CardDescription>Link your WhatsApp account to enable the bot</CardDescription>
          </div>
          
          {data?.status === 'connected' && (
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center justify-center p-6 bg-secondary/30 rounded-xl border border-border/50 min-h-[240px]">
          {isLoading ? (
            <div className="flex flex-col items-center gap-4 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary/60" />
              <p className="font-medium">Checking status...</p>
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center gap-3 text-destructive">
              <WifiOff className="h-10 w-10 opacity-80" />
              <p className="font-medium">Failed to connect to backend</p>
            </div>
          ) : data?.status === 'qr' && data.qrCode ? (
            <div className="flex flex-col items-center gap-5 animate-in fade-in zoom-in duration-300">
              <div className="p-4 bg-white rounded-2xl shadow-sm border border-border/50">
                <img 
                  src={data.qrCode} 
                  alt="WhatsApp QR Code" 
                  className="w-48 h-48 rounded-lg"
                />
              </div>
              <div className="text-center space-y-1">
                <p className="text-sm font-semibold text-foreground flex items-center justify-center gap-2">
                  <QrCode className="h-4 w-4" /> Scan to Connect
                </p>
                <p className="text-xs text-muted-foreground max-w-[200px]">
                  Open WhatsApp on your phone and link a device
                </p>
              </div>
            </div>
          ) : data?.status === 'connected' ? (
            <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-300">
              <div className="h-20 w-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center shadow-sm border border-emerald-100">
                <Wifi className="h-10 w-10" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-emerald-600">Connected</h3>
                <p className="text-sm text-muted-foreground">Bot is active and ready to send messages</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin opacity-50" />
              <p className="font-medium">Initializing session...</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
