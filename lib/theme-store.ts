type Listener = () => void;

const listeners = new Set<Listener>();

export function getSnapshot(): boolean {
  return document.documentElement.classList.contains("dark");
}

export function getServerSnapshot(): boolean {
  return false;
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setDarkMode(next: boolean): void {
  document.documentElement.classList.toggle("dark", next);
  try {
    localStorage.setItem("aibudget-theme", next ? "dark" : "light");
  } catch {
    // localStorage can be unavailable (private browsing); theme just
    // won't persist across visits.
  }
  listeners.forEach((listener) => listener());
}
