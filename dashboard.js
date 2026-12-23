// Koppelt de cijfers uit data.js aan de pagina
const dash=(()=>{const calcs={},tekeningen={};
  const data=id=>({status:'ok',data:DATA[id]||calcs[id].fn(...calcs[id].inputs.map(i=>data(i).data))});
  const draw=(naam,fn)=>{if(fn)tekeningen[naam]=fn;for(const el of document.querySelectorAll('[data-draw="'+naam+'"]'))tekeningen[naam](el)};
  let breedte=innerWidth,t;addEventListener('resize',()=>{if(innerWidth===breedte)return;breedte=innerWidth;clearTimeout(t);t=setTimeout(()=>Object.keys(tekeningen).filter(n=>n!=='videos').forEach(n=>draw(n)),120)});
  return{data,draw,calc:(id,o)=>{calcs[id]=o}}})();

const nl=(v,d=0)=>new Intl.NumberFormat('nl-NL',{minimumFractionDigits:d,maximumFractionDigits:d}).format(v);
const kort=v=>v>=1e4?nl(Math.round(v/1e3))+'K':v>=1e3?nl(v/1e3,1).replace(',0','')+'K':nl(v);
const P='#a489fd',Y='#f8ff63',K='#0a0a0a';
const dt=s=>new Date(s+'T00:00:00Z'),mnd=['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'];
const dag=d=>d.getUTCDate()+' '+mnd[d.getUTCMonth()];
const beweeg=matchMedia('(prefers-reduced-motion: no-preference)').matches,gezien={};
let kanaal='alles',sorteer='weergaven';

dash.calc('ratio',{inputs:['platform'],title:'Interacties per 1.000 weergaven',description:'Interacties gedeeld door weergaven, maal 1.000',fn:(platform)=>platform.map(r=>({platform:r.platform,per_1000:r.interacties/r.weergaven*1000}))});
dash.calc('videotaal',{inputs:['videos'],title:'Weergaven van alle video\'s',description:'Som van de tien video\'s, afgerond op honderdtallen',fn:(videos)=>[{weergaven:Math.round(videos.reduce((s,v)=>s+v.weergaven,0)/100)*100}]});
dash.calc('toppers',{inputs:['videos'],title:'Best scorende video\'s',description:'De hoogste video per meting',fn:(videos)=>[['bekeken','weergaven'],['interacties','interacties'],['kijktijd','fb_gem_sec']].map(([prijs,k])=>{const t=videos.reduce((a,b)=>b[k]>a[k]?b:a);return{prijs,video:t.video,waarde:t[k]}})});
dash.calc('kernpubliek',{inputs:['publiek'],title:'Instagramvolgers van 35 tot en met 54',description:'Som van 35-44 en 45-54 jaar',fn:(publiek)=>[{procent:publiek.filter(r=>r.groep==='leeftijd'&&(r.naam==='35-44'||r.naam==='45-54')).reduce((s,r)=>s+Number(r.procent),0)}]});
dash.calc('maand',{inputs:['dag','videos'],title:'Weergaven per maand',description:'Dagwaarden opgeteld, TikTok op plaatsingsdatum',fn:(dagen,videos)=>[['10','oktober'],['11','november'],['12','december']].map(([m,naam])=>{const som=(r,k)=>r.filter(x=>x.datum.slice(5,7)===m).reduce((s,x)=>s+Number(x[k]),0);return{maand:naam,facebook:som(dagen,'facebook'),instagram:som(dagen,'instagram'),tiktok:som(videos,'tiktok')}})});
dash.calc('volgers',{inputs:['dag','platform'],title:'Volgers erbij sinds 1 oktober',description:'Volgers per dag min de stand bij de start',fn:(dagen,platform)=>{const s=Object.fromEntries(platform.map(p=>[p.platform,p.volgers_start]));return dagen.map(r=>({datum:r.datum,facebook:Number(r.fb_volgers)-s.Facebook,instagram:Number(r.ig_volgers)-s.Instagram}))}});

