import {useEffect,useState} from "react";
import {useTranslation} from "react-i18next";
import {Languages,Menu,Moon,Search,Sun} from "lucide-react";
import {useNavigate} from "react-router-dom";
import i18n from "../i18n";

const mobileLinks=[
  {to:"/",key:"nav.home"},{to:"/live",key:"nav.live"},{to:"/upcoming",key:"nav.upcoming"},{to:"/results",key:"nav.results"},
  {to:"/sports",key:"nav.sports"},{to:"/tournaments",key:"nav.tournaments"},{to:"/athletes",key:"nav.athletes"},{to:"/teams",key:"nav.teams"},
  {to:"/records",key:"nav.records"},{to:"/rankings",key:"nav.rankings"},{to:"/news",key:"nav.news"},{to:"/articles",key:"nav.articles"},
  {to:"/calendar",key:"nav.calendar"},{to:"/achievements",key:"nav.achievements"},{to:"/compare",key:"nav.compare"},
  {to:"/favourites",key:"nav.favourites"},{to:"/notifications",key:"nav.notifications"},{to:"/account",key:"nav.account"},{to:"/about",key:"nav.about"},{to:"/contact",key:"nav.contact"}
];
export default function TopBar({dark,onToggleTheme}:{dark:boolean;onToggleTheme:()=>void}) {
const {t}=useTranslation();const navigate=useNavigate();const [menuOpen,setMenuOpen]=useState(false);const language=i18n.resolvedLanguage?.startsWith("hi")?"hi":"en";
useEffect(()=>{window.localStorage.setItem("sportmitr-language",language);document.documentElement.lang=language;},[language]);
const changeLanguage=()=>{void i18n.changeLanguage(language==="en"?"hi":"en");};
return <header className="topbar"><button className="icon-button menu-toggle" aria-label="Toggle navigation" onClick={()=>setMenuOpen(v=>!v)}><Menu size={20}/></button><div className="topbar-search" onClick={()=>navigate("/search")} role="button" tabIndex={0} onKeyDown={event=>{if(event.key==="Enter")navigate("/search");}}><Search size={17}/><span>{t("search.placeholder")}</span><kbd>⌕</kbd></div><div className="topbar-actions"><button className="icon-button" onClick={changeLanguage} aria-label={t("common.language")} title={t("common.language")}><Languages size={18}/><span className="language-code">{language.toUpperCase()}</span></button><button className="icon-button" onClick={onToggleTheme} aria-label={t("common.theme")} title={t("common.theme")}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button></div>{menuOpen&&<nav className="mobile-menu" aria-label="Main navigation">{mobileLinks.map(link=><button key={link.to} onClick={()=>{navigate(link.to);setMenuOpen(false);}}>{t(link.key)}</button>)}</nav>}</header>;
}