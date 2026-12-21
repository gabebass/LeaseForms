import {elementKinds,answerSources,types, type Group, type Model, type FieldLibrary} from "@/cloud/feedback/library-model.mjs";

const condition = (g:Group) => g.condition ? g.condition + " is " + String(g.expected) : "Always";
export function position(groups:Group[], g:Group) {
  return groups.filter(x=>x.parent===g.parent).findIndex(x=>x.id===g.id)+1;
}
function summary(groups:Group[],g:Group) {
  return [g.label, (g.parent ?? "Top level")+" · position "+position(groups,g),
    g.repeatable ? "Repeats · "+(g.repeat ?? "reserved") : "Single record",
    condition(g), g.fields.join(" → ") || "No elements"].join("\n");
}

export function Review({library, model}:{library:FieldLibrary; model:Model}) {
  const before=library.published;
  return <div className="question-review">
    <h3>Review library changes</h3>
    <p className="scope-note">Approval creates a new lease layout. Existing layouts and approved clauses keep their element revisions.
      New element revisions inherit the published question and guidance. Private question drafts stay with the original revision.</p>
    {model.fields.map(f=>{
      const prev=before.fields.find(v=>v.id===f.id);
      const version=library.versions.find(v=>v.id===f.id);
      const sameDefinition=prev && prev.type===f.type && JSON.stringify(prev.options)===JSON.stringify(f.options);
      if (sameDefinition && prev.elementKind===f.elementKind && prev.inclusion===f.inclusion && prev.answerSource===f.answerSource) return null;
      const show=(v:typeof f)=>[v.elementKind?elementKinds[v.elementKind]:"Unclassified",types[v.type], ...v.options, "Interview inclusion / "+
        (v.inclusion==="always"?"Always":v.inclusion==="never"?"Never":"Automatic"), "Answer source / "+answerSources[v.answerSource ?? "manual"]].join(" · ");
      return <section key={f.id}><h3>{sameDefinition?"Change element settings":prev?"Revise element":"New element"} · {f.id}</h3>
        <div>{prev && <del>{show(prev)}</del>}<ins>{show(f)}</ins></div>
        {sameDefinition && <p>Only the interview layout changes. The element revision stays the same.</p>}
        {f.inclusion==="never"&&<p>Check dependent questions and supply any required value separately.</p>}
        {version && <p>Question · {version.label} {version.help}</p>}
        {!!version?.uses.length && <p>Clause versions staying on v{version.revision} · {version.uses.join(", ")}</p>}
      </section>;
    })}
    {[...new Set([...model.groups,...before.groups].map(g=>g.id))].map(id=>{
      const prev=before.groups.find(g=>g.id===id), next=model.groups.find(g=>g.id===id);
      const a=prev && summary(before.groups,prev), b=next && summary(model.groups,next);
      return a===b ? null : <section key={id}>
        <h3>{!prev?"Add group":!next?"Remove from layout":"Change group"} · {id}</h3>
        <div>{a && <del>{a}</del>}{b && <ins>{b}</ins>}</div>
      </section>;
    })}
  </div>;
}