dash.calc('meta_totaal',{inputs:['meta_campagne'],title:'Meta Ads totaal',description:'Som van de vier campagnes, met de kosten per 1.000 weergaven',fn:(campagnes)=>{const u=campagnes.reduce((s,r)=>s+r.uitgegeven,0),w=campagnes.reduce((s,r)=>s+r.weergaven,0);return[{uitgegeven:u,weergaven:w,per_1000:u/w*1000}]}});
dash.calc('meta_kosten',{inputs:['meta_campagne'],title:'Kosten per resultaat',description:'Uitgaven gedeeld door bezoeken, en door weergaven maal 1.000',fn:(campagnes)=>campagnes.map(r=>({campagne:r.campagne,per_bezoek:r.bezoeken?r.uitgegeven/r.bezoeken:null,per_1000:r.uitgegeven/r.weergaven*1000}))});
dash.calc('meta_aandeel',{inputs:['meta_leeftijd'],title:'Advertentieweergaven naar leeftijd',description:'Aandeel van elke leeftijdsgroep in procenten',fn:(leeftijden)=>{const t=leeftijden.reduce((s,r)=>s+Number(r.weergaven),0);return leeftijden.map(r=>({leeftijd:r.leeftijd,procent:Number(r.weergaven)/t*100}))}});

dash.calc('google_kosten',{inputs:['google_totaal'],title:'Google Ads kosten per klik',description:'Uitgaven gedeeld door klikken',fn:(totaal)=>totaal.map(r=>({per_klik:r.kosten/r.klikken}))});
dash.calc('google_zoekkosten',{inputs:['google_zoekwoord'],title:'Kosten per klik per zoekwoord',description:'Uitgaven gedeeld door klikken',fn:(woorden)=>woorden.map(r=>({zoekwoord:r.zoekwoord,per_klik:r.kosten/r.klikken}))});

function rij(el){const d=dash.data(el.dataset.source);if(d.status!=='ok')return null;if(el.dataset.row)return d.data[+el.dataset.row];const w=el.dataset.where.split('&').map(x=>x.split('=').map(decodeURIComponent));return d.data.find(r=>w.every(([k,v])=>String(r[k])===v))}
dash.draw('n',el=>{const r=rij(el);if(!r){el.textContent='';return}const v=Number(r[el.dataset.field]),f=el.dataset.fmt;el.textContent=f==='k'?kort(v):nl(v,f?+f:0)});
dash.draw('t',el=>{const r=rij(el);el.textContent=r?r[el.dataset.field]:''});

for(const b of document.querySelectorAll('[data-kan]'))b.addEventListener('click',()=>{kanaal=b.dataset.kan;for(const c of document.querySelectorAll('[data-kan]'))c.setAttribute('aria-pressed',c===b);dash.draw('dag')});
for(const b of document.querySelectorAll('[data-sort]'))b.addEventListener('click',()=>{sorteer=b.dataset.sort;for(const c of document.querySelectorAll('[data-sort]'))c.setAttribute('aria-pressed',c===b);dash.draw('videos');for(const s of document.querySelectorAll('.j-strip'))s.scrollTo({left:0,behavior:beweeg?'smooth':'auto'})});

function doek(el,label){el.replaceChildren();const w=el.clientWidth,h=el.clientHeight;const svg=d3.select(el).append('svg').attr('width',w).attr('height',h).attr('role','img').attr('aria-label',label);const tip=d3.select(el).append('div').attr('class','j-tip');return{w,h,svg,tip}}
function toon(o,x,y,kop,regels){o.tip.selectAll('*').remove();o.tip.append('b').text(kop);for(const[c,t]of regels){const d=o.tip.append('div');if(c)d.append('i').style('background',c);d.append('span').text(t)}const b=o.tip.node(),bw=b.offsetWidth,bh=b.offsetHeight;o.tip.style('left',Math.max(8,Math.min(o.w-bw-8,x+16+bw>o.w?x-bw-16:x+16))+'px').style('top',Math.max(0,Math.min(o.h-bh,y-bh/2))+'px').style('opacity',1)}
const weg=o=>o.tip.style('opacity',0);
const asX=(o,x,y,data,kleur,rand)=>{const t=data.map(d=>d.d).filter(d=>d.getUTCDate()===1||(o.w>620&&d.getUTCDate()===15));o.svg.append('g').selectAll('text').data(t).join('text').attr('x',d=>Math.max(rand===10?14:0,x(d))).attr('y',y).attr('text-anchor',d=>x(d)<30+rand?'start':'middle').style('fill',kleur).text(dag)};

