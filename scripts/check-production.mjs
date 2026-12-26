// Vercel builds in parallel with CI. Refuse production promotion until the
// authenticated default Cloud Run route verifies SQL for this exact Git SHA.
if (process.env.VERCEL_ENV === "production") {
  const sha=process.env.VERCEL_GIT_COMMIT_SHA;
  if (!/^[0-9a-f]{40}$/.test(sha||"")) throw Error("Production requires a Git deployment");
  const {backend,backendReady}=await import("../standard/backend.ts");
  if(!backendReady())throw Error("Missing production backend configuration");
  const deadline=Date.now()+15*60*1000;
  let ready=false;
  while(Date.now()<deadline){
    try{
      const state=await backend("/deployment","GET");
      if(state.commit===sha&&state.verified){ ready=true; break; }
    }catch(error){
      console.warn("Backend verification pending",error.status||error.name);
    }
    await new Promise(resolve=>setTimeout(resolve,15000));
  }
  if(!ready)throw Error("Backend and SQL were not verified for this commit");
  console.log("Verified production backend and SQL for",sha);
}
