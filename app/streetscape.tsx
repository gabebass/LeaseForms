// An original two-point streetscape, drawn from reusable architectural details.
const series=(n:number)=>Array.from({length:n},(_,i)=>i);

function Elevation({bays,shade=false,floors=2}:{bays:number;shade?:boolean;floors?:number}){
  const w=bays*48,h=120+floors*69;
  return <g transform={"translate(0 "+(-h)+")"} stroke="#214f47" strokeWidth="1" fill="#fbf8ed">
    <rect width={w} height={h} fill={shade?"#c4d4c8":"#f5efdb"}/>
    <rect width={w} height={h} fill={shade?"url(#shadow)":"url(#stone)"}/>
    {series(bays).map(i=><g key={i} transform={"translate("+48*i+" 0)"}>
      <path d={"M1 15h4v"+(h-16)+"H0z"} fill="#e2e4d1"/>
      <rect x="9" y="16" width="33" height="9" fill="url(#shadow)"/>
      {series(floors).map(j=><g key={j} transform={"translate(10 "+(33+j*69)+")"}>
        <path d="M0 49V13Q0 -2 14 -2T28 13V49Z" fill="#f2edda"/>
        <path d="M3 48V14Q3 2 14 2T25 14V48Z" fill="#50746a"/>
        <path d="M5 46V14Q5 5 15 5V46Z" fill="#c7d7ca" stroke="none"/>
        <path d="M3 15H25M3 29H25M14 3V48M5 9L14 15L23 9" fill="none" strokeWidth="1.6"/>
        <path d="M0 14H28M10 -3H18L17 4H11Z"/>
        <path d="M-3 48H31V52H-3Z M0 53H28L24 56H3Z" />
        <path d="M8 18L5 22M12 19L6 26M21 31L16 37" stroke="#fffdfa" strokeWidth="1.2"/>
      </g>)}
      <g transform={"translate(0 "+(h-85)+")"}>
        <rect x="5" y="4" width="41" height="78" fill="#214f47"/>
        <rect x="8" y="9" width="35" height="63" fill="#9bb7aa"/>
        <path d="M9 72V39L25 22V72M25 72V50L43 31V72" fill="#52796d" stroke="none"/>
        <path d="M11 58L22 45M11 63L22 50M29 44L39 33" fill="none" stroke="#f6f2de"/>
        <path d="M25 16V73M6 30H44" strokeWidth="3"/>
        <path d="M2 7H48L43 22H-3Z" fill="#e9ba7f"/>
        {series(5).map(k=><path key={k} d={"M"+(3+k*9)+" 7h4l-5 15h-4z"} fill="#fff9e9" stroke="none"/>)}
        <path d="M-3 22H43V26H-3Z" fill="#2c574b"/>
        <path d="M-1 74H5V85H-1ZM-1 0H5V6H-1Z"/>
      </g>
    </g>)}
    {[-3,3,10,h-96,h-89,h-3].map((y,i)=><g key={i}>
      <rect x="-2" y={y} width={w+4} height={i===0?6:3} fill={i%2?"#77988a":"#fcf7e6"}/>
      <path d={"M0 "+(y+4)+"h"+w} strokeWidth=".65"/>
    </g>)}
  </g>;
}

function Tree({x,y,scale=1}:{x:number;y:number;scale?:number}){
  return <g transform={"translate("+x+" "+y+") scale("+scale+")"} stroke="#305a4b" strokeWidth="1.2">
    <ellipse rx="34" ry="4" fill="url(#shadow)" stroke="none"/>
    {series(17).map(i=><circle key={i} cx={Math.sin(i*2.4)*Math.sqrt(i)*8} cy={-81+Math.cos(i*2.4)*Math.sqrt(i)*10} r={15+i%6} fill={i%3?"#b6c8a4":"#87a681"}/>)}
    <path d="M-2 0L0 -74L3 0ZM0 -34L-26 -74M1 -50L26 -88M-8 -48L-9 -82M3 -55L6 -102" fill="#335849"/>
    {series(170).map(i=><path key={i} d={"M"+(Math.sin(i*2.4)*Math.sqrt(i)*3)+" "+(-81+Math.cos(i*2.4)*Math.sqrt(i)*3.55)+"l-3 4"} strokeWidth=".8"/>)}
  </g>;
}