dash.draw('dag',el=>{
  const a=dash.data('dag'),v=dash.data('videos');if(a.status!=='ok'||v.status!=='ok'){el.replaceChildren();return}
  const D=a.data.map(r=>({d:dt(r.datum),facebook:+r.facebook,instagram:+r.instagram,s:r.datum}));
  const keys=kanaal==='alles'?['instagram','facebook']:[kanaal],kl={facebook:P,instagram:Y};
  const o=doek(el,'Weergaven per dag van 1 oktober tot en met 22 december'),{w,h,svg}=o,m={t:56,b:44};
  const x=d3.scaleUtc(d3.extent(D,r=>r.d),[0,w]),max=d3.max(D,r=>d3.sum(keys,k=>r[k])),y=d3.scaleLinear([0,max],[h-m.b,m.t]);
  const defs=svg.append('defs');
  for(const k of keys){const g=defs.append('linearGradient').attr('id','jg-'+k).attr('x2',0).attr('y2',1);g.append('stop').attr('offset','0%').attr('stop-color',kl[k]).attr('stop-opacity',.75);g.append('stop').attr('offset','100%').attr('stop-color',kl[k]).attr('stop-opacity',k==='instagram'?.4:.08)}
  const ticks=y.ticks(4).filter(t=>t>0);
  svg.append('g').selectAll('line').data(ticks).join('line').attr('x2',w).attr('y1',y).attr('y2',y).style('stroke','rgba(255,255,255,.1)');
  svg.append('g').selectAll('text').data(ticks).join('text').attr('x',Math.min(64,w*.045)+4).attr('y',t=>y(t)-7).style('fill','rgba(255,255,255,.6)').text(kort);
  const clip=defs.append('clipPath').attr('id','jclip').append('rect').attr('height',h+20).attr('y',-20).attr('width',w);
  const g=svg.append('g').attr('clip-path','url(#jclip)');
  for(const s of d3.stack().keys(keys)(D)){
    const A=d3.area().x((_,i)=>x(D[i].d)).y0(p=>y(p[0])).y1(p=>y(p[1])),L=d3.line().x((_,i)=>x(D[i].d)).y(p=>y(p[1]));
    g.append('path').attr('d',A(s)).attr('fill','url(#jg-'+s.key+')');
    g.append('path').attr('d',L(s)).attr('fill','none').style('stroke',kl[s.key]).style('stroke-width',2.5).style('stroke-linejoin','round').style('filter','drop-shadow(0 0 10px '+kl[s.key]+')')}
  if(beweeg&&!gezien.dag){gezien.dag=1;clip.attr('width',0).transition().duration(1800).ease(d3.easeCubicInOut).attr('width',w)}
  const tot=r=>d3.sum(keys,k=>r[k]),top=D.reduce((p,q)=>tot(q)>tot(p)?q:p);
  const lab=svg.append('g').attr('transform',`translate(${x(top.d)},${y(tot(top))})`);
  lab.append('circle').attr('r',6).attr('fill','#fff');
  const end=x(top.d)>w/2?'end':'start',dx=end==='end'?-16:16;
  lab.append('text').attr('x',dx).attr('y',-2).attr('text-anchor',end).style('font-size','17px').style('font-weight',600).style('fill','#fff').text(kort(tot(top))+' op '+dag(top.d));
  const vid=v.data.find(r=>r.datum===top.s);if(vid&&w>520)lab.append('text').attr('x',dx).attr('y',19).attr('text-anchor',end).style('fill','rgba(255,255,255,.75)').text(vid.video);
  asX(o,x,h-14,D,'rgba(255,255,255,.65)',10);
  if(keys.length>1){const k=svg.append('g').attr('transform',`translate(${Math.min(64,w*.045)+4},16)`);[['Facebook',P,0],['Instagram',Y,100]].forEach(([n,c,q])=>{k.append('rect').attr('x',q).attr('width',11).attr('height',11).attr('rx',3).attr('fill',c);k.append('text').attr('x',q+18).attr('y',10).style('fill','#fff').text(n)})}
  const lijn=svg.append('line').attr('y1',m.t-10).attr('y2',h-m.b).style('stroke','#fff').style('opacity',0);
  const bis=d3.bisector(r=>r.d).center;
  svg.append('rect').attr('width',w).attr('height',h).attr('fill','transparent').on('pointermove pointerdown',e=>{const[px]=d3.pointer(e,svg.node()),r=D[bis(D,x.invert(px))];lijn.attr('x1',x(r.d)).attr('x2',x(r.d)).style('opacity',.5);const vv=v.data.find(q=>q.datum===r.s),rg=[...keys].reverse().map(k=>[kl[k],(k==='facebook'?'Facebook ':'Instagram ')+nl(r[k])]);if(vv)rg.push(['#0a0a0a','Video: '+vv.video]);toon(o,x(r.d),y(tot(r)),dag(r.d),rg)}).on('pointerleave',()=>{weg(o);lijn.style('opacity',0)});
});

