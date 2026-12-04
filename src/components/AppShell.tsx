import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import MobileBottomNav from "./MobileBottomNav";

const currentYear = new Date().getFullYear();

export default function AppShell({
  children,
  dark,
  onToggleTheme,
}: {
  children: ReactNode;
  dark: boolean;
  onToggleTheme: () => void;
}) {
  return (
    <div className="app-frame">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Sidebar />
      <div className="app-main">
        <TopBar dark={dark} onToggleTheme={onToggleTheme} />
        <main className="page-content" id="main-content" tabIndex={-1}>{children}</main>
        <footer className="site-footer">
          <span>© {currentYear} Sportmitr</span>
          <nav className="footer-links" aria-label="Company and legal links">
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/help">Help</Link>
            <Link to="/faq">FAQs</Link>
            <Link to="/report">Report a problem</Link>
            <Link to="/feedback">Feedback</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/cookies">Cookies</Link>
            <Link to="/copyright">Copyright</Link>
            <Link to="/accessibility">Accessibility</Link>
            <Link to="/disclaimer">Disclaimer</Link>
            <a href="mailto:khelkutumb@gmail.com?subject=Sportmitr%20support">Email support</a>
          </nav>
          <span>Built for every Indian sports fan.</span>
        </footer>
      </div>
      <MobileBottomNav />
    </div>
  );
}
