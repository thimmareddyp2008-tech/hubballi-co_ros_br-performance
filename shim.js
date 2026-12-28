// local test harness only
const fs=require('fs');const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
const d3src=fs.readFileSync(process.argv[2],'utf8');
const data={};for(const n of['offices','branches','branch_values'])data[n]=JSON.parse(fs.readFileSync(n+'.json')).rows;
const shim=`window.dash=(()=>{const F=${JSON.stringify(data)},C={},D={},O=[];let p={};let run=()=>{O.forEach(f=>f());Object.keys(D).forEach(draw1)};const draw1=n=>document.querySelectorAll('[data-draw="'+n+'"]').forEach(e=>{if(!e.closest('[hidden]'))D[n](e)});
const data=id=>F[id]?{status:'ok',data:F[id]}:{status:'ok',data:C[id].fn(...C[id].inputs.map(i=>data(i).data))};
return{setLink:()=>{},data,calc:(i,o)=>C[i]=o,draw:(n,f)=>{if(f)D[n]=f;else draw1(n)},onData:f=>{O.push(f);f()},params:()=>p,setParams:o=>{p={...p,...o};run()},_run:()=>run()}})();`;
for(const[w,name]of[[1360,'wide'],[400,'phone']]){const pg=await b.newPage({viewport:{width:w,height:900}});pg.on('pageerror',e=>errs.push(name+': '+e));
await pg.setContent('<!DOCTYPE html><body style="margin:0"><div id="dash-root"></div>');await pg.addScriptTag({content:d3src});await pg.addScriptTag({content:shim});
const h=fs.readFileSync('index_preview.html','utf8');const[a,js]=h.split('<script>');
await pg.evaluate(x=>document.getElementById('dash-root').innerHTML=x,a);await pg.addScriptTag({content:'(()=>{'+js.replace('</script>','')+'})();dash._run()'});
const o=()=>pg.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
console.log(name,await o(),(await pg.innerText('.hc-lede')),(await pg.innerText('.hc-call p')));
await pg.screenshot({path:`shots/${name}.png`,fullPage:true});
await pg.selectOption('#f-office','Ballari');await pg.selectOption('#f-metric','NPA');await pg.selectOption('#f-basis','mar26');await pg.click('#f-branch');await pg.type('#f-branch','bell');console.log('opts',(await pg.innerText('#f-branch-list')).replace(/\n+/g,' '));await pg.screenshot({path:`shots/combo_${name}.png`});await pg.click('#f-branch-list [role=option] >> text=Bellary Main');console.log('picked',await pg.inputValue('#f-branch'),await pg.inputValue('#f-office'));
console.log(await pg.innerText('.hc-lede'),await pg.innerText('#kpi-npa'),await pg.$$eval('tbody tr',r=>r.length),await o());
await pg.selectOption('#f-metric','CASA');await pg.fill('#f-find','bell');console.log(await pg.$$eval('tbody tr',r=>r.length),await pg.innerText('#over-time'));
await pg.screenshot({path:`shots/${name}2.png`,fullPage:true});await pg.click('#f-reset');
for(const o of['bagalkot','ballari','belagavi','chikodi','hubballi','kalaburgi','raichur','vijayapura']){await pg.click(`[data-tab=${o}]`);await pg.waitForTimeout(150);
const s=await pg.evaluate(o=>{const e=document.getElementById(o);return[e.querySelectorAll('.hc-mx button').length/18,[...e.querySelectorAll('[data-draw]')].filter(x=>!x.closest('tbody')&&['','—'].includes(x.textContent)&&!['rotrack'].includes(x.dataset.draw)).map(x=>x.dataset.draw+':'+(x.dataset.where||'')),document.documentElement.scrollWidth]},o);console.log(o,JSON.stringify(s));
if(w>1000)console.log((await pg.innerText('#'+o+'-summary')).replace(/\n+/g,' | '),(await pg.innerText('#'+o+'-story')).replace(/\n+/g,' | '));
if(o=='ballari')await pg.screenshot({path:`shots/ro_${name}.png`,fullPage:true});}
await pg.click('#vijayapura-pick');console.log('tab default',await pg.inputValue('#vijayapura-pick'));await pg.fill('#vijayapura-pick','torvi');await pg.keyboard.press('Enter');console.log('tab pick',await pg.inputValue('#vijayapura-pick'),(await pg.innerText('#vijayapura-branch tbody tr')).replace(/\s+/g,' '));await pg.fill('#vijayapura-pick','zzz');console.log(await pg.innerText('#vijayapura-pick-list'));await pg.keyboard.press('Escape');await pg.click('[data-tab=overview]');await pg.click('#ro-compare .hc-bar');console.log('bar opens',await pg.$eval('[aria-selected=true]',b=>b.dataset.tab));}
console.log('errors',errs);await b.close()})();
