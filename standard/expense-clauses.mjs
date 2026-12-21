const labels={cam:"Common Area Maintenance",tax:"Real Estate Taxes",insurance:"Property Insurance"};
const roots={cam:"common-areas",tax:"real-estate-taxes",insurance:"property-insurance"};
export const covered=(p,k)=>p?.[k]==="stop"||k==="cam"&&p?.cam==="base";
export const stopped=p=>Object.keys(labels).filter(k=>p[k]==="stop");
export const positive=s=>typeof s==="string"&&/^\d{1,10}(\.\d{1,4})?$/.test(s)&&Number(s)>0;
const format=n=>Number(n).toLocaleString("en-US",{maximumFractionDigits:4});
export function additions(records,p){
  const keys=stopped(p), list=keys.map(k=>labels[k]);
  const perFoot=p.unit==="USD / sq ft / year";
  if(keys.length&&(!positive(p.amount)||!perFoot&&p.unit!=="USD / year"))throw Error("Confirm the annual stop and units.");
  if(keys.length&&perFoot&&!positive(p.area))throw Error("Confirm the rentable square footage of the leased premises.");
  if(p.cam==="base"&&!/^[12]\d{3}$/.test(p.camYear))throw Error("Confirm a four-digit CAM base year.");
  const values={
    coveredExpenses:list.length===3?list[0]+", "+list[1]+" and "+list[2]:list.join(" and "),
    expenseStop:"$"+format(p.amount)+(perFoot?" per rentable square foot of the Leased Premises multiplied by "+format(p.area)+" rentable square feet":" for the Leased Premises"),
    camBaseYear:p.camYear
  };
  const names=[];
  if(keys.length)names.push("fixed-stop");
  if(p.cam==="base")names.push("cam-base-year");
  if(names.length)names.push("administration");
  return names.map(name=>{
    const c=records.find(r=>r.id.split("@")[0]==="leaseforms.expenses."+name);
    if(!c)throw Error("Missing approved expense clause. Check the lease versions.");
    const text=c.text.replace(/\{(\w+)\}/g,(_,key)=>{
      if(!Object.hasOwn(values,key))throw Error("Review changed expense wording.");
      return values[key];
    });
    return {...c,text};
  });
}

// Strip the superseded branches before compiling so estimates cannot create missing answers.
export function recoverySource(id,text,p){
  for(const [k,root] of Object.entries(roots)){
    if(!covered(p,k))continue;
    if(id.startsWith("leaseforms.rent.additional-"+(k==="cam"?"common-area-maintenance":root)+"@"))return "";
    if(!id.startsWith("leaseforms."+root+"@"))continue;
    const cut=(marker,start=0)=>{
      const i=text.indexOf(marker,start);
      if(i<0)throw Error("Review expense integration for "+id);
      return i;
    };
    if(k==="cam"){
      const start=text.lastIndexOf("«IF Party Responsible",cut("Tenant’s Share of Common Area Maintenance."));
      if(start<0||!text.slice(0,start).includes("Use of Common Area."))throw Error("Review CAM exclusions.");
      return text.slice(0,start).trimEnd()+"«END IF»";
    }
    const before=text.slice(0,cut("«IF Responsibility for "+labels[k]+" !=")).trimEnd();
    if(k==="insurance")return before;
    const start=cut("If any special assessment");
    return before+" "+text.slice(start,cut("«IF Responsibility",start))+".";
  }
  return text;
}

export function annualCharges({allocated=[],stop=0,services=[],days,yearDays}){
  const prorate=n=>Math.round(Math.max(0,n)*days*100/yearDays)/100;
  return {fixed:prorate(allocated.reduce((sum,n)=>sum+n,0)-stop),
    cam:prorate(services.reduce((sum,{current,base,share})=>sum+(current-base)*share,0))};
}
