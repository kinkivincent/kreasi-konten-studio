import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Idea, Project } from "./studio-types";
import { emptyProject, normalizeProject, type ProjectSetup } from "./workflow";
import { makeDemoProject } from "./demo-project";
import { DEFAULT_DAILY_TARGET } from "./niches";

const STORAGE_KEY = "studio-konten-ai.v1";

export type DailyTarget = { oren: number; mukbang: number };

type StoreState = { projects: Project[]; activeId: string | null; dailyTarget: DailyTarget };

type StudioStore = {
  hydrated: boolean;
  projects: Project[];
  active: Project | null;
  dailyTarget: DailyTarget;
  setDailyTarget: (t: DailyTarget) => void;
  setActive: (id: string) => void;
  createProject: (name: string, niche: string, setup?: ProjectSetup) => Project;
  /** New project of the same niche/settings with this idea already chosen. */
  createProjectFromIdea: (source: Project, idea: Idea) => Project;
  loadDemo: () => void;
  deleteProject: (id: string) => void;
  renameProject: (id: string, name: string) => void;
  updateActive: (patch: Partial<Project> | ((p: Project) => Partial<Project>)) => void;
  updateProject: (id: string, patch: Partial<Project> | ((p: Project) => Partial<Project>)) => void;
};

const defaultTarget: DailyTarget = { oren: DEFAULT_DAILY_TARGET, mukbang: DEFAULT_DAILY_TARGET };

const StudioContext = createContext<StudioStore | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoreState>({
    projects: [],
    activeId: null,
    dailyTarget: defaultTarget,
  });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoreState>;
        if (Array.isArray(parsed.projects)) {
          setState({
            projects: parsed.projects.map(normalizeProject),
            activeId: parsed.activeId ?? null,
            dailyTarget: { ...defaultTarget, ...parsed.dailyTarget },
          });
        }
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

  const setDailyTarget = useCallback(
    (dailyTarget: DailyTarget) => setState((s) => ({ ...s, dailyTarget })),
    [],
  );

  const createProject = useCallback((name: string, niche: string, setup?: ProjectSetup) => {
    const project = emptyProject(
      crypto.randomUUID(),
      name.trim() || "Proyek tanpa judul",
      niche.trim(),
      Date.now(),
      setup,
    );
    setState((s) => ({ ...s, projects: [project, ...s.projects], activeId: project.id }));
    return project;
  }, []);

  const createProjectFromIdea = useCallback((source: Project, idea: Idea) => {
    const project: Project = {
      ...emptyProject(crypto.randomUUID(), idea.title, source.niche, Date.now(), {
        nicheKey: source.nicheKey,
        includeOren: source.includeOren,
        targetDurationSec: source.targetDurationSec,
        videoFormat: source.videoFormat,
      }),
      ideas: source.ideas,
      selectedIdea: idea,
    };
    setState((s) => ({ ...s, projects: [project, ...s.projects], activeId: project.id }));
    return project;
  }, []);

  const loadDemo = useCallback(() => {
    const demo = makeDemoProject(crypto.randomUUID(), Date.now());
    setState((s) => ({ ...s, projects: [demo, ...s.projects], activeId: demo.id }));
  }, []);

  const deleteProject = useCallback((id: string) => {
    setState((s) => {
      const projects = s.projects.filter((p) => p.id !== id);
      return {
        ...s,
        projects,
        activeId: s.activeId === id ? (projects[0]?.id ?? null) : s.activeId,
      };
    });
  }, []);

  const renameProject = useCallback((id: string, name: string) => {
    setState((s) => ({
      ...s,
      projects: s.projects.map((p) => (p.id === id ? { ...p, name, updatedAt: Date.now() } : p)),
    }));
  }, []);

  const updateProject = useCallback<StudioStore["updateProject"]>((id, patch) => {
    setState((s) => ({
      ...s,
      projects: s.projects.map((p) => {
        if (p.id !== id) return p;
        const next = typeof patch === "function" ? patch(p) : patch;
        return { ...p, ...next, updatedAt: Date.now() };
      }),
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
      dailyTarget: state.dailyTarget,
      setDailyTarget,
      setActive,
      createProject,
      createProjectFromIdea,
      loadDemo,
      deleteProject,
      renameProject,
      updateActive,
      updateProject,
    }),
    [
      hydrated,
      state,
      setDailyTarget,
      setActive,
      createProject,
      createProjectFromIdea,
      loadDemo,
      deleteProject,
      renameProject,
      updateActive,
      updateProject,
    ],
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioStore {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used inside StudioProvider");
  return ctx;
}
