import { motion, useReducedMotion } from "motion/react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import { CalendarDays, Heart, Home, Radio, Search } from "lucide-react";

const destinations = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/live", label: "Live", icon: Radio },
  { to: "/upcoming", label: "Fixtures", icon: CalendarDays },
  { to: "/search", label: "Search", icon: Search },
  { to: "/favourites", label: "Saved", icon: Heart },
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
      {destinations.map(({ to, label, icon: Icon, end }) => (
        <motion.div
          key={to}
          className="mobile-bottom-nav-item"
          whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
          transition={{ duration: 0.12 }}
        >
          <NavLink
            to={to}
            end={end}
            aria-label={label === "Home" ? t("nav.home") : label}
            className={({ isActive }) => isActive ? "active" : undefined}
          >
            <span className="mobile-bottom-nav-icon"><Icon size={19} strokeWidth={2} aria-hidden="true" /></span>
            <span className="mobile-bottom-nav-label">{label}</span>
          </NavLink>
        </motion.div>
      ))}
    </motion.nav>
  );
}
