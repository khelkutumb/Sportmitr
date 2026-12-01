import { motion, useReducedMotion } from "motion/react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import { CalendarDays, Heart, Home, Radio, Search } from "lucide-react";

const destinations = [
  { to: "/", labelKey: "nav.home", icon: Home, end: true },
  { to: "/live", labelKey: "nav.live", icon: Radio },
  { to: "/upcoming", labelKey: "nav.upcoming", icon: CalendarDays },
  { to: "/search", labelKey: "search.title", icon: Search },
  { to: "/favourites", labelKey: "nav.favourites", icon: Heart },
];

export default function MobileBottomNav() {
  const prefersReducedMotion = useReducedMotion();
  const { t } = useTranslation();

  return (
    <motion.nav
      className="mobile-bottom-nav"
      aria-label={t("common.navigation", { defaultValue: "Main navigation" })}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: "easeOut" }}
    >
      {destinations.map(({ to, labelKey, icon: Icon, end }) => (
        <motion.div
          key={to}
          className="mobile-bottom-nav-item"
          whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
          transition={{ duration: 0.12 }}
        >
          <NavLink
            to={to}
            end={end}
            aria-label={t(labelKey)}
            className={({ isActive }) => isActive ? "active" : undefined}
          >
            <span className="mobile-bottom-nav-icon"><Icon size={19} strokeWidth={2} aria-hidden="true" /></span>
            <span className="mobile-bottom-nav-label">{t(labelKey)}</span>
          </NavLink>
        </motion.div>
      ))}
    </motion.nav>
  );
}
