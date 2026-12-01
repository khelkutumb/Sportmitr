import {type ReactNode} from "react";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
export default function AppShell({children,dark,onToggleTheme}:{children:ReactNode;dark:boolean;onToggleTheme:()=>void}) {
return <div className="app-frame"><Sidebar/><div className="app-main"><TopBar dark={dark} onToggleTheme={onToggleTheme}/><main className="page-content" id="main-content">{children}</main><footer className="site-footer"><span>© {new Date().getFullYear()} Sportmitr</span><span>Built for every Indian sports fan.</span></footer></div></div>;
}