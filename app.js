"use strict";
/* ---------- catalogs: structural drawing types & unit-level housing trades ---------- */
const TYPES={
  footing:{name:"Footings",one:"Footing",short:"Footing",prefix:"F",shape:"box",acts:["Excavation","Formwork","Rebar","Concrete","Backfill"],wts:[15,15,25,35,10],w:.08,h:.08},
  column:{name:"Columns",one:"Column",short:"Column",prefix:"C",shape:"box",acts:["Rebar","Formwork","Concrete"],wts:[35,25,40],w:.03,h:.03},
  tiebeam:{name:"Tie beams",one:"Tie beam",short:"T-beam",prefix:"TB",shape:"line",acts:["Formwork","Rebar","Concrete"],wts:[25,35,40]},
  beam:{name:"Beams",one:"Beam",short:"Beam",prefix:"B",shape:"line",acts:["Formwork","Rebar","Concrete"],wts:[25,35,40]},
  slab:{name:"Slabs",one:"Slab",short:"Slab",prefix:"S",shape:"box",acts:["Formwork","Rebar","Concrete"],wts:[25,30,45],w:.25,h:.2},
  wall:{name:"Walls / Firewall",one:"Wall",short:"Wall",prefix:"W",shape:"line",acts:["CHB laying","Plastering"],wts:[60,40]},
};
const ORDER=["footing","column","tiebeam","beam","slab","wall"];
const DRAW_ORDER=["slab","wall","tiebeam","beam","footing","column"];

const TRADES={
  roofing:{name:"Roofing & Trusses",one:"Roofing",acts:["Truss & purlins","Roof sheets & flashing","Gutter & downspout"],wts:[40,40,20]},
  doors_windows:{name:"Doors & Windows",one:"Doors & Windows",acts:["Door frames & jambs","Windows & glass","Doors & locksets"],wts:[30,40,30]},
  plumbing:{name:"Plumbing & Sanitary",one:"Plumbing",acts:["Water & drain rough-in","Septic / catch basin","Fixtures & testing"],wts:[45,25,30]},
  electrical:{name:"Electrical",one:"Electrical",acts:["Conduits & boxes","Wiring & panel board","Switches, outlets & lights"],wts:[35,35,30]},
  ceiling:{name:"Ceiling & Partitions",one:"Ceiling",acts:["Metal framing","Gypsum / ficem board","Putty & sanding"],wts:[35,45,20]},
  tiling:{name:"Floor & T&B Tiling",one:"Tiling",acts:["T&B waterproofing","Floor & wall tiles","Grouting & trim"],wts:[25,55,20]},
  painting:{name:"Painting",one:"Painting",acts:["Skimcoat & primer","Interior coats","Exterior coats"],wts:[30,35,35]},
  facade:{name:"Facade & Louvers",one:"Facade",acts:["Sun-baffle louvers","Canopy & moldings"],wts:[65,35]},
  carport:{name:"Carport & Siteworks",one:"Carport",acts:["Carport slab & pavers","Drainage & grading"],wts:[65,35]},
};
const TRADE_ORDER=Object.keys(TRADES);
const STAGES=["Not started","Foundation","Structure","Masonry","Roofing","MEP","Finishes","Complete"];
const MILESTONES=[
  {key:"Foundation",label:"Foundation",cats:["footing","tiebeam"]},
  {key:"Structure",label:"Structure",cats:["column","beam","slab"]},
  {key:"Masonry",label:"Masonry",cats:["wall"]},
  {key:"Roofing",label:"Roofing",cats:["roofing"]},
  {key:"MEP",label:"MEP",cats:["plumbing","electrical"]},
  {key:"Finishes",label:"Finishes",cats:["doors_windows","ceiling","tiling","painting","facade","carport"]},
];

/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
const sum=a=>a.reduce((s,v)=>s+(+v||0),0);
const avg=a=>a.length?sum(a)/a.length:0;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const cleanId=(v,pfx="id")=>typeof v==="string"&&/^[a-zA-Z0-9_-]{1,32}$/.test(v)?v:pfx+Math.random().toString(36).slice(2,9);
const uid=(pfx="e")=>pfx+Math.random().toString(36).slice(2,9);
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const validDate=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)?s:today();
const pctTxt=(p,d=1)=>(p*100).toFixed(d).replace(/\.0$/,"")+"%";
const st=p=>p>=.9995?"done":p>0?"prog":"none";
const ST_LABEL={done:"Complete",prog:"In progress",none:"Not started"};
const fmtDate=s=>{if(!s)return"";const d=new Date(s+"T00:00:00");return isNaN(d)?s:d.toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})};
const money=v=>{const c=(S.project&&S.project.currency)||"";return(c?c+" ":"")+(+v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})};
function num(v){
  if(typeof v==="number")return Number.isFinite(v)?v:0;
  let s=String(v??"").replace(/[^0-9.,\-]/g,"").trim();
  if(!s)return 0;
  if(/^\-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,"").replace(",",".");
  else if(/^\-?\d+,\d{1,2}$/.test(s))s=s.replace(",",".");
  else s=s.replace(/,/g,"");
  const n=parseFloat(s);
  return Number.isFinite(n)?n:0;
}
const ICON={
  edit:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/></svg>',
  copy:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/></svg>',
  up:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20V9M7 14l5-5 5 5M4 4h16"/></svg>',
  down:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4v11M7 10l5 5 5-5M4 20h16"/></svg>',
  chev:'<svg class="icon chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
  prev:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg>',
  next:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
  plus:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  cam:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  print:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
};

/* ---------- state ---------- */
const S={pid:null,project:null,sheetImages:{},progressByUnit:{},mode:"loading",ready:false};
const UI={
  view:"units",unitId:null,sheetId:null,zoom:1,layers:new Set(ORDER),edit:false,addType:null,pending:null,sel:null,sheet:null,
  drawStatus:null,boqStatus:null,boqFound:null,confirm:null,drag:null,labels:0,more:false,lastSize:{},labelUndo:false,
  reportScope:"all",blockFilter:"all",stageFilter:"all",lotModal:null,dateModal:null,photoModal:null,photoView:null,pdfPending:null,
  lastTickUndo:null,lastBoqUndo:null,lastLotUndo:null,lastPhotoUndo:null,dateMemory:{},openCat:null,printMode:false,
  tipSeen:(()=>{try{return localStorage.getItem("st:tip-edit")==="1"}catch(e){return false}})()
};

/* ---------- sample 57 sqm 2-storey townhouse project ---------- */
function svgSampleFoundation(){
  const W=800,H=1000,X=[200,600],Y=[200,500,800];
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>`;
  s+=`<g stroke="#9aa5ae" stroke-width="1" stroke-dasharray="14 5 3 5">`;
  X.forEach(x=>s+=`<line x1="${x}" y1="70" x2="${x}" y2="900"/>`);
  Y.forEach(y=>s+=`<line x1="70" y1="${y}" x2="730" y2="${y}"/>`);
  s+=`</g><g font-family="Arial" font-size="20" text-anchor="middle" fill="#222">`;
  ["A","B"].forEach((l,i)=>s+=`<circle cx="${X[i]}" cy="50" r="18" fill="#fff" stroke="#222"/><text x="${X[i]}" y="57">${l}</text>`);
  ["1","2","3"].forEach((l,i)=>s+=`<circle cx="50" cy="${Y[i]}" r="18" fill="#fff" stroke="#222"/><text x="50" y="${Y[i]+7}">${l}</text>`);
  s+=`</g><g stroke="#222" stroke-width="2" fill="none">`;
  const beams=[[0,0,1,0],[0,1,1,1],[0,2,1,2],[0,0,0,1],[0,1,0,2],[1,0,1,1],[1,1,1,2]];
  beams.forEach(([a,b,c,d])=>{
    if(b===d){s+=`<line x1="${X[a]}" y1="${Y[b]-12}" x2="${X[c]}" y2="${Y[d]-12}"/><line x1="${X[a]}" y1="${Y[b]+12}" x2="${X[c]}" y2="${Y[d]+12}"/>`}
    else{s+=`<line x1="${X[a]-12}" y1="${Y[b]}" x2="${X[c]-12}" y2="${Y[d]}"/><line x1="${X[a]+12}" y1="${Y[b]}" x2="${X[c]+12}" y2="${Y[d]}"/>`}
  });
  s+=`<rect x="200" y="800" width="400" height="100" stroke-dasharray="5 4" fill="#f7f9fa"/>`;
  X.forEach(x=>Y.forEach(y=>s+=`<rect x="${x-68}" y="${y-68}" width="136" height="136" stroke-dasharray="8 4" fill="#fff"/><rect x="${x-20}" y="${y-20}" width="40" height="40" fill="#cfd5da"/><line x1="${x-20}" y1="${y-20}" x2="${x+20}" y2="${y+20}"/><line x1="${x+20}" y1="${y-20}" x2="${x-20}" y2="${y+20}"/>`));
  s+=`</g><g font-family="Arial" font-size="16" fill="#222">`;
  const lab={F5:[0,0],F6:[1,0],F3:[0,1],F4:[1,1],F1:[0,2],F2:[1,2]};
  Object.entries(lab).forEach(([k,[i,j]])=>s+=`<text x="${X[i]+74}" y="${Y[j]+86}">${k}</text>`);
  s+=`<text x="400" y="860" text-anchor="middle" fill="#555">CARPORT SLAB</text>`;
  s+=`<text x="400" y="955" font-size="22" font-weight="bold" text-anchor="middle">FOUNDATION PLAN · 57 SQM TOWNHOUSE</text></g></svg>`;
  return {src:"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s),w:W,h:H,name:"Foundation Plan"};
}
function svgSampleSecondFloor(){
  const W=800,H=1000,X=[200,600],Y=[200,500,800];
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>`;
  s+=`<g stroke="#9aa5ae" stroke-width="1" stroke-dasharray="14 5 3 5">`;
  X.forEach(x=>s+=`<line x1="${x}" y1="70" x2="${x}" y2="900"/>`);
  Y.forEach(y=>s+=`<line x1="70" y1="${y}" x2="730" y2="${y}"/>`);
  s+=`</g><g font-family="Arial" font-size="20" text-anchor="middle" fill="#222">`;
  ["A","B"].forEach((l,i)=>s+=`<circle cx="${X[i]}" cy="50" r="18" fill="#fff" stroke="#222"/><text x="${X[i]}" y="57">${l}</text>`);
  ["1","2","3"].forEach((l,i)=>s+=`<circle cx="50" cy="${Y[i]}" r="18" fill="#fff" stroke="#222"/><text x="50" y="${Y[i]+7}">${l}</text>`);
  s+=`</g><g stroke="#222" stroke-width="2" fill="none">`;
  s+=`<rect x="200" y="200" width="400" height="300" fill="#f5f8fb"/><rect x="200" y="500" width="400" height="300" fill="#f5f8fb"/>`;
  s+=`<line x1="190" y1="200" x2="190" y2="800" stroke-width="6" stroke="#555"/><line x1="610" y1="200" x2="610" y2="800" stroke-width="6" stroke="#555"/>`;
  const beams=[[0,0,1,0],[0,1,1,1],[0,2,1,2],[0,0,0,1],[0,1,0,2],[1,0,1,1],[1,1,1,2]];
  beams.forEach(([a,b,c,d])=>{
    if(b===d){s+=`<line x1="${X[a]}" y1="${Y[b]-10}" x2="${X[c]}" y2="${Y[d]-10}"/><line x1="${X[a]}" y1="${Y[b]+10}" x2="${X[c]}" y2="${Y[d]+10}"/>`}
    else{s+=`<line x1="${X[a]-10}" y1="${Y[b]}" x2="${X[c]-10}" y2="${Y[d]}"/><line x1="${X[a]+10}" y1="${Y[b]}" x2="${X[c]+10}" y2="${Y[d]}"/>`}
  });
  X.forEach(x=>Y.forEach(y=>s+=`<rect x="${x-18}" y="${y-18}" width="36" height="36" fill="#cfd5da"/>`));
  s+=`</g><g font-family="Arial" font-size="16" fill="#222" text-anchor="middle">`;
  s+=`<text x="400" y="355">2F SLAB (REAR / BEDROOMS)</text><text x="400" y="655">2F SLAB (FRONT / BALCONY)</text>`;
  s+=`<text x="400" y="955" font-size="22" font-weight="bold">2F FRAMING &amp; FIREWALL · 57 SQM TOWNHOUSE</text></g></svg>`;
  return {src:"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s),w:W,h:H,name:"2F Framing & Slab"};
}
function sampleData(){
  const W=800,H=1000,X=[200,600],Y=[200,500,800];
  const pos={1:[0,2],2:[1,2],3:[0,1],4:[1,1],5:[0,0],6:[1,0]};
  const sh1="sh_fdn",sh2="sh_2f";
  const els=[];
  for(let n=1;n<=6;n++){const[i,j]=pos[n];els.push({id:"f"+n,sheetId:sh1,type:"footing",label:"F"+n,x:X[i]/W,y:Y[j]/H,w:136/W,h:136/H})}
  for(let n=1;n<=6;n++){const[i,j]=pos[n];els.push({id:"c"+n,sheetId:sh1,type:"column",label:"C"+n,x:X[i]/W,y:Y[j]/H,w:40/W,h:40/H})}
  const tb=[[0,2,1,2],[0,1,1,1],[0,0,1,0],[0,0,0,1],[0,1,0,2],[1,0,1,1],[1,1,1,2]];
  tb.forEach(([a,b,c,d],k)=>els.push({id:"tb"+(k+1),sheetId:sh1,type:"tiebeam",label:"TB"+(k+1),x:X[a]/W,y:Y[b]/H,x2:X[c]/W,y2:Y[d]/H}));
  els.push({id:"s1",sheetId:sh1,type:"slab",label:"S1",x:400/W,y:850/H,w:400/W,h:100/H});

  for(let n=1;n<=6;n++){const[i,j]=pos[n];els.push({id:"c2_"+n,sheetId:sh2,type:"column",label:"C"+(n+6),x:X[i]/W,y:Y[j]/H,w:36/W,h:36/H})}
  tb.forEach(([a,b,c,d],k)=>els.push({id:"b"+(k+1),sheetId:sh2,type:"beam",label:"B"+(k+1),x:X[a]/W,y:Y[b]/H,x2:X[c]/W,y2:Y[d]/H}));
  els.push({id:"s2",sheetId:sh2,type:"slab",label:"S2",x:400/W,y:350/H,w:400/W,h:300/H});
  els.push({id:"s3",sheetId:sh2,type:"slab",label:"S3",x:400/W,y:650/H,w:400/W,h:300/H});
  els.push({id:"w1",sheetId:sh2,type:"wall",label:"W1",x:190/W,y:200/H,x2:190/W,y2:800/H});
  els.push({id:"w2",sheetId:sh2,type:"wall",label:"W2",x:610/W,y:200/H,x2:610/W,y2:800/H});

  const L=(no,desc,unit,qty,rate,cat,act,pct)=>({id:"b"+no,no:String(no),desc,unit,qty,rate,amount:Math.round(qty*rate*100)/100,cat,act:act||"",pct:pct||0});
  const boq=[
    L(1,"Layout, staking & mobilization","lot",1,25000,"other","",100),
    L(2,"Footing excavation","cu.m",24,480,"footing","Excavation"),
    L(3,"Footing formwork","sq.m",12,620,"footing","Formwork"),
    L(4,"Footing rebar, 12mm Gr.40","kg",380,75,"footing","Rebar"),
    L(5,"Footing concrete, 3000 psi","cu.m",4.2,7600,"footing","Concrete"),
    L(6,"Backfill & compaction","cu.m",18,360,"footing","Backfill"),
    L(7,"Column rebar, 16mm Gr.40","kg",640,75,"column","Rebar"),
    L(8,"Column formwork","sq.m",42,620,"column","Formwork"),
    L(9,"Column concrete, 3000 psi","cu.m",3.4,7800,"column","Concrete"),
    L(10,"Tie beam formwork","sq.m",22,620,"tiebeam","Formwork"),
    L(11,"Tie beam rebar","kg",310,75,"tiebeam","Rebar"),
    L(12,"Tie beam concrete","cu.m",2.5,7800,"tiebeam","Concrete"),
    L(13,"2F beam formwork","sq.m",26,650,"beam","Formwork"),
    L(14,"2F beam rebar","kg",420,75,"beam","Rebar"),
    L(15,"2F beam concrete","cu.m",3.1,7800,"beam","Concrete"),
    L(16,"Slab formwork & shoring","sq.m",42,680,"slab","Formwork"),
    L(17,"Slab rebar, 10mm","kg",480,75,"slab","Rebar"),
    L(18,"Slab concrete","cu.m",5.6,7800,"slab","Concrete"),
    L(19,"CHB firewall & exterior masonry","sq.m",115,980,"wall","CHB laying"),
    L(20,"Wall plastering (interior & exterior)","sq.m",210,360,"wall","Plastering"),
    L(21,"Roof trusses & purlins","lot",1,42000,"roofing","Truss & purlins"),
    L(22,"Pre-painted roof sheets & flashing","lot",1,48000,"roofing","Roof sheets & flashing"),
    L(23,"Gutters & downspouts","lot",1,18000,"roofing","Gutter & downspout"),
    L(24,"Door frames & jambs","set",6,2800,"doors_windows","Door frames & jambs"),
    L(25,"Aluminum windows & glass","set",5,6400,"doors_windows","Windows & glass"),
    L(26,"Doors & locksets","set",6,4500,"doors_windows","Doors & locksets"),
    L(27,"Waterline & sanitary rough-in","lot",1,32000,"plumbing","Water & drain rough-in"),
    L(28,"Septic vault & catch basin","lot",1,28000,"plumbing","Septic / catch basin"),
    L(29,"Plumbing fixtures & testing","lot",1,24000,"plumbing","Fixtures & testing"),
    L(30,"Electrical conduits & boxes","lot",1,22000,"electrical","Conduits & boxes"),
    L(31,"Wiring & panel board","lot",1,34000,"electrical","Wiring & panel board"),
    L(32,"Switches, outlets & lights","lot",1,21000,"electrical","Switches, outlets & lights"),
    L(33,"Ceiling metal framing","sq.m",52,420,"ceiling","Metal framing"),
    L(34,"Gypsum / ficem ceiling boards","sq.m",52,520,"ceiling","Gypsum / ficem board"),
    L(35,"Ceiling putty & sanding","sq.m",52,180,"ceiling","Putty & sanding"),
    L(36,"T&B waterproofing","sq.m",14,650,"tiling","T&B waterproofing"),
    L(37,"Floor & T&B ceramic tiles","sq.m",54,1150,"tiling","Floor & wall tiles"),
    L(38,"Tile grouting & trim","lot",1,12000,"tiling","Grouting & trim"),
    L(39,"Skimcoat & primer","sq.m",220,160,"painting","Skimcoat & primer"),
    L(40,"Interior paint coats","sq.m",140,210,"painting","Interior coats"),
    L(41,"Exterior paint coats","sq.m",95,240,"painting","Exterior coats"),
    L(42,"2F timber-look facade louvers","lot",1,36000,"facade","Sun-baffle louvers"),
    L(43,"Entry canopy & moldings","lot",1,18000,"facade","Canopy & moldings"),
    L(44,"Carport slab & grass pavers","lot",1,26000,"carport","Carport slab & pavers"),
    L(45,"Front yard drainage & grading","lot",1,12000,"carport","Drainage & grading"),
  ];
  const units=[
    {id:"u1",block:"Blk 1",lot:"Lot 1",variant:"End",mirror:false},
    {id:"u2",block:"Blk 1",lot:"Lot 2",variant:"Inner",mirror:true},
    {id:"u3",block:"Blk 1",lot:"Lot 3",variant:"Inner",mirror:false},
    {id:"u4",block:"Blk 1",lot:"Lot 4",variant:"Inner",mirror:true},
    {id:"u5",block:"Blk 1",lot:"Lot 5",variant:"Inner",mirror:false},
    {id:"u6",block:"Blk 1",lot:"Lot 6",variant:"End",mirror:true},
  ];
  const allOn=(acts,dt)=>Object.fromEntries(acts.map(a=>[a,dt]));
  const fillStruct=(dt)=>{
    const out={};
    els.forEach(e=>{out[e.id]={acts:allOn(TYPES[e.type].acts,dt)}});
    return out;
  };
  const u1Els=fillStruct("2026-11-10");
  const u1Trades={
    roofing:{acts:allOn(TRADES.roofing.acts,"2026-11-18")},
    doors_windows:{acts:{"Door frames & jambs":"2026-11-22","Windows & glass":"2026-11-26"}},
    plumbing:{acts:{"Water & drain rough-in":"2026-11-19","Septic / catch basin":"2026-11-21"}},
    electrical:{acts:{"Conduits & boxes":"2026-11-20","Wiring & panel board":"2026-11-25"}},
    ceiling:{acts:{"Metal framing":"2026-11-29"}},
    tiling:{acts:{"T&B waterproofing":"2026-11-27"}},
    painting:{acts:{"Skimcoat & primer":"2026-12-02"}},
  };
  const u2Els=fillStruct("2026-11-14");
  delete u2Els.w1;delete u2Els.w2;
  u2Els.w1={acts:{"CHB laying":"2026-11-28"}};u2Els.w2={acts:{"CHB laying":"2026-11-28"}};
  const u2Trades={
    roofing:{acts:{"Truss & purlins":"2026-12-01","Roof sheets & flashing":"2026-12-03"}},
    plumbing:{acts:{"Water & drain rough-in":"2026-11-24"}},
    electrical:{acts:{"Conduits & boxes":"2026-11-25"}},
  };
  const u3Els={};
  for(let n=1;n<=6;n++)u3Els["f"+n]={acts:allOn(TYPES.footing.acts,"2026-11-18")};
  for(let n=1;n<=6;n++)u3Els["c"+n]={acts:allOn(TYPES.column.acts,"2026-11-22")};
  for(let n=1;n<=7;n++)u3Els["tb"+n]={acts:allOn(TYPES.tiebeam.acts,"2026-11-26")};
  for(let n=1;n<=6;n++)u3Els["c2_"+n]={acts:{Rebar:"2026-12-02",Formwork:"2026-12-04"}};
  const u4Els={};
  for(let n=1;n<=6;n++)u4Els["f"+n]={acts:allOn(TYPES.footing.acts,"2026-11-29")};
  for(let n=1;n<=6;n++)u4Els["c"+n]={acts:{Rebar:"2026-12-03"}};
  const u5Els={f1:{acts:{Excavation:"2026-12-05",Formwork:"2026-12-06"}},f2:{acts:{Excavation:"2026-12-05"}},f3:{acts:{Excavation:"2026-12-06"}}};

  const progressByUnit={
    u1:{els:u1Els,trades:u1Trades,manual:{b1:100}},
    u2:{els:u2Els,trades:u2Trades,manual:{b1:100}},
    u3:{els:u3Els,trades:{},manual:{b1:100}},
    u4:{els:u4Els,trades:{},manual:{b1:100}},
    u5:{els:u5Els,trades:{},manual:{b1:100}},
    u6:{els:{},trades:{},manual:{b1:0}},
  };
  const project={
    sample:true,version:2,name:"Sample: 57 sqm Townhouse (Phase 1)",location:"Block 1 · 2-Storey Townhouse Model",
    currency:"PHP",startDate:"2026-10-12",lastBackupAt:0,stampPhotos:true,
    sheets:[{id:sh1,name:"Foundation Plan",w:800,h:1000},{id:sh2,name:"2F Framing & Slab",w:800,h:1000}],
    elements:els,enabledTrades:TRADE_ORDER.slice(),boq,units,photos:[],updatedAt:0
  };
  const sheetImages={[sh1]:svgSampleFoundation(),[sh2]:svgSampleSecondFloor()};
  return {project,sheetImages,progressByUnit};
}

/* ---------- computation ---------- */
function weightsFor(cat,boq){
  const t=TYPES[cat]||TRADES[cat];if(!t)return{w:[],src:"default weights",unmapped:[]};
  const sums=t.acts.map(()=>0);let tot=0;
  for(const l of boq||[])if(l.cat===cat){const i=t.acts.indexOf(l.act);if(i>=0){const v=num(l.amount);sums[i]+=v;tot+=v}}
  if(tot<=0)return{w:t.wts.slice(),src:"default weights",unmapped:[]};
  const unmapped=[];
  let matchedDef=0;t.acts.forEach((_,i)=>{if(sums[i]>0)matchedDef+=t.wts[i];else unmapped.push(t.acts[i])});
  if(!unmapped.length)return{w:sums,src:"BOQ amounts",unmapped:[]};
  const w=t.acts.map((_,i)=>sums[i]>0?sums[i]:(matchedDef>0?(t.wts[i]/matchedDef)*tot:t.wts[i]));
  return{w,src:"BOQ + defaults",unmapped};
}
function unitProgObj(unitId){return (S.progressByUnit&&S.progressByUnit[unitId])||{els:{},trades:{},manual:{}}}
function computeUnit(unitId,preW){
  const P=S.project||{elements:[],boq:[],enabledTrades:[],sheets:[],units:[]};
  const boq=P.boq||[],els=(P.elements||[]).filter(e=>TYPES[e.type]);
  const enabledTrades=(P.enabledTrades||[]).filter(c=>TRADES[c]);
  const W=preW||{};
  if(!preW){ORDER.forEach(c=>W[c]=weightsFor(c,boq));TRADE_ORDER.forEach(c=>W[c]=weightsFor(c,boq))}
  const up=unitProgObj(unitId);
  const acts=id=>(up.els&&up.els[id]&&up.els[id].acts)||{};
  const tActs=c=>(up.trades&&up.trades[c]&&up.trades[c].acts)||{};
  const elPct={},byCat={};
  for(const e of els){
    const t=TYPES[e.type],w=W[e.type].w,a=acts(e.id);let s=0,d=0;
    t.acts.forEach((x,i)=>{s+=w[i];if(a[x])d+=w[i]});
    elPct[e.id]=s>0?d/s:0;(byCat[e.type]=byCat[e.type]||[]).push(e);
  }
  const tradePct={};
  for(const c of enabledTrades){
    const t=TRADES[c],w=W[c].w,a=tActs(c);let s=0,d=0;
    t.acts.forEach((x,i)=>{s+=w[i];if(a[x])d+=w[i]});
    tradePct[c]=s>0?d/s:0;
  }
  const manualVal=l=>(up.manual&&up.manual[l.id]!=null)?num(up.manual[l.id]):num(l.pct);
  const lineP=l=>{
    const es=byCat[l.cat];
    if(TYPES[l.cat]&&es&&es.length){
      if(l.act&&TYPES[l.cat].acts.includes(l.act))return es.filter(e=>acts(e.id)[l.act]).length/es.length;
      return avg(es.map(e=>elPct[e.id]));
    }
    if(TRADES[l.cat]&&enabledTrades.includes(l.cat)){
      const ta=tActs(l.cat);
      if(l.act&&TRADES[l.cat].acts.includes(l.act))return ta[l.act]?1:0;
      return tradePct[l.cat]||0;
    }
    return clamp(manualVal(l)/100);
  };
  const lines=boq.map(l=>({...l,amt:num(l.amount),p:lineP(l),manPct:manualVal(l)}));
  const total=sum(lines.map(l=>l.amt)),hasMoney=total>0;
  const activeCount=els.length+enabledTrades.length;
  const parts=[];
  for(const c of ORDER){
    const es=byCat[c]||[],ls=lines.filter(l=>l.cat===c&&l.amt>0),amt=sum(ls.map(l=>l.amt));
    if(!es.length&&!(hasMoney&&ls.length))continue;
    const pct=hasMoney&&amt>0?sum(ls.map(l=>l.amt*l.p))/amt:avg(es.map(e=>elPct[e.id]));
    parts.push({key:c,kind:"el",name:TYPES[c].name,pct,weight:hasMoney?amt/total:(activeCount?es.length/activeCount:0),amt,count:es.length,done:es.filter(e=>elPct[e.id]>=.9995).length});
  }
  for(const c of enabledTrades){
    const ls=lines.filter(l=>l.cat===c&&l.amt>0),amt=sum(ls.map(l=>l.amt));
    const pct=hasMoney&&amt>0?sum(ls.map(l=>l.amt*l.p))/amt:(tradePct[c]||0);
    parts.push({key:c,kind:"trade",name:TRADES[c].name,pct,weight:hasMoney?amt/total:(activeCount?1/activeCount:0),amt,count:1,done:pct>=.9995?1:0});
  }
  if(hasMoney){
    const ls=lines.filter(l=>(!TYPES[l.cat]&&!TRADES[l.cat])||(TYPES[l.cat]&&!(byCat[l.cat]||[]).length)||(TRADES[l.cat]&&!enabledTrades.includes(l.cat))).filter(l=>l.amt>0);
    if(ls.length){
      const amt=sum(ls.map(l=>l.amt));
      parts.push({key:"other",kind:"other",name:"Other / unlinked BOQ",pct:sum(ls.map(l=>l.amt*l.p))/amt,weight:amt/total,amt,count:ls.length,done:ls.filter(l=>l.p>=.9995).length});
    }
  }
  const earned=hasMoney?sum(lines.map(l=>l.amt*l.p)):0;
  const unweightedParts=[];
  els.forEach(e=>unweightedParts.push(elPct[e.id]));
  enabledTrades.forEach(c=>unweightedParts.push(tradePct[c]));
  const overall=hasMoney?earned/total:avg(unweightedParts);

  const catPct=c=>TYPES[c]?(byCat[c]&&byCat[c].length?avg(byCat[c].map(e=>elPct[e.id])):null):(enabledTrades.includes(c)?tradePct[c]:null);
  const anyStarted=(list)=>list.some(c=>{const v=catPct(c);return v!=null&&v>0});
  const completeEls=els.filter(e=>elPct[e.id]>=.9995).length;
  const startedEls=els.filter(e=>elPct[e.id]>0).length;
  const startedTrades=enabledTrades.filter(c=>tradePct[c]>0).length;

  let stage="Not started";
  if((els.length||enabledTrades.length||lines.length)&&overall>=.9995)stage="Complete";
  else if(startedEls>0||startedTrades>0||overall>0){
    if(anyStarted(["ceiling","tiling","painting","facade","carport","doors_windows"]))stage="Finishes";
    else if(anyStarted(["plumbing","electrical"]))stage="MEP";
    else if(anyStarted(["roofing"]))stage="Roofing";
    else if(anyStarted(["wall"]))stage="Masonry";
    else if(anyStarted(["column","tiebeam","beam","slab"]))stage="Structure";
    else stage="Foundation";
  }

  const log=[];
  for(const e of els){const a=acts(e.id);for(const k in a)log.push({date:a[k],label:e.label,act:k,cat:e.type})}
  for(const c of enabledTrades){const a=tActs(c);for(const k in a)log.push({date:a[k],label:TRADES[c].one,act:k,cat:c})}
  log.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);

  const warnings=[];
  if(hasMoney){
    for(const p of parts){
      if(p.kind!=="other"&&p.amt<=0)warnings.push(p.name+" has no BOQ amount, so it counts as 0% in Overall.");
    }
    for(const c of ORDER){
      const ls=lines.filter(l=>l.cat===c&&l.amt>0);
      if(ls.length&&!(byCat[c]||[]).length)warnings.push("BOQ has "+TYPES[c].name+" items, but 0 "+TYPES[c].name.toLowerCase()+" are marked on the sheets.");
    }
    for(const c of TRADE_ORDER){
      const ls=lines.filter(l=>l.cat===c&&l.amt>0);
      if(ls.length&&!enabledTrades.includes(c))warnings.push("BOQ has "+TRADES[c].name+" items, but that trade is disabled on the Checklist.");
    }
    for(const c of [...ORDER,...enabledTrades]){
      const hasCat=(byCat[c]&&byCat[c].length)||enabledTrades.includes(c);
      if(hasCat&&W[c]&&W[c].unmapped.length&&W[c].src==="BOQ + defaults"){
        const nm=(TYPES[c]||TRADES[c]).name;
        warnings.push(nm+": "+W[c].unmapped.join(", ")+" have no BOQ line (element % uses default weights).");
      }
    }
  }
  return {P,els,enabledTrades,byCat,elPct,tradePct,W,lines,total,hasMoney,parts,overall,earned,log,acts,tActs,stage,
    complete:completeEls,started:startedEls,startedTrades,warnings};
}
function computeProject(){
  const P=S.project||{units:[],boq:[],elements:[],enabledTrades:[]};
  const units=P.units&&P.units.length?P.units:[{id:"u1",block:"Blk 1",lot:"Lot 1",variant:"Standard",mirror:false}];
  const W={};ORDER.forEach(c=>W[c]=weightsFor(c,P.boq));TRADE_ORDER.forEach(c=>W[c]=weightsFor(c,P.boq));
  const unitModels={};
  let totalContract=0,totalEarned=0,hasMoney=false;
  const warnings=[];const seenWarn=new Set();
  for(const u of units){
    const m=computeUnit(u.id,W);
    unitModels[u.id]=m;
    if(m.hasMoney){hasMoney=true;totalContract+=m.total;totalEarned+=m.earned}
    m.warnings.forEach(w=>{if(!seenWarn.has(w)){seenWarn.add(w);warnings.push(w)}});
  }
  const overall=hasMoney&&totalContract>0?totalEarned/totalContract:avg(units.map(u=>unitModels[u.id].overall));
  const byBlock=new Map();
  units.forEach(u=>{const b=u.block||"Unassigned";if(!byBlock.has(b))byBlock.set(b,[]);byBlock.get(b).push(u)});

  const activeEls=new Set((P.elements||[]).map(e=>e.type));
  const activeTrades=new Set(P.enabledTrades||[]);
  const milestones=MILESTONES.map(ms=>{
    const cats=ms.cats.filter(c=>activeEls.has(c)||activeTrades.has(c));
    if(!cats.length)return{...ms,count:0,active:false};
    let count=0;
    units.forEach(u=>{
      const m=unitModels[u.id];
      const ok=cats.every(c=>{
        if(TYPES[c]){const es=m.byCat[c]||[];return es.length&&es.every(e=>m.elPct[e.id]>=.9995)}
        return (m.tradePct[c]||0)>=.9995;
      });
      if(ok)count++;
    });
    return{...ms,count,active:true};
  }).filter(x=>x.active);
  const doneUnits=units.filter(u=>unitModels[u.id].overall>=.9995).length;

  const firstM=unitModels[units[0].id];
  const rolledParts=firstM.parts.map(p=>{
    const pct=avg(units.map(u=>{const mp=unitModels[u.id].parts.find(x=>x.key===p.key);return mp?mp.pct:0}));
    const amt=p.amt*units.length;
    return{...p,pct,amt};
  });
  const rolledBoq=(P.boq||[]).map((l,idx)=>{
    const p=avg(units.map(u=>{const ml=unitModels[u.id].lines[idx];return ml?ml.p:0}));
    const amt=num(l.amount)*units.length;
    return{...l,amt,p};
  });
  const allLog=[];
  units.forEach(u=>unitModels[u.id].log.slice(0,8).forEach(g=>allLog.push({...g,unitLabel:unitTitle(u)})));
  allLog.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);

  return{P,units,unitModels,W,hasMoney,totalContract,totalEarned,overall,byBlock,milestones,doneUnits,rolledParts,rolledBoq,warnings,allLog};
}
const unitTitle=u=>(u.block?u.block+" ":"")+(u.lot||"Lot");
function activeUnit(){const us=(S.project&&S.project.units)||[];return us.find(u=>u.id===UI.unitId)||us[0]||null}
function activeSheet(){const sh=(S.project&&S.project.sheets)||[];return sh.find(s=>s.id===UI.sheetId)||sh[0]||null}

