import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useStudio } from "@/lib/studio-store";
import { AppSidebar } from "./AppSidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const { projects, active, setActive, hydrated } = useStudio();
  return (
    <SidebarProvider>
      <div className="grain flex min-h-screen w-full">
        <AppSidebar />
        <SidebarInset className="bg-spotlight min-w-0 bg-background">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-3 backdrop-blur md:px-5">
            <SidebarTrigger />
            <div className="h-5 w-px bg-border" />
            {hydrated && projects.length > 0 ? (
              <Select value={active?.id ?? ""} onValueChange={setActive}>
                <SelectTrigger
                  className="h-9 w-[min(60vw,280px)] border-border bg-card/60"
                  aria-label="Pilih proyek aktif"
                >
                  <SelectValue placeholder="Pilih proyek" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <span className="text-sm text-muted-foreground">Belum ada proyek</span>
            )}
            {active?.isDemo && <Badge variant="demo">Demo</Badge>}
            <Badge variant="signal" className="ml-auto hidden gap-1.5 sm:inline-flex">
              <Sparkles className="size-3" /> LIVE · Gemini API
            </Badge>
          </header>
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-8 md:py-10">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
