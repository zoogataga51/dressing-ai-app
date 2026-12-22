const {O,wait,D}=require('./lib');const {F,rows,LF,hist,prof}=D;const go=async(p,u,ms=4000)=>{await p.goto(O+u,{waitUntil:'load'});await wait(ms);};
const A={prof:prof(),rows:rows(F),looks:LF,hist:hist(LF)};
module.exports=[['06-jour-vide',{prof:prof(),rows:[]},async(p,c)=>{await go(p,'/');await c('h-vide');}],
['06-jour-1',{prof:prof(),rows:rows(F,1)},async(p,c)=>{await go(p,'/');await c('i-1-piece');}],
['06-jour-ch',{...A,aiMs:12000},async(p,c)=>{await go(p,'/',5000);await c('g-chargement');}],
['07-garderobe-1',{prof:prof(),rows:rows(F,1)},async(p,c)=>{await go(p,'/garde-robe');await c('f-1-piece');}],
['02-connexion-z',{session:false,badcode:true},async(p,c)=>{await go(p,'/');await p.getByText('déjà un compte').last().click();await wait(900);await p.locator('input').last().fill('camille.test@exemple.fr');await p.getByText('Recevoir mon code').last().click();await wait(1200);await p.locator('input').last().fill('123456');await wait(1500);await c('d-code-faux');}]];