/* ---------- persistence: IndexedDB (lightweight records + separate sheet images) ---------- */
const DBNAME="sitetrack",STORE="kv";
let idb=null,saveTimer=null,pendingSave=false;
const INDEX={current:null,list:[]};
function idbOpen(){return new Promise(res=>{try{const r=indexedDB.open(DBNAME,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}})}
function kvGet(k){
  if(!idb){try{return Promise.resolve(JSON.parse(localStorage.getItem("st:"+k)||"null"))}catch(e){return Promise.resolve(null)}}
  return new Promise(res=>{try{const r=idb.transaction(STORE).objectStore(STORE).get(k);r.onsuccess=()=>res(r.result??null);r.onerror=()=>res(null)}catch(e){res(null)}});
}
function kvSet(k,v){
  if(!idb){try{localStorage.setItem("st:"+k,JSON.stringify(v))}catch(e){toast("Phone storage is full. Export a backup and delete old projects.")}return Promise.resolve()}
  return new Promise(res=>{try{const t=idb.transaction(STORE,"readwrite");t.objectStore(STORE).put(v,k);t.oncomplete=()=>res();t.onerror=()=>{toast("Could not save on this phone: "+((t.error&&t.error.message)||"storage error"));res()}}catch(e){res()}});
}
function kvDel(k){
  if(!idb){try{localStorage.removeItem("st:"+k)}catch(e){}return Promise.resolve()}
  return new Promise(res=>{try{const t=idb.transaction(STORE,"readwrite");t.objectStore(STORE).delete(k);t.oncomplete=()=>res();t.onerror=()=>res()}catch(e){res()}});
}
const newPid=()=>"p"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function writeNow(){
  pendingSave=false;clearTimeout(saveTimer);saveTimer=null;
  if(!S.pid||!S.project)return;
  kvSet("p:"+S.pid,{version:2,project:clone(S.project),progressByUnit:clone(S.progressByUnit)});
  const meta={id:S.pid,name:S.project.name||"Untitled project",updatedAt:Date.now()};
  const it=INDEX.list.find(x=>x.id===S.pid);if(it)Object.assign(it,meta);else INDEX.list.push(meta);
  INDEX.current=S.pid;kvSet("index",clone(INDEX));
}
function persist(now){
  if(!S.pid||!S.project)return;
  if(now){writeNow();return}
  pendingSave=true;clearTimeout(saveTimer);saveTimer=setTimeout(writeNow,350);
}
function flushPersist(){if(pendingSave)writeNow()}
function saveProject(now){if(!S.project)return;S.project.updatedAt=Date.now();persist(now)}
function saveSheetImage(sheetId,img){
  S.sheetImages[sheetId]=img;
  if(S.pid)kvSet("img:"+S.pid+":"+sheetId,img);
  persist(true);
}
function saveProgress(){persist()}
async function clearAllProgress(){const u=activeUnit();if(u)S.progressByUnit[u.id]={els:{},trades:{},manual:{}};persist(true);render()}

function migrateRecord(rec,pid){
  if(!rec||!rec.project)return null;
  const rawP=rec.project;
  if(rawP.version===2&&Array.isArray(rawP.sheets)&&Array.isArray(rawP.units)){
    if(!Array.isArray(rawP.photos))rawP.photos=[];
    if(rawP.stampPhotos==null)rawP.stampPhotos=true;
    return {project:rawP,progressByUnit:rec.progressByUnit||{},imagesToLoad:true,migratedImages:null};
  }
  const shId=uid("sh");
  const d=rec.drawing;
  const sheets=d?[{id:shId,name:d.name||"Plan",w:d.w||1000,h:d.h||1000}]:[];
  const elements=(rawP.elements||[]).map(e=>({...e,sheetId:e.sheetId||shId}));
  const unitId="u1";
  const units=[{id:unitId,block:"Blk 1",lot:"Lot 1",variant:"Standard",mirror:false}];
  const elsProg={};
  const oldProg=rec.progress||{};
  Object.keys(oldProg).forEach(k=>{if(oldProg[k]&&oldProg[k].acts)elsProg[k]={acts:oldProg[k].acts}});
  const project={
    sample:!!rawP.sample,version:2,name:rawP.name||"Project",location:rawP.location||"",
    currency:rawP.currency||"",startDate:rawP.startDate||today(),lastBackupAt:rawP.lastBackupAt||0,stampPhotos:true,
    sheets,elements,enabledTrades:Array.isArray(rawP.enabledTrades)?rawP.enabledTrades:[],
    boq:rawP.boq||[],units,photos:[],updatedAt:rawP.updatedAt||Date.now()
  };
  const migratedImages=d?{[shId]:{src:d.src,w:d.w||1000,h:d.h||1000,name:d.name||"Plan"}}:{};
  return {project,progressByUnit:{[unitId]:{els:elsProg,trades:{},manual:{}}},imagesToLoad:false,migratedImages};
}
function resetUI(){
  HIST.undo.length=0;HIST.redo.length=0;
  UI.more=false;UI.sel=null;UI.sheet=null;UI.edit=false;UI.addType=null;UI.pending=null;UI.confirm=null;
  UI.boqFound=null;UI.drawStatus=null;UI.boqStatus=null;UI.lotModal=null;UI.dateModal=null;UI.photoModal=null;UI.photoView=null;UI.pdfPending=null;
  UI.lastTickUndo=null;UI.lastBoqUndo=null;UI.lastLotUndo=null;UI.lastPhotoUndo=null;
  const us=(S.project&&S.project.units)||[];UI.unitId=us[0]?us[0].id:null;
  const sh=(S.project&&S.project.sheets)||[];UI.sheetId=sh[0]?sh[0].id:null;
}
async function openProject(id){
  revokePhotoUrls();
  const rec=await kvGet("p:"+id);
  const mig=migrateRecord(rec,id);
  S.pid=id;
  if(!mig){S.project=null;S.sheetImages={};S.progressByUnit={};resetUI();render();return}
  S.project=mig.project;S.progressByUnit=mig.progressByUnit;S.sheetImages={};
  if(mig.migratedImages){
    for(const sid of Object.keys(mig.migratedImages)){
      S.sheetImages[sid]=mig.migratedImages[sid];
      await kvSet("img:"+id+":"+sid,mig.migratedImages[sid]);
    }
    await kvSet("p:"+id,{version:2,project:clone(S.project),progressByUnit:clone(S.progressByUnit)});
  }else{
    for(const sh of S.project.sheets||[]){
      const img=await kvGet("img:"+id+":"+sh.id);
      if(img)S.sheetImages[sh.id]=img;
    }
  }
  INDEX.current=id;kvSet("index",clone(INDEX));resetUI();render();
}
async function initStore(){
  idb=await idbOpen();
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
  const ix=await kvGet("index");
  if(ix&&Array.isArray(ix.list)){INDEX.list=ix.list;INDEX.current=ix.current}
  S.mode="device";
  const cur=INDEX.list.find(x=>x.id===INDEX.current)||INDEX.list[0];
  if(cur)await openProject(cur.id);else S.pid=newPid();
  S.ready=true;render();
}

/* ---------- site photo blob storage, compression & stamping ---------- */
const PHOTO_URLS=new Map();
function revokePhotoUrls(){
  PHOTO_URLS.forEach(u=>{if(typeof u==="string"&&u.startsWith("blob:"))URL.revokeObjectURL(u)});
  PHOTO_URLS.clear();
}
async function getPhotoBlob(pid,phId){
  const v=await kvGet("photo:"+pid+":"+phId);
  if(v instanceof Blob)return v;
  if(typeof v==="string"&&/^data:image\//i.test(v))return dataUrlToBlob(v);
  return null;
}
async function getPhotoUrl(pid,phId){
  if(!pid||!phId)return "";
  if(PHOTO_URLS.has(phId))return PHOTO_URLS.get(phId);
  const v=await kvGet("photo:"+pid+":"+phId);
  if(!v)return "";
  const url=(v instanceof Blob)?URL.createObjectURL(v):(typeof v==="string"?v:"");
  if(url)PHOTO_URLS.set(phId,url);
  return url;
}
function hydratePhotos(){
  const imgs=[...document.querySelectorAll("img[data-photo-src]")];
  if(!imgs.length||!S.pid)return Promise.resolve();
  return Promise.all(imgs.map(async img=>{
    const id=img.dataset.photoSrc;
    const u=await getPhotoUrl(S.pid,id);
    if(u&&img.isConnected&&img.dataset.photoSrc===id&&img.src!==u)img.src=u;
  }));
}
function blobToDataUrl(blob){
  return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(new Error("Read error"));r.readAsDataURL(blob)});
}
function dataUrlToBlob(u){
  const [h,b]=u.split(","),mime=(h.match(/data:([^;]+)/)||[])[1]||"image/jpeg";
  if(/;base64/.test(h)){const bin=atob(b),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:mime})}
  return new Blob([decodeURIComponent(b)],{type:mime});
}
function photosFor(unitId,kind,targetId,act){
  const all=(S.project&&S.project.photos)||[];
  return all.filter(ph=>{
    if(unitId&&ph.unitId!==unitId)return false;
    if(kind==="el"||kind==="trade"){
      if(ph.kind!==kind||ph.targetId!==targetId)return false;
      if(act&&ph.act!==act)return false;
    }
    return true;
  }).slice().sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
}
function unitPhotoCount(unitId){return ((S.project&&S.project.photos)||[]).filter(p=>p.unitId===unitId).length}
function nowTimeHM(){const d=new Date();return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}
async function processPhotoFile(file,opts){
  const img=await fileToImage(file);
  const sw=img.naturalWidth||img.width,sh=img.naturalHeight||img.height;
  const k=Math.min(1,1280/Math.max(sw,sh));
  const cw=Math.max(1,Math.round(sw*k)),ch=Math.max(1,Math.round(sh*k));
  const c=document.createElement("canvas");c.width=cw;c.height=ch;
  const ctx=c.getContext("2d");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,cw,ch);ctx.drawImage(img,0,0,cw,ch);
  if(opts.stamp){
    const barH=Math.max(38,Math.round(ch*0.068));
    ctx.fillStyle="rgba(14,20,26,0.78)";
    ctx.fillRect(0,ch-barH,cw,barH);
    const left=[opts.unitLabel,opts.targetLabel,opts.act].filter(Boolean).join(" · ");
    const right=fmtDate(opts.date)+" "+opts.time;
    const pad=Math.max(12,Math.round(cw*0.02));
    let fs=Math.max(13,Math.round(barH*0.44));
    ctx.font=`600 ${fs}px "IBM Plex Sans",Arial,sans-serif`;
    while(fs>10&&ctx.measureText(left).width+ctx.measureText(right).width+pad*3>cw){
      fs--;ctx.font=`600 ${fs}px "IBM Plex Sans",Arial,sans-serif`;
    }
    ctx.fillStyle="#ffffff";ctx.textBaseline="middle";
    ctx.textAlign="left";ctx.fillText(left,pad,ch-barH/2,Math.max(60,cw-ctx.measureText(right).width-pad*3));
    ctx.textAlign="right";ctx.fillText(right,cw-pad,ch-barH/2);
  }
  const blob=await new Promise(res=>c.toBlob(res,"image/jpeg",0.74));
  return blob||dataUrlToBlob(c.toDataURL("image/jpeg",0.74));
}
async function addSitePhotos(fileList){
  if(!fileList||!fileList.length)return;
  const P=ensureProject();P.photos=P.photos||[];
  const pm=UI.photoModal||{unitId:activeUnit()&&activeUnit().id,kind:"lot",targetId:"",targetLabel:"",act:""};
  const u=P.units.find(x=>x.id===pm.unitId)||activeUnit();if(!u)return;
  const stamp=P.stampPhotos!==false;
  const dStr=today(),tStr=nowTimeHM();
  let added=0;
  toast("Saving photo"+(fileList.length>1?"s":"")+"…");
  for(const f of [...fileList]){
    try{
      const blob=await processPhotoFile(f,{stamp,unitLabel:unitTitle(u),targetLabel:pm.targetLabel,act:pm.act,date:dStr,time:tStr});
      const id=uid("ph");
      const stored=idb?blob:await blobToDataUrl(blob);
      await kvSet("photo:"+S.pid+":"+id,stored);
      PHOTO_URLS.set(id,URL.createObjectURL(blob));
      P.photos.push({id,unitId:u.id,kind:pm.kind||"lot",targetId:pm.targetId||"",targetLabel:pm.targetLabel||"",act:pm.act||"",date:dStr,time:tStr,caption:"",stamped:!!stamp,createdAt:Date.now()});
      added++;
    }catch(e){}
  }
  if(added){
    if(P.sample)P.sample=false;
    saveProject(true);render();
    toast("Added "+added+" site photo"+(added>1?"s":""));
  }else toast("Could not read that photo file.");
}
async function deletePhoto(phId){
  const P=S.project;if(!P||!P.photos)return;
  const idx=P.photos.findIndex(p=>p.id===phId);if(idx<0)return;
  const meta=clone(P.photos[idx]);
  const blob=await kvGet("photo:"+S.pid+":"+phId);
  UI.lastPhotoUndo={meta,index:idx,blob};
  P.photos.splice(idx,1);
  await kvDel("photo:"+S.pid+":"+phId);
  const url=PHOTO_URLS.get(phId);if(url&&url.startsWith("blob:"))URL.revokeObjectURL(url);
  PHOTO_URLS.delete(phId);
  closePhotoView(false);saveProject(true);render();
  toast("Photo deleted",{label:"Undo",act:"undoPhoto"});
}
async function undoPhoto(){
  const u=UI.lastPhotoUndo;if(!u||!S.project)return;
  S.project.photos=S.project.photos||[];
  S.project.photos.splice(Math.min(u.index,S.project.photos.length),0,u.meta);
  if(u.blob){
    await kvSet("photo:"+S.pid+":"+u.meta.id,u.blob);
    PHOTO_URLS.set(u.meta.id,u.blob instanceof Blob?URL.createObjectURL(u.blob):u.blob);
  }
  UI.lastPhotoUndo=null;saveProject(true);render();
}
async function shareOrSavePhoto(phId){
  const P=S.project,ph=P&&(P.photos||[]).find(p=>p.id===phId);if(!ph)return;
  const blob=await getPhotoBlob(S.pid,phId);if(!blob)return toast("Photo not available.");
  const u=P.units.find(x=>x.id===ph.unitId);
  const name=fileSafe([u?unitTitle(u):"",ph.targetLabel,ph.act,ph.date].filter(Boolean).join("-")||"site-photo")+".jpg";
  try{
    const file=new File([blob],name,{type:"image/jpeg"});
    if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
      await navigator.share({title:name,text:ph.caption||"",files:[file]});
      return;
    }
  }catch(e){if(e&&e.name==="AbortError")return}
  downloadFile(name,blob,"image/jpeg");
  toast("Photo saved as "+name);
}

