import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/**
 * State the sidebar and the top bar share: the phone drawer, and the desktop
 * rail width. The rail choice is persisted so the layout does not flip back
 * on every navigation.
 */
interface AdminShellValue {
  isNavOpen: boolean;
  openNav: () => void;
  closeNav: () => void;
  isRailCollapsed: boolean;
  toggleRail: () => void;
  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  hasPageActions: boolean;
  setHasPageActions: (has: boolean) => void;
}

const AdminShellContext = createContext<AdminShellValue | undefined>(undefined);

export const ADMIN_RAIL_STORAGE_KEY = "tth-admin-rail";

export function AdminShellProvider({ children }: { children: ReactNode }) {
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [hasPageActions, setHasPageActions] = useState(false);
  // Read once on mount: the rail choice is a display preference, not screens
  // state, and reading it lazily keeps the server markup stable.
  const [isRailCollapsed, setIsRailCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return (
        window.localStorage.getItem(ADMIN_RAIL_STORAGE_KEY) === "collapsed"
      );
    } catch {
      return false;
    }
  });

  const openNav = useCallback(() => setIsNavOpen(true), []);
  const closeNav = useCallback(() => setIsNavOpen(false), []);
  const openSearch = useCallback(() => setIsSearchOpen(true), []);
  const closeSearch = useCallback(() => setIsSearchOpen(false), []);

  const toggleRail = useCallback(() => {
    setIsRailCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(
          ADMIN_RAIL_STORAGE_KEY,
          next ? "collapsed" : "expanded",
        );
      } catch {
        // The toggle still works for this visit.
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      isNavOpen,
      openNav,
      closeNav,
      isRailCollapsed,
      toggleRail,
      isSearchOpen,
      openSearch,
      closeSearch,
      hasPageActions,
      setHasPageActions,
    }),
    [
      isNavOpen,
      openNav,
      closeNav,
      isRailCollapsed,
      toggleRail,
      isSearchOpen,
      openSearch,
      closeSearch,
      hasPageActions,
    ],
  );

  return (
    <AdminShellContext.Provider value={value}>
      {children}
    </AdminShellContext.Provider>
  );
}

export function useAdminShell() {
  const context = useContext(AdminShellContext);
  if (!context) {
    throw new Error("useAdminShell must be used inside AdminShellProvider");
  }
  return context;
}

export { AdminRailFrame } from "./admin-rail-frame";
