import test from "node:test";
import assert from "node:assert/strict";
import { interviewView } from "../standard/interview.mjs";

const field = (id, inclusion, type = "text") => ({ id, inclusion, type, options: [] });
const group = (id, fields, extra = {}) => ({ id, fields, parent:null, ...extra });

test("unlinked fields, repeat records and group conditions respect inclusion", () => {
  const spec = { clauses:[], groups:[
    group("main",[field("Enabled","always","trueFalse"),field("Default"),field("Skip","never")]),
    group("parties",[field("People","always","dialog"),field("Reference","always"),field("Internal","never")],
      {parent:"main",condition:"Enabled",expected:true,repeat:"People"}),
  ] };
  const People = [{_recordId:"1",Reference:"First",Internal:"private"},{_recordId:"2",Reference:"Second"}];
  const input = {Enabled:true, Default:"unused",Skip:"secret",People};
  const view = interviewView(spec,input);
  const parties = view.sections[0].instances[0].subgroups[0];
  assert.deepEqual(parties.instances.map(i=>i.questions.map(q=>q.id)),[["Reference"],["Reference"]]);
  assert.deepEqual(view.answers,{Enabled:true,People:[{_recordId:"1",Reference:"First"},People[1]]});
  assert.deepEqual(interviewView(spec,{...input,Enabled:false}).answers,{Enabled:false});
  spec.groups[1].fields[0].inclusion="never";
  assert.deepEqual(interviewView(spec,input).answers,{Enabled:true});
  assert.deepEqual(interviewView(spec,input,{evidenced:true}).answers.People,People);
  spec.groups[0].fields[0].inclusion="never";
  assert.deepEqual(interviewView(spec,input),{sections:[],answers:{}});
});

test("Always honors explicit visibility, Never can use an evidenced external input",()=>{
  const spec = {groups:[group("main",[field("Switch","never","trueFalse"),field("Detail","always")])],
    clauses:[{id:"example",title:"Example",fields:{Switch:{},Detail:{}},
      prompts:{Switch:{label:"Switch"},Detail:{label:"Specific detail",help:"Explain"}},
      rules:{version:1,elections:["Switch"],when:{Switch:[{}],Detail:[{Switch:true}]}}}]};
  const raw = {Switch:true, Detail:"Yes"};
  assert.deepEqual(interviewView(spec,raw).answers,{});
  const verified=interviewView(spec,raw,{evidenced:true});
  assert.deepEqual(verified.answers,raw);
  assert.deepEqual(verified.sections[0].instances[0].questions.map(q=>q.label),["Specific detail"]);
  assert.deepEqual(interviewView(spec,{...raw,Switch:false},{evidenced:true}).answers,{Switch:false});
});