/* ---------- backup import / export with sanitization ---------- */
function downloadFile(name,data,type){
  const u=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement("a");
  a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
}
const fileSafe=s=>String(s||"project").replace(/[^\w-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60)||"project";
async function exportBackup(includePhotos){
  if(!S.project)return toast("Nothing to export yet.");
  S.project.lastBackupAt=Date.now();saveProject(true);
  const projCopy=clone(S.project);
  let photosData;
  if(includePhotos){
    toast("Packaging project with photos…");
    photosData={};
    for(const ph of projCopy.photos||[]){
      const b=await getPhotoBlob(S.pid,ph.id);
      if(b)photosData[ph.id]=await blobToDataUrl(b);
    }
  }else{
    projCopy.photos=[];
  }
  const data={app:"sitetrack",version:2,exportedAt:new Date().toISOString(),project:projCopy,sheetImages:S.sheetImages,progressByUnit:S.progressByUnit};
  if(photosData)data.photosData=photosData;
  const suffix=includePhotos?"-with-photos-":"-";
  downloadFile(fileSafe(S.project.name)+suffix+today()+".sitetrack.json",JSON.stringify(data),"application/json");
  toast(includePhotos?"Full backup with photos saved.":"Project backup saved. Keep it safe or copy to Google Drive.");
  render();
}
const safeDataUrl=u=>typeof u==="string"&&/^data:image\/(png|jpeg|jpg|webp|svg\+xml)[;,]/i.test(u)?u:"";
function sanitizeActsMap(rawActs,allowed){
  const out={};if(!rawActs||typeof rawActs!=="object")return out;
  for(const k of Object.keys(rawActs)){
    if(allowed&&!allowed.includes(k))continue;
    out[k]=validDate(rawActs[k]);
  }
  return out;
}
function sanitizeImportData(raw){
  if(!raw||raw.app!=="sitetrack"||!raw.project||typeof raw.project!=="object")throw new Error("This is not a SiteTrack project file.");
  const rp=raw.project;
  const sheetImgs={};
  let sheets=[];
  const sheetIdMap=new Map();
  if(Array.isArray(rp.sheets)&&rp.sheets.length){
    sheets=rp.sheets.slice(0,30).map((sh,i)=>{
      const oldId=String(sh&&sh.id||"sh"+(i+1));
      const nid=cleanId(oldId,"sh");sheetIdMap.set(oldId,nid);
      const rawImg=(raw.sheetImages&&raw.sheetImages[oldId])||{};
      const src=safeDataUrl(rawImg.src);
      if(src)sheetImgs[nid]={src,w:Math.max(100,num(rawImg.w)||num(sh.w)||1000),h:Math.max(100,num(rawImg.h)||num(sh.h)||1000),name:String(rawImg.name||sh.name||"Sheet").slice(0,60)};
      return {id:nid,name:String(sh&&sh.name||"Sheet "+(i+1)).slice(0,60),w:Math.max(100,num(sh&&sh.w)||1000),h:Math.max(100,num(sh&&sh.h)||1000)};
    });
  }else if(raw.drawing&&typeof raw.drawing==="object"){
    const sid="sh1";const src=safeDataUrl(raw.drawing.src);
    const w=Math.max(100,num(raw.drawing.w)||1000),h=Math.max(100,num(raw.drawing.h)||1000);
    sheets=[{id:sid,name:String(raw.drawing.name||"Plan").slice(0,60),w,h}];
    if(src)sheetImgs[sid]={src,w,h,name:sheets[0].name};
  }
  const defSheetId=sheets[0]?sheets[0].id:"sh1";
  const elIdMap=new Map();
  const elements=(Array.isArray(rp.elements)?rp.elements:[]).filter(e=>e&&TYPES[e.type]).slice(0,2000).map(e=>{
    const oldId=String(e.id||"");const nid=cleanId(oldId,"e");if(oldId)elIdMap.set(oldId,nid);
    const sid=sheetIdMap.get(String(e.sheetId||""))||defSheetId;
    const out={id:nid,sheetId:sid,type:e.type,label:String(e.label||TYPES[e.type].prefix).slice(0,16),x:clamp(num(e.x)),y:clamp(num(e.y))};
    if(TYPES[e.type].shape==="box"){out.w=clamp(num(e.w)||TYPES[e.type].w,.006,1);out.h=clamp(num(e.h)||TYPES[e.type].h,.006,1)}
    else{out.x2=clamp(num(e.x2));out.y2=clamp(num(e.y2))}
    return out;
  });
  const elTypeById=new Map(elements.map(e=>[e.id,e.type]));
  const enabledTrades=(Array.isArray(rp.enabledTrades)?rp.enabledTrades:[]).filter(c=>TRADES[c]);
  const boqIdMap=new Map();
  const boq=(Array.isArray(rp.boq)?rp.boq:[]).slice(0,1000).map((l,i)=>{
    const oldId=String(l&&l.id||"");const nid=cleanId(oldId,"b");if(oldId)boqIdMap.set(oldId,nid);
    let cat=String(l&&l.cat||"other").toLowerCase().replace(/[\s_-]/g,"");
    if(cat==="doorswindows")cat="doors_windows";
    if(!TYPES[cat]&&!TRADES[cat])cat="other";
    const catDef=TYPES[cat]||TRADES[cat];
    const act=catDef&&catDef.acts.includes(l&&l.act)?l.act:"";
    return {id:nid,no:String(l&&l.no||i+1).slice(0,16),desc:String(l&&l.desc||"").slice(0,200),unit:String(l&&l.unit||"").slice(0,20),qty:Math.max(0,num(l&&l.qty)),rate:Math.max(0,num(l&&l.rate)),amount:Math.max(0,num(l&&l.amount)),cat,act,pct:clamp(num(l&&l.pct),0,100)};
  });
  let units=[];const unitIdMap=new Map();
  if(Array.isArray(rp.units)&&rp.units.length){
    units=rp.units.slice(0,500).map((u,i)=>{
      const oldId=String(u&&u.id||"");const nid=cleanId(oldId,"u");if(oldId)unitIdMap.set(oldId,nid);
      return {id:nid,block:String(u&&u.block||"Blk 1").slice(0,24),lot:String(u&&u.lot||("Lot "+(i+1))).slice(0,24),variant:String(u&&u.variant||"Standard").slice(0,20),mirror:!!(u&&u.mirror)};
    });
  }else{
    units=[{id:"u1",block:"Blk 1",lot:"Lot 1",variant:"Standard",mirror:false}];
  }
  const progressByUnit={};
  if(raw.progressByUnit&&typeof raw.progressByUnit==="object"){
    for(const oldUid of Object.keys(raw.progressByUnit)){
      const uid2=unitIdMap.get(oldUid);if(!uid2)continue;
      const srcUp=raw.progressByUnit[oldUid]||{};
      const elsP={},tradesP={},manP={};
      if(srcUp.els&&typeof srcUp.els==="object"){
        for(const oEid of Object.keys(srcUp.els)){
          const nid=elIdMap.get(oEid)||oEid;const tp=elTypeById.get(nid);
          if(tp)elsP[nid]={acts:sanitizeActsMap(srcUp.els[oEid]&&srcUp.els[oEid].acts,TYPES[tp].acts)};
        }
      }
      if(srcUp.trades&&typeof srcUp.trades==="object"){
        for(const tc of Object.keys(srcUp.trades)){
          if(TRADES[tc])tradesP[tc]={acts:sanitizeActsMap(srcUp.trades[tc]&&srcUp.trades[tc].acts,TRADES[tc].acts)};
        }
      }
      if(srcUp.manual&&typeof srcUp.manual==="object"){
        for(const obid of Object.keys(srcUp.manual)){
          const nbid=boqIdMap.get(obid)||obid;
          manP[nbid]=clamp(num(srcUp.manual[obid]),0,100);
        }
      }
      progressByUnit[uid2]={els:elsP,trades:tradesP,manual:manP};
    }
  }else if(raw.progress&&typeof raw.progress==="object"){
    const elsP={};
    for(const oEid of Object.keys(raw.progress)){
      const nid=elIdMap.get(oEid)||oEid;const tp=elTypeById.get(nid);
      if(tp)elsP[nid]={acts:sanitizeActsMap(raw.progress[oEid]&&raw.progress[oEid].acts,TYPES[tp].acts)};
    }
    progressByUnit[units[0].id]={els:elsP,trades:{},manual:{}};
  }
  const photos=[],photoBlobs=new Map();
  const rawPh=Array.isArray(rp.photos)?rp.photos:[];
  const phData=(raw.photosData&&typeof raw.photosData==="object")?raw.photosData:{};
  for(const ph of rawPh.slice(0,1000)){
    if(!ph||typeof ph!=="object")continue;
    const oldId=String(ph.id||"");
    const src=safeDataUrl(phData[oldId]);if(!src)continue;
    const mappedUid=unitIdMap.get(String(ph.unitId||""))||units[0].id;
    const nid=cleanId(oldId,"ph");
    const kind=ph.kind==="el"||ph.kind==="trade"?ph.kind:"lot";
    const tid=kind==="el"?(elIdMap.get(String(ph.targetId||""))||String(ph.targetId||"")):String(ph.targetId||"");
    photos.push({id:nid,unitId:mappedUid,kind,targetId:tid,targetLabel:String(ph.targetLabel||"").slice(0,40),act:String(ph.act||"").slice(0,40),date:validDate(ph.date),time:String(ph.time||"").slice(0,8),caption:String(ph.caption||"").slice(0,200),stamped:!!ph.stamped,createdAt:num(ph.createdAt)||Date.now()});
    photoBlobs.set(nid,dataUrlToBlob(src));
  }
  const project={
    sample:false,version:2,name:String(rp.name||"Imported project").slice(0,80),
    location:String(rp.location||"").slice(0,100),currency:String(rp.currency||"").slice(0,12),
    startDate:validDate(rp.startDate),lastBackupAt:num(rp.lastBackupAt)||0,stampPhotos:rp.stampPhotos!==false,
    sheets,elements,enabledTrades,boq,units,photos,updatedAt:Date.now()
  };
  return {project,sheetImages:sheetImgs,progressByUnit,photoBlobs};
}
async function importBackup(file){
  if(!file)return;
  try{
    const o=sanitizeImportData(JSON.parse(await file.text()));
    persist(true);revokePhotoUrls();
    S.pid=newPid();S.project=o.project;S.sheetImages=o.sheetImages;S.progressByUnit=o.progressByUnit;
    for(const sid of Object.keys(S.sheetImages))await kvSet("img:"+S.pid+":"+sid,S.sheetImages[sid]);
    for(const [pid2,blob] of o.photoBlobs.entries()){
      const stored=idb?blob:await blobToDataUrl(blob);
      await kvSet("photo:"+S.pid+":"+pid2,stored);
    }
    resetUI();persist(true);
    toast("Imported “"+S.project.name+"” on this phone.");location.hash="#units";render();
  }catch(e){toast("Could not import: "+(e.message||e))}
}

/* ---------- project / unit / sheet actions ---------- */
function loadSample(){
  persist(true);
  const d=sampleData();
  S.pid=newPid();S.project=d.project;S.sheetImages=d.sheetImages;S.progressByUnit=d.progressByUnit;
  for(const sid of Object.keys(S.sheetImages))kvSet("img:"+S.pid+":"+sid,S.sheetImages[sid]);
  resetUI();persist(true);toast("Sample 57 sqm townhouse project added");location.hash="#units";render();
}
function ensureProject(){
  if(!S.project){
    S.project={version:2,name:"New housing project",location:"",currency:"",startDate:today(),lastBackupAt:0,stampPhotos:true,sheets:[],elements:[],enabledTrades:[],boq:[],units:[{id:"u1",block:"Blk 1",lot:"Lot 1",variant:"Standard",mirror:false}],photos:[],updatedAt:0};
    UI.unitId="u1";
  }
  if(!S.project.units||!S.project.units.length){
    S.project.units=[{id:"u1",block:"Blk 1",lot:"Lot 1",variant:"Standard",mirror:false}];
    UI.unitId="u1";
  }
  if(!Array.isArray(S.project.photos))S.project.photos=[];
  if(S.project.stampPhotos==null)S.project.stampPhotos=true;
  return S.project;
}
function startNew(){
  persist(true);revokePhotoUrls();
  S.pid=newPid();S.project=null;ensureProject();S.sheetImages={};S.progressByUnit={};
  resetUI();persist(true);
  toast("New project started. Import your sheets and BOQ.");location.hash="#setup";render();
}
async function deleteProject(){
  const id=S.pid,name=S.project&&S.project.name,sheets=(S.project&&S.project.sheets)||[],photos=(S.project&&S.project.photos)||[];
  revokePhotoUrls();
  INDEX.list=INDEX.list.filter(x=>x.id!==id);await kvDel("p:"+id);
  for(const sh of sheets)await kvDel("img:"+id+":"+sh.id);
  for(const ph of photos)await kvDel("photo:"+id+":"+ph.id);
  if(INDEX.list.length)await openProject(INDEX.list[0].id);
  else{S.pid=newPid();S.project=null;S.sheetImages={};S.progressByUnit={};INDEX.current=null;await kvSet("index",clone(INDEX));resetUI();render()}
  toast("Deleted “"+(name||"project")+"”");
}
function addSingleUnit(block,lot,variant,mirror){
  const P=ensureProject();
  const u={id:uid("u"),block:String(block||"Blk 1").trim(),lot:String(lot||("Lot "+(P.units.length+1))).trim(),variant:String(variant||"Standard").trim(),mirror:!!mirror};
  P.units.push(u);UI.unitId=u.id;saveProject(true);render();toast("Added "+unitTitle(u));
}
function addBatchUnits(block,startNo,count,altMirror,firstEnd,lastEnd){
  const P=ensureProject();
  const n=clamp(Math.round(num(count)),1,100),s=Math.max(1,Math.round(num(startNo)));
  let firstNew=null;
  for(let i=0;i<n;i++){
    const lotNo=s+i;
    const variant=(i===0&&firstEnd)||(i===n-1&&lastEnd)?"End":"Inner";
    const mirror=altMirror?(i%2===1):false;
    const u={id:uid("u"),block:String(block||"Blk 1").trim(),lot:"Lot "+lotNo,variant,mirror};
    P.units.push(u);if(!firstNew)firstNew=u;
  }
  if(firstNew)UI.unitId=firstNew.id;
  saveProject(true);render();toast("Added "+n+" lots to "+(block||"project"));
}
function deleteUnit(unitId){
  const P=S.project;if(!P||P.units.length<=1)return toast("A project needs at least 1 lot.");
  const idx=P.units.findIndex(u=>u.id===unitId);if(idx<0)return;
  const u=P.units[idx];
  const lotPhotos=(P.photos||[]).filter(p=>p.unitId===unitId);
  UI.lastLotUndo={unit:clone(u),index:idx,prog:clone(S.progressByUnit[unitId]||null),photos:clone(lotPhotos)};
  P.units.splice(idx,1);delete S.progressByUnit[unitId];
  P.photos=(P.photos||[]).filter(p=>p.unitId!==unitId);
  if(UI.unitId===unitId)UI.unitId=P.units[Math.min(idx,P.units.length-1)].id;
  saveProject(true);render();
  toast("Removed "+unitTitle(u),{label:"Undo",act:"undoLot"});
}

/* ---------- activity ticks with undo & date memory ---------- */
function saveTickSnapshot(unitId,msg){
  const up=S.progressByUnit[unitId]||{els:{},trades:{},manual:{}};
  UI.lastTickUndo={unitId,prev:clone(up)};
  toast(msg,{label:"Undo",act:"undoTick"});
}
function undoTick(){
  const u=UI.lastTickUndo;if(!u)return;
  S.progressByUnit[u.unitId]=u.prev;UI.lastTickUndo=null;
  persist(true);render();
}
function toggleAct(elId,act){
  const u=activeUnit();if(!u)return;
  const P=ensureProject(),el=(P.elements||[]).find(x=>x.id===elId);
  saveTickSnapshot(u.id,"");
  const up=S.progressByUnit[u.id]=S.progressByUnit[u.id]||{els:{},trades:{},manual:{}};
  up.els=up.els||{};
  const cur={...((up.els[elId]&&up.els[elId].acts)||{})};
  const memKey=u.id+":el:"+elId+":"+act;
  let verb;
  if(cur[act]){UI.dateMemory[memKey]=cur[act];delete cur[act];verb="Unticked"}
  else{cur[act]=UI.dateMemory[memKey]||today();verb="Ticked"}
  up.els[elId]={acts:cur};saveProgress();render();
  toast(verb+" "+(el?el.label+" · ":"")+act,{label:"Undo",act:"undoTick"});
}
function setAll(elId,on){
  const u=activeUnit();if(!u)return;
  const e=(S.project.elements||[]).find(x=>x.id===elId);if(!e)return;
  saveTickSnapshot(u.id,"");
  const up=S.progressByUnit[u.id]=S.progressByUnit[u.id]||{els:{},trades:{},manual:{}};
  up.els=up.els||{};
  const cur={...((up.els[elId]&&up.els[elId].acts)||{})};
  TYPES[e.type].acts.forEach(a=>{
    const memKey=u.id+":el:"+elId+":"+a;
    if(on){if(!cur[a])cur[a]=UI.dateMemory[memKey]||today()}
    else{if(cur[a])UI.dateMemory[memKey]=cur[a];delete cur[a]}
  });
  up.els[elId]={acts:cur};saveProgress();render();
  toast((on?"Completed ":"Cleared ")+e.label,{label:"Undo",act:"undoTick"});
}
function toggleTradeAct(tradeCat,act){
  const u=activeUnit();if(!u||!TRADES[tradeCat])return;
  saveTickSnapshot(u.id,"");
  const up=S.progressByUnit[u.id]=S.progressByUnit[u.id]||{els:{},trades:{},manual:{}};
  up.trades=up.trades||{};
  const cur={...((up.trades[tradeCat]&&up.trades[tradeCat].acts)||{})};
  const memKey=u.id+":tr:"+tradeCat+":"+act;
  let verb;
  if(cur[act]){UI.dateMemory[memKey]=cur[act];delete cur[act];verb="Unticked"}
  else{cur[act]=UI.dateMemory[memKey]||today();verb="Ticked"}
  up.trades[tradeCat]={acts:cur};saveProgress();render();
  toast(verb+" "+TRADES[tradeCat].one+" · "+act,{label:"Undo",act:"undoTick"});
}
function setAllTrade(tradeCat,on){
  const u=activeUnit();if(!u||!TRADES[tradeCat])return;
  saveTickSnapshot(u.id,"");
  const up=S.progressByUnit[u.id]=S.progressByUnit[u.id]||{els:{},trades:{},manual:{}};
  up.trades=up.trades||{};
  const cur={...((up.trades[tradeCat]&&up.trades[tradeCat].acts)||{})};
  TRADES[tradeCat].acts.forEach(a=>{
    const memKey=u.id+":tr:"+tradeCat+":"+a;
    if(on){if(!cur[a])cur[a]=UI.dateMemory[memKey]||today()}
    else{if(cur[a])UI.dateMemory[memKey]=cur[a];delete cur[a]}
  });
  up.trades[tradeCat]={acts:cur};saveProgress();render();
  toast((on?"Completed ":"Cleared ")+TRADES[tradeCat].one,{label:"Undo",act:"undoTick"});
}
function setActivityDate(kind,key,act,newDate){
  const u=activeUnit();if(!u)return;
  const d=validDate(newDate);
  const up=S.progressByUnit[u.id]=S.progressByUnit[u.id]||{els:{},trades:{},manual:{}};
  if(kind==="el"){
    up.els=up.els||{};up.els[key]=up.els[key]||{acts:{}};up.els[key].acts[act]=d;
    UI.dateMemory[u.id+":el:"+key+":"+act]=d;
  }else{
    up.trades=up.trades||{};up.trades[key]=up.trades[key]||{acts:{}};up.trades[key].acts[act]=d;
    UI.dateMemory[u.id+":tr:"+key+":"+act]=d;
  }
  saveProject(true);render();toast("Date updated to "+fmtDate(d));
}
function nextLabel(type){
  const t=TYPES[type],re=new RegExp("^"+t.prefix+"(\\d+)$","i");let m=0;
  (S.project.elements||[]).forEach(e=>{if(e.type===type){const r=re.exec(e.label||"");if(r)m=Math.max(m,+r[1])}});
  return t.prefix+(m+1);
}

/* ---------- image / pdf / boq file processing ---------- */
function loadScript(src){return new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`))return res();const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=()=>rej(new Error("Could not load "+src));document.head.appendChild(s)})}
async function openPdfDoc(file){
  await loadScript("vendor/pdf.min.js");
  await loadScript("vendor/pdf.worker.min.js");
  const lib=window.pdfjsLib;lib.GlobalWorkerOptions.workerSrc="vendor/pdf.worker.min.js";
  return await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
}
async function pdfPageToCanvas(pdf,pageNo){
  const page=await pdf.getPage(pageNo);const v0=page.getViewport({scale:1});
  const scale=Math.min(4,2400/Math.max(v0.width,v0.height));const vp=page.getViewport({scale});
  const c=document.createElement("canvas");c.width=Math.round(vp.width);c.height=Math.round(vp.height);
  const ctx=c.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);
  await page.render({canvasContext:ctx,viewport:vp}).promise;return c;
}
function fileToImage(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file);const i=new Image();i.onload=()=>{URL.revokeObjectURL(u);res(i)};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error("That file is not an image this browser can open."))};i.src=u})}
function scaleTo(src,max){const sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height,k=Math.min(1,max/Math.max(sw,sh));const c=document.createElement("canvas");c.width=Math.round(sw*k);c.height=Math.round(sh*k);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(src,0,0,c.width,c.height);return c}
async function storableDrawing(src){const c=scaleTo(src,2200);return {src:c.toDataURL("image/jpeg",.82),w:c.width,h:c.height}}

async function onSheetFile(file,replaceSheetId){
  if(!file)return;
  const P=ensureProject();
  UI.drawStatus={busy:true,msg:"Preparing drawing…"};UI.pdfPending=null;render();
  try{
    const isPdf=/pdf$/i.test(file.type)||/\.pdf$/i.test(file.name);
    if(isPdf){
      const pdf=await openPdfDoc(file);
      if(pdf.numPages>1&&!replaceSheetId){
        const sel=new Set();const lim=Math.min(pdf.numPages,6);for(let i=1;i<=lim;i++)sel.add(i);
        UI.pdfPending={name:file.name.replace(/\.pdf$/i,""),pdf,numPages:pdf.numPages,selected:sel};
        UI.drawStatus=null;render();return;
      }
      const c=await pdfPageToCanvas(pdf,1);
      const d=await storableDrawing(c);d.name=file.name.replace(/\.pdf$/i,"");
      applyImportedSheet(d,replaceSheetId);
    }else{
      const img=await fileToImage(file);
      const d=await storableDrawing(img);d.name=file.name.replace(/\.\w+$/,"");
      applyImportedSheet(d,replaceSheetId);
    }
    if(P.sample)P.sample=false;
    UI.drawStatus={msg:"Sheet saved. Open Plan → Edit layout to mark footings, columns and beams on it.",goEdit:true};render();
  }catch(e){UI.drawStatus={err:true,msg:"Could not open that file: "+(e.message||e)+" Try a JPG, PNG or PDF."};render()}
}
function applyImportedSheet(d,replaceSheetId){
  const P=ensureProject();
  if(replaceSheetId){
    const sh=P.sheets.find(s=>s.id===replaceSheetId);
    if(sh){sh.w=d.w;sh.h=d.h;d.name=sh.name;saveSheetImage(sh.id,d);UI.sheetId=sh.id;return}
  }
  const sid=uid("sh");
  P.sheets.push({id:sid,name:d.name||("Sheet "+(P.sheets.length+1)),w:d.w,h:d.h});
  saveSheetImage(sid,d);UI.sheetId=sid;
}
async function importSelectedPdfPages(){
  const pend=UI.pdfPending;if(!pend||!pend.selected.size)return toast("Pick at least one page.");
  const pages=[...pend.selected].sort((a,b)=>a-b);
  UI.pdfPending=null;UI.drawStatus={busy:true,msg:"Importing "+pages.length+" PDF pages…"};render();
  try{
    const P=ensureProject();if(P.sample)P.sample=false;
    for(const pNo of pages){
      const c=await pdfPageToCanvas(pend.pdf,pNo);
      const d=await storableDrawing(c);
      d.name=pend.name+" · Page "+pNo;
      applyImportedSheet(d,null);
    }
    UI.drawStatus={msg:pages.length+" sheets saved. Open Plan → Edit layout to mark elements.",goEdit:true};render();
  }catch(e){UI.drawStatus={err:true,msg:"PDF import failed: "+(e.message||e)};render()}
}
function removeSheet(sid){
  const P=S.project;if(!P)return;
  const idx=P.sheets.findIndex(s=>s.id===sid);if(idx<0)return;
  P.sheets.splice(idx,1);
  P.elements=(P.elements||[]).filter(e=>e.sheetId!==sid);
  delete S.sheetImages[sid];
  if(S.pid)kvDel("img:"+S.pid+":"+sid);
  if(UI.sheetId===sid)UI.sheetId=P.sheets[0]?P.sheets[0].id:null;
  saveProject(true);render();toast("Sheet removed");
}

/* ---------- BOQ ---------- */
async function onBoqFile(file){
  if(!file)return;ensureProject();UI.boqFound=null;
  UI.boqStatus={busy:true,msg:"Reading "+file.name+"…"};render();
  try{
    if(/^image\//.test(file.type))throw new Error("Photos of a BOQ can't be read. Use an Excel (.xlsx, .xls) or CSV file.");
    const rows=await readSheet(file);
    if(!rows.length)throw new Error("The file has no rows.");
    const items=heuristicBoq(rows);
    if(!items.length)throw new Error("No priced lines were found. Check that the sheet has Description, Quantity, Unit cost and Amount columns.");
    setBoqFound({items},"the BOQ reader");
  }catch(e){UI.boqStatus={err:true,msg:"Could not read the BOQ: "+((e&&e.message)||e)};render()}
}
function setBoqFound(out,by){
  const items=(out&&Array.isArray(out.items)?out.items:[]).map((o,i)=>{
    let cat=String(o.cat||"other").toLowerCase().replace(/[\s_-]/g,"");
    if(cat==="gradebeam")cat="tiebeam";if(cat==="doorswindows")cat="doors_windows";
    if(!TYPES[cat]&&!TRADES[cat])cat="other";
    let act=String(o.act||"");const t=TYPES[cat]||TRADES[cat];if(!t||!t.acts.includes(act))act="";
    const qty=num(o.qty),rate=num(o.rate);let amount=num(o.amount);if(!amount&&qty&&rate)amount=Math.round(qty*rate*100)/100;
    return {id:uid("b"),no:String(o.no??i+1),desc:String(o.desc||"").slice(0,200),unit:String(o.unit||""),qty,rate,amount,cat,act,pct:0};
  }).filter(l=>l.desc&&(l.amount||l.qty));
  if(!items.length){UI.boqStatus={err:true,msg:"No priced lines were found in that file."};render();return}
  UI.boqFound={items,currency:out.currency||"",by};UI.boqStatus=null;render();
}
async function readSheet(file){
  try{
    await loadScript("vendor/xlsx.full.min.js");
    const wb=XLSX.read(new Uint8Array(await file.arrayBuffer()),{type:"array"});
    let best=[];for(const n of wb.SheetNames){const r=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:""}).filter(r=>r.some(c=>String(c).trim()));if(r.length>best.length)best=r}
    return best;
  }catch(e){
    if(!/\.(csv|txt)$/i.test(file.name))throw e;
    const txt=await file.text();return txt.split(/\r?\n/).filter(Boolean).map(parseCsvLine);
  }
}
function parseCsvLine(s){const out=[];let cur="",q=false;for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='"'&&s[i+1]==='"'){cur+='"';i++}else if(c==='"')q=false;else cur+=c}else if(c==='"')q=true;else if(c===","){out.push(cur);cur=""}else cur+=c}out.push(cur);return out}
function classify(desc){
  const d=desc.toLowerCase();let cat="other",act="";
  if(/tie ?beam|grade ?beam|\btb\b|\bgb\b/.test(d))cat="tiebeam";
  else if(/footing|\bftg|foundation|excavat|backfill/.test(d))cat="footing";
  else if(/column|\bcol\b|pedestal/.test(d))cat="column";
  else if(/beam|girder/.test(d))cat="beam";
  else if(/carport|driveway|paver|grading|sitework/.test(d))cat="carport";
  else if(/slab/.test(d))cat="slab";
  else if(/\bchb\b|masonry|block ?wall|firewall|wall|plaster/.test(d))cat="wall";
  else if(/roof|truss|purlin|gutter|downspout|flashing/.test(d))cat="roofing";
  else if(/door|window|jamb|lockset|sliding glass/.test(d))cat="doors_windows";
  else if(/plumb|sanitary|water ?line|septic|catch ?basin|faucet|toilet|water closet/.test(d))cat="plumbing";
  else if(/electr|conduit|wiring|panel ?board|breaker|switch|outlet|light/.test(d))cat="electrical";
  else if(/ceiling|gypsum|ficem|metal furring|partition/.test(d))cat="ceiling";
  else if(/tile|tiling|grout|waterproof/.test(d))cat="tiling";
  else if(/paint|skimcoat|primer/.test(d))cat="painting";
  else if(/louver|baffle|facade|canopy|molding/.test(d))cat="facade";

  if(TYPES[cat]){
    if(/excavat/.test(d))act="Excavation";else if(/backfill/.test(d))act="Backfill";
    else if(/form ?work|forms\b|formwork/.test(d))act="Formwork";
    else if(/rebar|reinforc|steel bar|deformed|\bdb\b/.test(d))act="Rebar";
    else if(/concret|pour/.test(d))act="Concrete";
    else if(/plaster/.test(d))act="Plastering";else if(/\bchb\b|laying|masonry/.test(d))act="CHB laying";
  }else if(TRADES[cat]){
    if(/truss|purlin/.test(d))act="Truss & purlins";
    else if(/sheet|flashing|roof/.test(d))act="Roof sheets & flashing";
    else if(/gutter|downspout/.test(d))act="Gutter & downspout";
    else if(/frame|jamb/.test(d))act="Door frames & jambs";
    else if(/window|glass/.test(d))act="Windows & glass";
    else if(/door|lock/.test(d))act="Doors & locksets";
    else if(/septic|catch ?basin/.test(d))act="Septic / catch basin";
    else if(/fixture|toilet|faucet|test/.test(d))act="Fixtures & testing";
    else if(/water|drain|rough|pipe|plumb/.test(d))act="Water & drain rough-in";
    else if(/conduit|box/.test(d))act="Conduits & boxes";
    else if(/wir|panel|breaker/.test(d))act="Wiring & panel board";
    else if(/switch|outlet|light/.test(d))act="Switches, outlets & lights";
    else if(/framing|furring/.test(d))act="Metal framing";
    else if(/gypsum|ficem|board/.test(d))act="Gypsum / ficem board";
    else if(/putty|sand/.test(d))act="Putty & sanding";
    else if(/waterproof/.test(d))act="T&B waterproofing";
    else if(/grout|trim/.test(d))act="Grouting & trim";
    else if(/tile/.test(d))act="Floor & wall tiles";
    else if(/skimcoat|primer/.test(d))act="Skimcoat & primer";
    else if(/interior/.test(d))act="Interior coats";
    else if(/exterior/.test(d))act="Exterior coats";
    else if(/louver|baffle/.test(d))act="Sun-baffle louvers";
    else if(/canopy|molding/.test(d))act="Canopy & moldings";
    else if(/paver|slab|carport/.test(d))act="Carport slab & pavers";
    else if(/drainage|grading/.test(d))act="Drainage & grading";
  }
  const catDef=TYPES[cat]||TRADES[cat];
  if(!catDef||!catDef.acts.includes(act))act="";
  return {cat,act};
}
function heuristicBoq(rows){
  let hi=-1,col={};
  for(let i=0;i<Math.min(rows.length,30);i++){
    const r=rows[i].map(c=>String(c).toLowerCase().trim());
    const f=re=>r.findIndex(c=>re.test(c));
    const d=f(/desc|particular|scope|work item|item of work/);
    if(d>=0){hi=i;col={desc:d,no:f(/^(item|no\.?|item no\.?|#)$/),qty:f(/qty|quant/),unit:f(/^unit$|uom|^unit\b(?!.*(cost|price))/),rate:f(/rate|unit ?(cost|price)|u\.?p\.?$/),amount:f(/amount|total/)};break}
  }
  if(hi<0)return[];
  const out=[];
  for(const r of rows.slice(hi+1)){
    const desc=String(r[col.desc]??"").trim();
    if(!desc||/^(sub[\s-]?|grand\s+)?total\b|^total\s*[:\-–]?$/i.test(desc))continue;
    const qty=col.qty>=0?num(r[col.qty]):0,rate=col.rate>=0?num(r[col.rate]):0;let amount=col.amount>=0?num(r[col.amount]):0;
    if(!amount&&qty&&rate)amount=qty*rate;if(!amount&&!qty)continue;
    out.push({no:col.no>=0?r[col.no]:"",desc,unit:col.unit>=0?r[col.unit]:"",qty,rate,amount,...classify(desc)});
  }
  return out;
}
function applyBoq(){
  const p=ensureProject();p.boq=UI.boqFound.items;if(UI.boqFound.currency&&!p.currency)p.currency=UI.boqFound.currency;
  if(p.sample)p.sample=false;
  const boqTrades=new Set(p.boq.map(l=>l.cat).filter(c=>TRADES[c]));
  if(boqTrades.size){
    const cur=new Set(p.enabledTrades||[]);boqTrades.forEach(c=>cur.add(c));p.enabledTrades=[...cur];
  }
  UI.boqFound=null;saveProject(true);toast(p.boq.length+" BOQ lines saved. Weights updated.");render();
}
function deleteBoqLine(id){
  const P=S.project;if(!P||!P.boq)return;
  const idx=P.boq.findIndex(l=>l.id===id);if(idx<0)return;
  UI.lastBoqUndo={line:clone(P.boq[idx]),index:idx};
  P.boq.splice(idx,1);saveProject(true);render();
  toast("BOQ line removed",{label:"Undo",act:"undoBoq"});
}

/* ---------- report text / csv ---------- */
function reportText(PM){
  const P=PM.P,L=[];
  if(UI.reportScope==="unit"){
    const u=activeUnit(),M=PM.unitModels[u.id];
    L.push("LOT PROGRESS REPORT — "+unitTitle(u));L.push(P.name||"Project");L.push("As of "+fmtDate(today()));L.push("");
    L.push("OVERALL: "+pctTxt(M.overall)+" ("+M.stage+")");
    if(M.hasMoney)L.push("Accomplished: "+money(M.earned)+" of "+money(M.total));
    L.push("");L.push("BY PART / TRADE");
    M.parts.forEach(p=>L.push("  "+p.name.padEnd(20)+pctTxt(p.pct).padStart(7)+"   weight "+pctTxt(p.weight)));
    if(M.log.length){L.push("");L.push("RECENT WORK");M.log.slice(0,10).forEach(g=>L.push("  "+g.date+"  "+g.label+" "+g.act))}
    return L.join("\n");
  }
  L.push("PROJECT PROGRESS REPORT");L.push(P.name||"Project");if(P.location)L.push(P.location);
  L.push("As of "+fmtDate(today()));L.push("");
  L.push("OVERALL PROGRESS: "+pctTxt(PM.overall)+" ("+PM.doneUnits+" of "+PM.units.length+" lots complete)");
  if(PM.hasMoney)L.push("Accomplished: "+money(PM.totalEarned)+" of "+money(PM.totalContract));
  L.push("");L.push("BY LOT");
  PM.units.forEach(u=>{const m=PM.unitModels[u.id];L.push("  "+unitTitle(u).padEnd(16)+pctTxt(m.overall).padStart(7)+"   "+m.stage)});
  return L.join("\n");
}
function reportCsv(PM){
  const q=v=>{const s=String(v??"");return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
  const R=[["Scope","Unit","Item","Description","Amount","Progress %","Accomplished"]];
  R.push(["Project","All",PM.P.name||"","",PM.hasMoney?PM.totalContract.toFixed(2):"",(PM.overall*100).toFixed(2),PM.hasMoney?PM.totalEarned.toFixed(2):""]);
  PM.units.forEach(u=>{
    const m=PM.unitModels[u.id];
    R.push(["Lot",unitTitle(u),u.variant,m.stage,m.hasMoney?m.total.toFixed(2):"",(m.overall*100).toFixed(2),m.hasMoney?m.earned.toFixed(2):""]);
  });
  if(UI.reportScope==="unit"){
    const u=activeUnit(),m=PM.unitModels[u.id];
    m.lines.forEach(l=>R.push(["BOQ",unitTitle(u),l.no,l.desc,l.amt.toFixed(2),(l.p*100).toFixed(2),(l.amt*l.p).toFixed(2)]));
  }else{
    PM.rolledBoq.forEach(l=>R.push(["BOQ","All",l.no,l.desc,l.amt.toFixed(2),(l.p*100).toFixed(2),(l.amt*l.p).toFixed(2)]));
  }
  return R.map(r=>r.map(q).join(",")).join("\n");
}

/* ---------- rendering ---------- */
function bar(p){return `<div class="bar" role="img" aria-label="${pctTxt(p)}"><i class="${st(p)}" style="width:${(p*100).toFixed(1)}%"></i></div>`}
function unitSelectorHtml(PM){
  const u=activeUnit();if(!u)return "";
  const m=PM.unitModels[u.id],phCnt=unitPhotoCount(u.id);
  return `<div class="unitbar"><button class="btn navbtn" data-act="prevUnit" aria-label="Previous lot" ${PM.units.length<2?"disabled":""}>${ICON.prev}</button>
   <select id="unit-switch" aria-label="Active lot">${PM.units.map(x=>{const xm=PM.unitModels[x.id];return `<option value="${esc(x.id)}" ${x.id===u.id?"selected":""}>${esc(unitTitle(x))} · ${pctTxt(xm.overall,0)}</option>`}).join("")}</select>
   <button class="btn navbtn" data-act="nextUnit" aria-label="Next lot" ${PM.units.length<2?"disabled":""}>${ICON.next}</button>
   ${u.mirror?`<span class="badge mirror">Mirrored</span>`:""}<span class="badge ${st(m.overall)}">${esc(m.stage)}</span>
   <button class="cam-btn ${phCnt?"has":""}" data-open-photos="lot|||" aria-label="Site photos for ${esc(unitTitle(u))}">${ICON.cam}${phCnt?`<span>${phCnt}</span>`:""}</button></div>`;
}
function render(){
  const PM=computeProject();
  const P=S.project;
  $("#pname").textContent=P?P.name||"Untitled project":"SiteTrack";
  const syncTxt=S.mode==="device"?(navigator.onLine===false?"Offline · saved on this phone":"Saved on this phone"):"Loading…";
  const subExtra=UI.edit&&P&&P.units&&P.units.length>1?`<span>· Editing house model (${P.units.length} lots)</span>`:(P&&P.location?`<span>· ${esc(P.location)}</span>`:"");
  $("#psub").innerHTML=`<span class="sync ${S.mode}"><i></i>${syncTxt}</span>${subExtra}`;
  const u=activeUnit(),uM=u?PM.unitModels[u.id]:null;
  const hasContent=P&&((P.elements&&P.elements.length)||(P.boq&&P.boq.length)||(P.enabledTrades&&P.enabledTrades.length));
  $("#povr").textContent=hasContent?pctTxt(PM.overall):"–";
  const editing=UI.edit&&UI.view==="plan"&&!!P;$("#overall").hidden=editing;$("#hdone").hidden=!editing;
  $("#samplebar").innerHTML=P&&P.sample?`<div class="samplebar"><div class="wrap"><span>This is a <b>sample 57 sqm townhouse project</b>. Replace the sheets and BOQ with your own files or start a new project.</span><button class="linkbtn" data-go="setup">Import my project</button></div></div>`:"";
  document.querySelectorAll("nav.tabs a").forEach(a=>a.setAttribute("aria-current",a.dataset.v===UI.view?"page":"false"));
  const v=$("#view");
  const typing=v.contains(document.activeElement)&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if(!S.ready){v.dataset.k="";v.innerHTML=`<div class="panel empty"><span class="spin"></span><p class="muted">Loading project…</p></div>`;return}
  if(!(typing&&UI.view==="setup")){
    if(UI.view==="plan")renderPlan(PM);
    else{
      v.dataset.k="";
      if(UI.view==="units")v.innerHTML=renderUnits(PM);
      else if(UI.view==="checklist")v.innerHTML=renderChecklist(PM);
      else if(UI.view==="report")v.innerHTML=renderReport(PM);
      else v.innerHTML=renderSetup(PM);
    }
  }
  renderSheet(uM);renderDock();renderMore();renderModal();layoutVars();hydratePhotos();
}
function emptyState(){
  return `<div class="panel empty"><h2>Start a housing project</h2><p class="muted">Import your floor plans and BOQ once for the house model, stamp out your blocks and lots, then tick work on site offline on Android.</p><div class="row" style="justify-content:center"><button class="btn primary" data-go="setup">Import sheets and BOQ</button><button class="btn" data-act="loadSample">Try 57 sqm townhouse sample</button></div></div>`;
}

/* ---------- units view (blocks, lots & milestones) ---------- */
function renderUnits(PM){
  if(!S.project)return emptyState();
  const P=S.project,uActive=activeUnit();
  const blocks=["all",...PM.byBlock.keys()];
  const filtered=PM.units.filter(u=>{
    if(UI.blockFilter!=="all"&&(u.block||"Unassigned")!==UI.blockFilter)return false;
    if(UI.stageFilter!=="all"&&PM.unitModels[u.id].stage!==UI.stageFilter)return false;
    return true;
  });
  let h=`<div class="panel"><div class="spread"><div><span class="eyebrow">Subdivision overview</span><h2>${PM.units.length} ${PM.units.length===1?"lot":"lots"} · ${pctTxt(PM.overall)}</h2></div>
   <div class="row"><button class="btn primary sm" data-act="openLotModal">${ICON.plus}Add lots</button></div></div>
   ${PM.hasMoney?`<div class="small muted" style="margin-top:6px">Accomplished <b class="num">${money(PM.totalEarned)}</b> of <b class="num">${money(PM.totalContract)}</b> · ${PM.doneUnits} of ${PM.units.length} complete</div>`:""}
   ${PM.milestones.length?`<div class="milestones" style="margin-top:10px">${PM.milestones.map(ms=>`<div class="ms"><b>${ms.count}/${PM.units.length}</b><span>${esc(ms.label)}</span></div>`).join("")}</div>`:""}</div>`;

  const daysSinceBackup=P.lastBackupAt?(Date.now()-P.lastBackupAt)/86400000:Infinity;
  const anyWork=PM.units.some(u=>PM.unitModels[u.id].overall>0);
  if(anyWork&&daysSinceBackup>7&&!P.sample){
    h+=`<div class="warnbox"><div class="spread"><span>${P.lastBackupAt?"Last backup was "+Math.floor(daysSinceBackup)+" days ago.":"No backup exported yet."} Export a file so phone changes aren't lost.</span><button class="btn sm" data-act="exportBackup">Back up now</button></div></div>`;
  }

  h+=`<div class="row">
   <select id="f-block" aria-label="Filter by block" class="btn sm">${blocks.map(b=>`<option value="${esc(b)}" ${UI.blockFilter===b?"selected":""}>${b==="all"?"All blocks":esc(b)}</option>`).join("")}</select>
   <select id="f-stage" aria-label="Filter by stage" class="btn sm"><option value="all" ${UI.stageFilter==="all"?"selected":""}>All stages</option>${STAGES.map(s=>`<option value="${esc(s)}" ${UI.stageFilter===s?"selected":""}>${esc(s)}</option>`).join("")}</select>
  </div>`;

  h+=`<div class="lotgrid">${filtered.map(u=>{
    const m=PM.unitModels[u.id],isCur=uActive&&uActive.id===u.id,phCnt=unitPhotoCount(u.id);
    return `<div class="lotcard ${isCur?"active":""}">
      <div class="lothead"><div><div class="lotname">${esc(unitTitle(u))}</div><div class="small muted">${esc(u.variant||"Standard")}</div></div><span class="lotpct">${pctTxt(m.overall,0)}</span></div>
      ${bar(m.overall)}
      <div class="lotmeta"><span class="badge ${st(m.overall)}">${esc(m.stage)}</span>${u.mirror?`<span class="badge mirror">Mirrored</span>`:""}${phCnt?`<span class="badge">${phCnt} photo${phCnt>1?"s":""}</span>`:""}</div>
      <div class="lotactions"><button class="btn" data-pick-unit="${esc(u.id)}" data-dest="plan">Plan</button><button class="btn" data-pick-unit="${esc(u.id)}" data-dest="checklist">Tasks</button>${PM.units.length>1?`<button class="btn iconbtn danger" data-delunit="${esc(u.id)}" aria-label="Remove ${esc(unitTitle(u))}">×</button>`:""}</div>
    </div>`;
  }).join("")}</div>`;
  if(!filtered.length)h+=`<div class="panel small muted">No lots match that filter.</div>`;
  return h;
}

