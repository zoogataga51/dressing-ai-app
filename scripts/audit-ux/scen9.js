// Lot 3, commit 2 : garde-robe, fiche, historique, écrans vides
const {O,wait,D}=require('./lib');const {F,H,rows,LF,LH,LLONG,LONG,hist,prof,id}=D;const assert=require('assert');
const go=async(p,u='/',ms=2300)=>{await p.goto(O+u,{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready);await wait(ms);};
const tap=async(p,t,ms=900,e=false)=>{await p.getByText(t,{exact:e}).last().click();await wait(ms);};
const lab=async(p,l,ms=700)=>{await p.getByLabel(l).last().click();await wait(ms);};
const body=(p)=>p.innerText('body');
const A={prof:prof(),rows:rows(F),looks:LF,hist:hist(LF)},M={prof:prof({answers:{wardrobe:['men']}}),rows:rows(H),looks:LH,hist:hist(LH)},V={prof:prof(),rows:[]};
const nus=rows(F).map(r=>({...r}));
const L=[];const s=(i,o,f)=>L.push([i,o,f]);
s('L3-gr-recherche',A,async(p,c)=>{await go(p,'/garde-robe');await tap(p,'Robes',700,true);await lab(p,'Rechercher');await p.locator('input').last().fill('ECHARPE');await wait(700);await c('a');assert(/Écharpe camel/.test(await body(p)));assert(/1 pièce\b/i.test(await body(p)));await p.locator('input').last().fill('licorne');await wait(500);await c('b-rien');await tap(p,'Voir toute ma garde-robe');assert(/2 pièces · Robes/i.test(await body(p)));console.log('recherche : trouve hors du filtre et sans accent');});
s('L3-gr-homme',M,async(p,c)=>{await go(p,'/garde-robe');assert(!/Robes/.test(await body(p)));await c();console.log('homme : pas de filtre Robes');});
s('L3-gr-vide',V,async(p,c)=>{await go(p,'/garde-robe');await c('a');await tap(p,'Ajouter mes vêtements',1200);assert(/10 photos/.test(await body(p)));});
s('L3-gr-long',{...A,rows:rows(F,14).map((r,i)=>({...r,label:LONG[i%LONG.length]}))},async(p,c)=>{await go(p,'/garde-robe');await c();});
s('L3-gr-20',A,async(p,c)=>{await go(p,'/garde-robe');await c('a');});
s('L3-gr-derniere',{...A,rows:rows(F).filter((r,i)=>i!==11)},async(p,c)=>{await go(p,'/garde-robe');await tap(p,'Robes',700,true);await lab(p,/^Robe portefeuille/,1200);await p.getByText('Retirer de ma garde-robe').click();await wait(500);await tap(p,'Retirer',1300,true);const t=await body(p);assert(!/Robes/.test(t)&&/19|18/.test(t));await c();console.log('dernière robe retirée : retour à Tout');});
s('L3-hi-liste',A,async(p,c)=>{await go(p,'/historique');await c('a');assert(!/humeur/.test(await body(p)));await tap(p,'Camel et plissé',1200);assert(/Le mot du styliste/i.test(await body(p)));});
s('L3-hi-vide',{...A,hist:[]},async(p,c)=>{await go(p,'/historique');await c('a');const t=await body(p);assert(!/plus portée/.test(t));await tap(p,'Voir mes looks du jour',2500);assert(/Je porte ce look/.test(await body(p)));console.log('historique vide : mène au look du jour');});
s('L3-hi-neuf',V,async(p,c)=>{await go(p,'/historique');await c();});
s('L3-hi-long',{...A,hist:hist(LLONG)},async(p,c)=>{await go(p,'/historique');await c();});
s('L3-hi-retirees',{...A,rows:rows(F).slice(0,3)},async(p,c)=>{await go(p,'/historique');await c();});
s('L3-fi-jamais',{...A,hist:[]},async(p,c)=>{await go(p,'/vetement/'+id(1));await c();const t=await body(p);assert(/Pas encore portée/.test(t)&&!/0 fois|Jamais/.test(t));});
s('L3-aj-compte',{prof:prof(),rows:rows(F,7)},async(p,c)=>{await go(p,'/ajout?onboarding=1');await c();assert(/7\/10/.test(await body(p)));});
for(const[k,o]of[['sombre',{dark:1,extra:{'dressing-ai:theme-mode':'dark'}}],['grand',{fs:1.35}]]){s('L3-c2'+k,{...A,...o},async(p,c)=>{await go(p,'/garde-robe');await c('a');await go(p,'/historique');await c('b');});s('L3-c2'+k+'-vide',{...V,...o},async(p,c)=>{await go(p,'/garde-robe');await c('vide-a');await go(p,'/historique');await c('vide-b');});}
module.exports=L;
