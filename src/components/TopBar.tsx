import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Languages, Menu, Moon, Search, Sun, UserRound } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import i18n from "../i18n";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const mobileLinks = [
  { to: "/", key: "nav.home" },
  { to: "/live", key: "nav.live" },
  { to: "/upcoming", key: "nav.upcoming" },
  { to: "/results", key: "nav.results" },
  { to: "/sports", key: "nav.sports" },
  { to: "/tournaments", key: "nav.tournaments" },
  { to: "/athletes", key: "nav.athletes" },
  { to: "/teams", key: "nav.teams" },
  { to: "/records", key: "nav.records" },
  { to: "/rankings", key: "nav.rankings" },
  { to: "/news", key: "nav.news" },
  { to: "/articles", key: "nav.articles" },
  { to: "/calendar", key: "nav.calendar" },
  { to: "/achievements", key: "nav.achievements" },
  { to: "/compare", key: "nav.compare" },
  { to: "/favourites", key: "nav.favourites" },
  { to: "/notifications", key: "nav.notifications" },
  { to: "/account", key: "nav.account" },
  { to: "/about", key: "nav.about" },
  { to: "/contact", key: "nav.contact" },
];

export default function TopBar({
  dark,
  onToggleTheme,
}: {
  dark: boolean;
  onToggleTheme: () => void;
}) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const navigate = useNavigate();
  const headerRef = useRef<HTMLElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const language = i18n.resolvedLanguage?.startsWith("hi") ? "hi" : "en";

  useEffect(() => {
    window.localStorage.setItem("sportmitr-language", language);
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
    };
  }, [menuOpen]);

  const changeLanguage = () => {
    void i18n.changeLanguage(language === "en" ? "hi" : "en");
  };

  return (
    <header className="topbar" ref={headerRef}>
      <motion.button
        type="button"
        className="icon-button menu-toggle"
        whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
        aria-label={t("common.menu", { defaultValue: "Toggle navigation" })}
        aria-expanded={menuOpen}
        aria-controls="sportmitr-mobile-navigation"
        onClick={() => setMenuOpen((value) => !value)}
      >
        <Menu size={20} />
      </motion.button>

      <button
        type="button"
        className="topbar-search"
        aria-label={t("search.placeholder")}
        onClick={() => navigate("/search")}
      >
        <Search size={17} />
        <span>{t("search.placeholder")}</span>
        <kbd aria-hidden="true">⌕</kbd>
      </button>

      <div className="topbar-actions">
        <NavLink to="/account" className="icon-button account-shortcut" aria-label="Your account" title="Your account"><UserRound size={18}/></NavLink>
        <button
          type="button"
          className="icon-button"
          onClick={changeLanguage}
          aria-label={t("common.language")}
          title={t("common.language")}
        >
          <Languages size={18} />
          <span className="language-code">{language.toUpperCase()}</span>
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={onToggleTheme}
          aria-label={t("common.theme")}
          title={t("common.theme")}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {menuOpen && (
          <motion.nav
            key="sportmitr-mobile-navigation"
            id="sportmitr-mobile-navigation"
            className="mobile-menu"
            aria-label={t("common.navigation", { defaultValue: "Main navigation" })}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: "easeOut" }}
          >
            {mobileLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) => (isActive ? "active" : undefined)}
              >
                {t(link.key)}
              </NavLink>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