/* ---------- plan & edit mode ---------- */
const HIST={undo:[],redo:[]};
const G={ptrs:new Map(),mode:null,act:null,raf:0,snap:null,prev:null,pz:null,nudged:false};
const LABEL_NAMES=["Name and %","Name only","Hidden"];
const findEl=id=>((S.project&&S.project.elements)||[]).find(e=>e.id===id);
const isLine=e=>TYPES[e.type].shape==="line";
const activeSheetInfo=()=>{const sh=activeSheet();const img=sh&&S.sheetImages[sh.id];return {sh,img,w:(img&&img.w)||(sh&&sh.w)||1000,h:(img&&img.h)||(sh&&sh.h)||1000,src:(img&&img.src)||""}};
const vbH=()=>{const d=activeSheetInfo();return 1000*d.h/d.w};
function unit(){const s=$("#svg");const w=s?s.getBoundingClientRect().width:0;return 1000/Math.max(w||360,50)}
const IC={
  undo:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/></svg>',
  redo:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/></svg>',
  trash:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  x:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  more:'<svg class="icon" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  arrow:r=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${r}deg)"><path d="M12 19V5M6 11l6-6 6 6"/></svg>`,
  fit:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  straight:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 16L20 8" stroke-dasharray="2 3" opacity=".6"/><path d="M4 12h16"/></svg>',
};
function toolIcon(t){
  const a='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
  return {
    select:a+'<path d="M6 3l12 9-5.5 1.2L15 19l-2.5 1-2.5-5.8L6 18z" fill="currentColor" fill-opacity=".2"/></svg>',
    footing:a+'<rect x="4" y="4" width="16" height="16" stroke-dasharray="3.5 2.5"/><rect x="9.5" y="9.5" width="5" height="5" fill="currentColor"/></svg>',
    column:a+'<rect x="7" y="7" width="10" height="10" fill="currentColor"/></svg>',
    tiebeam:a+'<path d="M3 12h18" stroke-width="3.5"/></svg>',
    beam:a+'<path d="M3 9h18M3 15h18"/></svg>',
    slab:a+'<rect x="3" y="5" width="18" height="14" fill="currentColor" fill-opacity=".25"/></svg>',
    wall:a+'<path d="M3 12h18" stroke-width="5" stroke-dasharray="4 2.5"/></svg>',
  }[t];
}