dash.draw('videos',el=>{
  const d=dash.data('videos');el.replaceChildren();if(d.status!=='ok')return;
  const R=[...d.data].sort((a,b)=>sorteer==='datum'?b.datum.localeCompare(a.datum):b[sorteer]-a[sorteer]);
  for(const r of R){
    const c=d3.select(el).append('article').attr('class','j-v');
    if(/^assets\/[a-z0-9-]+\.jpg$/.test(r.beeld))c.append('img').attr('src',r.beeld).attr('alt','');
    c.append('span').attr('class','j-vd').text(dag(dt(r.datum)));
    const t=c.append('div').attr('class','j-vt'),ia=sorteer==='interacties';
    t.append('strong').text(ia?nl(r.interacties):kort(r.weergaven));
    t.append('span').text(ia?'interacties':'weergaven');
    t.append('h3').text(r.video);
    t.append('span').text(ia?kort(r.weergaven)+' weergaven':nl(r.interacties)+' interacties');
    t.append('span').text('FB '+kort(r.facebook)+'  ·  IG '+kort(r.instagram)+'  ·  TT '+kort(r.tiktok));
  }
});

dash.draw('maand',el=>{
  const q=dash.data('maand');if(q.status!=='ok'){el.replaceChildren();return}
  const o=doek(el,'Weergaven per maand, gestapeld per kanaal'),{w,h,svg}=o,D=q.data,ks=[['facebook',P,'Facebook'],['instagram',Y,'Instagram'],['tiktok','#fff','TikTok']];
  const tot=r=>r.facebook+r.instagram+r.tiktok,x=d3.scaleBand(D.map(r=>r.maand),[0,w]).padding(.28),y=d3.scaleLinear([0,d3.max(D,tot)],[h-32,34]);
  for(const r of D){let b=0;const g=svg.append('g');for(const[k,c]of ks){const y1=y(b+r[k]),y0=y(b);g.append('rect').attr('x',x(r.maand)).attr('width',x.bandwidth()).attr('y',y1).attr('height',Math.max(1,y0-y1-2)).attr('rx',5).attr('fill',c);b+=r[k]}
    g.append('text').attr('x',x(r.maand)+x.bandwidth()/2).attr('y',y(b)-12).attr('text-anchor','middle').style('font-size','20px').style('font-weight',600).text(kort(b));
    g.append('text').attr('x',x(r.maand)+x.bandwidth()/2).attr('y',h-6).attr('text-anchor','middle').style('font-size','15px').style('opacity',.75).text(r.maand);
    g.append('rect').attr('x',x(r.maand)).attr('width',x.bandwidth()).attr('height',h).attr('fill','transparent').on('pointermove pointerdown',()=>toon(o,x(r.maand)+x.bandwidth(),h/2,r.maand,ks.map(([k,c,n])=>[c==='#fff'?'#0a0a0a':c,n+' '+nl(r[k])]))).on('pointerleave',()=>weg(o))}
});

