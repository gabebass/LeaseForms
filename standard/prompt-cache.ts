// Explicit writes are supported starting with GPT-5.6. Unknown models keep their native defaults.
export function explicitCache(model:string){
  const version=/^gpt-(\d+)(?:\.(\d+))?(?:-|$)/.exec(model);
  return !!version&&(Number(version[1])>=6||Number(version[1])===5&&Number(version[2])>=6);
}

// Only the pinned reference crosses the breakpoint. All lease evidence stays in user messages.
export function intakePrompt(model:string,instructions:string,reference:string,turn:string){
  const explicit=explicitCache(model);
  return {
    ...(explicit?{prompt_cache_options:{mode:"explicit"}}:{}),
    input:[
      {role:"developer",content:[{type:"input_text",text:instructions}]},
      {role:"user",content:[{type:"input_text",text:reference,...(explicit?{prompt_cache_breakpoint:{mode:"explicit"}}:{})}]},
      {role:"user",content:[{type:"input_text",text:turn}]}
    ]
  };
}