function snapshotEls(){return {els:clone(S.project.elements||[]),prog:clone(S.progressByUnit)}}
function pushUndo(){HIST.undo.push(snapshotEls());if(HIST.undo.length>80)HIST.undo.shift();HIST.redo.length=0}
function applySnapshot(s){S.project.elements=s.els;S.progressByUnit=s.prog;if(UI.sel&&!findEl(UI.sel))UI.sel=null;UI.pending=null;saveProject(true);render()}
function undo(){if(!HIST.undo.length)return toast("Nothing to undo");HIST.redo.push(snapshotEls());applySnapshot(HIST.undo.pop())}
function redo(){if(!HIST.redo.length)return toast("Nothing to redo");HIST.undo.push(snapshotEls());applySnapshot(HIST.redo.pop())}

function enterEdit(){
  UI.edit=true;UI.sel=null;UI.pending=null;UI.more=false;UI.layers=new Set(ORDER);
  const sh=activeSheet();
  const shEls=(S.project&&S.project.elements||[]).filter(e=>!sh||e.sheetId===sh.id);
  UI.addType=shEls.length?null:"footing";
  HIST.undo.length=0;HIST.redo.length=0;
  pushOverlayState("edit");
}
function leaveEdit(fromPop){
  UI.edit=false;UI.sel=null;UI.pending=null;UI.addType=null;UI.more=false;
  HIST.undo.length=0;HIST.redo.length=0;G.ptrs.clear();G.mode=null;G.act=null;G.snap=null;G.prev=null;hideLoupe();
  if(!fromPop)popOverlayIf("edit");
}
function defaultSize(type){
  const d=activeSheetInfo(),t=TYPES[type];
  const same=(S.project.elements||[]).filter(e=>e.type===type);
  const last=UI.lastSize[type]||(same.length?{w:same[same.length-1].w,h:same[same.length-1].h}:null);
  return last?{w:last.w,h:last.h}:{w:t.w,h:t.w*(d.w/d.h)};
}
function addEl(type,pt,pt2,label){
  const sh=activeSheet();if(!sh)return null;
  pushUndo();const P=S.project;P.elements=P.elements||[];const t=TYPES[type];
  const e={id:uid(),sheetId:sh.id,type,label:label||nextLabel(type),x:pt.x,y:pt.y};
  if(t.shape==="box"){const z=defaultSize(type);e.w=z.w;e.h=z.h}else{e.x2=pt2.x;e.y2=pt2.y}
  P.elements.push(e);UI.sel=e.id;UI.layers.add(type);saveProject();return e;
}
function distSeg(px,py,x1,y1,x2,y2){
  const dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy;let t=l2?((px-x1)*dx+(py-y1)*dy)/l2:0;t=Math.max(0,Math.min(1,t));
  return Math.hypot(px-(x1+t*dx),py-(y1+t*dy));
}
function sheetElements(shId){
  return (S.project&&S.project.elements||[]).filter(e=>TYPES[e.type]&&(!shId||e.sheetId===shId));
}
function hitTest(pt){
  const sh=activeSheet();
  const u=unit(),VW=1000,VH=vbH(),px=pt.x*VW,py=pt.y*VH,pad=20*u,pr={};
  DRAW_ORDER.forEach((c,i)=>pr[c]=i);
  const out=[];
  for(const e of sheetElements(sh&&sh.id)){
    if(!UI.layers.has(e.type))continue;
    let d;
    if(isLine(e)){d=distSeg(px,py,e.x*VW,e.y*VH,e.x2*VW,e.y2*VH);if(d>pad)continue}
    else{
      const w=e.w*VW,h=e.h*VH,dx=Math.abs(px-e.x*VW),dy=Math.abs(py-e.y*VH),hw=Math.max(w/2,pad),hh=Math.max(h/2,pad);
      if(dx>hw||dy>hh)continue;
      if(Math.min(w,h)>pad*4&&e.id!==UI.sel&&dx<w/2-pad&&dy<h/2-pad)continue;
      d=Math.hypot(dx/hw,dy/hh)*pad;
    }
    out.push({e,d,p:pr[e.type]});
  }
  out.sort((a,b)=>b.p-a.p||a.d-b.d);
  return out.map(o=>o.e);
}
function snapPt(pt,o){
  o=o||{};const sh=activeSheet(),VW=1000,VH=vbH(),thr=14*unit();
  const pts=[];
  for(const e of sheetElements(sh&&sh.id)){
    if(e.id===o.exclude)continue;
    pts.push({x:e.x,y:e.y,box:!isLine(e),type:e.type});
    if(e.x2!=null)pts.push({x:e.x2,y:e.y2,box:false,type:e.type});
  }
  let best=thr,a=null;
  for(const p of pts){
    if(p.box&&o.type&&p.type===o.type)continue;
    const dd=Math.hypot((p.x-pt.x)*VW,(p.y-pt.y)*VH);if(dd<best){best=dd;a=p}
  }
  if(a)return {x:a.x,y:a.y,anchor:true,gx:null,gy:null};
  const r={x:pt.x,y:pt.y,gx:null,gy:null};let lockX=false,lockY=false;
  if(o.from){
    const dx=(pt.x-o.from.x)*VW,dy=(pt.y-o.from.y)*VH;
    if(Math.hypot(dx,dy)>thr*1.5){const ang=Math.atan2(Math.abs(dy),Math.abs(dx));
      if(ang<.09){r.y=o.from.y;r.gy=r.y;lockY=true}else if(ang>Math.PI/2-.09){r.x=o.from.x;r.gx=r.x;lockX=true}}
  }
  let bx=thr,by=thr;
  for(const p of pts){
    const ddx=Math.abs(p.x-pt.x)*VW,ddy=Math.abs(p.y-pt.y)*VH;
    if(!lockX&&ddx<bx){bx=ddx;r.x=p.x;r.gx=p.x}
    if(!lockY&&ddy<by){by=ddy;r.y=p.y;r.gy=p.y}
  }
  return r;
}

/* zoom */
function setZoomRaw(z){UI.zoom=clamp(z,.25,8);const st=$("#stage");if(st)st.style.width=(UI.zoom*100)+"%"}
function zoomAt(z,cx,cy){
  const wrap=$("#stagewrap"),st=$("#stage");if(!wrap)return;
  const r=wrap.getBoundingClientRect();if(cx==null){cx=r.left+r.width/2;cy=r.top+r.height/2}
  const fx=(wrap.scrollLeft+cx-r.left)/st.offsetWidth,fy=(wrap.scrollTop+cy-r.top)/st.offsetHeight;
  setZoomRaw(z);
  wrap.scrollLeft=fx*st.offsetWidth-(cx-r.left);wrap.scrollTop=fy*st.offsetHeight-(cy-r.top);
  scheduleOverlay();
}
function zoomBtn(dir){
  const wrap=$("#stagewrap");if(!wrap)return;
  if(dir===0){const fit=clamp(Math.min(1,wrap.clientHeight/(wrap.clientWidth*vbH()/1000)),.25,1);setZoomRaw(fit);wrap.scrollLeft=0;wrap.scrollTop=0;scheduleOverlay();return}
  zoomAt(UI.zoom*(dir>0?1.5:1/1.5));
}
function scheduleOverlay(){if(G.raf)return;G.raf=requestAnimationFrame(()=>{G.raf=0;const u=activeUnit();drawOverlay(u?computeUnit(u.id):computeUnit("u1"))})}
function layoutVars(){
  const root=document.documentElement.style,dock=$("#editdock"),hd=document.querySelector("header.top");
  root.setProperty("--dock-h",(UI.edit&&dock&&!dock.hidden?dock.offsetHeight:0)+"px");
  root.setProperty("--top-h",(hd?hd.offsetHeight:60)+14+"px");
}

/* loupe */
function showLoupe(cx,cy,pt){
  const L=$("#loupe"),svg=$("#svg"),d=activeSheetInfo();if(!L||!svg||!d.src||!pt)return;
  const r=svg.getBoundingClientRect(),k=3,size=112,key=d.src.length+":"+d.src.slice(-30);
  if(L.dataset.k!==key){L.style.backgroundImage='url("'+d.src+'")';L.dataset.k=key}
  L.style.backgroundSize=(r.width*k)+"px "+(r.height*k)+"px";
  L.style.backgroundPosition=(-(pt.x*r.width*k-size/2))+"px "+(-(pt.y*r.height*k-size/2))+"px";
  const hb=document.querySelector("header.top").getBoundingClientRect().bottom;
  let top=cy-size-50;if(top<hb+4)top=cy+50;
  L.style.left=clamp(cx-size/2,6,innerWidth-size-6)+"px";L.style.top=top+"px";L.hidden=false;
}
function hideLoupe(){const L=$("#loupe");if(L)L.hidden=true}

/* render plan */
function renderPlan(PM){
  const v=$("#view");
  const sh=activeSheet(),u=activeUnit();
  if(!S.project||(!sh&&!(S.project.elements||[]).length)){v.dataset.k="";v.innerHTML=emptyState();return}
  const M=PM.unitModels[u.id];
  const d=activeSheetInfo();
  const mirror=!UI.edit&&!!(u&&u.mirror);
  const key="plan|"+(sh?sh.id:"none")+"|"+(mirror?"M":"N")+"|"+(d.src?d.src.length+":"+d.src.slice(-30):"none");
  if(v.dataset.k!==key){
    v.dataset.k=key;
    const vh=Math.round(1000*d.h/d.w);
    const imgAttrs=mirror?'transform="translate(1000,0) scale(-1,1)"':"";
    v.innerHTML=`<div id="unitbar-plan"></div><div class="sheetsbar" id="sheetsbar"></div>
    <div class="planbar" id="planbar"></div>
    <div class="stagebox"><div class="stagewrap" id="stagewrap"><div class="stage" id="stage"><svg id="svg" viewBox="0 0 1000 ${vh}" aria-label="Drawing with progress overlay">
    ${d.src?`<image href="${esc(d.src)}" x="0" y="0" width="1000" height="${vh}" preserveAspectRatio="none" ${imgAttrs}/>`:`<rect width="1000" height="${vh}" fill="#fff"/>`}
    <g class="ov" id="ov"></g></svg></div></div>
    <div class="zoomfab" id="zoomfab"><button class="btn" data-zoom="1" aria-label="Zoom in">+</button><button class="btn" data-zoom="-1" aria-label="Zoom out">−</button><button class="btn" data-zoom="0" aria-label="Fit drawing to screen">${IC.fit}</button></div>
    <div id="edittip"></div></div>
    <div class="legend"><span><i style="background:var(--ov-none);opacity:.6"></i>Not started</span><span><i style="background:var(--ov-prog)"></i>In progress</span><span><i style="background:var(--ov-done)"></i>Complete</span><span class="muted">Tap an element to update its checklist.</span></div>
    <div id="planinfo"></div>`;
    bindStage();
  }
  setZoomRaw(UI.zoom);
  $("#stagewrap").classList.toggle("editing",UI.edit);
  $("#unitbar-plan").innerHTML=unitSelectorHtml(PM);
  const sheets=S.project.sheets||[];
  $("#sheetsbar").innerHTML=sheets.map(s=>`<button class="chip" aria-pressed="${sh&&s.id===sh.id}" data-sheetpick="${esc(s.id)}">${esc(s.name)}</button>`).join("")+`<button class="chip" data-go="setup">+ Sheet</button>`;

  const shEls=sheetElements(sh&&sh.id);
  const present=ORDER.filter(c=>shEls.some(e=>e.type===c));
  $("#planbar").innerHTML=`<div class="layers">${present.map(c=>`<button class="chip" aria-pressed="${UI.layers.has(c)}" data-layer="${c}"><span class="dot"></span>${TYPES[c].name}</button>`).join("")}</div>
   <div class="row"><div class="zoom"><button class="btn" data-zoom="1" aria-label="Zoom in">+</button><button class="btn" data-zoom="-1" aria-label="Zoom out">−</button><button class="btn" data-zoom="0" aria-label="Fit">${IC.fit}</button></div>
   <button class="chip" data-act="cycleLabels">Labels: ${LABEL_NAMES[UI.labels]}</button>
   <button class="btn" data-act="toggleEdit">${ICON.edit}Edit layout</button></div>`;
  drawOverlay(M);
  $("#planinfo").innerHTML=M.els.length?`<div class="catgrid">${M.parts.filter(p=>p.kind==="el").map(p=>`<button class="cat" data-go="checklist" data-open="${p.key}"><div class="spread"><span class="eyebrow">${p.name}</span><b>${pctTxt(p.pct,0)}</b></div>${bar(p.pct)}<span class="small muted">${p.done} of ${p.count} complete</span></button>`).join("")}</div>`
    :`<div class="panel small muted">No elements marked on this sheet yet. Tap <b>Edit layout</b>, pick a type (Footing, Column, Tie beam…), then tap the drawing to place each one.</div>`;
}

