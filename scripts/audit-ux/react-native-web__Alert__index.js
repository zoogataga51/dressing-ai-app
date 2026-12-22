class Alert { static alert(title, message, buttons) {
 const bs = buttons && buttons.length ? buttons : [{ text: 'OK' }];
 const o = document.createElement('div'); o.id='audit-alert';
 o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;z-index:99999;font-family:-apple-system,Inter_400Regular,sans-serif';
 const b=document.createElement('div'); b.style.cssText='width:270px;background:#f2f2f4;border-radius:14px;text-align:center;color:#000;overflow:hidden';
 b.innerHTML='<div style="padding:19px 16px 16px"><div class="t" style="font-weight:600;font-size:17px;margin-bottom:4px"></div><div class="m" style="font-size:13px;line-height:17px"></div></div>';
 b.querySelector('.t').textContent=title; b.querySelector('.m').textContent=message||'';
 const row=document.createElement('div'); row.style.cssText='display:flex;border-top:.5px solid #bbb'+(bs.length>2?';flex-direction:column':'');
 bs.forEach((x,i)=>{const k=document.createElement('button');k.textContent=x.text;k.style.cssText='flex:1;height:44px;border:0;background:none;font-size:17px;color:'+(x.style==='destructive'?'#ff3b30':'#007aff')+(x.style==='cancel'?';font-weight:600':'')+(i?';border-left:.5px solid #bbb':'');k.onclick=()=>{o.remove();x.onPress&&x.onPress()};row.appendChild(k)});
 b.appendChild(row);o.appendChild(b);document.body.appendChild(o); (window.__alerts=window.__alerts||[]).push(title); } }
export default Alert;