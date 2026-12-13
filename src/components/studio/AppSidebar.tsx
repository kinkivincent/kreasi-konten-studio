import { Link, useRouterState } from "@tanstack/react-router";
import { Check, Sparkles } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useStudio } from "@/lib/studio-store";
import { getWorkflow } from "@/lib/workflow";
import { dashboardNav, historyNav, productionNav, publishNav, type NavItem } from "./nav";
import { NicheBadge } from "./workspace";

export function AppSidebar() {
  const { state, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { active } = useStudio();
  const doneByPath = new Map(getWorkflow(active).map((s) => [s.path as string, s.done]));

  const renderItem = (item: NavItem) => {
    const isActive = path === item.url;
    const done = doneByPath.get(item.url);
    return (
      <SidebarMenuItem key={item.url}>
        <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}>
          <Link
            to={item.url}
            onClick={() => setOpenMobile(false)}
            className="flex items-center gap-2"
          >
            {item.step ? (
              <span
                className={
                  "grid size-5 shrink-0 place-items-center rounded-full border font-mono text-[10px] " +
                  (done
                    ? "border-success/50 bg-success/15 text-success"
                    : isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-sidebar-border text-muted-foreground")
                }
              >
                {done ? <Check className="size-3" /> : item.step}
              </span>
            ) : (
              <item.icon className="size-4" />
            )}
            <span>{item.title}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-2 px-1 py-1.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-gradient-ember text-primary-foreground shadow-glow">
            <Sparkles className="size-4" />
          </span>
          {!collapsed && (
            <span className="leading-none">
              <span className="block font-display text-xl tracking-wide">Studio Konten AI</span>
              <span className="block text-[11px] text-muted-foreground">Produksi video pendek</span>
            </span>
          )}
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderItem(dashboardNav)}
              {renderItem(historyNav)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Alur Produksi</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{productionNav.map(renderItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Alat Tambahan</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{publishNav.map(renderItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        {!collapsed && active && (
          <div className="px-2 pt-1">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Proyek aktif
            </p>
            <p className="truncate text-sm font-semibold">{active.name}</p>
            <NicheBadge project={active} className="mt-1" />
          </div>
        )}
        {!collapsed && (
          <p className="px-2 py-1 text-[11px] leading-relaxed text-muted-foreground">
            Proyek tersimpan di browser ini. Pembuatan teks AI melalui Gemini API.
          </p>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