dash.draw('volgers',el=>{
  const q=dash.data('volgers');if(q.status!=='ok'){el.replaceChildren();return}
  const D=q.data.map(r=>({d:dt(r.datum),facebook:r.facebook,instagram:r.instagram})),o=doek(el,'Volgers erbij sinds 1 oktober op Facebook en Instagram'),{w,h,svg}=o,rm=104;
  const x=d3.scaleUtc(d3.extent(D,r=>r.d),[26,w-rm]),y=d3.scaleLinear([-6,42],[h-34,10]);
  for(const t of[0,20,40]){svg.append('line').attr('x1',26).attr('x2',w-rm).attr('y1',y(t)).attr('y2',y(t)).style('stroke','rgba(10,10,10,.16)');svg.append('text').attr('y',y(t)+4).style('opacity',.65).text(t)}
  const L=[['facebook','#5b35d5','Facebook',12],['instagram',K,'Instagram',-6]];
  for(const[k,c,n,dy]of L){svg.append('path').attr('fill','none').style('stroke',c).style('stroke-width',3.5).style('stroke-linejoin','round').attr('d',d3.line().x(r=>x(r.d)).y(r=>y(r[k]))(D));const e=D[D.length-1];svg.append('circle').attr('cx',x(e.d)).attr('cy',y(e[k])).attr('r',5).attr('fill',c);svg.append('text').attr('x',w-rm+12).attr('y',y(e[k])+dy).style('font-weight',600).style('font-size','14px').text(n+' +'+e[k])}
  asX({w:0,svg},x,h-6,D,K,26);
  const lijn=svg.append('line').attr('y1',10).attr('y2',h-34).style('stroke',K).style('opacity',0),bis=d3.bisector(r=>r.d).center;
  svg.append('rect').attr('width',w).attr('height',h).attr('fill','transparent').on('pointermove pointerdown',e=>{const r=D[bis(D,x.invert(d3.pointer(e,svg.node())[0]))];lijn.attr('x1',x(r.d)).attr('x2',x(r.d)).style('opacity',.4);toon(o,x(r.d),h/2,dag(r.d),L.map(([k,c,n])=>[c,n+' '+(r[k]>0?'+':'')+r[k]]))}).on('pointerleave',()=>{weg(o);lijn.style('opacity',0)});
});

dash.draw('bezoek',el=>{
  const q=dash.data('dag');if(q.status!=='ok'){el.replaceChildren();return}
  const D=q.data.map(r=>({d:dt(r.datum),v:+r.paginabezoeken})),o=doek(el,'Paginabezoeken per dag op Facebook'),{w,h,svg}=o,bw=w/D.length;
  const y=d3.scaleLinear([0,d3.max(D,r=>r.v)],[h-30,26]),x=d=>D.findIndex(r=>+r.d===+d)*bw+bw/2,top=D.reduce((a,b)=>b.v>a.v?b:a);
  svg.append('line').attr('x2',w).attr('y1',h-30).attr('y2',h-30).style('stroke',K).style('opacity',.3);
  svg.append('g').selectAll('rect').data(D).join('rect').attr('x',(r,i)=>i*bw+bw*.12).attr('width',bw*.76).attr('y',r=>y(r.v)).attr('height',r=>h-30-y(r.v)).attr('rx',Math.min(4,bw*.3)).attr('fill',K);
  svg.append('text').attr('x',x(top.d)-bw).attr('y',y(top.v)+12).attr('text-anchor','end').style('font-size','16px').style('font-weight',600).text(top.v+' op '+dag(top.d));
  asX(o,x,h-6,D,K,0);
  svg.append('rect').attr('width',w).attr('height',h).attr('fill','transparent').on('pointermove pointerdown',e=>{const i=Math.max(0,Math.min(D.length-1,Math.floor(d3.pointer(e,svg.node())[0]/bw)));toon(o,i*bw+bw/2,h/2,dag(D[i].d),[[null,D[i].v+' bezoeken']])}).on('pointerleave',()=>weg(o));
});

