"use client";

import {mayLeave} from "./draft-guard";
import Link from "next/link";
import {usePathname,useSearchParams} from "next/navigation";
import {useEffect,useRef,useState} from "react";

const links=[["Home","/"],["My documents","/interview"],["Clause library","/clauses"],["Compare","/compare"],["Integrations","/integrations"]];
const tools=[["Library Development","/admin/development"],["Owner Decision Register","/admin/decisions"],["Template Library","/admin/templates"],["Clause Library","/admin"],["Defined Terms Library","/admin/terms"],["Rule Library","/admin/rules"],["Transaction Element Library","/admin/fields"],["AI Model Management","/admin/ai"]];

export default function Navigation({viewer,logout}:{viewer?:{name:string;editor?:boolean};logout:()=>Promise<void>}){
  const path=usePathname(),params=useSearchParams();
  const [open,toggle]=useState(false);
  const button=useRef<HTMLButtonElement>(null);
  const admin=path.startsWith("/admin");
  const active=admin?"/admin":path==="/new"?"/interview":links.some(([,href])=>href===path)?path:path==="/sign-in"?"":"/clauses";
  useEffect(()=>{toggle(false)},[path,params]);
  function guard(e:React.MouseEvent){
    if(e.target instanceof Element&&e.target.closest("a")&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&!mayLeave())e.preventDefault();
  }
  return <>
    <a href="#page-start" className="lf-skip">Skip navigation</a>
    <header onClickCapture={guard} onClick={e=>{if(!e.defaultPrevented&&e.target instanceof Element&&e.target.closest("a"))toggle(false);}} className="lf-header" onKeyDown={e=>{if(e.key==="Escape"&&open){toggle(false);button.current?.focus();}}}>
      <div className="shell lf-row">
        <Link href="/" className="lf-logo" aria-label="LeaseForms home">
          <svg width="34" height="38" viewBox="0 0 34 38" fill="currentColor" aria-hidden="true">
            <path d="M1 9 18 1v6L7 12v18l11-5v6L1 38zM10 14l8-4v12l-8 4zM21 1l12 6v6L21 7zm0 9 12 6v6l-12-6zm0 9 6 3v11l-6-3z"/>
          </svg>LeaseForms
        </Link>
        <button className="lf-menu" aria-controls="lf-nav" aria-expanded={open} ref={button} onClick={()=>toggle(!open)}>{open?"Close ×":"Menu ☰"}</button>
        <nav id="lf-nav" aria-label="Main" data-open={open}>
          {links.map(([label,href])=><Link key={href} prefetch={false} href={href} aria-current={active===href?"page":undefined}>{label}</Link>)}
          {viewer?.editor&&<Link href="/admin" aria-current={admin?"page":undefined}>Admin</Link>}
          {viewer?<form action={logout} onSubmit={e=>{if(!mayLeave())e.preventDefault();}}><span>{viewer.name}</span><button className="outline">Sign out</button></form>:
            path!=="/sign-in"&&<Link className="lf-login" prefetch={false} href={"/sign-in?next="+encodeURIComponent(path+(params.size?"?"+params.toString():""))}>Sign in <span aria-hidden="true">↗</span></Link>}
        </nav>
      </div>
    </header>
    {admin&&viewer?.editor&&<nav onClickCapture={guard} className="lf-tools shell" aria-label="Administration">
      {tools.map(([label,href])=><Link key={href} href={href} aria-current={path===href?"page":undefined}>{label}</Link>)}</nav>}
    <div id="page-start" tabIndex={-1}/>
  </>;
}
