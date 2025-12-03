/**
 * Theme Style Provider
 * Injects global CSS variables for light/dark theme into the layout
 */

export function ThemeStyleProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style jsx global>{`
        :root {
          --sidebar-bg: var(--card);
          --sidebar-accent: var(--primary, #5f0f40);
          --sidebar-icon: var(--muted-foreground);
          --sidebar-border: var(--border);
          --sidebar-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
          --card-border: var(--border);
        }

        /* Light theme overrides */
        html:not(.dark) {
          --sidebar-bg: #1f1f1f;
          --sidebar-accent: #d4538f;
          --sidebar-icon: #e0e0e0;
          --sidebar-border: rgba(212, 83, 143, 0.15);
          --sidebar-shadow: 0 6px 18px rgba(31, 31, 31, 0.15);
          --card-border: rgba(212, 83, 143, 0.25);
        }

        /* Dark theme - retain exactly as is */
        html.dark {
          --sidebar-bg: var(--card);
          --sidebar-accent: var(--primary, #5f0f40);
          --sidebar-icon: var(--muted-foreground);
          --sidebar-border: var(--border);
          --sidebar-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
          --card-border: var(--border);
        }

        .colored-sidebar {
          background: var(--sidebar-bg);
          border-color: var(--sidebar-border);
          box-shadow: var(--sidebar-shadow);
        }

        .sidebar-accent-stripe {
          background: linear-gradient(
            180deg,
            rgba(212, 83, 143, 0.2) 0%,
            rgba(212, 83, 143, 0) 100%
          );
        }

        .nav-icon-blend {
          color: currentColor;
          transition: color 200ms ease-out;
        }

        .nav-button-hover:hover .nav-icon-blend {
          color: var(--sidebar-accent);
        }

        /* Apply card border color to all bordered elements */
        [class*="border"] {
          border-color: var(--card-border);
        }

        /* Dropdown and Select Styling */
        [role="listbox"],
        [role="combobox"],
        [role="option"] {
          border-color: var(--card-border) !important;
        }

        /* Radix UI Select styling */
        [data-radix-select-content],
        [data-radix-dropdown-menu-content] {
          border-color: var(--card-border) !important;
          background-color: var(--background, #fff);
        }

        /* Select trigger styling */
        [data-radix-select-trigger] {
          border-color: var(--card-border) !important;
          transition: all 200ms ease-out;
        }

        [data-radix-select-trigger]:hover {
          border-color: var(--sidebar-accent) !important;
        }

        [data-radix-select-trigger]:focus,
        [data-radix-select-trigger][data-state="open"] {
          border-color: var(--sidebar-accent) !important;
          outline: none;
          box-shadow: 0 0 0 2px rgba(212, 83, 143, 0.1);
        }

        html.dark [data-radix-select-trigger]:focus,
        html.dark [data-radix-select-trigger][data-state="open"] {
          box-shadow: 0 0 0 2px rgba(95, 15, 64, 0.1);
        }

        /* Select option hover state */
        [data-radix-select-item]:hover,
        [role="option"]:hover {
          background-color: var(--sidebar-accent) !important;
          color: white !important;
        }

        /* Select option selected state */
        [data-radix-select-item][data-state="checked"],
        [role="option"][aria-selected="true"] {
          background-color: var(--sidebar-accent) !important;
          color: white !important;
        }

        /* Dropdown menu item hover */
        [data-radix-dropdown-menu-item]:hover {
          background-color: rgba(212, 83, 143, 0.1) !important;
          color: var(--sidebar-accent) !important;
        }

        html.dark [data-radix-dropdown-menu-item]:hover {
          background-color: rgba(95, 15, 64, 0.1) !important;
        }

        /* Input and textarea styling */
        input[type="text"],
        input[type="email"],
        input[type="password"],
        input[type="number"],
        textarea,
        select {
          border-color: var(--card-border) !important;
          transition: all 200ms ease-out;
        }

        input:focus,
        textarea:focus,
        select:focus {
          border-color: var(--sidebar-accent) !important;
          outline: none;
          box-shadow: 0 0 0 2px rgba(212, 83, 143, 0.1);
        }

        html.dark input:focus,
        html.dark textarea:focus,
        html.dark select:focus {
          box-shadow: 0 0 0 2px rgba(95, 15, 64, 0.1);
        }
      `}</style>
      {children}
    </>
  );
}
