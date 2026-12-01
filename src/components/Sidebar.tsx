import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  CalendarDays,
  ClipboardList,
  Compass,
  Dribbble,
  Flag,
  Heart,
  Home,
  Newspaper,
  ShieldCheck,
  Swords,
  Trophy,
  UserCircle,
  Users,
  UsersRound,
} from "lucide-react";

const groups = [
  {
    label: "EXPLORE",
    links: [
      { to: "/", key: "nav.home", icon: Home, end: true },
      { to: "/sports", key: "nav.sports", icon: Dribbble },
      { to: "/athletes", key: "nav.athletes", icon: Users },
      { to: "/teams", key: "nav.teams", icon: UsersRound },
      { to: "/tournaments", key: "nav.tournaments", icon: Trophy },
      { to: "/news", key: "nav.news", icon: Newspaper },
      { to: "/articles", key: "nav.articles", icon: Compass },
    ],
  },
  {
    label: "MATCH CENTRE",
    links: [
      { to: "/live", key: "nav.live", icon: Activity },
      { to: "/upcoming", key: "nav.upcoming", icon: CalendarDays },
      { to: "/results", key: "nav.results", icon: ClipboardList },
      { to: "/calendar", key: "nav.calendar", icon: CalendarDays },
    ],
  },
  {
    label: "STATS & RECORDS",
    links: [
      { to: "/rankings", key: "nav.rankings", icon: BarChart3 },
      { to: "/records", key: "nav.records", icon: Award },
      { to: "/achievements", key: "nav.achievements", icon: Flag },
      { to: "/compare", key: "nav.compare", icon: Swords },
    ],
  },
  {
    label: "YOUR SPORTMITR",
    links: [
      { to: "/favourites", key: "nav.favourites", icon: Heart },
      { to: "/notifications", key: "nav.notifications", icon: Bell },
      { to: "/account", key: "nav.account", icon: UserCircle },
    ],
  },
];

export default function Sidebar() {
  const { t } = useTranslation();

  return (
    <aside className="sidebar" aria-label={t("common.navigation", { defaultValue: "Main navigation" })}>
      <NavLink to="/" className="brand-lockup">
        <span className="brand-mark">
          <Activity size={21} strokeWidth={2.8} />
        </span>
        <span>
          <strong>Sportmitr</strong>
          <small>{t("brand.tagline")}</small>
        </span>
      </NavLink>

      <nav className="sidebar-nav">
        {groups.map((group) => (
          <section className="sidebar-group" key={group.label} aria-label={group.label}>
            <h2 className="sidebar-group-title">{group.label}</h2>
            <div className="sidebar-group-links">
              {group.links.map(({ to, key, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
                >
                  <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                  <span>{t(key)}</span>
                </NavLink>
              ))}
            </div>
          </section>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="trust-note">
          <ShieldCheck size={17} aria-hidden="true" />
          <span>{t("common.verifiedOnly")}</span>
        </div>
      </div>
    </aside>
  );
}
