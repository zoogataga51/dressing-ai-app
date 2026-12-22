const {O,wait,D,PH}=require('./lib'); const {F,H,LONG,rows,LF,LH,LLONG,hist,prof,id,day}=D;
const go=async(pg,p='/',ms=1500)=>{await pg.goto(O+p,{waitUntil:'load'});await pg.evaluate(()=>document.fonts.ready);await wait(ms);};
const tap=async(pg,t,ms=700,exact=false)=>{await pg.getByText(t,{exact}).last().click();await wait(ms);};
const lab=async(pg,l,ms=700)=>{await pg.getByLabel(l,{exact:true}).last().click();await wait(ms);};
const bas=async(pg)=>{await pg.evaluate(()=>{let b=null,m=0;document.querySelectorAll('div').forEach(e=>{const o=getComputedStyle(e).overflowY;const r=e.getBoundingClientRect();if((o==='auto'||o==='scroll')&&e.scrollHeight>e.clientHeight+2&&r.width>200&&r.right>0&&r.left<innerWidth&&e.scrollHeight-e.clientHeight>=m){m=e.scrollHeight-e.clientHeight;b=e;}});if(b)b.scrollTop=1e6;});await wait(350);};
const longF=rows(F).map((r,i)=>i<20&&[3,7,13,15,8,13].includes(i)?{...r,label:LONG[i%4]}:r);
const lookLong=rows(F).map((r)=>r.id===id(3)?{...r,label:LONG[0]}:r.id===id(9)?{...r,label:LONG[1]}:r.id===id(14)?{...r,label:LONG[2]}:r);
const A={prof:prof(),rows:rows(F),looks:LF,hist:hist(LF)};
const M={prof:prof({first_name:'Yanis',city:'Lille',answers:{wardrobe:['men'],styles:['street','classic']},styles:['street','classic']}),rows:rows(H),looks:LH,hist:hist(LH),city:'Lille'};
const AN=(o={})=>({is_garment:true,category:'dress',subtype:'Robe',label:'Robe portefeuille fleurie',color_name:'Rose',color_hex:'#D9A5A0',fit:'regular',material:'Viscose',pattern:'Fleuri',seasons:['spring','summer'],warmth:1,formality:2,confidence:.94,...o});
const pick=async(pg,f='robefleurie',ms=1500)=>{const[c]=await Promise.all([pg.waitForEvent('filechooser'),pg.getByText('Galerie').last().click()]);await c.setFiles(`${PH}/${f}.jpg`);await wait(ms);};
const L=[]; const s=(id,o,f)=>L.push([id,o,f]);
const anon={session:false,anon:true};
// ——— Inscription
s('01-accueil',{session:false},async(p,c)=>{await go(p,'/',2200);await c();});
s('02-connexion',{session:false,badcode:true},async(p,c)=>{await go(p);await tap(p,'déjà un compte');await c('a-vide');await p.locator('input').last().fill('camille');await tap(p,'Recevoir mon code');await c('b-email-invalide');await p.locator('input').last().fill('camille.test@exemple.fr');await tap(p,'Recevoir mon code',1000);await c('c-code');await p.keyboard.type('123456');await wait(1000);await c('d-code-faux');});
s('02-connexion-erreurs',{session:false,otp429:true},async(p,c)=>{await go(p);await tap(p,'déjà un compte');await p.locator('input').last().fill('camille.test@exemple.fr');await tap(p,'Recevoir mon code',900);await c('e-trop-de-demandes');});
s('02-connexion-horsligne',{session:false,offline:true},async(p,c)=>{await go(p);await tap(p,'déjà un compte');await p.locator('input').last().fill('camille.test@exemple.fr');await tap(p,'Recevoir mon code',1200);await c('f-hors-ligne');});
s('01-accueil-horsligne',{session:false,offline:true},async(p,c)=>{await go(p);await tap(p,'Créer mon profil',1500);await c();});
s('02-connexion-clavier',{session:false,kb:1},async(p,c)=>{await go(p);await tap(p,'déjà un compte');await c('g-clavier');await p.locator('input').last().fill('camille.test@exemple.fr');await tap(p,'Recevoir mon code',900);await c('h-code-clavier');});
s('02-securiser',{...A,anon:true},async(p,c)=>{await go(p,'/onboarding/connexion?mode=link');await c();});
const quest=async(p,c,rayon,only)=>{await go(p,'/onboarding/questionnaire',1500);for(let i=1;i<=20;i++){const k=String(i).padStart(2,'0');const inp=p.locator('input');if(!only||only.includes(i))await c(`q${k}`);
  if(await inp.count()){await inp.last().fill(i===1?'Camille':'Lyon');await wait(150);await tap(p,'Continuer',650);continue;}
  const op=p.getByRole('checkbox');const n=await op.count();if(i===2){await p.getByText(rayon,{exact:true}).last().click();await wait(900);continue;}
  const cont=p.getByText(/^(Continuer|Passer|Passer aux duels de looks)$/);const multi=await cont.count();await op.nth(Math.min(1,n-1)).click();await wait(multi&&i!==15?300:900);
  if(multi&&i!==15&&n>3){await op.nth(2).click();await wait(350);} if(i===5||i===10)await c(`q${k}-choisi`);
  if(multi&&i!==15&&await cont.count()){const t=(await p.locator('body').innerText());if(i<20||t.includes('Passer aux duels'))await cont.last().click();await wait(700);} }};
