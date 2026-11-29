import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { FiMoon, FiSun } from "react-icons/fi";
import { focusRing } from "./tau";

/**
 * The panel ships dark and keeps a working light mode, because the same
 * screens are read at night and in a bright office. The label states what the
 * press will do, not what the current theme is, and the icon carries no colour
 * of its own so amber stays reserved for state and action.
 *
 * The button renders its final icon only after mount: the stored theme lives
 * in localStorage, so the server and the first render cannot know it.
 */
export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = !mounted ? true : resolvedTheme !== "light";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={
        isDark ? "Switch to the light theme" : "Switch to the dark theme"
      }
      title={isDark ? "Light theme" : "Dark theme"}
      className={`inline-flex size-9 items-center justify-center rounded-[6px] text-default-600 transition-colors hover:bg-default-100 hover:text-foreground ${focusRing}`}
    >
      {isDark ? (
        <FiSun aria-hidden className="size-4" />
      ) : (
        <FiMoon aria-hidden className="size-4" />
      )}
    </button>
  );
}
