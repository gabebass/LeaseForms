import {elementKinds,type Field} from "@/cloud/feedback/library-model.mjs";
import { useEffect, useRef, useState } from "react";
import { questionNavigation, type Branch, type QuestionGroup } from "./navigation.mjs";
import type { SharedQuestion } from "../actions";

export default function QuestionBrowser({ elements, rows, groups, selected, choose, busy, edited, openGroup }: {
  elements:Field[]; edited:string[]; openGroup:(id:string)=>void;
  rows: SharedQuestion[]; groups: QuestionGroup[]; selected: SharedQuestion;
  choose: (question: SharedQuestion) => void; busy: boolean;
}) {
  const [grouped, setGrouped] = useState(groups.length > 0);
  const [query, search] = useState("");
  const [drafts, filter] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const nav = useRef<HTMLElement>(null);
  const [kind,setKind]=useState("");
  const kinds=new Map(elements.map(f=>[f.id,f.elementKind]));
  const visible=kind?rows.filter(q=>kinds.get(q.id)===kind):rows;
  const { roots, matches, alphabetical } = questionNavigation(visible, groups, query, drafts);
  const active = matches.find(m => m.question === selected);
  const filtering = !!query.trim() || drafts || !!kind;

  useEffect(() => {
    const container = nav.current;
    const button = container?.querySelector<HTMLElement>("[aria-current]");
    if (container && button && !filtering) {
      const delta = button.getBoundingClientRect().top - container.getBoundingClientRect().top;
      if (delta < 0 || delta + button.offsetHeight > container.clientHeight)
        container.scrollTop += delta - container.clientHeight / 3;
    }
  }, [selected, grouped, filtering]);

  function question(q: SharedQuestion) {
    const category=kinds.get(q.id);
    return <button key={q.id + "@" + q.fieldRevision} disabled={busy} className="question-item"
      aria-current={q === selected ? "page" : undefined} onClick={() => {
        choose(q);
        if (!grouped) setExpanded({});
      }}>
      {q.id}{q.draft && <em>Draft</em>}{edited.includes(q.id)&&<em>{q.fieldRevision?"Edited":"New"}</em>}
      <small>{category?elementKinds[category]:"Unclassified"} / {q.fieldRevision?"Element v"+q.fieldRevision:"Unpublished"} · {q.uses.length} {q.uses.length === 1 ? "use" : "uses"}</small>
    </button>;
  }

  function branch(node: Branch) {
    const current = active?.path.some(g => g.id === node.id);
    const open = Object.hasOwn(expanded, node.id) ? expanded[node.id] : filtering || !!current;
    return <div key={node.id}>
      <div className="branch-row">
      <button className="group-heading" aria-expanded={open} data-active={current}
        onClick={() => setExpanded({...expanded, [node.id]: !open})}>
        <span>{node.label}</span>
        {node.drafts > 0 && <em>{node.drafts} draft{node.drafts === 1 ? "" : "s"}</em>}
        <small>{node.count}</small>
      </button>
      {node.id!=="_other"&&<button className="group-edit" aria-label={"Edit group "+node.label}
        disabled={busy} onClick={()=>openGroup(node.id)}>Edit</button>}</div>
      {open && <div className="group-children">{node.questions.map(question)}{node.nested.map(branch)}</div>}
    </div>;
  }

  return <div className="question-browser">
    {groups.length ? <div className="browse-mode" role="group" aria-label="Element order">
      <button aria-pressed={grouped} onClick={() => setGrouped(true)}>Grouped</button>
      <button aria-pressed={!grouped} onClick={() => setGrouped(false)}>Alphabetical</button>
    </div> : <p className="muted">Layout unavailable. Showing questions alphabetically.</p>}
    <select aria-label="Filter by classification" value={kind} onChange={e=>{setKind(e.target.value);setExpanded({});}}>
      <option value="">All classifications ({elements.length})</option>
      {Object.entries(elementKinds).map(([key,label])=><option key={key} value={key}>{label} ({elements.filter(f=>f.elementKind===key).length})</option>)}
    </select>
    <input type="search" aria-label="Find an element or question" placeholder="Search elements, groups or questions"
      value={query} onChange={e => { search(e.target.value); setExpanded({}); }} />
    <div className="editor-filters">
      <button aria-pressed={!drafts} onClick={() => { filter(false); setExpanded({}); }}>All {visible.length}</button>
      <button aria-pressed={drafts} onClick={() => { filter(true); setExpanded({}); }}>Question drafts {visible.filter(q=>q.draft).length}</button>
    </div>
    <nav ref={nav} aria-label="Transaction Element Library">
      {grouped ? roots.map(branch) : alphabetical.map(question)}
      {!matches.length && <p className="muted">No matching questions.</p>}
    </nav>
  </div>;
}