s('03-questionnaire-femme',{...anon},async(p,c)=>{await go(p);await tap(p,'Créer mon profil',1500);await quest(p,c,'Femme');await wait(1200);await c('fin');});
s('03-questionnaire-homme',{},async(p,c)=>{await quest(p,(n)=>c('homme-'+n),'Homme',[7,16,17,20]);});
s('03-questionnaire-clavier',{kb:1},async(p,c)=>{await go(p,'/onboarding/questionnaire');await c('q01-clavier');});
const duel=(r)=>({prof:{...prof(),onboarded_at:null,answers:{wardrobe:[r]},styles:[]}});
for(const[r,n]of[['women','femme'],['men','homme'],['both','mixte']])s('04-duels-'+n,duel(r),async(p,c)=>{await go(p,'/onboarding/duels',2000);const m=r==='women'?[0,2,4,7]:[0,1];for(let i=0;i<10;i++){if(m.includes(i))await c('d'+(i+1));await p.getByLabel(/^Je préfère/).first().click();await wait(m.includes(i+1)||i===9?1100:350);}if(r!=='both')await c('resultat');});
// ——— Ajout
s('05-ajout-inscription',{prof:prof(),rows:[]},async(p,c)=>{await go(p,'/ajout?onboarding=1');await c('a-vide');});
s('05-ajout-analyse',{prof:prof(),rows:[],scanMs:4000,analysis:AN()},async(p,c)=>{await go(p,'/ajout?onboarding=1');await pick(p,'robefleurie',900);await c('b-analyse');await wait(3800);await c('c-reconnu');await bas(p);await c('c-reconnu-bas');await tap(p,'Valider et ajouter',1000);await c('d-1-piece');});
s('05-ajout-pret',{prof:prof(),rows:rows(F).filter((_,i)=>[0,6,15].includes(i)),analysis:AN()},async(p,c)=>{await go(p,'/ajout?onboarding=1');await c('e-look-possible');});
s('05-ajout-pas-vetement',{...A,analysis:AN({is_garment:false})},async(p,c)=>{await go(p,'/ajout');await c('f-normal');await pick(p,'sac');await c('g-pas-vetement');});
s('05-ajout-erreur',{...A},async(p,c)=>{await go(p,'/ajout');await pick(p,'g12');await c('h-ia-en-panne');await bas(p);await c('h-ia-en-panne-bas');});
s('05-ajout-demo',{session:false,demo:1},async(p,c)=>{await go(p,'/ajout');await pick(p,'perfecto',2200);await c('i-demo');});
// ——— Aujourd'hui
s('06-jour',A,async(p,c)=>{await go(p,'/',2500);await c('a-look1');await bas(p);await c('a-look1-bas');});
s('06-jour-suite',A,async(p,c)=>{await go(p,'/',2300);await lab(p,'Look suivant',900);await c('b-look2');await lab(p,'Look suivant',900);await c('c-look3');});
s('06-jour-porte',A,async(p,c)=>{await go(p,'/',2300);await tap(p,'Je porte ce look',900);await bas(p);await c('d-porte');});
s('06-jour-refus',A,async(p,c)=>{await go(p,'/',2300);for(let i=0;i<3;i++){await tap(p,'Pas pour moi',700);if(i===0)await c('e-un-refus');}await c('f-tout-refuse');});
s('06-jour-charge',{...A,aiMs:9000},async(p,c)=>{await go(p,'/',2500);await c('g-chargement');});
s('06-jour-vide',{prof:prof(),rows:[]},async(p,c)=>{await go(p,'/',1800);await c('h-vide');});
s('06-jour-1piece',{prof:prof(),rows:rows(F,1)},async(p,c)=>{await go(p,'/',1800);await c('i-1-piece');});
s('06-jour-ia-panne',{...A,looks:null},async(p,c)=>{await go(p,'/',2500);await c('j-ia-en-panne');});
s('06-jour-horsligne',A,async(p,c)=>{await go(p,'/garde-robe',2000);p.__x.st.offline=true;await go(p,'/',3000);await c('k-hors-ligne');});
s('06-jour-expire',{...A,prof:prof({trial_started_at:'2026-11-01T00:00:00Z'})},async(p,c)=>{await go(p,'/',2000);await c('l-essai-fini');});
s('06-jour-anonyme',{...A,anon:true},async(p,c)=>{await go(p,'/',2300);await bas(p);await c('m-securiser');});
s('06-jour-long',{...A,prof:prof({first_name:'Marie-Charlotte',city:'Saint-Quentin-en-Yvelines'}),city:'Saint-Quentin-en-Yvelines',looks:LLONG,rows:lookLong},async(p,c)=>{await go(p,'/',2500);await c('n-textes-longs');await tap(p,'Je porte ce look',900);await bas(p);await c('n-textes-longs-porte');});
s('06-jour-homme',M,async(p,c)=>{await go(p,'/',2500);await c('o-homme');});
s('06-jour-sanphoto',{...A,nophoto:1},async(p,c)=>{await go(p,'/',2500);await c('p-photos-non-chargees');});
s('06-jour-demo',{session:false,demo:1},async(p,c)=>{await go(p,'/',800);await p.evaluate(()=>{const k='dressing-ai:state:v1';const v=JSON.parse(localStorage.getItem(k)||'{}');v.profile={...v.profile,firstName:'Camille',city:'Lyon',onboarded:true,answers:{wardrobe:['women'],styles:['chic']}};localStorage.setItem(k,JSON.stringify(v));});await go(p,'/',2200);await c('q-demo');await go(p,'/profil',1500);await c('r-profil-demo');});
// ——— Garde-robe
s('07-garderobe',A,async(p,c)=>{await go(p,'/garde-robe',2200);await c('a-20');await bas(p);await c('a-20-bas');});
s('07-garderobe-filtre',A,async(p,c)=>{await go(p,'/garde-robe',2000);await tap(p,'Robes',900,true);await c('b-robes');await lab(p,'Rechercher',700);await p.locator('input').last().fill('noir');await wait(700);await c('c-recherche');await p.locator('input').last().fill('kimono');await wait(500);await c('d-aucun-resultat');});
s('07-garderobe-vide',{prof:prof(),rows:[]},async(p,c)=>{await go(p,'/garde-robe',1700);await c('e-vide');});
s('07-garderobe-1',{prof:prof(),rows:rows(F,1)},async(p,c)=>{await go(p,'/garde-robe',1700);await c('f-1-piece');});
s('07-garderobe-60',{...A,rows:rows(F,60)},async(p,c)=>{await go(p,'/garde-robe',2500);await c('g-60');await bas(p);await c('g-60-bas');});
s('07-garderobe-long',{...A,rows:longF},async(p,c)=>{await go(p,'/garde-robe',2200);await c('h-noms-longs');});
s('07-garderobe-homme',M,async(p,c)=>{await go(p,'/garde-robe',2200);await c('i-homme');});
s('08-vetement',A,async(p,c)=>{await go(p,'/garde-robe',1800);await lab(p,'Robe portefeuille fleurie',1300);await c('a-haut');await bas(p);await c('b-bas');await tap(p,'Retirer de ma garde-robe',500);await c('c-alerte-retirer');});
s('08-vetement-long',{...A,rows:longF},async(p,c)=>{await go(p,'/vetement/'+id(14),1700);await c('d-nom-long');});
s('08-vetement-absent',A,async(p,c)=>{await go(p,'/vetement/inconnu',1500);await c('e-introuvable');});
// ——— Historique
s('09-historique',A,async(p,c)=>{await go(p,'/historique',2000);await c('a-liste');await bas(p);await c('a-liste-bas');});
s('09-historique-vide',{prof:prof(),rows:rows(F)},async(p,c)=>{await go(p,'/historique',1500);await c('b-vide');});
s('09-historique-long',{...A,hist:hist(LLONG)},async(p,c)=>{await go(p,'/historique',1700);await c('c-noms-longs');});
s('10-look',A,async(p,c)=>{await go(p,'/look/'+day(1),1900);await c('a-detail');});
s('10-look-manque',{...A,rows:rows(F).filter((_,i)=>i!==8&&i!==13)},async(p,c)=>{await go(p,'/look/'+day(1),1900);await c('b-pieces-retirees');await go(p,'/look/2020-01-01',1200);await c('c-introuvable');});
// ——— Profil
s('11-profil',A,async(p,c)=>{await go(p,'/profil',1800);await c('a-haut');await tap(p,'Ville pour la météo',900);await c('d-ville');await p.keyboard.press('Escape');await go(p,'/profil',1500);await tap(p,'Notification du look',900);await c('e-heure');});
s('11-profil-bas',A,async(p,c)=>{await go(p,'/profil',1500);await bas(p);await c('b-bas');await tap(p,'Se déconnecter',400);await c('f-alerte-deconnexion');await tap(p,'Annuler',300);await tap(p,'Supprimer mon compte',400);await c('g-alerte-suppression');});
s('11-profil-anonyme',{...A,anon:true,prof:prof({trial_started_at:'2026-11-01T00:00:00Z',first_name:'Marie-Charlotte'})},async(p,c)=>{await go(p,'/profil',1500);await c('h-anonyme-expire');await bas(p);await c('h-anonyme-bas');});
s('12-abonnement',A,async(p,c)=>{await go(p,'/profil',1200);await tap(p,'Passer à Premium',1300);await c('a-essai');await tap(p,'Passer à Premium',600);await c('b-alerte');});
s('12-abonnement-etats',{...A,prof:prof({trial_started_at:'2026-11-01T00:00:00Z'})},async(p,c)=>{await go(p,'/abonnement',1500);await c('c-expire');await bas(p);await c('c-expire-bas');});
s('12-abonnement-premium',{...A,prof:prof({premium_until:'2027-03-31T00:00:00Z'})},async(p,c)=>{await go(p,'/abonnement',1500);await c('d-premium');});
s('13-legal',A,async(p,c)=>{await go(p,'/legal/confidentialite',1300);await c('a-confidentialite');await go(p,'/legal/cgu',1300);await c('b-cgu');await go(p,'/adresse-inexistante',1300);await c('c-page-inconnue');});
// ——— Mode sombre
const dk=(o)=>({...o,dark:1,extra:{'dressing-ai:theme-mode':'dark'}});
s('14-sombre',dk(A),async(p,c)=>{for(const[u,n]of[['/','jour'],['/garde-robe','garde-robe'],['/historique','historique'],['/profil','profil'],['/ajout','ajout'],['/abonnement','abonnement'],['/vetement/'+id(11),'vetement']]){await go(p,u,2000);await c(n);}});
s('14-sombre-inscription',dk({session:false}),async(p,c)=>{await go(p,'/',1900);await c('accueil');});
s('14-sombre-quest',dk(duel('women')),async(p,c)=>{await go(p,'/onboarding/duels',1900);await c('duel');await go(p,'/onboarding/questionnaire',1200);await c('question');});
// ——— Grande taille de texte (iPhone, réglage le plus grand hors accessibilité ≈ ×1,35)
const gt=(o)=>({...o,fs:1.35});
s('15-grand-texte',gt(A),async(p,c)=>{for(const[u,n]of[['/','jour'],['/garde-robe','garde-robe'],['/historique','historique'],['/profil','profil'],['/ajout','ajout'],['/abonnement','abonnement'],['/vetement/'+id(11),'vetement']]){await go(p,u,2000);await c(n);}});
s('15-grand-texte-inscription',gt({session:false}),async(p,c)=>{await go(p,'/',1900);await c('accueil');});
s('15-grand-texte-quest',gt(duel('women')),async(p,c)=>{await go(p,'/onboarding/duels',1900);await c('duel');await go(p,'/ajout?onboarding=1',1200);await c('ajout-inscription');});
module.exports=L;
