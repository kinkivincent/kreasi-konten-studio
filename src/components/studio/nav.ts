import {
  Clapperboard,
  Film,
  ImageIcon,
  LayoutDashboard,
  Lightbulb,
  Mic,
  MonitorPlay,
  ScrollText,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export type NavPath =
  | "/"
  | "/ide"
  | "/naskah"
  | "/adegan"
  | "/prompt-gambar"
  | "/prompt-video"
  | "/voice-over"
  | "/thumbnail"
  | "/seo";

export type NavItem = { title: string; url: NavPath; icon: LucideIcon; step?: number };

export const productionNav: NavItem[] = [
  { title: "Ide Konten Viral", url: "/ide", icon: Lightbulb, step: 1 },
  { title: "Naskah Shorts", url: "/naskah", icon: ScrollText, step: 2 },
  { title: "Breakdown Adegan", url: "/adegan", icon: Clapperboard, step: 3 },
  { title: "Prompt Gambar", url: "/prompt-gambar", icon: ImageIcon, step: 4 },
  { title: "Prompt Video", url: "/prompt-video", icon: Film, step: 5 },
];

export const publishNav: NavItem[] = [
  { title: "Voice-over Indonesia", url: "/voice-over", icon: Mic },
  { title: "Thumbnail Creator", url: "/thumbnail", icon: MonitorPlay },
  { title: "SEO YouTube", url: "/seo", icon: TrendingUp },
];

export const dashboardNav: NavItem = { title: "Dashboard", url: "/", icon: LayoutDashboard };
