import {
  CalendarDays,
  Package,
  Scissors,
  LineChart,
  ClipboardCheck,
  MessageSquareText,
  BookOpen,
  Clapperboard,
  Film,
  History,
  ImageIcon,
  LayoutDashboard,
  Lightbulb,
  Mic,
  MonitorPlay,
  ScrollText,
  TrendingUp,
  Flame,
  type LucideIcon,
} from "lucide-react";

export type NavPath =
  | "/"
  | "/riwayat"
  | "/ide"
  | "/naskah"
  | "/adegan"
  | "/prompt-gambar"
  | "/prompt-video"
  | "/voice-over"
  | "/thumbnail"
  | "/seo"
  | "/plan"
  | "/package"
  | "/edit"
  | "/retention"
  | "/audit"
  | "/comment"
  | "/chapters"
  | "/viral"
  | "/shorts";

export type NavItem = { title: string; url: NavPath; icon: LucideIcon; step?: number };

export const productionNav: NavItem[] = [
  { title: "AI Story Director", url: "/ide", icon: Lightbulb, step: 1 },
  { title: "Naskah Shorts", url: "/naskah", icon: ScrollText, step: 2 },
  { title: "Breakdown Adegan", url: "/adegan", icon: Clapperboard, step: 3 },
  { title: "Prompt Gambar", url: "/prompt-gambar", icon: ImageIcon, step: 4 },
  { title: "Prompt Video", url: "/prompt-video", icon: Film, step: 5 },
  { title: "Voice-over Indonesia", url: "/voice-over", icon: Mic, step: 6 },
  { title: "SEO YouTube", url: "/seo", icon: TrendingUp, step: 7 },
];

export const publishNav: NavItem[] = [
  { title: "YT Viral", url: "/viral", icon: Flame },
  { title: "YT Shorts", url: "/shorts", icon: Clapperboard },
  { title: "Thumbnail Creator", url: "/thumbnail", icon: MonitorPlay },
  { title: "YT Plan", url: "/plan", icon: CalendarDays },
  { title: "YT Package", url: "/package", icon: Package },
  { title: "YT Edit", url: "/edit", icon: Scissors },
  { title: "YT Retention", url: "/retention", icon: LineChart },
  { title: "YT Audit", url: "/audit", icon: ClipboardCheck },
  { title: "YT Comment", url: "/comment", icon: MessageSquareText },
  { title: "YT Chapters", url: "/chapters", icon: BookOpen },
];

export const dashboardNav: NavItem = { title: "Dashboard", url: "/", icon: LayoutDashboard };
export const historyNav: NavItem = { title: "Riwayat Proyek", url: "/riwayat", icon: History };
