'use client';

export function ThemeChoice() {
  return <label className="theme-choice">Appearance
    <select aria-label="Appearance" defaultValue="system" ref={node => {
      if (node) node.value = document.documentElement.dataset.theme || 'system';
    }} onChange={event => {
      const choice = event.target.value;
      if (choice === 'system') delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = choice;
      try { localStorage.setItem('portfolio-theme', choice); } catch {}
    }}>
      <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
    </select>
  </label>;
}