const groep=g=>{const d=dash.data('publiek');return d.status==='ok'?d.data.filter(r=>r.groep===g).map(r=>({naam:r.naam,p:+r.procent})):null};
dash.draw('leeftijd',el=>{
  const D=groep('leeftijd');if(!D){el.replaceChildren();return}
  const o=doek(el,'Leeftijdsverdeling van de Instagramvolgers'),{w,h,svg}=o,x=d3.scaleBand(D.map(r=>r.naam),[0,w]).padding(.16),y=d3.scaleLinear([0,d3.max(D,r=>r.p)],[h-32,32]);
  for(const r of D){const kern=r.p>20,cx=x(r.naam)+x.bandwidth()/2;svg.append('rect').attr('x',x(r.naam)).attr('width',x.bandwidth()).attr('y',y(r.p)).attr('height',h-32-y(r.p)).attr('rx',10).attr('fill',kern?P:'#e0d7fb').on('pointermove pointerdown',()=>toon(o,cx,h/2,r.naam+' jaar',[[null,nl(r.p,1)+'% van de volgers']])).on('pointerleave',()=>weg(o));
    svg.append('text').attr('x',cx).attr('y',y(r.p)-10).attr('text-anchor','middle').style('font-weight',600).style('font-size','17px').text(nl(r.p)+'%');svg.append('text').attr('x',cx).attr('y',h-8).attr('text-anchor','middle').style('font-size',w<380?'13px':'15px').text(r.naam)}
});
dash.draw('geslacht',el=>{const D=groep('geslacht');el.replaceChildren();if(!D)return;D.forEach((r,i)=>d3.select(el).append('div').style('flex',r.p+' 1 0').style('background',[P,Y,'#3a3a40'][i]).style('color',i<2?K:'#fff').text(r.naam+' '+nl(r.p)+'%'))});
dash.draw('steden',el=>{const D=groep(el.dataset.g);el.replaceChildren();if(!D)return;const ig=el.dataset.g==='stad_instagram';for(const r of D.slice(0,8)){const l=d3.select(el).append('li');l.append('span').text(r.naam);l.append('i').style('width',r.p/D[0].p*100+'%').style('background',ig?K:P);l.append('span').text(nl(r.p,1)+'%')}});

