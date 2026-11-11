import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Project } from "./studio-types";
import { emptyProject } from "./workflow";
import { makeDemoProject } from "./demo-project";

const STORAGE_KEY = "studio-konten-ai.v1";

type StoreState = { projects: Project[]; activeId: string | null };

type StudioStore = {
  hydrated: boolean;
  projects: Project[];
  active: Project | null;
  setActive: (id: string) => void;
  createProject: (name: string, niche: string) => Project;
  loadDemo: () => void;
  deleteProject: (id: string) => void;
  renameProject: (id: string, name: string) => void;
  updateActive: (patch: Partial<Project> | ((p: Project) => Partial<Project>)) => void;
};

const StudioContext = createContext<StudioStore | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoreState>({ projects: [], activeId: null });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoreState;
        if (Array.isArray(parsed.projects)) setState(parsed);
      }
    } catch {
      /* corrupted storage: start fresh */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated]);

  const setActive = useCallback((id: string) => setState((s) => ({ ...s, activeId: id })), []);

  const createProject = useCallback((name: string, niche: string) => {
    const project = emptyProject(
      crypto.randomUUID(),
      name.trim() || "Proyek tanpa judul",
      niche.trim(),
      Date.now(),
    );
    setState((s) => ({ projects: [project, ...s.projects], activeId: project.id }));
    return project;
  }, []);

  const loadDemo = useCallback(() => {
    const demo = makeDemoProject(crypto.randomUUID(), Date.now());
    setState((s) => ({ projects: [demo, ...s.projects], activeId: demo.id }));
  }, []);

  const deleteProject = useCallback((id: string) => {
    setState((s) => {
      const projects = s.projects.filter((p) => p.id !== id);
      return { projects, activeId: s.activeId === id ? (projects[0]?.id ?? null) : s.activeId };
    });
  }, []);

  const renameProject = useCallback((id: string, name: string) => {
    setState((s) => ({
      ...s,
      projects: s.projects.map((p) => (p.id === id ? { ...p, name, updatedAt: Date.now() } : p)),
    }));
  }, []);

  const updateActive = useCallback<StudioStore["updateActive"]>((patch) => {
    setState((s) => ({
      ...s,
      projects: s.projects.map((p) => {
        if (p.id !== s.activeId) return p;
        const next = typeof patch === "function" ? patch(p) : patch;
        return { ...p, ...next, updatedAt: Date.now() };
      }),
    }));
  }, []);

  const value = useMemo<StudioStore>(
    () => ({
      hydrated,
      projects: state.projects,
      active: state.projects.find((p) => p.id === state.activeId) ?? null,
      setActive,
      createProject,
      loadDemo,
      deleteProject,
      renameProject,
      updateActive,
    }),
    [
      hydrated,
      state,
      setActive,
      createProject,
      loadDemo,
      deleteProject,
      renameProject,
      updateActive,
    ],
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioStore {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used inside StudioProvider");
  return ctx;
}
