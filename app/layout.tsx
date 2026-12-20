import type {Metadata} from "next";
import {Suspense} from "react";
import {auth,signInEnabled,signOut} from "@/auth";
import Navigation from "./site-nav";
import "./standard.css";
import "./identity.css";

export const dynamic="force-dynamic";
export const metadata:Metadata={
  title:"LeaseForms | Commercial leasing documents",
  description:"Prepare commercial leasing documents from a shared standard and compare draft clauses by exception."
};

export default async function Layout({children}:{children:React.ReactNode}){
  const viewer=signInEnabled?(await auth())?.standardViewer:undefined;
  async function logout(){ "use server"; await signOut({redirectTo:"/"}); }
  return <html lang="en"><body>
    <Suspense fallback={<div className="lf-header"/>}><Navigation viewer={viewer&&{name:viewer.name,editor:viewer.editor}} logout={logout}/></Suspense>
    {children}
  </body></html>;
}
