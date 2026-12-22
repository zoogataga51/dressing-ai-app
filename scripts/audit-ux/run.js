const {open,chromium,MEAS}=require('./lib'); const fs=require('fs'); const L=require('./'+(process.env.SC||'scen'));
const [sz,filter]=process.argv.slice(2); const [w,h]=sz.split('x').map(Number); const OUT=__dirname+'/'+(process.env.OUTD||'shots')+'/'+sz; fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const todo=L.filter(x=>!filter||new RegExp(filter).test(x[0]));let i=0;const log={};const t0=Date.now();
 await Promise.all(Array.from({length:+process.env.CONC||6},async()=>{while(i<todo.length){const [id,o,f]=todo[i++];const opt={...o};if(o.kb)opt.h=h-(h<700?258:336);const pg=await open(b,[w,h],opt);
  const c=async(n)=>{const k=id.replace(/^(\d\d-[^-]+).*/,'$1')+(n?'-'+n:id.replace(/^\d\d-[^-]+/,''));await pg.screenshot({path:`${OUT}/${k}.png`});log[k]=await pg.evaluate(MEAS);};
  try{await f(pg,c);}catch(e){console.log('✘',id,String(e).split('\n')[0].slice(0,150));try{await pg.screenshot({path:`${OUT}/_echec-${id}.png`})}catch{}}
  if(pg.__x.errs.length)console.log('erreur page',id,[...new Set(pg.__x.errs)].slice(0,2));if(pg.__x.ext.length)console.log('bloqué',id,[...new Set(pg.__x.ext)]);await pg.__x.ctx.close();}}));
 await b.close();const lf=OUT+'/_mesures.json';const old=fs.existsSync(lf)?JSON.parse(fs.readFileSync(lf)):{};fs.writeFileSync(lf,JSON.stringify({...old,...log},null,1));console.log(sz,Object.keys(log).length,'captures en',Math.round((Date.now()-t0)/1000)+'s');})();
