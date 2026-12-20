"use client";

import {useEffect,useState} from "react";
import {getQuota} from "./quota-action";

export default function Quota({refresh}:{refresh:unknown}){
  const [quota,set]=useState<Awaited<ReturnType<typeof getQuota>>>();
  useEffect(()=>{
    let disposed=false,sequence=0,timer:ReturnType<typeof setTimeout>;
    async function load(){
      const current=++sequence;
      const result=await getQuota().catch(()=>null);
      if(disposed||current!==sequence)return;
      set(result);
      clearTimeout(timer);
      const delay=result?Date.parse(result.resetAt)-Date.now()+1000:60000;
      timer=setTimeout(load,delay>0?Math.min(delay,60000):60000);
    }
    function focus(){if(!document.hidden)void load();}
    void load();
    window.addEventListener("focus",focus);
    return ()=>{disposed=true;clearTimeout(timer);window.removeEventListener("focus",focus);};
  },[refresh]);
  return <p className="ai-quota" aria-live="polite">{quota?
    <><strong>{quota.remaining} of {quota.cap} AI requests remaining</strong> across your documents · Resets at{" "}
      <time dateTime={quota.resetAt}>{new Date(quota.resetAt).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit",timeZoneName:"short"})}</time>
      {!quota.cap&&" · AI requests are disabled for this account."}</>:
      quota===null?"Request balance unavailable.":"Checking AI requests…"}</p>;
}