export default function Streetscape(){
  return <svg className="lf-scene" viewBox="0 0 670 455" fill="none" aria-hidden="true">
    <defs>
      <pattern id="shadow" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4L4 0" stroke="#245147" strokeWidth=".75"/></pattern>
      <pattern id="stone" width="22" height="12" patternUnits="userSpaceOnUse"><path d="M0 0H22M3 0V6H22M14 6V12" stroke="#ada787" strokeWidth=".5"/></pattern>
      <pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".65" fill="#78998b"/></pattern>
    </defs>
    <circle cx="368" cy="222" r="196" fill="#e4ece0"/>
    <circle cx="501" cy="117" r="72" fill="#eec186"/>
    <path fill="url(#dots)" opacity=".6" d="M49 81H602V378H49Z"/>
    <g stroke="#779c8d" opacity=".65" strokeWidth=".8">
      {series(8).map(i=><path key={i} d={"M"+(68+i*70)+" 47v355M40 "+(87+i*42)+"h583"} strokeDasharray="2 6"/>)}
      <path d="M52 334l359 94M19 355l320 84M278 447l378-121M341 24V443M108 74L607 203M98 166L507 6M51 189L495 34M158 58l460 146"/>
      <path d="M82 169V351M75 169H89M75 351H89M587 155V362M580 155H594M580 362H594"/>
      <path d="M93 121q8 -5 19 -2q12 -22 36 -8q16 -3 22 10zM505 170q8 -9 23 -7q19 -24 42 -5q19 -2 23 12z" fill="#faf9f3"/>
    </g>
    <g stroke="#214f47" strokeWidth="1.6"><path d="M213 51q9 0 14 6q2 -7 13 -11M245 32q6 0 9 5q4 -6 10 -7M171 79q7 -2 11 4q4 -6 10 -7"/></g>
    <path d="M53 339L325 267L623 337L339 429Z" fill="#e6e8d9" stroke="#557564"/>
    <path d="M55 344L339 434L622 342M71 334L339 415L607 333M45 356L240 418M427 417L636 349" stroke="#426c60"/>
    <g transform="matrix(-1 -.30 0 1 149 345)"><Elevation bays={1} floors={1} shade/></g>
    <g transform="matrix(1 -.33 0 1 484 358)"><Elevation bays={2} floors={1}/></g>
    <path d="M149 88L341 24L533 83L341 146Z" fill="#d6dfcc" stroke="#225448"/>
    <path d="M161 88L341 30L521 83L341 141Z" fill="url(#shadow)" stroke="#225448"/>
    <g stroke="#215348" strokeLinejoin="round" fill="#eae8d3">
      <path d="M250 76v-23l45 14v23zM295 90V67l37-13v23z" />
      <path d="M250 53l37-12 45 13-37 13z" fill="#faf7e9"/>
      <path d="M255 60l35 11v12l-35-11z" fill="#52766c"/>
      <path d="M359 104V87l33 10v17Z M392 114V97l37-12v17Z M359 87l37-12 33 10-37 12Z"/>
      <ellipse cx="394" cy="86" rx="17" ry="5" fill="url(#shadow)"/>
      <path d="M396 56v-16l10 3v16zM406 59V43l10-3v16ZM396 40l10-3 10 3-10 3z"/>
    </g>
    <g transform="matrix(-1 -.30 0 1 341 404)"><Elevation bays={4} floors={2} shade/></g>
    <g transform="matrix(1 -.33 0 1 341 404)"><Elevation bays={4} floors={2}/></g>
    <Tree x={105} y={347} scale={.78}/><Tree x={569} y={349} scale={.86}/>
    <Tree x={211} y={383} scale={.95}/>
    <g transform="translate(458 380)" stroke="#183f37" fill="#23493e">
      <path d="M-5 0H5L3 -21H1V-98H-1V-21H-3Z"/><path d="M-4 -97H4L8 -115H-8Z" fill="#fff9db" strokeWidth="2"/>
      <path d="M-10 -115L0 -123L10 -115Z"/><path d="M0 -124V-130M0 -114V-97"/>
    </g>
  </svg>;
}
