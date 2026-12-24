import {useState} from "react";
import {sharedSystemsStep,hvacResponsibilityBoundary,type ScreeningAnswers} from "@/standard/shared-systems";
import type {ApplicabilityRule} from "./types";

const outcomes={
  clarify:"Confirm the remaining property facts before skipping this topic.",
  skip:"Omit Shared Building Systems questions and provisions.",
  inventory:"Identify the systems and portions that actually qualify before asking about responsibility.",
  allocate:"Landlord handles Maintenance, Repair and Replacement of all confirmed Shared Building Systems. Landlord pays providers. Review expense recovery separately for each duty.",
  conflict:"A confirmed system conflicts with the property facts. Review its service area."
};

function HvacBoundary(){
  const [scope,setScope]=useState<ScreeningAnswers>({});
  const descriptions={
    shared:"Landlord maintains this item. Tenant filter and service agreement duties do not apply.",
    exclusive:"Check the separate tenant filter and service agreement provisions for this item.",
    outside:"This item does not serve the Leased Premises. No tenant HVAC duty applies here.",
    clarify:"Confirm which areas this item serves before assigning tenant duties."
  };
  return <details><summary>Test the HVAC Responsibility Boundary</summary>
    <p>Check each system or component separately, regardless of where it is located.</p>
    {Object.entries({servesLeasedPremises:"Serves the Leased Premises",servesOtherPremises:"Serves other premises",
      servesCommonAreas:"Serves any Common Area"}).map(([key,label])=>
      <label key={key}>{label}
        <select value={String(scope[key]??"")} onChange={e=>setScope({...scope,[key]:e.target.value===""?undefined:e.target.value==="true"})}>
          <option value="">Unknown</option><option value="true">Yes</option><option value="false">No</option>
        </select>
      </label>)}
    <p role="status">{descriptions[hvacResponsibilityBoundary(scope)]}</p>
    <button onClick={()=>setScope({})}>Reset HVAC item</button>
  </details>;
}

export default function Applicability({rule}:{rule:ApplicabilityRule}){
  const [answers,setAnswers]=useState<ScreeningAnswers>({});
  const {anyOf,confirm,term}=rule.definition;
  const step=sharedSystemsStep(rule.definition,answers);
  const showInventory=anyOf.some(q=>answers[q.key]===true);
  return <section className="paper">
    <small>{rule.scope.family} · {rule.scope.topic}</small>
    <h2>{rule.scope.name}</h2>
    <p>Check each property separately. Any Yes triggers an inventory. A lease covering several buildings can still describe one Leased Premises.</p>
    <h3>Test a scenario</h3>
    <p>This preview does not change a lease or its interview.</p>
    {[...anyOf,...(showInventory?[confirm]:[])].map(({key,label})=>
      <label key={key}>{label}
        <select value={String(answers[key]??"")} onChange={e=>{
          const next={...answers,[key]:e.target.value===""?undefined:e.target.value==="true"};
          if(key!==confirm.key)delete next[confirm.key];
          setAnswers(next);
        }}>
          <option value="">Unknown</option><option value="true">Yes</option><option value="false">No</option>
        </select>
      </label>)}
    <p role="status"><strong>{outcomes[step]}</strong></p>
    <button onClick={()=>setAnswers({})}>Reset scenario</button>
    {term==="leaseforms.term.shared-building-systems@1"&&<HvacBoundary/>}
    <details><summary>Rule details</summary>
      <p>{rule.id}</p><p>Definition · {term}</p><p>{rule.evidence}</p>
    </details>
  </section>;
}