function drawOverlay(M){
  const g=$("#ov");if(!g)return;
  const d=activeSheetInfo(),sh=d.sh,uActive=activeUnit(),mirror=!UI.edit&&!!(uActive&&uActive.mirror);
  const VW=1000,VH=1000*d.h/d.w,u=unit();
  const mx=x=>mirror?1-x:x;
  g.style.setProperty("--tw",(3.5*u).toFixed(2)+"px");
  const col={done:"var(--ov-done)",prog:"var(--ov-prog)",none:"var(--ov-none)"};
  const fs=(12*u).toFixed(2),mode=UI.edit?(UI.labels===2?2:1):UI.labels;
  const handle=(h,x,y)=>`<circle data-h="${h}" cx="${x}" cy="${y}" r="${18*u}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${8*u}" fill="var(--ov-sel)" stroke="#fff" stroke-width="${2.5*u}" pointer-events="none"/>`;
  let s="";
  for(const c of DRAW_ORDER){
    if(!UI.layers.has(c))continue;
    const dim=UI.edit&&UI.addType&&c!==UI.addType;
    s+=`<g opacity="${dim?.4:1}">`;
    for(const e of (M.byCat[c]||[]).filter(el=>!sh||el.sheetId===sh.id)){
      const p=M.elPct[e.id],k=st(p),cl=col[k],sel=UI.edit&&UI.sel===e.id;
      const lbl=mode===2?"":esc(e.label)+(mode===0?" "+pctTxt(p,0):"");
      if(TYPES[c].shape==="line"){
        const x1=mx(e.x)*VW,y1=e.y*VH,x2=mx(e.x2)*VW,y2=e.y2*VH,sw=c==="wall"?16:12;
        const len=Math.hypot(x2-x1,y2-y1)||1;let nx=-(y2-y1)/len,ny=(x2-x1)/len;if(ny<-1e-6||(Math.abs(ny)<1e-6&&nx<0)){nx=-nx;ny=-ny}
        s+=`<g class="el" data-id="${esc(e.id)}"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="${Math.max(34,40*u)}"/>
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${cl}" stroke-width="${sw}" stroke-linecap="butt" opacity="${k==="none"?.45:.72}" ${c==="wall"?'stroke-dasharray="18 6"':""}/>
        ${sel?`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--ov-sel)" stroke-width="${2.5*u}" stroke-dasharray="${7*u} ${5*u}"/>`:""}
        ${lbl?`<text x="${(x1+x2)/2+nx*(14*u+sw/2)}" y="${(y1+y2)/2+ny*(14*u+sw/2)+4*u}" text-anchor="middle" font-size="${fs}" fill="#1a232c">${lbl}</text>`:""}</g>`;
      }else{
        const w=e.w*VW,h=e.h*VH,x=mx(e.x)*VW-w/2,y=e.y*VH-h/2,isCol=c==="column";
        s+=`<g class="el" data-id="${esc(e.id)}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${cl}" fill-opacity="${isCol?(k==="none"?.35:.85):c==="slab"?.16:(k==="none"?.12:.3)}" stroke="${cl}" stroke-width="${isCol?3:4}" ${k==="none"&&!isCol?'stroke-dasharray="10 6"':""}/>
        ${sel?`<rect x="${x-5*u}" y="${y-5*u}" width="${w+10*u}" height="${h+10*u}" fill="none" stroke="var(--ov-sel)" stroke-width="${2.5*u}" stroke-dasharray="${7*u} ${5*u}"/>`:""}
        ${lbl?(isCol?`<text x="${x+w+5*u}" y="${y-4*u}" font-size="${fs}" fill="#1a232c">${lbl}</text>`:`<text x="${x+w/2}" y="${y+h+16*u}" text-anchor="middle" font-size="${fs}" fill="#1a232c">${lbl}</text>`):""}</g>`;
      }
    }
    s+=`</g>`;
  }
  if(UI.edit){
    const sel=!UI.addType&&UI.sel&&findEl(UI.sel);
    if(sel&&(!sh||sel.sheetId===sh.id)){
      if(isLine(sel))s+=handle("p1",sel.x*VW,sel.y*VH)+handle("p2",sel.x2*VW,sel.y2*VH);
      else{
        const w=sel.w*VW,h=sel.h*VH,x=sel.x*VW,y=sel.y*VH,o=8*u;
        s+=handle("rs",x+w/2+o,y+h/2+o);
        if(w>70*u&&h>70*u)s+=handle("rw",x+w/2+o,y)+handle("rh",x,y+h/2+o);
      }
    }
    const sn=G.snap;
    if(sn){
      if(sn.gx!=null)s+=`<line x1="${sn.gx*VW}" y1="0" x2="${sn.gx*VW}" y2="${VH}" stroke="var(--ov-sel)" stroke-width="${1.5*u}" stroke-dasharray="${6*u} ${5*u}" opacity=".75"/>`;
      if(sn.gy!=null)s+=`<line x1="0" y1="${sn.gy*VH}" x2="${VW}" y2="${sn.gy*VH}" stroke="var(--ov-sel)" stroke-width="${1.5*u}" stroke-dasharray="${6*u} ${5*u}" opacity=".75"/>`;
      if(sn.anchor)s+=`<circle cx="${sn.x*VW}" cy="${sn.y*VH}" r="${12*u}" fill="none" stroke="var(--ov-sel)" stroke-width="${2.5*u}"/>`;
    }
    if(G.prev)s+=`<line x1="${G.prev.a.x*VW}" y1="${G.prev.a.y*VH}" x2="${G.prev.b.x*VW}" y2="${G.prev.b.y*VH}" stroke="var(--ov-sel)" stroke-width="${4*u}" stroke-dasharray="${9*u} ${6*u}"/><circle cx="${G.prev.a.x*VW}" cy="${G.prev.a.y*VH}" r="${6*u}" fill="var(--ov-sel)"/><circle cx="${G.prev.b.x*VW}" cy="${G.prev.b.y*VH}" r="${6*u}" fill="var(--ov-sel)"/>`;
    if(UI.pending)s+=`<circle cx="${UI.pending.x*VW}" cy="${UI.pending.y*VH}" r="${9*u}" fill="var(--ov-sel)" stroke="#fff" stroke-width="${2.5*u}"/>`;
  }
  g.innerHTML=s;
}
function svgPt(ev){const svg=$("#svg"),pt=svg.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;const p=pt.matrixTransform(svg.getScreenCTM().inverse());return {x:clamp(p.x/1000),y:clamp(p.y/vbH())}}

/* gestures */
function blurLabel(){const a=document.activeElement;if(a&&a.id==="sel-label")a.blur()}
function pinchState(){const [a,b]=[...G.ptrs.values()];return {cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)||1}}
function startPinch(){
  const s=pinchState(),wrap=$("#stagewrap"),st=$("#stage"),r=wrap.getBoundingClientRect();
  G.mode="pinch";G.pz={d:s.d,z:UI.zoom,fx:(wrap.scrollLeft+s.cx-r.left)/st.offsetWidth,fy:(wrap.scrollTop+s.cy-r.top)/st.offsetHeight};
}
function doPinch(){
  const s=pinchState(),wrap=$("#stagewrap"),st=$("#stage");
  setZoomRaw(G.pz.z*s.d/G.pz.d);const r=wrap.getBoundingClientRect();
  wrap.scrollLeft=G.pz.fx*st.offsetWidth-(s.cx-r.left);wrap.scrollTop=G.pz.fy*st.offsetHeight-(s.cy-r.top);
  scheduleOverlay();
}
function cancelAct(){
  const a=G.act;G.act=null;
  if(a&&a.kind==="drag"&&a.pushed){const e=findEl(a.id);if(e)Object.assign(e,a.orig);HIST.undo.pop()}
  hideLoupe();G.snap=null;G.prev=null;
}
function onDown(ev){
  if(!UI.edit)return;
  if(ev.target.closest&&ev.target.closest(".zoomfab,.tipcard"))return;
  if(ev.pointerType==="mouse"&&ev.button!==0)return;
  ev.preventDefault();blurLabel();
  const wrap=$("#stagewrap");
  G.ptrs.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
  try{wrap.setPointerCapture(ev.pointerId)}catch(e){}
  if(G.ptrs.size>=2){cancelAct();startPinch();return}
  if(G.mode==="after-pinch")return;
  G.mode="one";
  const pt=svgPt(ev),t=UI.addType&&TYPES[UI.addType];
  const a={sx:ev.clientX,sy:ev.clientY,moved:false,pt,s0:{l:wrap.scrollLeft,t:wrap.scrollTop}};
  const hnd=ev.target.closest&&ev.target.closest("[data-h]"),cur=UI.sel&&findEl(UI.sel);
  if(hnd&&cur){a.kind="drag";a.h=hnd.dataset.h;a.id=cur.id;a.orig={...cur}}
  else if(t&&t.shape==="line"){
    a.kind="draw";
    if(UI.pending){a.start=UI.pending;a.fromPending=true;a.end=snapPt(pt,{from:UI.pending})}
    else{a.start=snapPt(pt,{});a.end=a.start}
    G.snap=a.end;G.prev={a:a.start,b:a.end};
  }else{
    const hits=hitTest(pt),list=t?hits.filter(e=>e.type===UI.addType):hits;
    if(!list.length){
      a.kind="pan";a.place=!!t;
      if(a.place){a.snap=snapPt(pt,{type:UI.addType});G.snap=a.snap}
    }else{
      const target=cur&&list.includes(cur)?cur:list[0];
      a.kind="drag";a.h="move";a.id=target.id;a.orig={...target};a.wasSel=UI.sel===target.id;a.list=list;
      UI.sel=target.id;renderDock();
    }
  }
  G.act=a;
  if(a.kind==="draw"||(a.kind==="drag"&&a.h!=="move")||a.place){
    showLoupe(ev.clientX,ev.clientY,a.end||a.snap||pt);
  }
  scheduleOverlay();
}
function onMove(ev){
  const p=G.ptrs.get(ev.pointerId);if(!p)return;p.x=ev.clientX;p.y=ev.clientY;
  if(G.mode==="pinch"){doPinch();return}
  const a=G.act;if(!a)return;
  if(!a.moved&&Math.hypot(ev.clientX-a.sx,ev.clientY-a.sy)<8)return;
  a.moved=true;
  const pt=svgPt(ev),wrap=$("#stagewrap");
  if(a.kind==="pan"){hideLoupe();G.snap=null;wrap.scrollLeft=a.s0.l-(ev.clientX-a.sx);wrap.scrollTop=a.s0.t-(ev.clientY-a.sy);scheduleOverlay();return}
  if(a.kind==="draw"){a.end=snapPt(pt,{from:a.start});G.snap=a.end;G.prev={a:a.start,b:a.end};showLoupe(ev.clientX,ev.clientY,a.end);scheduleOverlay();return}
  const e=findEl(a.id);if(!e)return;
  if(!a.pushed){pushUndo();a.pushed=true}
  const o=a.orig;let shown=pt;G.snap=null;
  if(a.h==="move"){
    const dx=pt.x-a.pt.x,dy=pt.y-a.pt.y,c={x:clamp(o.x+dx),y:clamp(o.y+dy)};
    const s=snapPt(c,{exclude:e.id,type:e.type}),sx=s.x-c.x,sy=s.y-c.y;
    e.x=clamp(c.x+sx);e.y=clamp(c.y+sy);
    if(o.x2!=null){e.x2=clamp(o.x2+dx+sx);e.y2=clamp(o.y2+dy+sy)}
    G.snap=s;shown={x:e.x,y:e.y};
  }else if(a.h==="p1"){const s=snapPt(pt,{exclude:e.id,from:{x:o.x2,y:o.y2}});e.x=s.x;e.y=s.y;G.snap=s;shown=s}
  else if(a.h==="p2"){const s=snapPt(pt,{exclude:e.id,from:{x:o.x,y:o.y}});e.x2=s.x;e.y2=s.y;G.snap=s;shown=s}
  else if(a.h==="rs"){const k=Math.max(Math.abs(pt.x-o.x)*2/o.w,Math.abs(pt.y-o.y)*2/o.h);e.w=clamp(o.w*k,.006,1);e.h=clamp(o.h*k,.006,1)}
  else if(a.h==="rw"){e.w=clamp(Math.abs(pt.x-o.x)*2,.006,1)}
  else if(a.h==="rh"){e.h=clamp(Math.abs(pt.y-o.y)*2,.006,1)}
  showLoupe(ev.clientX,ev.clientY,shown);scheduleOverlay();
}
function onUp(ev){
  if(!G.ptrs.delete(ev.pointerId))return;
  try{$("#stagewrap").releasePointerCapture(ev.pointerId)}catch(e){}
  if(G.mode==="pinch"){G.mode=G.ptrs.size?"after-pinch":null;return}
  if(G.mode==="after-pinch"){if(!G.ptrs.size)G.mode=null;return}
  const a=G.act;G.act=null;G.mode=null;hideLoupe();G.snap=null;G.prev=null;
  if(!a){scheduleOverlay();return}
  if(a.kind==="pan"){
    if(!a.moved){if(a.place)addEl(UI.addType,a.snap||snapPt(a.pt,{type:UI.addType}));else UI.sel=null}
  }else if(a.kind==="draw"){
    const len=Math.hypot((a.end.x-a.start.x)*1000,(a.end.y-a.start.y)*vbH());
    if(!a.moved&&!a.fromPending)UI.pending=a.start;
    else if(len>10*unit()){addEl(UI.addType,a.start,a.end);UI.pending=null}
    else if(a.moved)UI.pending=null;
  }else if(a.kind==="drag"){
    if(a.moved){const e=findEl(a.id);if(e&&!isLine(e))UI.lastSize[e.type]={w:e.w,h:e.h};saveProject(true)}
    else if(a.h==="move"&&a.wasSel&&a.list&&a.list.length>1){const i=a.list.findIndex(e=>e.id===a.id);UI.sel=a.list[(i+1)%a.list.length].id}
  }
  render();
}
function onCancel(ev){
  G.ptrs.delete(ev.pointerId);
  if(G.mode==="pinch"||G.mode==="after-pinch"){if(!G.ptrs.size)G.mode=null;return}
  cancelAct();G.mode=null;scheduleOverlay();
}
function bindStage(){
  const wrap=$("#stagewrap"),svg=$("#svg");
  svg.addEventListener("click",ev=>{if(UI.edit)return;const g=ev.target.closest("[data-id]");if(g){openSheet(g.dataset.id)}});
  wrap.addEventListener("wheel",ev=>{if(!UI.edit&&!ev.ctrlKey)return;ev.preventDefault();zoomAt(UI.zoom*(ev.deltaY<0?1.15:1/1.15),ev.clientX,ev.clientY)},{passive:false});
  wrap.addEventListener("pointerdown",onDown);
  wrap.addEventListener("pointermove",onMove);
  wrap.addEventListener("pointerup",onUp);
  wrap.addEventListener("pointercancel",onCancel);
}

/* edit dock & more */
function hintText(){
  const t=UI.addType&&TYPES[UI.addType];
  if(!t)return "Tap an element to edit it. Drag empty space to move around, pinch to zoom.";
  if(t.shape==="line")return UI.pending?"Now tap where the "+t.one.toLowerCase()+" ends. It snaps to columns and footings.":"Drag from one end to the other, or tap start then end.";
  if(UI.addType==="column")return "Tap each column. It snaps to the middle of a footing. Drag to pan.";
  return "Tap each "+t.one.toLowerCase()+" on the drawing to place it. Drag to pan.";
}
function renderDock(){
  const dock=$("#editdock");if(!dock)return;
  const on=UI.edit&&UI.view==="plan"&&S.project;
  document.documentElement.classList.toggle("editing",!!on);
  document.body.classList.toggle("editing",!!on);
  if(!on){dock.hidden=true;dock.innerHTML="";$("#edittip")&&($("#edittip").innerHTML="");layoutVars();return}
  const act=document.activeElement;
  if(act&&act.id==="sel-label"&&dock.dataset.sel===String(UI.sel)&&dock.dataset.tool===String(UI.addType))return;
  dock.dataset.sel=String(UI.sel);dock.dataset.tool=String(UI.addType);
  const sh=activeSheet();
  const els=sheetElements(sh&&sh.id),sel=UI.sel&&findEl(UI.sel),counts={};els.forEach(e=>counts[e.type]=(counts[e.type]||0)+1);
  let ctx;
  if(UI.pending)ctx=`<span class="hint">${esc(hintText())}</span><button class="btn" data-act="cancelPending">Cancel</button>`;
  else if(sel){
    const ty=TYPES[sel.type];
    ctx=`<label class="sr" for="sel-label">${ty.one} name</label><input type="text" id="sel-label" value="${esc(sel.label)}" maxlength="12" autocomplete="off" enterkeyhint="done">
     ${isLine(sel)?`<button class="btn" data-act="straighten">${IC.straight}Straighten</button>`:`<button class="ibtn" data-act="smaller" aria-label="Make smaller">−</button><button class="ibtn" data-act="larger" aria-label="Make larger">+</button>`}
     <button class="ibtn" data-act="dupSel" aria-label="Duplicate ${esc(sel.label)}">${ICON.copy}</button>
     <button class="ibtn danger" data-act="delSel" aria-label="Delete ${esc(sel.label)}">${IC.trash}</button>
     <button class="ibtn" data-act="deselect" aria-label="Finish editing ${esc(sel.label)}">${IC.x}</button>`;
  }else ctx=`<span class="hint">${esc(hintText())}</span>`;
  const tools=[["select","Select","Select",null],...ORDER.map(c=>[c,TYPES[c].short,TYPES[c].one,counts[c]||0])].map(([k,n,aria,c])=>{
    const onTool=(k==="select"?!UI.addType:UI.addType===k);
    return `<button class="tool" aria-pressed="${onTool}" aria-label="${esc(aria)}" data-tool="${k}">${toolIcon(k)}<span>${esc(n)}</span>${c?`<i class="cnt">${c}</i>`:""}</button>`}).join("");
  const nudge=sel?`<div class="nudge" role="group" aria-label="Nudge ${esc(sel.label)}"><button class="nbtn" data-nudge="-1,0" aria-label="Nudge left">${IC.arrow(-90)}</button><button class="nbtn" data-nudge="0,-1" aria-label="Nudge up">${IC.arrow(0)}</button><button class="nbtn" data-nudge="0,1" aria-label="Nudge down">${IC.arrow(180)}</button><button class="nbtn" data-nudge="1,0" aria-label="Nudge right">${IC.arrow(90)}</button></div>`:"";
  dock.innerHTML=`<div class="in"><div class="dctx">${ctx}</div><div class="tools" role="toolbar" aria-label="Element type">${tools}</div>
   <div class="dact"><button class="ibtn" data-act="undo" aria-label="Undo" ${HIST.undo.length?"":"disabled"}>${IC.undo}</button><button class="ibtn" data-act="redo" aria-label="Redo" ${HIST.redo.length?"":"disabled"}>${IC.redo}</button>${nudge}<span class="grow"></span><button class="btn" data-act="openMore">${IC.more}More</button></div></div>`;
  dock.hidden=false;
  const tip=$("#edittip");
  if(tip)tip.innerHTML=UI.tipSeen?"":`<div class="tipcard"><b>Mark the house model${S.project.units&&S.project.units.length>1?" (shared across all lots)":""}</b><ol><li>Pick a type below, then tap the drawing to place it.</li><li>Tap an element to rename, resize or delete it.</li><li>Drag with one finger to move around. Pinch with two to zoom.</li></ol><button class="btn primary" data-act="tipDone">Got it</button></div>`;
  layoutVars();
}
function renderMore(){
  const root=$("#moreroot");if(!root)return;
  if(!UI.more||!UI.edit||!S.project){root.innerHTML="";return}
  const sh=activeSheet(),els=sheetElements(sh&&sh.id),by={};els.forEach(e=>(by[e.type]=by[e.type]||[]).push(e));
  const VH=vbH(),foot=by.footing||[],cols=by.column||[];
  const missing=foot.filter(f=>!cols.some(c=>Math.hypot((c.x-f.x)*1000,(c.y-f.y)*VH)<14)).length;
  const sel=UI.sel&&findEl(UI.sel);
  const present=ORDER.filter(c=>by[c]);
  root.innerHTML=`<div class="backdrop" data-act="closeMore"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Layout tools"><div class="wrap">
   <div class="grab"></div><div class="spread"><h2>Layout tools</h2><button class="btn primary" data-act="closeMore">Close</button></div>
   <div class="morelist"><span class="eyebrow">Quick fixes on ${esc(sh?sh.name:"this sheet")}</span>
    <button class="listbtn" data-act="colsOnFootings" ${missing?"":"disabled"}><b>Add a column on every footing</b><span class="small muted">${foot.length?(missing?missing+" of "+foot.length+" footings have no column yet":"Every footing already has a column"):"Mark the footings first"}</span></button>
    ${sel&&!isLine(sel)?`<button class="listbtn" data-act="sameSize"><b>Make all ${TYPES[sel.type].name.toLowerCase()} the same size as ${esc(sel.label)}</b><span class="small muted">Resize ${by[sel.type].length} elements at once</span></button>`:""}
    ${present.filter(c=>by[c].length>1).map(c=>`<button class="listbtn" data-renum="${c}"><b>Renumber ${TYPES[c].name.toLowerCase()}</b><span class="small muted">${TYPES[c].prefix}1, ${TYPES[c].prefix}2… from the top left, row by row</span></button>`).join("")}
    ${els.length?`<button class="listbtn danger" data-act="clearMarks"><b>Remove all marks on this sheet</b><span class="small muted">${els.length} elements. You can undo this.</span></button>`:""}
   </div>
   <div class="morelist"><span class="eyebrow">Show on the drawing</span><div class="row">${present.map(c=>`<button class="chip" aria-pressed="${UI.layers.has(c)}" data-layer="${c}"><span class="dot"></span>${TYPES[c].name}</button>`).join("")}<button class="chip" data-act="cycleLabels">Labels: ${LABEL_NAMES[UI.labels]}</button></div></div>
   <div class="morelist"><span class="eyebrow">Tips</span><ul class="tips"><li>Beams and walls snap to the middle of columns and footings, and lock straight when nearly level.</li><li>A magnifier shows above your finger while you place, resize or move elements.</li><li>Tap an already selected element again to pick the one underneath it, such as a footing under a column.</li><li>Use the arrow buttons to nudge by a hair. Hold to repeat.</li></ul></div>
  </div></div>`;
}

function nudge(dx,dy){const e=findEl(UI.sel);if(!e)return;const u=unit(),sx=2*u/1000,sy=2*u/vbH();e.x=clamp(e.x+dx*sx);e.y=clamp(e.y+dy*sy);if(e.x2!=null){e.x2=clamp(e.x2+dx*sx);e.y2=clamp(e.y2+dy*sy)}scheduleOverlay()}
let nudgeT=null,nudgeI=null;
function stopNudge(){clearTimeout(nudgeT);clearInterval(nudgeI);nudgeT=nudgeI=null;if(G.nudged){G.nudged=false;saveProject(true)}}
function scaleSel(k){
  const e=findEl(UI.sel);if(!e||isLine(e))return;pushUndo();
  e.w=clamp(e.w*k,.006,1);e.h=clamp(e.h*k,.006,1);UI.lastSize[e.type]={w:e.w,h:e.h};saveProject(true);render();
}
function labelNumber(label){const m=/(\d+)\s*$/.exec(label||"");return m?m[1]:null}
function colsOnFootings(){
  const sh=activeSheet();if(!sh)return;
  const VH=vbH(),P=S.project,shEls=sheetElements(sh.id);
  const cols=shEls.filter(e=>e.type==="column"),foot=shEls.filter(e=>e.type==="footing");
  const todo=foot.filter(f=>!cols.some(c=>Math.hypot((c.x-f.x)*1000,(c.y-f.y)*VH)<14));
  if(!todo.length)return toast("Every footing already has a column");
  pushUndo();const z=defaultSize("column"),used=new Set((P.elements||[]).filter(e=>e.type==="column").map(c=>c.label));
  todo.sort((a,b)=>a.y-b.y||a.x-b.x).forEach(f=>{
    const n=labelNumber(f.label);let lab=n&&!used.has("C"+n)?"C"+n:null;
    if(!lab){let i=1;while(used.has("C"+i))i++;lab="C"+i}
    used.add(lab);P.elements.push({id:uid(),sheetId:sh.id,type:"column",label:lab,x:f.x,y:f.y,w:z.w,h:z.h});
  });
  UI.layers.add("column");closeMore();saveProject(true);render();
  toast(todo.length+" columns added",{label:"Undo",act:"undo"});
}
function renumber(type){
  const sh=activeSheet(),t=TYPES[type],list=sheetElements(sh&&sh.id).filter(e=>e.type===type);if(list.length<2)return;
  pushUndo();
  const pos=e=>e.x2!=null?{x:(e.x+e.x2)/2,y:(e.y+e.y2)/2}:{x:e.x,y:e.y};
  const items=list.map(e=>({e,...pos(e)})).sort((a,b)=>a.y-b.y);
  const rows=[];
  for(const it of items){const r=rows[rows.length-1];if(r&&it.y-r.y0<=.035)r.items.push(it);else rows.push({y0:it.y,items:[it]})}
  let n=1;rows.forEach(r=>r.items.sort((a,b)=>a.x-b.x).forEach(it=>{it.e.label=t.prefix+(n++)}));
  closeMore();saveProject(true);render();toast("Renumbered "+list.length+" "+t.name.toLowerCase(),{label:"Undo",act:"undo"});
}

/* ---------- checklist ---------- */
function renderChecklist(PM){
  if(!S.project)return emptyState();
  const u=activeUnit(),M=PM.unitModels[u.id];
  let h=unitSelectorHtml(PM);
  h+=`<div class="spread"><div><h2>${esc(unitTitle(u))} checklist</h2><p class="small muted" style="margin:4px 0 0">Tick each activity when finished on site. Tap any date pill to adjust the date.</p></div></div>`;
  if(!M.els.length&&!M.enabledTrades.length&&!M.lines.length){
    h+=`<div class="panel small muted">No structural elements or housing trades enabled yet. Mark elements on <b>Plan</b> or turn on housing trades below.</div>`;
  }
  for(const c of ORDER){
    const es=M.byCat[c];if(!es)continue;const part=M.parts.find(p=>p.key===c);
    const open=UI.openCat===c||(!UI.openCat&&c===ORDER.find(x=>M.byCat[x]));
    h+=`<details class="grp" data-cat="${c}" ${open?"open":""}><summary>${ICON.chev}<h3>${TYPES[c].name}</h3><span class="small muted">${part.done}/${part.count}</span><span class="num">${pctTxt(part.pct)}</span></summary><div class="els">`;
    for(const e of es){
      const p=M.elPct[e.id],a=M.acts(e.id);
      h+=`<div class="elrow"><div class="elhead"><button class="tag ${st(p)}" data-sheet="${esc(e.id)}" aria-label="Open ${esc(e.label)}">${esc(e.label)}</button>${bar(p)}<span class="pct">${pctTxt(p,0)}</span></div>
      <div class="acts">${TYPES[c].acts.map(x=>`<button class="act" aria-pressed="${!!a[x]}" data-toggle="${esc(e.id)}" data-a="${esc(x)}"><span class="box"></span>${esc(x)}</button>`).join("")}</div></div>`;
    }
    h+=`</div></details>`;
  }
  for(const c of M.enabledTrades){
    const tr=TRADES[c],part=M.parts.find(p=>p.key===c),ta=M.tActs(c),p=M.tradePct[c]||0;
    const trPh=photosFor(u.id,"trade",c).length;
    const open=UI.openCat===c;
    h+=`<details class="grp" data-cat="${c}" ${open?"open":""}><summary>${ICON.chev}<h3>${tr.name}</h3><span class="num">${pctTxt(part?part.pct:p)}</span></summary><div class="els"><div class="elrow">
     <div class="acts">${tr.acts.map(x=>`<button class="act" aria-pressed="${!!ta[x]}" data-ttoggle="${c}" data-a="${esc(x)}"><span class="box"></span>${esc(x)}</button>${ta[x]?`<button class="datepill" data-editdate="tr|${c}|${esc(x)}" aria-label="Change date for ${esc(x)}">${fmtDate(ta[x])}</button>`:""}`).join("")}</div>
     <div class="row" style="margin-top:4px"><button class="btn sm" data-tall="${c}" data-on="1">Mark all done</button><button class="btn sm" data-tall="${c}" data-on="0">Clear</button><button class="cam-btn ${trPh?"has":""}" data-open-photos="trade|${c}|${esc(tr.one)}|" aria-label="Photos for ${esc(tr.name)}">${ICON.cam}<span>Photos${trPh?" ("+trPh+")":""}</span></button></div>
    </div></div></details>`;
  }
  const other=M.lines.filter(l=>(!TYPES[l.cat]&&!TRADES[l.cat])||(TYPES[l.cat]&&!(M.byCat[l.cat]||[]).length)||(TRADES[l.cat]&&!M.enabledTrades.includes(l.cat)));
  if(other.length){
    h+=`<details class="grp" ${UI.openCat==="other"?"open":""} data-cat="other"><summary>${ICON.chev}<h3>Other BOQ items</h3><span class="small muted">set % per lot</span></summary><div class="els">`;
    for(const l of other)h+=`<div class="elrow"><div class="elhead"><span class="tag ${st(l.p)}">${esc(l.no||"–")}</span><span class="small" style="min-width:0">${esc(l.desc)}</span><select data-pct="${esc(l.id)}" aria-label="Progress for ${esc(l.desc)}">${[0,10,25,50,75,90,100].concat([Math.round(l.manPct)]).filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>a-b).map(v=>`<option value="${v}" ${Math.round(l.manPct)===v?"selected":""}>${v}%</option>`).join("")}</select></div></div>`;
    h+=`</div></details>`;
  }
  const enabledSet=new Set(M.enabledTrades);
  h+=`<div class="panel" style="display:flex;flex-direction:column;gap:8px"><div class="spread"><h3>Housing finishing &amp; MEP trades</h3><span class="small muted">${enabledSet.size} of ${TRADE_ORDER.length} active</span></div>
   <p class="small muted" style="margin:0">Turn on the non-structural trades included in your house model:</p>
   <div class="row">${TRADE_ORDER.map(c=>`<button class="chip" aria-pressed="${enabledSet.has(c)}" data-toggle-trade="${c}"><span class="dot"></span>${esc(TRADES[c].one)}</button>`).join("")}</div></div>`;
  return h;
}

/* ---------- bottom sheet (element checklist) & modals ---------- */
function openSheet(elId){UI.sheet=elId;pushOverlayState("sheet");render()}
function closeSheet(fromPop){UI.sheet=null;if(!fromPop)popOverlayIf("sheet");render()}
function openMore(){UI.more=true;pushOverlayState("more");render()}
function closeMore(fromPop){UI.more=false;if(!fromPop)popOverlayIf("more");render()}
function openLotModal(){UI.lotModal={mode:"batch"};pushOverlayState("lot");render()}
function closeLotModal(fromPop){UI.lotModal=null;if(!fromPop)popOverlayIf("lot");render()}
function openDateModal(kind,key,act,curDate){UI.dateModal={kind,key,act,date:curDate||today()};pushOverlayState("date");render()}
function closeDateModal(fromPop){UI.dateModal=null;if(!fromPop)popOverlayIf("date");render()}
function openPhotoModal(kind,targetId,targetLabel,act){
  const u=activeUnit();if(!u)return;
  UI.photoModal={unitId:u.id,kind:kind||"lot",targetId:targetId||"",targetLabel:targetLabel||"",act:act||"",scope:(kind&&kind!=="lot")?"item":"lot"};
  pushOverlayState("photo");render();
}
function closePhotoModal(fromPop){UI.photoModal=null;if(!fromPop)popOverlayIf("photo");render()}
function openPhotoView(phId){UI.photoView=phId;pushOverlayState("photoview");render()}
function closePhotoView(fromPop){UI.photoView=null;if(!fromPop)popOverlayIf("photoview");render()}

function renderSheet(M){
  const root=$("#sheetroot");if(!root)return;
  const e=UI.sheet&&S.project&&(S.project.elements||[]).find(x=>x.id===UI.sheet);
  if(!e||!M){root.innerHTML="";return}
  const u=activeUnit();
  const t=TYPES[e.type],p=M.elPct[e.id],a=M.acts(e.id),w=M.W[e.type],tw=sum(w.w);
  const elPh=photosFor(u.id,"el",e.id).length;
  root.innerHTML=`<div class="backdrop" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(e.label)} checklist"><div class="wrap">
   <div class="grab"></div>
   <div class="spread"><div><span class="eyebrow">${esc(unitTitle(u))} · ${t.one}</span><h2>${esc(e.label)}</h2></div><div style="text-align:right"><b class="num" style="font-size:1.5rem">${pctTxt(p)}</b><div class="small muted">${ST_LABEL[st(p)]}</div></div></div>
   ${bar(p)}
   <div class="checks">${t.acts.map((x,i)=>{const cnt=photosFor(u.id,"el",e.id,x).length;return `<div class="checkrow"><button class="check" aria-pressed="${!!a[x]}" data-toggle="${esc(e.id)}" data-a="${esc(x)}"><span class="box"></span><span><b>${esc(x)}</b><br><span class="small muted">${a[x]?"Done "+fmtDate(a[x]):"Not done"}</span></span><span class="small muted num">${tw?pctTxt(w.w[i]/tw,0):""}</span></button>${a[x]?`<button class="checkdate" data-editdate="el|${esc(e.id)}|${esc(x)}" aria-label="Edit date for ${esc(x)}">Date</button>`:""}<button class="checkcam ${cnt?"has":""}" data-open-photos="el|${esc(e.id)}|${esc(e.label)}|${esc(x)}" aria-label="Photos for ${esc(x)}">${ICON.cam}${cnt?`<span>${cnt}</span>`:""}</button></div>`}).join("")}</div>
   <p class="small muted" style="margin:0">Activity weights come from ${w.src}.</p>
   <div class="row"><button class="btn" data-all="${esc(e.id)}" data-on="1">Mark all done</button><button class="btn" data-all="${esc(e.id)}" data-on="0">Clear</button><button class="cam-btn ${elPh?"has":""}" data-open-photos="el|${esc(e.id)}|${esc(e.label)}|">${ICON.cam}<span>${elPh||"Photo"}</span></button><span style="flex:1"></span><button class="btn primary" data-act="closeSheet">Close</button></div>
  </div></div>`;
}
function photoCardHtml(ph,showUnit){
  const u=(S.project&&S.project.units||[]).find(x=>x.id===ph.unitId);
  const title=[(showUnit&&u)?unitTitle(u):"",ph.targetLabel||"Lot photo",ph.act].filter(Boolean).join(" · ");
  return `<button class="photocard" data-view-photo="${esc(ph.id)}"><img data-photo-src="${esc(ph.id)}" alt="${esc(title)}"><div class="pmeta"><b>${esc(title)}</b><span>${esc(fmtDate(ph.date))}${ph.time?" "+esc(ph.time):""}</span>${ph.caption?`<span>${esc(ph.caption)}</span>`:""}</div></button>`;
}
function renderModal(){
  const root=$("#modalroot");if(!root)return;
  const P=S.project||{units:[],photos:[]};
  let html="";
  if(UI.dateModal){
    const d=UI.dateModal;
    html+=`<div class="backdrop" data-act="closeDateModal"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Change completion date"><div class="wrap">
     <div class="grab"></div><div class="spread"><h2>Completion date</h2><button class="btn" data-act="closeDateModal">Cancel</button></div>
     <div class="field"><label for="in-act-date">${esc(d.act)}</label><input id="in-act-date" type="date" value="${esc(d.date)}"></div>
     <div class="row"><button class="btn primary" data-act="saveDateModal">Save date</button></div>
    </div></div>`;
  }else if(UI.lotModal){
    const blocks=[...new Set((P.units||[]).map(u=>u.block||"Blk 1"))];
    const defBlk=blocks[blocks.length-1]||"Blk 1";
    const sameBlk=(P.units||[]).filter(u=>u.block===defBlk);
    const nextNo=sameBlk.length+1;
    html+=`<div class="backdrop" data-act="closeLotModal"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Add lots"><div class="wrap">
     <div class="grab"></div><div class="spread"><h2>Add lots from house model</h2><button class="btn" data-act="closeLotModal">Cancel</button></div>
     <div class="seg"><button aria-pressed="${UI.lotModal.mode==="batch"}" data-lotmode="batch">Batch block</button><button aria-pressed="${UI.lotModal.mode==="single"}" data-lotmode="single">Single lot</button></div>
     ${UI.lotModal.mode==="batch"?`
      <div class="fields">
       <div class="field"><label for="lm-blk">Block name</label><input id="lm-blk" value="${esc(defBlk)}" placeholder="e.g. Blk 2"></div>
       <div class="field"><label for="lm-start">Starting lot #</label><input id="lm-start" type="number" min="1" value="${nextNo}"></div>
       <div class="field"><label for="lm-cnt">How many lots</label><input id="lm-cnt" type="number" min="1" max="100" value="6"></div>
      </div>
      <label class="row small"><input type="checkbox" id="lm-mir" checked> Alternate mirrored layout (duplex / rowhouse pairs)</label>
      <label class="row small"><input type="checkbox" id="lm-end" checked> Mark first &amp; last lot as End units</label>
      <div class="row"><button class="btn primary" data-act="submitBatchLots">Add lots</button></div>
     `:`
      <div class="fields">
       <div class="field"><label for="ls-blk">Block</label><input id="ls-blk" value="${esc(defBlk)}"></div>
       <div class="field"><label for="ls-lot">Lot name</label><input id="ls-lot" value="Lot ${nextNo}"></div>
       <div class="field"><label for="ls-var">Variant</label><select id="ls-var"><option>Inner</option><option>End</option><option>Corner</option><option>Standard</option></select></div>
      </div>
      <label class="row small"><input type="checkbox" id="ls-mir"> Mirrored plan</label>
      <div class="row"><button class="btn primary" data-act="submitSingleLot">Add lot</button></div>
     `}
    </div></div>`;
  }else if(UI.photoModal){
    const pm=UI.photoModal;
    const u=P.units.find(x=>x.id===pm.unitId)||activeUnit();
    const isItem=pm.kind&&pm.kind!=="lot";
    const list=pm.scope==="item"&&isItem?photosFor(u.id,pm.kind,pm.targetId,pm.act):photosFor(u.id);
    const title=[u?unitTitle(u):"",pm.scope==="item"?pm.targetLabel:"Site photos",pm.scope==="item"?pm.act:""].filter(Boolean).join(" · ");
    html+=`<div class="backdrop" data-act="closePhotoModal"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Site photos"><div class="wrap">
     <div class="grab"></div><div class="spread"><div><span class="eyebrow">Site photos</span><h2>${esc(title)}</h2></div><button class="btn" data-act="closePhotoModal">Close</button></div>
     ${isItem?`<div class="seg"><button aria-pressed="${pm.scope==="item"}" data-phscope="item">This item (${photosFor(u.id,pm.kind,pm.targetId,pm.act).length})</button><button aria-pressed="${pm.scope==="lot"}" data-phscope="lot">All lot (${unitPhotoCount(u.id)})</button></div>`:""}
     <div class="row">
      <span class="btn primary file">${ICON.cam}Take photo<input type="file" id="in-photo-cam" accept="image/*" capture="environment"></span>
      <span class="btn file">${ICON.up}From gallery<input type="file" id="in-photo-gal" accept="image/*" multiple></span>
     </div>
     <label class="row small"><input type="checkbox" id="chk-stamp" ${P.stampPhotos!==false?"checked":""}> Stamp lot, activity &amp; date on photo</label>
     ${list.length?`<div class="photogrid">${list.map(ph=>photoCardHtml(ph,false)).join("")}</div>`:`<p class="small muted" style="margin:4px 0">No photos attached here yet. Photos are compressed automatically (~150 KB each) and saved offline on this phone.</p>`}
    </div></div>`;
  }
  if(UI.photoView){
    const ph=(P.photos||[]).find(x=>x.id===UI.photoView);
    if(ph){
      const u=P.units.find(x=>x.id===ph.unitId);
      const title=[u?unitTitle(u):"",ph.targetLabel||"Lot photo",ph.act].filter(Boolean).join(" · ");
      html+=`<div class="lightbox" role="dialog" aria-modal="true" aria-label="Photo details">
       <div class="lbtop"><div><b>${esc(title)}</b><div class="small" style="opacity:.75">${esc(fmtDate(ph.date))}${ph.time?" "+esc(ph.time):""}</div></div><button class="btn" data-act="closePhotoView">Close</button></div>
       <div class="lbimg"><img data-photo-src="${esc(ph.id)}" alt="${esc(title)}"></div>
       <input class="lbcap" id="in-ph-cap" data-phcap="${esc(ph.id)}" value="${esc(ph.caption||"")}" placeholder="Add note / caption (e.g. Slump 100mm, verified depth)…">
       <div class="row"><button class="btn" data-phshare="${esc(ph.id)}">${ICON.up}Share / Save</button><span style="flex:1"></span><button class="btn danger" data-phdel="${esc(ph.id)}">${IC.trash}Delete</button></div>
      </div>`;
    }
  }
  root.innerHTML=html;
}

/* ---------- report ---------- */
function ring(p){
  const r=54,c=2*Math.PI*r;
  const arc=p>=0.001?`<circle cx="66" cy="66" r="${r}" fill="none" stroke="var(--${st(p)==="done"?"done":"accent"})" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(c*p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 66 66)"/>`:"";
  return `<svg class="ring" viewBox="0 0 132 132" role="img" aria-label="Overall ${pctTxt(p)}"><circle cx="66" cy="66" r="${r}" fill="none" stroke="var(--soft)" stroke-width="12"/>${arc}<text x="66" y="74" text-anchor="middle" font-size="30">${pctTxt(p)}</text></svg>`;
}
function renderReport(PM){
  if(!S.project)return emptyState();
  const P=PM.P,u=activeUnit(),M=PM.unitModels[u.id];
  const hasAnything=M.els.length||M.enabledTrades.length||M.lines.length;
  if(!hasAnything)return emptyState();

  const isAll=UI.reportScope==="all"&&PM.units.length>1;
  const pct=isAll?PM.overall:M.overall;
  const totMoney=isAll?PM.totalContract:M.total;
  const earnMoney=isAll?PM.totalEarned:M.earned;
  const parts=isAll?PM.rolledParts:M.parts;
  const lines=isAll?PM.rolledBoq:M.lines;
  const log=isAll?PM.allLog:M.log;

  let h=`<div class="spread"><h2>Progress report</h2><div class="seg"><button aria-pressed="${UI.reportScope==="all"}" data-rscope="all">All lots (${PM.units.length})</button><button aria-pressed="${UI.reportScope==="unit"}" data-rscope="unit">Single lot</button></div></div>`;
  if(!isAll)h+=unitSelectorHtml(PM);

  if(PM.warnings.length){
    h+=`<div class="warnbox"><b>Check BOQ matching</b><ul>${PM.warnings.map(w=>`<li>${esc(w)}</li>`).join("")}</ul></div>`;
  }

  h+=`<div class="panel"><div class="hero">${ring(pct)}<div style="display:flex;flex-direction:column;gap:12px;min-width:0"><div><span class="eyebrow">${isAll?"Subdivision progress":"Lot progress · "+esc(unitTitle(u))} · <span style="white-space:nowrap">as of ${fmtDate(today())}</span></span><h2>${esc(P.name||"Project")}</h2></div>
   <div class="kv">${PM.hasMoney?`<div><span class="small muted">Contract amount</span><b>${money(totMoney)}</b></div><div><span class="small muted">Accomplished</span><b>${money(earnMoney)}</b></div>`:""}
   ${isAll?`<div><span class="small muted">Lots complete</span><b>${PM.doneUnits} of ${PM.units.length}</b></div><div><span class="small muted">Blocks</span><b>${PM.byBlock.size}</b></div>`
   :`<div><span class="small muted">Elements complete</span><b>${M.complete} of ${M.els.length}</b></div><div><span class="small muted">Stage</span><b>${esc(M.stage)}</b></div>`}</div></div></div>
   <p class="small muted" style="margin:12px 0 0">${PM.hasMoney?"Overall % = accomplished amount ÷ contract amount.":"No BOQ amounts yet, so active elements and trades count equally. Import a BOQ to weight progress by cost."}</p></div>`;

  if(isAll){
    h+=`<div class="panel"><h3 style="margin-bottom:10px">Progress by lot</h3><div class="minis">${PM.units.map(x=>{const xm=PM.unitModels[x.id];return `<button class="mini" data-pick-unit="${esc(x.id)}" data-dest="checklist"><div class="spread"><b class="num">${esc(unitTitle(x))}</b><span class="num small">${pctTxt(xm.overall,0)}</span></div>${bar(xm.overall)}<span class="small muted">${esc(xm.stage)}</span></button>`}).join("")}</div></div>`;
  }

  h+=`<div class="panel"><div class="spread" style="margin-bottom:12px"><h3>Progress per part &amp; trade</h3><span class="small muted">weight = share of ${PM.hasMoney?"contract amount":"items"}</span></div><div class="parts">
   ${parts.map(p=>`<div class="part"><div><b>${esc(p.name)}</b><div class="w">weight ${pctTxt(p.weight)}</div></div>${bar(p.pct)}<span class="pct">${pctTxt(p.pct)}</span></div>`).join("")}</div></div>`;

  if(!isAll&&M.els.length){
    h+=`<div class="panel"><h3 style="margin-bottom:12px">Progress per element (${esc(unitTitle(u))})</h3>`;
    for(const c of ORDER){const es=M.byCat[c];if(!es)continue;
      h+=`<div class="eyebrow" style="margin:10px 0 6px">${TYPES[c].name}</div><div class="minis">${es.map(e=>`<button class="mini" data-sheet="${esc(e.id)}"><div class="spread"><b class="num">${esc(e.label)}</b><span class="num small">${pctTxt(M.elPct[e.id],0)}</span></div>${bar(M.elPct[e.id])}</button>`).join("")}</div>`}
    h+=`</div>`;
  }

  if(lines.length){
    h+=`<div><h3 style="margin-bottom:10px">BOQ accomplishment ${isAll?"(all "+PM.units.length+" lots)":"("+esc(unitTitle(u))+")"}</h3><div class="tablewrap"><table><thead><tr><th>Item</th><th>Description</th><th class="r">Amount</th><th class="r">Done</th><th class="r">Accomplished</th></tr></thead><tbody>
    ${lines.map(l=>`<tr><td class="n">${esc(l.no)}</td><td>${esc(l.desc)}</td><td class="n r">${money(l.amt)}</td><td class="n r">${pctTxt(l.p)}</td><td class="n r">${money(l.amt*l.p)}</td></tr>`).join("")}
    </tbody><tfoot><tr><td></td><td>Total</td><td class="n r">${money(totMoney)}</td><td class="n r">${pctTxt(pct)}</td><td class="n r">${money(earnMoney)}</td></tr></tfoot></table></div></div>`;
  }
  if(log.length)h+=`<div class="panel"><h3 style="margin-bottom:6px">Recent work</h3><div class="log">${log.slice(0,12).map(g=>`<div><span class="num small muted">${esc(g.date)}</span><span>${g.unitLabel?`<b>${esc(g.unitLabel)}</b> · `:""}<b>${esc(g.label)}</b> ${esc(g.act)}</span></div>`).join("")}</div></div>`;
  const repPhotos=(isAll?(P.photos||[]).slice().sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)):photosFor(u.id));
  if(repPhotos.length){
    const shown=UI.printMode?repPhotos:repPhotos.slice(0,12);
    h+=`<div class="panel"><div class="spread" style="margin-bottom:10px"><h3>Site photos (${repPhotos.length})</h3>${!UI.printMode&&!isAll?`<button class="btn sm noprint" data-open-photos="lot|||">Manage</button>`:""}</div>
     <div class="photogrid">${shown.map(ph=>photoCardHtml(ph,isAll)).join("")}</div></div>`;
  }
  h+=`<div class="panel noprint" style="display:flex;flex-direction:column;gap:10px"><h3>Share &amp; export report</h3><div class="row"><button class="btn primary" data-act="printReport">${ICON.print}Print / Save PDF</button><button class="btn" data-act="copyReport">${ICON.copy}Copy text</button>${navigator.share?`<button class="btn" data-act="shareReport">${ICON.up}Share</button>`:""}<button class="btn" data-act="csv">${ICON.down}CSV</button></div></div>`;
  return h;
}

