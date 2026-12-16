import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { routes } from "../../app/routes";
import { useAuth } from "../../features/auth/AuthContext";
import { Avatar } from "../../features/auth/components/Avatar";
import { useCart } from "../../features/cart";
import { useTheme } from "../../features/theme/ThemeContext";
import { cn } from "../../lib/cn";
import { menuVariants } from "../../lib/motion";
import { CloseIcon, GamesIcon, MenuIcon, MoonIcon, SearchIcon, SunIcon } from "../icons";

const navigation = [
  { label: "Inicio", to: routes.home, end: true },
  { label: "Productos", to: routes.products, end: false },
  { label: "Catálogos", to: routes.catalog, end: false },
  { label: "Próximos", to: routes.upcoming, end: false },
  { label: "Mis favoritos", to: routes.wishlist, end: false },
  { label: "Ayuda", to: routes.help, end: false },
] as const;

function navLinkClass(isActive: boolean): string {
  return cn(
    "rounded-lg px-3 py-2 text-sm font-medium transition motion-reduce:transition-none",
    isActive
      ? "bg-primary-tint text-primary underline underline-offset-4"
      : "text-muted hover:bg-subtle hover:text-content",
  );
}

function CartIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 6h15l-1.5 9h-12z" />
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M6 6 5 3H2" />
    </svg>
  );
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const { itemCount } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const reduce = useReducedMotion();
  const navigate = useNavigate();
  const isDark = theme === "dark";

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = searchValue.trim();
    const params = new URLSearchParams();
    if (term) params.set("q", term);
    navigate(`${routes.catalog}${params.toString() ? `?${params.toString()}` : ""}`);
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-divider bg-elevated backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to={routes.home}
          className="flex items-center gap-2.5 text-content"
          onClick={() => setMenuOpen(false)}
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-on-primary shadow-sm">
            <GamesIcon className="h-5 w-5" />
          </span>
          <span className="text-base font-extrabold tracking-tight">
            Arkane<span className="text-primary">Zone</span>
          </span>
        </Link>

        <nav aria-label="Navegación principal" className="hidden items-center gap-1 lg:flex">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => navLinkClass(isActive)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <form
          role="search"
          onSubmit={handleSearchSubmit}
          className="hidden flex-1 max-w-md items-center gap-2 md:flex"
        >
          <div className="relative w-full">
            <label htmlFor="header-search" className="sr-only">
              Buscar en la tienda
            </label>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="header-search"
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Buscar en la tienda…"
              className="w-full rounded-xl border border-control bg-surface py-2 pl-9 pr-3 text-sm text-secondary-content placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </div>
        </form>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            aria-pressed={isDark}
            title={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            className="grid h-10 w-10 place-items-center rounded-xl border border-divider text-secondary-content transition hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none"
          >
            {isDark ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
          </button>
          {isAuthenticated ? (
            <Link
              to={routes.perfil}
              aria-label={`Perfil de ${user?.first_name || user?.username || "usuario"}`}
              className="hidden items-center gap-2 rounded-xl border border-divider px-2 py-1.5 text-sm font-medium text-secondary-content transition hover:bg-subtle motion-reduce:transition-none sm:inline-flex"
            >
              <Avatar user={user} size="sm" />
              <span className="max-w-[9rem] truncate">
                {user?.first_name || user?.username || "Perfil"}
              </span>
            </Link>
          ) : (
            <Link
              to={routes.login}
              className="hidden rounded-xl border border-divider px-3 py-2 text-sm font-medium text-secondary-content transition hover:bg-subtle motion-reduce:transition-none sm:inline-flex"
            >
              Iniciar sesión
            </Link>
          )}
          <Link
            to={routes.cart}
            aria-label={`Ver carrito (${itemCount} ${itemCount === 1 ? "artículo" : "artículos"})`}
            className="relative grid h-10 w-10 place-items-center rounded-xl border border-divider text-secondary-content transition hover:bg-subtle motion-reduce:transition-none"
          >
            <CartIcon className="h-5 w-5" />
            {itemCount > 0 ? (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-on-primary"
              >
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            ) : null}
          </Link>

          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-xl border border-divider text-secondary-content lg:hidden"
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {menuOpen ? (
          reduce ? (
            <nav
              id="mobile-navigation"
              aria-label="Navegación móvil"
              className="border-t border-divider bg-surface px-4 py-3 lg:hidden"
            >
              <form role="search" onSubmit={handleSearchSubmit} className="mb-3 md:hidden">
                <label htmlFor="header-search-mobile" className="sr-only">
                  Buscar en la tienda
                </label>
                <input
                  id="header-search-mobile"
                  type="search"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  placeholder="Buscar en la tienda…"
                  className="w-full rounded-xl border border-divider bg-surface px-3 py-2 text-sm text-secondary-content placeholder:text-muted focus:border-primary focus:outline-none"
                />
              </form>
              <ul className="flex flex-col gap-1">
                {navigation.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => setMenuOpen(false)}
                      className={({ isActive }) => cn("block", navLinkClass(isActive))}
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
                <li>
                  <NavLink
                    to={isAuthenticated ? routes.perfil : routes.login}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      cn("flex items-center gap-2", navLinkClass(isActive))
                    }
                  >
                    {isAuthenticated ? (
                      <>
                        <Avatar user={user} size="sm" />
                        <span>{user?.first_name || user?.username || "Perfil"}</span>
                      </>
                    ) : (
                      "Iniciar sesión"
                    )}
                  </NavLink>
                </li>
              </ul>
            </nav>
          ) : (
            <motion.nav
              id="mobile-navigation"
              aria-label="Navegación móvil"
              className="overflow-hidden border-t border-divider bg-surface px-4 py-3 lg:hidden"
              variants={menuVariants}
              initial="closed"
              animate="open"
              exit="closed"
            >
              <form role="search" onSubmit={handleSearchSubmit} className="mb-3 md:hidden">
                <label htmlFor="header-search-mobile" className="sr-only">
                  Buscar en la tienda
                </label>
                <input
                  id="header-search-mobile"
                  type="search"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  placeholder="Buscar en la tienda…"
                  className="w-full rounded-xl border border-divider bg-surface px-3 py-2 text-sm text-secondary-content placeholder:text-muted focus:border-primary focus:outline-none"
                />
              </form>
              <ul className="flex flex-col gap-1">
                {navigation.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => setMenuOpen(false)}
                      className={({ isActive }) => cn("block", navLinkClass(isActive))}
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
                <li>
                  <NavLink
                    to={isAuthenticated ? routes.perfil : routes.login}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      cn("flex items-center gap-2", navLinkClass(isActive))
                    }
                  >
                    {isAuthenticated ? (
                      <>
                        <Avatar user={user} size="sm" />
                        <span>{user?.first_name || user?.username || "Perfil"}</span>
                      </>
                    ) : (
                      "Iniciar sesión"
                    )}
                  </NavLink>
                </li>
              </ul>
            </motion.nav>
          )
        ) : null}
      </AnimatePresence>
    </header>
  );
}
