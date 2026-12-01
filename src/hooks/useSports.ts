import {useEffect,useState} from "react";
import {sports as localSports,type Sport} from "../data/sports";
import {supabase} from "../lib/supabase";
type DbSport={slug:string;name:Record<string,string>;description:Record<string,string>;category:Sport["category"]};
export function useSports(){
  const [items,setItems]=useState<Sport[]>(localSports);
  const [source,setSource]=useState<"local"|"database">("local");
  const [loading,setLoading]=useState(Boolean(supabase));
  useEffect(()=>{
    const client = supabase;
    if(!client)return;
    let active=true;
    const load=async()=>{
      const {data,error}=await client.from("sports").select("slug,name,description,category").eq("is_active",true).order("display_order");
      if(!active)return;
      if(error){setLoading(false);return;}
      const rows=(data??[]) as unknown as DbSport[];
      setItems(rows.map(row=>({
        slug:row.slug,
        name:row.name?.en??row.slug,
        hindiName:row.name?.hi??row.name?.en??row.slug,
        description:row.description?.en??"",
        category:row.category
      })));
      setSource("database");
      setLoading(false);
    };
    void load();
    return()=>{active=false;};
  },[]);
  return {sports:items,source,loading};
}
