import { useState } from "react";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const items = [
  { href: "#about", label: "about" },
  { href: "#work", label: "work" },
  { href: "#experience", label: "exp" },
  { href: "#skills", label: "kit" },
  { href: "#contact", label: "say hi" },
];

export const Nav = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed left-0 right-0 top-0 z-50">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4">
        <a href="#" className="sticker inline-flex items-center gap-2 border-2 border-foreground bg-background px-3 py-2 font-mono text-xs font-bold uppercase">
          <span className="h-2 w-2 rounded-full bg-hot" /> yw / portfolio
        </a>
        <nav className="hidden md:block">
          <ul className="sticker flex items-center gap-1 border-2 border-foreground bg-background px-2 py-1 font-mono text-xs uppercase">
            {items.map(it => (
              <li key={it.href}>
                <a href={it.href} className="block px-3 py-2 transition-colors hover:bg-foreground hover:text-background">
                  {it.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="sticker inline-flex h-11 w-11 items-center justify-center border-2 border-foreground bg-background text-foreground md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="mx-4 border-2 border-foreground bg-background p-2 shadow-[6px_6px_0_0_hsl(var(--foreground))] md:hidden">
          <ul className="flex flex-col font-mono text-xs uppercase">
            {items.map(it => (
              <li key={it.href}>
                <a
                  href={it.href}
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-3 transition-colors hover:bg-foreground hover:text-background"
                >
                  {it.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
};