/* ---------- setup / import ---------- */
function renderSetup(PM){
  const P=S.project,u=activeUnit(),M=u?PM.unitModels[u.id]:{els:[],byCat:{},W:{}};
  const dS=UI.drawStatus,bS=UI.boqStatus;
  const stat=s=>s?`<div class="status ${s.err?"err":""}">${s.busy?'<span class="spin"></span> ':""}${esc(s.msg)}${s.goEdit?` <button class="linkbtn" data-act="goEdit">Open Edit layout</button>`:""}</div>`:"";
  let h=`<div><h2>Import and set up</h2><p class="small muted" style="margin:4px 0 0">1 · Add drawing sheets → 2 · Mark elements once on the house model → 3 · Import BOQ → 4 · Add lots &amp; tick progress.</p></div>`;

  if(INDEX.list.length>1||(INDEX.list.length===1&&S.project)){
    const list=INDEX.list.slice().sort((a,b)=>b.updatedAt-a.updatedAt);
    h+=`<div class="panel" style="display:flex;flex-direction:column;gap:10px"><div class="spread"><h3>Projects on this phone</h3><span class="small muted">${INDEX.list.length}</span></div>
    <div class="field"><label for="proj-switch">Open project</label><select id="proj-switch">${list.map(p=>`<option value="${esc(p.id)}" ${p.id===S.pid?"selected":""}>${esc(p.name)}</option>`).join("")}</select></div>
    <div class="row"><button class="btn" data-act="newProject">New project</button><button class="btn" data-act="loadSample">Add 57 sqm townhouse sample</button></div></div>`;
  }

  h+=`<div class="panel" style="display:flex;flex-direction:column;gap:12px"><h3>Project</h3><div class="fields">
    <div class="field"><label for="f-name">Project name</label><input id="f-name" data-f="name" value="${esc(P?P.name:"")}" placeholder="e.g. Phase 1 Townhouses"></div>
    <div class="field"><label for="f-loc">Location / Model</label><input id="f-loc" data-f="location" value="${esc(P?P.location:"")}" placeholder="e.g. 57 sqm 2-Storey"></div>
    <div class="field"><label for="f-cur">Currency</label><input id="f-cur" data-f="currency" value="${esc(P?P.currency:"")}" placeholder="e.g. PHP, ₱, USD"></div>
    <div class="field"><label for="f-start">Start date</label><input id="f-start" type="date" data-f="startDate" value="${esc(P?P.startDate:"")}"></div></div></div>`;

  // 1. drawing sheets
  const sheets=(P&&P.sheets)||[];
  h+=`<div class="panel" style="display:flex;flex-direction:column;gap:12px"><div class="spread"><h3>1 · Drawing sheets (house model)</h3><span class="small muted">${sheets.length} ${sheets.length===1?"sheet":"sheets"} · ${M.els.length} elements</span></div>
   <div class="drop"><div class="grow"><span class="small muted">Add foundation, 2F framing, roof or architectural sheets (photo, image or single/multi-page PDF).</span>
   <div class="row"><span class="btn primary file">${sheets.length?"Add another sheet":"Choose drawing"}<input type="file" id="in-draw" accept="image/*,.pdf,application/pdf"></span>${sheets.length?`<button class="btn" data-act="goEdit">${ICON.edit}Mark elements</button>`:""}</div></div></div>
   ${stat(dS)}`;
  if(UI.pdfPending){
    const pp=UI.pdfPending;
    h+=`<div class="found"><b>PDF has ${pp.numPages} pages</b><span class="small muted">Pick the sheets to import from ${esc(pp.name)}:</span>
     <div class="row">${Array.from({length:pp.numPages},(_,i)=>i+1).map(n=>`<button class="chip" aria-pressed="${pp.selected.has(n)}" data-pdfpage="${n}">Page ${n}</button>`).join("")}</div>
     <div class="row"><button class="btn sm" data-act="pdfAll">Select all</button><button class="btn primary" data-act="pdfImport">Import ${pp.selected.size} page(s)</button><button class="btn" data-act="pdfCancel">Cancel</button></div></div>`;
  }
  if(sheets.length){
    h+=sheets.map(sh=>{
      const img=S.sheetImages[sh.id];
      const cnt=(P.elements||[]).filter(e=>e.sheetId===sh.id).length;
      return `<div class="sheetcard">${img&&img.src?`<img src="${esc(img.src)}" alt="${esc(sh.name)}">`:""}<div class="sheetmeta"><input data-shname="${esc(sh.id)}" value="${esc(sh.name)}" aria-label="Sheet name"><span class="small muted">${cnt} elements</span></div>
       <div class="row"><span class="btn sm file">Replace<input type="file" data-shrep="${esc(sh.id)}" accept="image/*,.pdf,application/pdf"></span><button class="btn sm" data-shopen="${esc(sh.id)}">Open</button><button class="btn sm danger" data-shdel="${esc(sh.id)}" aria-label="Delete sheet">×</button></div></div>`;
    }).join("");
  }
  h+=`</div>`;

  // 2. BOQ
  const allCats=[...ORDER.map(c=>[c,TYPES[c].one]),...TRADE_ORDER.map(c=>[c,TRADES[c].one]),["other","Other"]];
  h+=`<div class="panel" style="display:flex;flex-direction:column;gap:12px"><div class="spread"><h3>2 · Bill of Quantities (1 unit)</h3><span class="small muted">${P&&P.boq&&P.boq.length?P.boq.length+" lines · "+money(M.total):"none yet"}</span></div>
   <div class="drop"><div class="grow"><span class="small muted">Excel (.xlsx, .xls) or CSV with a header row (Item, Description, Qty, Unit, Unit cost, Amount). Lines match to structural parts and housing trades automatically.</span>
   <div class="row"><span class="btn primary file">${P&&P.boq&&P.boq.length?"Replace BOQ":"Choose BOQ file"}<input type="file" id="in-boq" accept=".xlsx,.xls,.csv,.txt"></span><button class="btn" data-act="addLine">Add line by hand</button></div></div></div>${stat(bS)}`;
  if(UI.boqFound){const b=UI.boqFound;
    h+=`<div class="found"><b>${b.items.length} lines read · ${money(sum(b.items.map(i=>i.amount)))}</b><span class="small muted">Check the matching below after saving; you can change any part, trade or activity.</span>
    <div class="row"><button class="btn primary" data-act="boqApply">Save BOQ (replace current)</button><button class="btn" data-act="boqDiscard">Discard</button></div></div>`}
  if(P&&P.boq&&P.boq.length){
    const opt=(sel,list)=>list.map(([v,l])=>`<option value="${esc(v)}" ${sel===v?"selected":""}>${esc(l)}</option>`).join("");
    h+=`<div class="tablewrap"><table><thead><tr><th>Item</th><th>Description</th><th>Part / Trade</th><th>Activity</th><th class="r">Amount</th><th class="r">Manual %</th><th></th></tr></thead><tbody>
    ${P.boq.map(l=>{const t=TYPES[l.cat]||TRADES[l.cat];const linked=(TYPES[l.cat]&&(M.byCat[l.cat]||[]).length)||(TRADES[l.cat]&&(P.enabledTrades||[]).includes(l.cat));return `<tr><td class="n">${esc(l.no)}</td><td style="min-width:180px"><input data-boq="${esc(l.id)}" data-k="desc" value="${esc(l.desc)}" aria-label="Description" style="width:100%;max-width:none"><div class="small muted">${l.qty?esc(l.qty)+" "+esc(l.unit):""}${l.rate?" @ "+(+l.rate).toLocaleString():""}</div></td>
     <td><select data-boq="${esc(l.id)}" data-k="cat" aria-label="Part or trade">${opt(l.cat,allCats)}</select></td>
     <td>${t?`<select data-boq="${esc(l.id)}" data-k="act" aria-label="Activity">${opt(l.act,[["","Whole part"],...t.acts.map(a=>[a,a])])}</select>`:'<span class="small muted">–</span>'}</td>
     <td class="r"><input class="amt" data-boq="${esc(l.id)}" data-k="amount" inputmode="decimal" value="${esc(l.amount)}" aria-label="Amount"></td>
     <td class="r">${!t||!linked?`<input class="pc" data-boq="${esc(l.id)}" data-k="pct" inputmode="numeric" value="${esc(l.pct||0)}" aria-label="Manual percent">`:'<span class="small muted">auto</span>'}</td>
     <td><button class="btn danger" style="min-height:30px;padding:4px 8px" data-delline="${esc(l.id)}" aria-label="Delete line">×</button></td></tr>`}).join("")}
    </tbody></table></div>`;
  }
  h+=`</div>`;

  // weights
  const activeWeightCats=[...ORDER.filter(c=>M.byCat[c]&&M.byCat[c].length),...TRADE_ORDER.filter(c=>(P&&P.enabledTrades||[]).includes(c))];
  if(activeWeightCats.length){
    h+=`<div class="panel" style="display:flex;flex-direction:column;gap:10px"><h3>Activity weights</h3><p class="small muted" style="margin:0">Unmapped activities keep default weights when other activities in the same part have BOQ amounts.</p><div class="tablewrap"><table class="wtable"><thead><tr><th>Part / Trade</th><th>Activities and weights</th><th>Source</th></tr></thead><tbody>
    ${activeWeightCats.map(c=>{const cat=TYPES[c]||TRADES[c],w=M.W[c],t=sum(w.w);return `<tr><td><b>${esc(cat.name)}</b></td><td>${cat.acts.map((a,i)=>`${esc(a)} <span class="num">${t?pctTxt(w.w[i]/t,0):"–"}</span>`).join(" · ")}</td><td class="small muted">${esc(w.src)}</td></tr>`}).join("")}</tbody></table></div></div>`;
  }

  // share & backup
  const photoCnt=(P&&P.photos&&P.photos.length)||0;
  const bkpText=P&&P.lastBackupAt?"Last backup: "+new Date(P.lastBackupAt).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}):"No backup exported yet.";
  h+=`<div class="panel" style="display:flex;flex-direction:column;gap:10px"><div class="spread"><h3>Share and back up</h3><span class="small muted">${bkpText}</span></div><p class="small muted" style="margin:0">Everything stays on this phone offline. Daily backups stay light without photos; use Export with photos for a full archive.</p>
   <div class="row"><button class="btn primary" data-act="exportBackup" ${S.project?"":"disabled"}>${ICON.down}Export project file</button>${photoCnt?`<button class="btn" data-act="exportBackupPhotos">${ICON.cam}Export with photos (${photoCnt})</button>`:""}<span class="btn file">${ICON.up}Import project file<input type="file" id="in-backup"></span></div></div>`;

  // danger
  const cf=UI.confirm;
  h+=`<div class="panel" style="display:flex;flex-direction:column;gap:10px"><h3>Project data</h3>
   <div class="row">${cf==="clear"?`<span class="small">Untick every activity on ${esc(unitTitle(u))}?</span><button class="btn solid-danger" data-act="doClear">Yes, clear lot</button><button class="btn" data-act="cancelConfirm">Cancel</button>`
   :cf==="delete"?`<span class="small">Delete “${esc(P&&P.name)}” from this phone?</span><button class="btn solid-danger" data-act="doDelete">Yes, delete</button><button class="btn" data-act="cancelConfirm">Cancel</button>`
   :`<button class="btn" data-act="newProject">New project</button><button class="btn" data-act="loadSample">Add 57 sqm sample</button>${S.project?`<button class="btn danger" data-act="askClear">Clear current lot</button><button class="btn danger" data-act="askDelete">Delete project</button>`:""}`}</div></div>`;
  return h;
}

