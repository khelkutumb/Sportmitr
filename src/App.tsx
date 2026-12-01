import {useEffect,useState} from "react";
import {Route,Routes,useLocation} from "react-router-dom";
import {AnimatePresence,motion,useReducedMotion} from "motion/react";
import AppShell from "./components/AppShell";
import AdminPage from "./pages/AdminPage";
import AdminAiPage from "./pages/AdminAiPage";
import DirectoryPage from "./pages/DirectoryPage";
import EntityDetailPage from "./pages/EntityDetailPage";
import HomePage from "./pages/HomePage";
import InformationPage from "./pages/InformationPage";
import NotFoundPage from "./pages/NotFoundPage";
import SearchPage from "./pages/SearchPage";
import UserSettingsPage from "./pages/UserSettingsPage";
import AuthPage from "./pages/AuthPage";
export default function App(){
 const location=useLocation();
 const prefersReducedMotion=useReducedMotion();
 const [dark,setDark]=useState(()=>window.localStorage.getItem("sportmitr-theme")==="dark");
 useEffect(()=>{document.documentElement.dataset.theme=dark?"dark":"light";window.localStorage.setItem("sportmitr-theme",dark?"dark":"light");},[dark]);
 return <AppShell dark={dark} onToggleTheme={()=>setDark(value=>!value)}><AnimatePresence mode="wait" initial={false}><motion.div key={location.pathname} className="route-transition" initial={prefersReducedMotion?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={prefersReducedMotion?{opacity:0}:{opacity:0,y:-4}} transition={prefersReducedMotion?{duration:0}:{duration:0.18,ease:"easeOut"}}><Routes location={location}>
 <Route path="/" element={<HomePage/>}/><Route path="/search" element={<SearchPage/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/signup" element={<AuthPage mode="signup"/>}/><Route path="/forgot-password" element={<AuthPage mode="forgot"/>}/><Route path="/reset-password" element={<AuthPage mode="reset"/>}/><Route path="/account" element={<UserSettingsPage mode="account"/>}/><Route path="/favourites" element={<UserSettingsPage mode="favourites"/>}/><Route path="/notifications" element={<UserSettingsPage mode="notifications"/>}/><Route path="/admin" element={<AdminPage/>}/><Route path="/admin/ai" element={<AdminAiPage/>}/><Route path="/admin/login" element={<AdminPage/>}/>
 <Route path="/sports" element={<DirectoryPage pageKey="sports"/>}/><Route path="/live" element={<DirectoryPage pageKey="live"/>}/><Route path="/upcoming" element={<DirectoryPage pageKey="upcoming"/>}/><Route path="/results" element={<DirectoryPage pageKey="results"/>}/>
 <Route path="/tournaments" element={<DirectoryPage pageKey="tournaments"/>}/><Route path="/athletes" element={<DirectoryPage pageKey="athletes"/>}/><Route path="/teams" element={<DirectoryPage pageKey="teams"/>}/><Route path="/records" element={<DirectoryPage pageKey="records"/>}/><Route path="/rankings" element={<DirectoryPage pageKey="rankings"/>}/>
 <Route path="/news" element={<DirectoryPage pageKey="news"/>}/><Route path="/articles" element={<DirectoryPage pageKey="articles"/>}/><Route path="/calendar" element={<DirectoryPage pageKey="calendar"/>}/><Route path="/achievements" element={<DirectoryPage pageKey="achievements"/>}/><Route path="/compare" element={<DirectoryPage pageKey="compare"/>}/>
 <Route path="/about" element={<InformationPage/>}/><Route path="/contact" element={<InformationPage/>}/><Route path="/help" element={<InformationPage/>}/><Route path="/faq" element={<InformationPage/>}/><Route path="/report" element={<InformationPage/>}/><Route path="/feedback" element={<InformationPage/>}/><Route path="/privacy" element={<InformationPage/>}/><Route path="/terms" element={<InformationPage/>}/><Route path="/cookies" element={<InformationPage/>}/><Route path="/copyright" element={<InformationPage/>}/><Route path="/accessibility" element={<InformationPage/>}/><Route path="/disclaimer" element={<InformationPage/>}/>
 <Route path="/sports/:slug" element={<EntityDetailPage entity="sport"/>}/><Route path="/athletes/:slug" element={<EntityDetailPage entity="athlete"/>}/><Route path="/teams/:slug" element={<EntityDetailPage entity="team"/>}/><Route path="/tournaments/:slug" element={<EntityDetailPage entity="tournament"/>}/><Route path="/matches/:slug" element={<EntityDetailPage entity="match"/>}/><Route path="/articles/:slug" element={<EntityDetailPage entity="article"/>}/>
 <Route path="*" element={<NotFoundPage/>}/>
 </Routes></motion.div></AnimatePresence></AppShell>;
}