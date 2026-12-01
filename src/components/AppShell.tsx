import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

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
      <Sidebar />
      <div className="app-main">
        <TopBar dark={dark} onToggleTheme={onToggleTheme} />
        <main className="page-content" id="main-content">{children}</main>
        <footer className="site-footer">
          <span>© {currentYear} Sportmitr</span>
          <span>Built for every Indian sports fan.</span>
        </footer>
      </div>
    </div>
  );
}