/* ---------- toast & android back history management ---------- */
function clearToast(){const r=$("#toastroot");if(r)r.innerHTML="";clearTimeout(toast.t)}
function toast(msg,act){
  const r=$("#toastroot");if(!r)return;
  r.innerHTML=`<div class="toast" role="status"><span>${esc(msg)}</span>${act?`<button class="linkbtn" data-toast-act="${act.act}">${esc(act.label)}</button>`:""}</div>`;
  clearTimeout(toast.t);toast.t=setTimeout(()=>{r.innerHTML=""},act?6500:3800);
}
async function copyText(t,okMsg){try{await navigator.clipboard.writeText(t);toast(okMsg)}catch(e){const ta=document.createElement("textarea");ta.value=t;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand("copy")}catch(_){}ta.remove();toast(ok?okMsg:"Copy is blocked here. Select the text and copy it by hand.")}}

let skipPop=0;
function pushOverlayState(name){
  try{
    if(history.state&&history.state.stOverlay===name)return;
    history.pushState({stOverlay:name},"",location.href);
  }catch(e){}
}
function popOverlayIf(name){
  try{
    if(history.state&&history.state.stOverlay===name){skipPop++;history.back()}
  }catch(e){}
}
function closeTopOverlay(fromPop){
  if(UI.photoView){closePhotoView(fromPop);return true}
  if(UI.photoModal){closePhotoModal(fromPop);return true}
  if(UI.dateModal){closeDateModal(fromPop);return true}
  if(UI.lotModal){closeLotModal(fromPop);return true}
  if(UI.more){closeMore(fromPop);return true}
  if(UI.sheet){closeSheet(fromPop);return true}
  if(UI.edit){
    if(UI.pending){UI.pending=null;render();if(fromPop)pushOverlayState("edit");return true}
    if(UI.sel&&!fromPop){UI.sel=null;render();return true}
    leaveEdit(fromPop);render();return true;
  }
  return false;
}
window.addEventListener("popstate",()=>{
  if(skipPop>0){skipPop--;return}
  closeTopOverlay(true);
});

/* ---------- events ---------- */
const ACTIONS={
  loadSample,
  toggleEdit(){UI.edit?leaveEdit():enterEdit();render()},
  undo,redo,undoTick,
  undoBoq(){const u=UI.lastBoqUndo;if(!u||!S.project)return;S.project.boq=S.project.boq||[];S.project.boq.splice(Math.min(u.index,S.project.boq.length),0,u.line);UI.lastBoqUndo=null;saveProject(true);render()},
  undoLot(){const u=UI.lastLotUndo;if(!u||!S.project)return;S.project.units.splice(Math.min(u.index,S.project.units.length),0,u.unit);if(u.prog)S.progressByUnit[u.unit.id]=u.prog;if(u.photos&&u.photos.length){S.project.photos=(S.project.photos||[]).concat(u.photos)}UI.unitId=u.unit.id;UI.lastLotUndo=null;saveProject(true);render()},
  undoPhoto,
  prevUnit(){const us=(S.project&&S.project.units)||[];if(us.length<2)return;const i=us.findIndex(x=>x.id===activeUnit().id);UI.unitId=us[(i-1+us.length)%us.length].id;UI.sheet=null;render()},
  nextUnit(){const us=(S.project&&S.project.units)||[];if(us.length<2)return;const i=us.findIndex(x=>x.id===activeUnit().id);UI.unitId=us[(i+1)%us.length].id;UI.sheet=null;render()},
  delSel(){const e=findEl(UI.sel);if(!e)return;pushUndo();S.project.elements=S.project.elements.filter(x=>x.id!==e.id);Object.values(S.progressByUnit).forEach(up=>{if(up&&up.els)delete up.els[e.id]});UI.sel=null;saveProject(true);render();toast("Deleted "+(e.label||TYPES[e.type].one),{label:"Undo",act:"undo"})},
  deselect(){UI.sel=null;render()},
  closeSheet(){closeSheet(false)},
  openMore,closeMore(){closeMore(false)},
  openLotModal,closeLotModal(){closeLotModal(false)},
  closeDateModal(){closeDateModal(false)},
  closePhotoModal(){closePhotoModal(false)},
  closePhotoView(){closePhotoView(false)},
  saveDateModal(){const d=UI.dateModal,inp=$("#in-act-date");if(d&&inp){setActivityDate(d.kind,d.key,d.act,inp.value)}closeDateModal(false)},
  submitBatchLots(){
    addBatchUnits($("#lm-blk").value,$("#lm-start").value,$("#lm-cnt").value,$("#lm-mir").checked,$("#lm-end").checked,$("#lm-end").checked);
    closeLotModal(false);
  },
  submitSingleLot(){
    addSingleUnit($("#ls-blk").value,$("#ls-lot").value,$("#ls-var").value,$("#ls-mir").checked);
    closeLotModal(false);
  },
  goEdit(){UI.view="plan";location.hash="#plan";enterEdit();render()},
  smaller(){scaleSel(1/1.12)},larger(){scaleSel(1.12)},
  straighten(){const e=findEl(UI.sel);if(!e||e.x2==null)return;pushUndo();if(Math.abs(e.x2-e.x)*1000>=Math.abs(e.y2-e.y)*vbH())e.y2=e.y;else e.x2=e.x;saveProject(true);render()},
  dupSel(){const e=findEl(UI.sel);if(!e)return;pushUndo();const c={...e,id:uid(),label:nextLabel(e.type)};
    if(c.x2!=null){const o=40/1000,oy=40/vbH();c.x=clamp(c.x+o);c.x2=clamp(c.x2+o);c.y=clamp(c.y+oy);c.y2=clamp(c.y2+oy)}else{c.x=clamp(c.x+Math.max(c.w*1.3,.03))}
    S.project.elements.push(c);UI.sel=c.id;saveProject(true);render()},
  colsOnFootings,
  sameSize(){const sh=activeSheet(),e=findEl(UI.sel);if(!e||isLine(e))return;pushUndo();sheetElements(sh&&sh.id).forEach(x=>{if(x.type===e.type){x.w=e.w;x.h=e.h}});UI.lastSize[e.type]={w:e.w,h:e.h};closeMore(false);saveProject(true);render();toast("Resized all "+TYPES[e.type].name.toLowerCase(),{label:"Undo",act:"undo"})},
  clearMarks(){const sh=activeSheet(),els=sheetElements(sh&&sh.id),ids=new Set(els.map(e=>e.id));pushUndo();S.project.elements=(S.project.elements||[]).filter(e=>!ids.has(e.id));Object.values(S.progressByUnit).forEach(up=>{if(up&&up.els)ids.forEach(id=>delete up.els[id])});UI.sel=null;UI.pending=null;closeMore(false);saveProject(true);render();toast("Removed "+els.length+" marks",{label:"Undo",act:"undo"})},
  cancelPending(){UI.pending=null;render()},
  cycleLabels(){UI.labels=(UI.labels+1)%3;render()},
  tipDone(){UI.tipSeen=true;try{localStorage.setItem("st:tip-edit","1")}catch(e){}render()},
  boqApply:applyBoq,boqDiscard(){UI.boqFound=null;render()},
  addLine(){const p=ensureProject();p.boq=p.boq||[];p.boq.push({id:uid("b"),no:String(p.boq.length+1),desc:"New item",unit:"lot",qty:1,rate:0,amount:0,cat:"other",act:"",pct:0});saveProject(true);render()},
  pdfAll(){if(!UI.pdfPending)return;for(let i=1;i<=UI.pdfPending.numPages;i++)UI.pdfPending.selected.add(i);render()},
  pdfImport:importSelectedPdfPages,
  pdfCancel(){UI.pdfPending=null;render()},
  askClear(){UI.confirm="clear";render()},askDelete(){UI.confirm="delete";render()},cancelConfirm(){UI.confirm=null;render()},
  async doClear(){UI.confirm=null;await clearAllProgress();toast("Lot progress cleared");render()},
  doDelete:deleteProject,newProject:startNew,
  exportBackup(){exportBackup(false)},
  exportBackupPhotos(){exportBackup(true)},
  async printReport(){UI.printMode=true;render();await hydratePhotos();const done=()=>{if(UI.printMode){UI.printMode=false;render()}};window.addEventListener("afterprint",done,{once:true});setTimeout(done,2500);window.print()},
  copyReport(){copyText(reportText(computeProject()),"Report copied")},
  async shareReport(){try{await navigator.share({title:(S.project&&S.project.name)||"Progress report",text:reportText(computeProject())})}catch(e){if(e&&e.name!=="AbortError")copyText(reportText(computeProject()),"Report copied")}},
  csv(){const PM=computeProject();downloadFile(fileSafe(PM.P.name)+"-progress-"+today()+".csv",reportCsv(PM),"text/csv");toast("CSV saved")},
};
document.addEventListener("click",ev=>{
  const t=ev.target.closest("button,[data-go],[data-act],[data-toast-act]");if(!t)return;
  const d=t.dataset;
  if(d.toastAct&&ACTIONS[d.toastAct]){clearToast();ACTIONS[d.toastAct]();return}
  if(d.act&&ACTIONS[d.act]){ACTIONS[d.act]();return}
  if(d.pickUnit){UI.unitId=d.pickUnit;location.hash="#"+(d.dest||"plan");return}
  if(d.delunit){deleteUnit(d.delunit);return}
  if(d.lotmode&&UI.lotModal){UI.lotModal.mode=d.lotmode;renderModal();return}
  if(d.rscope){UI.reportScope=d.rscope;render();return}
  if(d.sheetpick){UI.sheetId=d.sheetpick;UI.sel=null;UI.pending=null;render();return}
  if(d.shopen){UI.sheetId=d.shopen;location.hash="#plan";return}
  if(d.shdel){removeSheet(d.shdel);return}
  if(d.pdfpage&&UI.pdfPending){const n=+d.pdfpage;UI.pdfPending.selected.has(n)?UI.pdfPending.selected.delete(n):UI.pdfPending.selected.add(n);render();return}
  if(d.go){if(d.open)UI.openCat=d.open;location.hash="#"+d.go;return}
  if(d.layer){UI.layers.has(d.layer)?UI.layers.delete(d.layer):UI.layers.add(d.layer);render();return}
  if(d.zoom!=null){zoomBtn(+d.zoom);return}
  if(d.tool!=null){UI.addType=d.tool==="select"?null:d.tool;UI.pending=null;if(UI.addType)UI.layers.add(UI.addType);render();return}
  if(d.renum){renumber(d.renum);return}
  if(d.nudge!=null){if(ev.detail===0){pushUndo();const [dx,dy]=d.nudge.split(",").map(Number);nudge(dx,dy);saveProject(true)}return}
  if(d.toggle){toggleAct(d.toggle,d.a);return}
  if(d.ttoggle){toggleTradeAct(d.ttoggle,d.a);return}
  if(d.all){setAll(d.all,d.on==="1");return}
  if(d.tall){setAllTrade(d.tall,d.on==="1");return}
  if(d.toggleTrade){const P=ensureProject();const s=new Set(P.enabledTrades||[]);s.has(d.toggleTrade)?s.delete(d.toggleTrade):s.add(d.toggleTrade);P.enabledTrades=[...s];saveProject(true);render();return}
  if(d.editdate){const [kind,key,...rest]=d.editdate.split("|"),act=rest.join("|"),u=activeUnit(),up=u&&unitProgObj(u.id);const cur=kind==="el"?(up&&up.els&&up.els[key]&&up.els[key].acts[act]):(up&&up.trades&&up.trades[key]&&up.trades[key].acts[act]);openDateModal(kind,key,act,cur||today());return}
  if(d.openPhotos!=null){const [kind,tid,tlbl,...rest]=d.openPhotos.split("|");openPhotoModal(kind,tid,tlbl,rest.join("|"));return}
  if(d.phscope&&UI.photoModal){UI.photoModal.scope=d.phscope;renderModal();hydratePhotos();return}
  if(d.viewPhoto){openPhotoView(d.viewPhoto);return}
  if(d.phdel){deletePhoto(d.phdel);return}
  if(d.phshare){shareOrSavePhoto(d.phshare);return}
  if(d.sheet){openSheet(d.sheet);return}
  if(d.delline){deleteBoqLine(d.delline);return}
});
document.addEventListener("toggle",ev=>{const d=ev.target;if(d.matches&&d.matches("details.grp")&&d.open)UI.openCat=d.dataset.cat},true);
document.addEventListener("keydown",ev=>{
  const typing=/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||"");
  if(ev.key==="Escape"){closeTopOverlay(false);return}
  if(!UI.edit||UI.view!=="plan")return;
  if(ev.key==="Enter"&&document.activeElement&&document.activeElement.id==="sel-label"){document.activeElement.blur();return}
  if(typing)return;
  const mod=ev.ctrlKey||ev.metaKey;
  if(mod&&ev.key.toLowerCase()==="z"){ev.preventDefault();ev.shiftKey?redo():undo();return}
  if(mod&&ev.key.toLowerCase()==="y"){ev.preventDefault();redo();return}
  if((ev.key==="Delete"||ev.key==="Backspace")&&UI.sel){ev.preventDefault();ACTIONS.delSel();return}
  const ar={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];
  if(ar&&UI.sel){ev.preventDefault();pushUndo();nudge(ar[0]*(ev.shiftKey?5:1),ar[1]*(ev.shiftKey?5:1));saveProject(true)}
});
document.addEventListener("pointerdown",ev=>{
  const b=ev.target.closest&&ev.target.closest("[data-nudge]");if(!b||!UI.sel)return;
  ev.preventDefault();const [dx,dy]=b.dataset.nudge.split(",").map(Number);
  pushUndo();G.nudged=true;nudge(dx,dy);
  nudgeT=setTimeout(()=>{nudgeI=setInterval(()=>nudge(dx,dy),55)},380);
});
window.addEventListener("pointerup",stopNudge);window.addEventListener("pointercancel",stopNudge);
document.addEventListener("focusin",ev=>{if(ev.target.id==="sel-label"){UI.labelUndo=true;try{ev.target.select()}catch(e){}}});
window.addEventListener("resize",()=>{layoutVars();if(UI.view==="plan")scheduleOverlay()});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flushPersist()});
window.addEventListener("pagehide",flushPersist);
document.addEventListener("input",ev=>{
  const t=ev.target;
  if(t.dataset.f){ensureProject()[t.dataset.f]=t.value;saveProject();$("#pname").textContent=S.project.name||"Untitled project";return}
  if(t.dataset.shname){const sh=(S.project&&S.project.sheets||[]).find(x=>x.id===t.dataset.shname);if(sh){sh.name=t.value.slice(0,60)||"Sheet";saveProject()}return}
  if(t.dataset.phcap){const ph=(S.project&&S.project.photos||[]).find(x=>x.id===t.dataset.phcap);if(ph){ph.caption=t.value.slice(0,200);saveProject()}return}
  if(t.id==="sel-label"){const e=findEl(UI.sel);if(e){if(UI.labelUndo){pushUndo();UI.labelUndo=false}e.label=t.value.slice(0,12);saveProject();scheduleOverlay()}return}
  if(t.dataset.boq&&t.tagName==="INPUT"){const l=S.project.boq.find(x=>x.id===t.dataset.boq);if(l){const k=t.dataset.k;l[k]=k==="desc"?t.value.slice(0,200):k==="pct"?clamp(num(t.value),0,100):num(t.value);saveProject()}return}
});
document.addEventListener("change",ev=>{
  const t=ev.target;
  if(t.id==="in-draw"){onSheetFile(t.files[0],null);t.value="";return}
  if(t.dataset.shrep){onSheetFile(t.files[0],t.dataset.shrep);t.value="";return}
  if(t.id==="in-boq"){onBoqFile(t.files[0]);t.value="";return}
  if(t.id==="in-backup"){importBackup(t.files[0]);t.value="";return}
  if(t.id==="in-photo-cam"||t.id==="in-photo-gal"){addSitePhotos(t.files);t.value="";return}
  if(t.id==="chk-stamp"){ensureProject().stampPhotos=t.checked;saveProject(true);return}
  if(t.id==="proj-switch"){flushPersist();openProject(t.value);return}
  if(t.id==="unit-switch"){UI.unitId=t.value;UI.sheet=null;render();return}
  if(t.id==="f-block"){UI.blockFilter=t.value;render();return}
  if(t.id==="f-stage"){UI.stageFilter=t.value;render();return}
  if(t.dataset.pct){const u=activeUnit();if(u){const up=S.progressByUnit[u.id]=S.progressByUnit[u.id]||{els:{},trades:{},manual:{}};up.manual=up.manual||{};up.manual[t.dataset.pct]=+t.value;saveProject(true);render()}return}
  if(t.dataset.boq&&t.tagName==="SELECT"){const l=S.project.boq.find(x=>x.id===t.dataset.boq);if(l){l[t.dataset.k]=t.value;if(t.dataset.k==="cat"){const ty=TYPES[t.value]||TRADES[t.value];if(!ty||!ty.acts.includes(l.act))l.act=""}saveProject(true);t.blur();render()}return}
  if(t.dataset.f||t.dataset.boq||t.dataset.shname){t.blur();render()}
});
document.addEventListener("focusout",ev=>{if(UI.view==="setup"&&/INPUT/.test(ev.target.tagName))setTimeout(()=>{if(!$("#view").contains(document.activeElement))render()},0)});

function route(){
  const h=location.hash.replace("#","");UI.view=["units","plan","checklist","report","setup"].includes(h)?h:"units";
  UI.sheet=null;UI.more=false;UI.lotModal=null;UI.dateModal=null;UI.photoModal=null;UI.photoView=null;
  if(UI.view!=="plan"&&UI.edit)leaveEdit(true);
  window.scrollTo(0,0);render();
}
window.addEventListener("hashchange",route);
route();
initStore();
if("serviceWorker" in navigator&&location.protocol!=="file:")window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