dash.draw('effect',el=>{
  const a=dash.data('dag'),m=dash.data('meta_dag');if(a.status!=='ok'||m.status!=='ok'){el.replaceChildren();return}
  const M=new Map(m.data.map(r=>[r.datum,r])),D=a.data.map(r=>({d:dt(r.datum),v:Number(r.facebook)+Number(r.instagram),w:Number(M.get(r.datum)?.weergaven||0),u:Number(M.get(r.datum)?.uitgegeven||0)}));
  const o=doek(el,'Weergaven per dag, met de periodes waarin advertenties liepen'),{w,h,svg}=o,x=d3.scaleUtc(d3.extent(D,r=>r.d),[0,w]),y=d3.scaleLinear([0,d3.max(D,r=>r.v)],[h-34,34]),st=w/(D.length-1);
  const blok=[];D.forEach((r,i)=>{if(!r.u)return;const l=blok[blok.length-1];if(l&&l.b===i-1){l.b=i;l.u+=r.u}else blok.push({a:i,b:i,u:r.u})});
  for(const b of blok){const x0=Math.max(0,b.a*st-st/2),x1=Math.min(w,b.b*st+st/2);svg.append('rect').attr('x',x0).attr('width',x1-x0).attr('y',0).attr('height',h-34).attr('rx',12).attr('fill',Y).attr('fill-opacity',.17);
    svg.append('text').attr('x',x0+12).attr('y',22).style('font-weight',600).style('font-size',w<520?'13px':'15px').style('fill',Y).text((w<520?'':'Advertenties aan: ')+'€ '+nl(b.u))}
  for(const t of y.ticks(3).filter(t=>t>0)){svg.append('line').attr('x2',w).attr('y1',y(t)).attr('y2',y(t)).style('stroke','rgba(255,255,255,.12)');svg.append('text').attr('y',y(t)-6).style('fill','rgba(255,255,255,.65)').text(kort(t))}
  svg.append('path').attr('d',d3.area().x(r=>x(r.d)).y0(h-34).y1(r=>y(r.v))(D)).attr('fill','#e0d7fb').attr('fill-opacity',.22);
  svg.append('path').attr('d',d3.line().x(r=>x(r.d)).y(r=>y(r.v))(D)).attr('fill','none').style('stroke','#e0d7fb').style('stroke-width',2.5).style('stroke-linejoin','round');
  asX(o,x,h-8,D,'rgba(255,255,255,.65)',0);
  const lijn=svg.append('line').attr('y1',30).attr('y2',h-34).style('stroke','#fff').style('opacity',0),bis=d3.bisector(r=>r.d).center;
  svg.append('rect').attr('width',w).attr('height',h).attr('fill','transparent').on('pointermove pointerdown',e=>{const r=D[bis(D,x.invert(d3.pointer(e,svg.node())[0]))];lijn.attr('x1',x(r.d)).attr('x2',x(r.d)).style('opacity',.5);toon(o,x(r.d),h/2,dag(r.d),[[null,nl(r.v)+' weergaven'],[null,r.u?'€ '+nl(r.u,2)+' aan advertenties':'geen advertenties']])}).on('pointerleave',()=>{weg(o);lijn.style('opacity',0)});
});
dash.draw('campagnes',el=>{
  const c=dash.data('meta_campagne'),k=dash.data('meta_kosten');el.replaceChildren();if(c.status!=='ok'||k.status!=='ok')return;
  for(const r of c.data){const q=k.data.find(z=>z.campagne===r.campagne),g=d3.select(el).append('div');
    const n=g.append('div');n.append('h4').text(r.campagne);n.append('span').text(dag(dt(r.van))+' t/m '+dag(dt(r.tot)));
    for(const[v,l]of[['€ '+nl(r.uitgegeven,2),'uitgegeven'],[nl(r.weergaven),'weergaven'],r.bezoeken?[nl(r.bezoeken)+' bezoeken','€ '+nl(q.per_bezoek,2)+' per bezoek']:['€ '+nl(q.per_1000,2),'per 1.000 weergaven']]){const t=g.append('div');t.append('strong').text(v);t.append('span').text(l)}}
});
dash.draw('adleeftijd',el=>{
  const q=dash.data('meta_aandeel');if(q.status!=='ok'){el.replaceChildren();return}
  const D=q.data,o=doek(el,'Advertentieweergaven naar leeftijd'),{w,h,svg}=o,x=d3.scaleBand(D.map(r=>r.leeftijd),[0,w]).padding(.16),y=d3.scaleLinear([0,d3.max(D,r=>r.procent)],[h-32,32]);
  for(const r of D){const cx=x(r.leeftijd)+x.bandwidth()/2;svg.append('rect').attr('x',x(r.leeftijd)).attr('width',x.bandwidth()).attr('y',y(r.procent)).attr('height',h-32-y(r.procent)).attr('rx',10).attr('fill',r.leeftijd==='55-64'||r.leeftijd==='65+'?Y:'rgba(255,255,255,.28)').on('pointermove pointerdown',()=>toon(o,cx,h/2,r.leeftijd+' jaar',[[null,nl(r.procent,1)+'% van de advertentieweergaven']])).on('pointerleave',()=>weg(o));
    svg.append('text').attr('x',cx).attr('y',y(r.procent)-10).attr('text-anchor','middle').style('font-weight',600).style('font-size','17px').text(nl(r.procent)+'%');svg.append('text').attr('x',cx).attr('y',h-8).attr('text-anchor','middle').style('font-size',w<380?'13px':'15px').text(r.leeftijd)}
});
dash.draw('zoekwoorden',el=>{
  const z=dash.data('google_zoekwoord'),k=dash.data('google_zoekkosten');el.replaceChildren();if(z.status!=='ok'||k.status!=='ok')return;
  const max=d3.max(z.data,r=>r.klikken);
  for(const r of z.data){const q=k.data.find(x=>x.zoekwoord===r.zoekwoord),g=d3.select(el).append('div'),h=g.append('h4');h.append('b').style('font-weight',600).text(r.zoekwoord);h.append('b').style('white-space','nowrap').style('flex','none').text(nl(r.klikken)+' klikken');g.append('i').style('width',r.klikken/max*100+'%');g.append('span').text(nl(r.ctr,1)+'% klikt door, € '+nl(q.per_klik,2)+' per klik')}
});
dash.draw('zoekopdrachten',el=>{const z=dash.data('google_zoekopdracht');el.replaceChildren();if(z.status!=='ok')return;for(const r of z.data)d3.select(el).append('li').text(r.zoekopdracht)});
