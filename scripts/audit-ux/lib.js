const { chromium } = require('playwright'); const fs=require('fs'),path=require('path'); const D=require('./data');
const WEB=__dirname+'/web', PH=__dirname+'/photos', O='http://localhost:5555';
const MIME={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.ttf':'font/ttf','.ico':'image/x-icon','.svg':'image/svg+xml'};
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'};
const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
async function open(browser,size,o={}){
  const [w,h]=size; const ctx=await browser.newContext({viewport:{width:w,height:o.h||h},deviceScaleFactor:2,isMobile:false,hasTouch:false,colorScheme:o.dark?'dark':'light',locale:'fr-FR',timezoneId:'Europe/Paris'});
  const ext=[],errs=[]; const user={id:D.uid,aud:'authenticated',role:'authenticated',email:o.anon?undefined:'camille.test@exemple.invalid',is_anonymous:!!o.anon,app_metadata:{},user_metadata:{},created_at:'2026-12-20T08:00:00Z'};
  const sess={access_token:'eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({sub:D.uid,exp:4e9,role:'authenticated'})).toString('base64url')+'.x',refresh_token:'r',token_type:'bearer',expires_in:36e5,expires_at:4e9,user};
  const rows=o.rows||[], st={offline:false};
  await ctx.route('**/*',async(rt)=>{const rq=rt.request(),u=new URL(rq.url()),p=u.pathname; const J=(b,s=200)=>rt.fulfill({status:s,headers:CORS,contentType:'application/json',body:JSON.stringify(b)});
    if(u.origin===O){let f=path.join(WEB,decodeURIComponent(p)); if(!fs.existsSync(f)||fs.statSync(f).isDirectory())f=WEB+'/index.html'; return rt.fulfill({body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'});}
    if(u.protocol==='blob:'||u.protocol==='data:')return rt.continue();
    if(rq.method()==='OPTIONS')return rt.fulfill({status:204,headers:CORS});
    if(o.offline||st.offline)return rt.abort('internetdisconnected');
    if(u.host.includes('open-meteo')){ if(u.host.startsWith('geocoding')){const q=(u.searchParams.get('name')||'').toLowerCase(); if(o.nocity&&!q.startsWith('ly')||q.startsWith('trifou'))return J({}); if(q.startsWith('saint-den'))return J({results:[{id:1,name:'Saint-Denis',latitude:-20.88,longitude:55.45,population:154765,admin2:'Réunion',country:'La Réunion'},{id:2,name:'Saint-Denis',latitude:48.93,longitude:2.36,population:111135,admin1:'Île-de-France',admin2:'Seine-Saint-Denis',country:'France'}]}); return J({results:[{id:3,latitude:45.75,longitude:4.85,population:520774,name:o.city||'Lyon',admin1:'Auvergne-Rhône-Alpes',admin2:'Rhône',country:'France'},{id:4,latitude:33.2,longitude:-90.5,population:296,name:o.city||'Lyon',admin1:'Mississippi',country:'États-Unis'}]});} return J({daily:{temperature_2m_max:[9],temperature_2m_min:[4],weather_code:[o.wcode??3],precipitation_probability_max:[10]}});}
    if(u.host.endsWith('supabase.co')){
      if(p.startsWith('/auth/v1/otp'))return o.otp429?J({code:429,msg:'For security purposes, you can only request this after 42 seconds.'},429):J({});
      if(p.startsWith('/auth/v1/verify'))return o.badcode?J({code:403,error_code:'otp_expired',msg:'Token has expired or is invalid'},403):J(sess);
      if(p.startsWith('/auth/v1/signup')){await wait(o.slowauth||0);return J(sess);}
      if(p.startsWith('/auth/v1/logout'))return rt.fulfill({status:204,headers:CORS});
      if(p.startsWith('/auth/v1'))return J(user);
      if(p.startsWith('/storage/v1/object/sign/')&&rq.method()==='POST'){const b=rq.postDataJSON();return J(b.paths.map(x=>({path:x,error:null,signedURL:`/object/sign/garments/${x}?token=t`})));}
      if(p.startsWith('/storage/v1/object/sign/')){ if(o.nophoto)return rt.abort(); const f=PH+'/'+path.basename(p); return rt.fulfill({headers:CORS,contentType:'image/jpeg',body:fs.readFileSync(f)});}
      if(p.startsWith('/storage/'))return J({Key:'x',path:'x',Id:'x'});
      if(p.endsWith('/analyze-garment')){await wait(o.scanMs||0); return o.analysis?J({analysis:o.analysis}):J({error:'Analyse impossible'},502);}
      if(p.endsWith('/generate-outfits')){await wait(o.aiMs||0); return o.looks?J({outfits:o.looks}):J({outfits:[],fallback:true});}
      if(p.startsWith('/functions/'))return J({ok:true});
      const t=p.split('/').pop(); if(rq.method()!=='GET')return J([],201);
      if(t==='profiles')return J(o.prof?[o.prof]:[{...D.prof(),onboarded_at:null,answers:{},styles:[],first_name:null,trial_started_at:null}]);
      if(t==='garments')return J(rows); if(t==='outfits')return J(o.hist||[]); return J([]);
    }
    ext.push(u.host); return rt.abort();});
  const top=h<700?20:59, bot=h<700?0:34;
  await ctx.addInitScript(({ses,k,fs_,top,bot,kb,demo,extra})=>{window.__insets={top,bottom:kb?0:bot,left:0,right:0}; if(fs_)globalThis.__fs=fs_; try{ if(!localStorage.getItem('__init')){localStorage.setItem('__init','1'); if(ses)localStorage.setItem(k,JSON.stringify(ses)); if(demo)localStorage.setItem('dressing-ai:demo','1'); for(const[a,b]of Object.entries(extra||{}))localStorage.setItem(a,b);} }catch{}
    addEventListener('DOMContentLoaded',()=>{const d=document.createElement('div');d.id='__sb';d.innerHTML='<span>9:41</span><span>●●● ▮</span>';d.style.cssText=`position:fixed;top:0;left:0;right:0;height:${top}px;display:flex;justify-content:space-between;align-items:center;padding:0 ${top>30?34:8}px;font:600 ${top>30?16:12}px -apple-system,Helvetica;z-index:99998;pointer-events:none;mix-blend-mode:difference;color:#999`;document.documentElement.appendChild(d);
      if(kb){const q=document.createElement('div');q.style.cssText=`position:fixed;left:0;right:0;bottom:0;height:0`;}
      const s=document.createElement('style');s.textContent='*{scrollbar-width:none!important}::-webkit-scrollbar{display:none}';document.head.appendChild(s);});},
    {ses:o.session===false?null:sess,k:'sb-syitvnkpdzeapvvekbzk-auth-token',fs_:o.fs,top,bot,kb:!!o.kb,demo:o.demo,extra:o.extra});
  const pg=await ctx.newPage(); pg.setDefaultTimeout(6000); pg.on('pageerror',e=>errs.push(String(e).slice(0,160)));
  pg.__x={ext,errs,ctx,st}; return pg;}
const MEAS=()=>{const vw=innerWidth,vh=innerHeight,out={small:[],cut:[],over:[]};const vis=(r)=>r.width>1&&r.height>1&&r.bottom>0&&r.top<vh&&r.right>0&&r.left<vw;
 const top=(e,r)=>{const x=Math.min(vw-1,Math.max(0,r.left+r.width/2)),y=Math.min(vh-1,Math.max(0,r.top+r.height/2));const t=document.elementFromPoint(x,y);return t&&(e.contains(t)||t.contains(e));};
 document.querySelectorAll('[role=button],[role=tab],[role=checkbox],[role=radio],button,[tabindex="0"]').forEach(e=>{const r=e.getBoundingClientRect();if(vis(r)&&top(e,r)&&(r.height<43.5||r.width<43.5))out.small.push(`${(e.getAttribute('aria-label')||e.innerText||'?').trim().slice(0,30)} ${Math.round(r.width)}x${Math.round(r.height)}`);});
 document.querySelectorAll('div[dir=auto],input').forEach(e=>{const r=e.getBoundingClientRect();if(!vis(r)||!top(e,r))return;if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+3&&getComputedStyle(e).overflow!=='visible')out.cut.push((e.innerText||e.placeholder||'').slice(0,50));
  let p=e.parentElement,sc=false;while(p){const o=getComputedStyle(p).overflowX;if(o==='auto'||o==='scroll')sc=p.scrollWidth>p.clientWidth+1||sc;p=p.parentElement;} if(!sc&&(r.right>vw+1||r.left<-1))out.over.push((e.innerText||'').slice(0,50));});
 return out;};
module.exports={open,wait,O,MEAS,chromium,D,PH};
