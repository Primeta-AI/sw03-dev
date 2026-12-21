import * as T from 'ifc-three'
import {OrbitControls} from './vendor/OrbitControls.js'
import {invoice,us_path_summary as readiness,lines,placements,unpopulated,subsystems,origin_summary as summary,order_summary as s} from './s03_data.json'
const paths = {
  already_us: { label: 'Already US', color: '#93b87a' },
  us_option_verified: { label: 'US Option', color: '#c4b49a' },
  us_wafer_only: { label: 'US Wafer', color: '#a39c91' },
  us_gap: { label: 'US Gap', color: '#e0b15a' },
  needs_research: { label: 'Unaudited', color: '#8a847a' }
}
const pathOrder = Object.keys(paths)
const categories = ['verified_us', 'us_fab_possible', 'verified_non_us', 'unverified']
const groupLabels = ['Verified US', 'Multi-site US Fab possible', 'Verified non-US', 'Unverified']
const originGroup = (l) => groupLabels[categories.indexOf(l.origin.origin_category)]
const flag = (l) => l.origin.primary_flag + (l.origin.origin_category === 'us_fab_possible' ? '/🌏' : '')
const swatches = [
  ['🇺🇸 US', '#2563eb'], ['🇺🇸/🌏 Multi-site US Fab', '#06b6d4'],
  ['🇯🇵 Japan', '#f59e0b'], ['🇨🇳 China', '#ef4444'], ['🏳️ Unverified', '#8a847a']
]
function originColor(l) {
  const { origin_category: category, primary_flag: country } = l.origin
  if (category === 'verified_us') return swatches[0][1]
  if (category === 'us_fab_possible') return swatches[1][1]
  if (category === 'verified_non_us') return swatches[country === '🇯🇵' ? 2 : 3][1]
  return swatches[4][1]
}
const breakdown = categories.map((category, i) => {
  const flags = [...new Set(lines.filter(l => l.origin.origin_category === category).map(flag))].join('')
  return flags + ' ' + summary.counts[category] + ' ' + ['US', 'Multi-site', 'Non-US', 'Unverified'][i]
})
const money=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:6}), usd=n=>(n<0?'-':'')+money(+Math.abs(n).toFixed(2))
const total=lines.reduce((a,l)=>a+Math.round(l.order_ext_usd*100),0)/100
const paid = usd(invoice.grand_total_usd)
const perBoard = usd(invoice.per_board_usd)
const paidDate = new Date(invoice.paid_date).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
})
const tabs = [lines.length + ' Parts · ' + usd(total), 'Full Order · ' + paid]
const segmentNames = ['Parts', 'Fees', 'PCB', 'Ship', 'Tax', 'Tariffs']
const metrics = [
  [paid, 'Order total', perBoard + '/bd'],
  [usd(invoice.components_invoice_usd), 'Parts (' + lines.length + ' lines)', usd(invoice.components_invoice_usd / invoice.boards) + '/bd'],
  [usd(invoice.non_part_net_usd), 'Fees + tariffs', 'Net of coupons'],
  [usd(invoice.tariffs_and_disbursement_usd), 'Tariffs & duty', (100 * invoice.tariffs_and_disbursement_usd / invoice.grand_total_usd).toFixed(1) + '% of order'],
  [usd(s.k1_jlcpcb_per_board_usd), '1k · JLCPCB', 'Per board'],
  [usd(s.k1_ti_direct_per_board_usd), '1k · TI direct', 'Per board']
]
const colors=['#70c5bf','#e7ae60','#e185a0','#ff7846','#9988ea','#69aafa']
const color=l=>colors[Object.keys(subsystems).indexOf(l.subsystem)]
const sorted=[...lines].sort((a,b)=>b.order_ext_usd-a.order_ext_usd)
const heat=['#425576','#6984a4','#d3a160','#ff8736','#ff4832']
const scale=l=>Math.pow(l.order_per_board_usd/sorted[0].order_per_board_usd,.32)*4
const hot=l=>new T.Color(heat[Math.floor(scale(l))]).lerp(new T.Color(heat[Math.ceil(scale(l))]),scale(l)%1)
const icon=d=>'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>'
window.mountS03Viewer=(container,opt={})=>{
 const host=document.createElement('div');host.style.cssText='height:100%;min-height:100%;display:block;container-type:inline-size';container.append(host)
 const root=host.attachShadow({mode:'open'}), $=q=>root.querySelector(q)
 const mobile=()=>host.clientWidth<=1040
 root.innerHTML=`<style>${__CSS__}</style><main data-pane=board><header><strong>pr<i>ı</i>meta</strong><h3>SW24 DEV <b>S03</b></h3>
 <div class=paid><small>Order total</small>${paid}</div>
 ${metrics.map(([v,t,note])=>`<div><small>${t}</small>${v}<span>${note}</span></div>`).join('')}</header>
 <div class=kpis>${metrics.map(([v,t])=>`<span><small>${t}</small>${v}</span>`).join('')}</div>
 <section><nav><div>${['Isometric','Top','Bottom','Reset'].map((v,i)=>`<button data-v="${v}">${icon(['M12 2 22 7 12 12 2 7Z M2 7v10l10 5 10-5V7 M12 12v10','M3 3h18v18H3z M7 7h10','M3 3h18v18H3z M7 17h10','M3 11a9 9 0 1 1 2 7 M3 4v7h7'][i])}${v==='Isometric'?'<span class=wide>Isometric</span><span class=narrow>Iso</span>':v}</button>`).join('')}</div><div><button id=heat><u></u>Cost Heatmap</button><button id=origin><u></u>Origin Map</button><button id=led><u></u>i-dot LED</button></div></nav>
 <div id=stage></div><div id=tip hidden></div><div id=legend hidden>Line cost / board　${money(sorted.at(-1).order_per_board_usd)} <span></span> ${money(sorted[0].order_per_board_usd)}</div>
 <div id=origins hidden>${swatches.map(([name,c])=>`<span><i style="background:${c}"></i> ${name}</span>`).join('')}</div>
 <footer>${icon('M9 2h6a4 4 0 0 1 4 4v11a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5V6a4 4 0 0 1 4-4 M12 6v4')}<span class=hint-mouse> Drag to rotate　 ·　 Scroll to zoom　 ·　 Right-drag to pan　 ·　 Click to inspect</span><span class=hint-touch>Drag to rotate · Pinch to zoom · Tap part to inspect</span></footer>
 <div id=peek hidden><button id=peek-handle aria-label="Expand part details"></button><div class=peek-body><div><small id=peek-sub></small><strong id=peek-title></strong><span id=peek-meta></span></div><div class=peek-actions><button id=peek-more>Full details</button><button id=peek-close>3D Board</button></div></div></div></section>
 <aside><article><h2>Every-Penny Ledger <b>USD</b></h2>
 <div id=bar>${invoice.bar_segments.map(segment=>`<span title="${segment.label} · ${usd(segment.usd)}" style="background:${segment.color};flex:${segment.usd}"></span>`).join('')}</div>
 <div class=charges>${invoice.bar_segments.map((segment,i)=>`<span><span style="color:${segment.color}">●</span> ${segmentNames[i]} ${usd(segment.usd)}</span>`).join('')}
 <span class=credit>Coupons ${usd(invoice.discount_usd)}</span></div>
 <div class=tabs>${tabs.map(label=>`<button>${label}</button>`).join('')}</div></article>
 <div id=parts><article>
 <div class=breakdown title="${summary.note}"><strong>Origin Breakdown</strong>
 <div>${breakdown.map(item=>`<span>${item}</span>`).join('')}</div>
 <span>Prototype PCBA · ${summary.prototype_pcba}</span></div>
 <div class=breakdown title="${readiness.note}"><strong>US Sourcing Readiness</strong>
 <div>${pathOrder.map(k=>`<span style="color:${paths[k].color}"><strong>${readiness.counts[k]}</strong> ${paths[k].label}</span>`).join('')}</div></div>
 <label>${icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6')}<input placeholder="Search refdes, MPN or purpose"></label>
 <div class=filters><select aria-label="Grouping"><option value=subsystem>Group by subsystem</option><option value=verdict>Group by verdict</option><option value=origin>Group by origin</option><option value=us_path>Group by US path</option></select><select id=filter aria-label="Verdict"><option value="">All verdicts</option>${[...new Set(lines.map(l=>l.verdict))].map(v=>'<option>'+v+'</option>').join('')}</select></div></article>
 <small class=row><span>Part / MPN</span><span>Line total</span><span>/ Board</span><span>Share</span></small><div id=list></div>
 </div>
 <div id=invoice hidden>
 <div class=receipt><strong>Full ${paid} Order Breakdown</strong>
 Order ${invoice.order_id} · Paid ${paidDate}<br>Invoice ${invoice.invoice_id}</div>
 ${invoice.sections.map(section=>`
   <h4>${section.group}<span>${usd(section.total_usd)}</span></h4>
   ${section.items.map(item=>`<div class="charge ${item.usd<0?'credit':''}">${item.label}<span>${usd(item.usd)}</span></div>`).join('')}
 `).join('')}
 <strong class=grand>Grand Total <span>${paid} (${perBoard} / board)</span></strong>
 <p>Rev-2 still unverified — ${s.unverified.join(', ')}.</p>
 </div>
 <div class=total><span>Parts: <strong>${usd(total)}</strong> (${usd(total/s.boards)}/bd)</span>
 <span>Total Paid: <strong>${paid}</strong> (${perBoard}/bd)</span></div>
 <div id=info hidden></div></aside>
 <nav id=dock><button data-pane=board>3D Board</button><button data-pane=ledger>Ledger · ${paid}</button><button data-pane=inspect>Inspector</button></nav></main>`
 const input=$('input'),group=$('select'),filter=$('#filter'),list=$('#list'),info=$('#info'),main=$('main')
 const tabButtons=root.querySelectorAll('.tabs button')
 let pane='board'
 function showInvoice(full){
   $('#parts').hidden=full
   $('#invoice').hidden=!full
   tabButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(full===!!i)))
 }
 tabButtons.forEach((button,i)=>button.onclick=()=>showInvoice(!!i))
 showInvoice(opt.tab==='invoice')
 function setPane(name){
   pane=name;main.dataset.pane=name
   root.querySelectorAll('#dock button').forEach(button=>button.classList.toggle('active',button.dataset.pane===name))
   if(name==='inspect'){
     if(selected){info.hidden=false;$('aside').classList.add('inspecting')}
     else showInspectEmpty()
   }else if(name==='ledger'){
     info.hidden=true;$('aside').classList.remove('inspecting')
   }
   if(name==='board')requestAnimationFrame(()=>resize())
 }
 function showInspectEmpty(){
   info.hidden=false;$('aside').classList.add('inspecting')
   info.innerHTML=`<div class=empty-inspect><h2>Inspector</h2><p>Tap a part on the 3D board, or pick a row in the ledger, to inspect cost, origin, and the US-sourced option.</p><button id=empty-board>Open 3D Board</button></div>`
   $('#empty-board').onclick=()=>setPane('board')
 }
 function showPeek(part){
   const peek=$('#peek')
   if(!part){peek.hidden=true;return}
   const {refdes:r,line:l}=part.userData
   peek.hidden=false
   $('#peek-sub').textContent=l.subsystem
   $('#peek-title').textContent=flag(l)+' '+r+' · '+l.mpn
   $('#peek-meta').textContent=money(l.order_per_board_usd)+'/board · '+usd(l.order_ext_usd)+' line · '+l.origin.status_label
 }
 root.querySelectorAll('#dock button').forEach(button=>button.onclick=()=>setPane(button.dataset.pane))
 $('#peek-more').onclick=$('#peek-handle').onclick=()=>setPane('inspect')
 $('#peek-close').onclick=()=>select(null)
 setPane(opt.tab==='invoice'?'ledger':'board')
 function ledger(){
 const byPath=group.value==='us_path'
 const groups={}
 for(const l of sorted)if((!filter.value||filter.value===l.verdict)&&[...l.designators,l.mpn,l.purpose].join(' ').toLowerCase().includes(input.value.trim().toLowerCase()))(groups[byPath?l.us_path.status:group.value==='origin'?originGroup(l):l[group.value]]??=[]).push(l)
 list.innerHTML=(byPath?pathOrder.filter(k=>groups[k]):Object.keys(groups).sort((a,b)=>sum(groups[b])-sum(groups[a]))).map(k=>{
 const ls=groups[k]
 return `<h4><i style="background:${group.value==='subsystem'?color(ls[0]):'#aaa'}"></i>${byPath?ls[0].us_path.badge:k}<span>${usd(sum(ls))}</span></h4>`+ls.map(l=>`<button class=row data-ref="${l.designators[0]}"><span>${flag(l)} ${l.designators.join(', ')}<em>${l.mpn}</em></span><span>${usd(l.order_ext_usd)}</span><span>${money(l.order_per_board_usd)}</span><span>${l.share_of_order_pct}%</span></button>`).join('')}).join('')||'<p>No matching parts</p>'
 list.scrollTop=0
 function sum(ls){return ls.reduce((a,l)=>a+l.order_ext_usd,0)}
 }
 input.oninput=filter.onchange=group.onchange=ledger;ledger()
 function inspect({refdes:r,line:l}){
 const o=l.origin,u=l.us_path
 const detail=(label,value)=>`<div><strong>${label}</strong>${value}</div>`
 const row=(a,b)=>`<div class=pair>${a}<strong>${b}</strong></div>`
 info.hidden=false;info.innerHTML=`<button id=back>←　${mobile()?'3D Board':'Every-Penny Ledger'} <small>Esc</small></button><small style="color:${color(l)}">${l.subsystem}</small><h2>${r} · ${l.mpn}</h2>LCSC　${l.lcsc}
 <h3>What it does on S03</h3>${l.purpose}
 <h3>Origin & Supply Chain</h3>
 <b style="color:white;border-left:4px solid ${originColor(l)}">${o.status_label}</b>
 <p>${o.coo_display}</p>
 ${o.wafer_fab?row('Wafer Fab (Diffusion)',o.wafer_fab):''}
 ${o.osat?row('Assembly & Test (OSAT)',o.osat):''}
 ${row('Manufacturer',o.manufacturer)}
 ${row(o.origin_category==='unverified'?'Mfr HQ (not COO)':'Manufacturer HQ',o.mfr_hq)}
 <p class=evidence><strong>Evidence / Source</strong><br>${o.source}</p>
 <div class=us-option style="--status:${paths[u.status].color}">
 <h3>US-Sourced Option</h3><b>${u.badge}</b>
 ${u.us_mpn!==null?detail('US Alternative MPN',u.us_mpn)+detail('Manufacturer',u.us_manufacturer??''):''}
 ${detail('US Plant / Status',u.us_plant)}
 ${detail('Fit / Action',u.drop_in)}
 ${detail('Pricing Note',u.price_note)}
 ${u.taa_fallback!==null?detail('Cleanest TAA / Non-PRC Fallback',u.taa_fallback):''}
 <p class=evidence><strong>Evidence / Source</strong><br>${u.source}</p>
 </div>
 <h3>${s.boards}-board JLCONE order</h3>
 ${row('Charged quantity',l.order_qty_incl_spares+' incl. '+l.order_spares+' spares')+row('Unit price',money(l.order_unit_usd))+row('Line total · Ext.Price($)',usd(l.order_ext_usd))+row('Share of '+usd(total),l.share_of_order_pct+'%')+row('Line per board',money(l.order_per_board_usd))}
 ${l.designators.length>1?'<p>One line shared by '+l.designators.join(', ')+'. Derived share per placement ≈ '+money(l.order_per_board_usd/l.designators.length)+'</p>':''}
 <h3>1k volume · per board</h3>${row('JLCPCB',money(l.k1_jlcpcb_per_board_usd))+row('TI direct',l.ti_direct_verified?money(l.k1_ti_direct_per_board_usd):'Same as JLCPCB (no TI-direct price)')}
 <h3>Rev-2 verdict</h3><b>${l.verdict}</b><p>${l.verdict_note}</p>`
 info.scrollTop=0;$('#back').onclick=()=>{select(null);if(mobile())setPane('board')}
 }
 const stage=$('#stage'),tip=$('#tip')
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true}),canvas=renderer.domElement
 stage.append(canvas);renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 renderer.toneMapping=T.NeutralToneMapping
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-30,30,30,-30,.1,300),V=T.Vector3
 cam.position.set(0,100,.01)
 const controls=new OrbitControls(cam,canvas);controls.enableDamping=true;controls.minZoom=.32;controls.maxZoom=24
 controls.touches.ONE=T.TOUCH.ROTATE;controls.touches.TWO=T.TOUCH.DOLLY_PAN;canvas.style.touchAction='none'
 const key=new T.DirectionalLight(0xfff3df,2.35)
 key.position.set(-35,65,18);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:135});key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.025;key.shadow.radius=3
 const rim=new T.DirectionalLight(0xc7ddff,1.55);rim.position.set(25,14,-32)
 scene.add(key,rim,new T.HemisphereLight(0xe2efff,0xffffff,1.55))
 const textures=[],materials=new Set(),geos=new Map()
 function paint(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'))
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);return t
 }
 scene.environment=paint(256,128,c=>{c.fillStyle='#3a3732';c.fillRect(0,0,256,128);c.fillStyle='#ece7df';for(let x of [10,106,181])c.fillRect(x,10,38,55);c.fillStyle='#8a847a';c.fillRect(0,85,256,30)})
 scene.environment.mapping=T.EquirectangularReflectionMapping
 const mat=(color,metalness=0,roughness=.58,extra={})=>{const m=new T.MeshStandardMaterial({color,metalness,roughness,...extra});materials.add(m);return m}
 const tin=mat(0xdce0e3,.82,.29),gold=mat(0xffbd49,.76,.28),ink=mat(0x202128),black=mat(0x090a0d),white=mat(0xeae6d9),mold=mat(0x303038),steel=mat(0xa7adb5,.8,.38)
 let g=scene,dirty=true,dead=false
 function mesh(geo,m,x,y,z){
 const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;g.add(a);return a
 }
 function box(w,h,d,m,x=0,y=h/2,z=0,b=0){
 const id=[w,h,d,b].join()
 if(!geos.has(id)){
 let geo=new T.BoxGeometry(w,h,d,b?8:1,b?8:1,b?8:1)
 if(b){
 const p=geo.attributes.position,n=geo.attributes.normal,r=new V(w/2-b,h/2-b,d/2-b),lo=r.clone().negate()
 for(let i=0;i<p.count;i++){
 const v=new V().fromBufferAttribute(p,i)
 for(const k of ['x','y','z'])v[k]=Math.sign(v[k])*(r[k]+b*(Math.abs(v[k])/(r[k]+b))**8)
 const q=v.clone().clamp(lo,r),dir=v.sub(q).normalize()
 p.setXYZ(i,...q.addScaledVector(dir,b));n.setXYZ(i,...dir)
 }
 }
 geos.set(id,geo)
 }
 return mesh(geos.get(id),m,x,y,z)
 }
 const cyl=(r,h,m,x=0,y=h/2,z=0)=>mesh(new T.CylinderGeometry(r,r,h,40),m,x,y,z)
 box(34,1.6,40,mat(0x24242a),0,-.8,0,.13)
 // Vary the matte mask reflection and soften contact around packages.
 const finish=paint(1360,1600,c=>{
 const light=c.createLinearGradient(0,0,1360,1600)
 light.addColorStop(0,'#fafafa');light.addColorStop(.48,'#aaaaaa');light.addColorStop(1,'#dedede')
 c.fillStyle=light;c.fillRect(0,0,1360,1600)
 for(const p of placements){
 c.save();c.translate(p.x_mm*40,p.y_mm*40)
 c.scale(p.bbox_w_mm*24,p.bbox_h_mm*24)
 const contact=c.createRadialGradient(0,0,.38,0,0,1)
 contact.addColorStop(0,'#000000bf');contact.addColorStop(1,'#00000000')
 c.fillStyle=contact;c.fillRect(-1,-1,2,2);c.restore()
 }
 })
 for(const bottom of [false,true]){
 const t=new T.TextureLoader().load(bottom?'__bottom__':'__top__',()=>dirty=true)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;textures.push(t)
 const face=mesh(new T.PlaneGeometry(33.96,39.96),mat(0xffffff,.12,.68,{map:t,roughnessMap:bottom?null:finish}),0,bottom?-1.602:.002,0)
 face.rotation.x=bottom?Math.PI/2:-Math.PI/2
 if(bottom)face.rotateZ(Math.PI)
 face.castShadow=false
 }
 function hole(x,z,r){
 for(let side of [1,-1]){
 const y=side===1?.015:-1.615
 cyl(r+.12,.02,gold,x-17,y,z-20);cyl(r,.025,black,x-17,y+side*.01,z-20)
 mesh(new T.TorusGeometry(r+.04,.055,8,36),gold,x-17,y,z-20).rotation.x=Math.PI/2
 }}
 for(const [i,p] of unpopulated.slice(0,3).entries())for(let j=0;j<[11,7,3][i];j++)hole(p.x_mm+(i===2?2.54*j:0),p.y_mm+(i===2?0:2.54*j),.5)
 for(const x of [2.46,9.26])hole(x,38,.27)
 for(const x of [24.44,33.08])for(const z of [33.6,37.4])box(.78,1.72,1.28,tin,x-17,-.8,z-20,.08)
 const parts=[],sides=[-1,1]
 let lamp,halo,diode
 const glow=paint(128,128,c=>{let grad=c.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'white');grad.addColorStop(.11,'#ffba36ee');grad.addColorStop(.32,'#ff63007e');grad.addColorStop(1,'#ff480000');c.fillStyle=grad;c.fillRect(0,0,128,128)})
 function stamp(str,w,y,z=0){
 const map=paint(512,96,c=>{c.fillStyle='#a0a0a4';c.font='bold 74px monospace';c.textAlign='center';c.fillText(str,256,74,500)})
 const a=mesh(new T.PlaneGeometry(w,w*.19),mat(0xffffff,0,.8,{map,transparent:true}),0,y,z)
 a.rotation.x=-Math.PI/2;a.castShadow=false
 }
 for(const p of placements){
 const r=p.refdes
 g=new T.Group();g.position.set(p.x_mm-17,0,p.y_mm-20);g.rotation.y=p.rot_deg*Math.PI/180
 scene.add(g);parts.push(g);g.userData={...p,line:lines.find(l=>l.line_id===p.line_id)}
 if(/^[RC]/.test(r)||r.startsWith('FL')||r.startsWith('D_')&&r!=='D_TVS'){
 const led=r.startsWith('D'),[w,d,h]=r==='D_IDOT'?[.6,.3,.28]:p.footprint.includes('0402')?[1,.5,.46]:p.footprint.includes('0805')?[2,1.25,1.04]:[1.6,.8,.65]
 const height=r[0]==='R'?h*.56:h
 const m=led?mat(r==='D_PWR'?0x40cc89:r==='D_CHG'?0xffbc31:0xff6b19,.05,.22,{transparent:true,opacity:.88}):r[0]==='R'?ink:r[0]==='C'?mat(0xae8053):white
 box(.69*w,height,d,m,0,height/2+.02,0,.04)
 for(const a of sides)box(.18*w,height+.04,d+.025,tin,a*w*.41,height/2+.02,0,.035)
 if(r==='D_IDOT'){
 diode=m;lamp=new T.PointLight(0xff640a,5,4);lamp.position.y=.7
 halo=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false}));halo.scale.setScalar(5);halo.position.y=.5;g.add(lamp,halo)
 }
 }else if(['U1','U4','U_CHG','U3'].includes(r)){
 const [w,d,n,pitch]=({U1:[7,7,14,.5],U4:[3,4,7,.5],U_CHG:[2,2,5,.4],U3:[1.6,1.2,3,.45]})[r]
 box(w,.82,d,mold,0,.49,0,.09);box(w*.7,.1,d*.76,steel)
 for(const a of sides)for(let j=0;j<n;j++){
 const t=(j-(n-1)/2)*pitch
 if(!(r==='U3'&&a===1&&j===1))box(.48,.24,.22,tin,a*(w/2-.12),.12,t,.035)
 if(r==='U1')box(.22,.24,.48,tin,t,.12,a*3.38,.035)
 }
 cyl(w*.035,.015,black,-w*.38,.903,-d*.38)
 if(r==='U1'){stamp('CC3551E',4.6,.91,-.55);stamp('TEXAS INSTRUMENTS',4.3,.91,.68)}
 if(r==='U4')stamp('63021',2.3,.91)
 }else if(r==='U2'||r==='Q1'){
 const big=r==='U2',w=big?5.3:1.35,h=big?1.92:1
 box(w,h,big?5.3:2.9,mold,0,h/2+.11,0,.13)
 cyl(big?.24:.11,.02,black,-w*.36,h+.115,big?-1.9:-1)
 if(big)stamp('W25Q64JW',4,h+.12)
 for(const a of sides)for(const z of big?[-1.905,-.635,.635,1.905]:a===1?[0]:[-.95,.95]){
 const l=big?.69:.33,d=big?.43:.32
 box(l,.18,d,tin,a*(w+l)/2,h*.52,z,.05)
 box(.19,h*.52,d,tin,a*(w/2+l),h*.26,z,.06)
 box(l+.1,.18,d,tin,a*(w/2+1.5*l),.09,z,.05)
 }
 }else if(r==='D_TVS'){
 box(2.7,1.05,1.55,ink,0,.58,0,.1);box(.29,.02,1.44,steel,-.87,1.11)
 for(const a of sides)box(.74,.31,.85,tin,a*1.44)
 }else if(r==='Y1'||r==='L3'){
 if(r==='Y1'){box(2,.26,1.6,ink);box(1.92,.4,1.5,tin,0,.44,0,.18)}
 else{box(4,1.78,4,mat(0x494951),0,.94,0,.34);stamp('1R5',2.7,1.84);for(const a of sides)box(.85,.34,3.3,steel,a*1.64)}
 }else if(r==='J1'){
 box(2.6,.48,2.6,white);cyl(1.05,1,gold,0,.94);cyl(.86,.04,ink,0,1.45);cyl(.65,.06,white,0,1.47);cyl(.21,.36,gold,0,1.61)
 mesh(new T.TorusGeometry(.98,.11,10,48),gold,0,1.47,0).rotation.x=Math.PI/2
 }else if(r==='J_USB'){
 const brushed=paint(512,512,c=>{
 const gradient=c.createLinearGradient(0,0,512,185)
 ;['#afb2bc','#fafafa','#c7cbd0','#ffffff','#959ba8'].forEach((v,i)=>gradient.addColorStop(i/4,v))
 c.fillStyle=gradient;c.fillRect(0,0,512,512)
 c.fillStyle='#16182a0b'
 for(let i=0;i<512;i++)c.fillRect(i*37%512,i,260,1)
 })
 const front = 3.985, rear = front - 7.33, stop = front - 5.8, cy = 1.64
 function stadium(path, radius, clockwise) {
   const a = Math.PI / 2, start = clockwise ? a : -a
   path.moveTo(2.89, Math.sign(start) * radius)
   path.absarc(2.89, 0, radius, start, -start, clockwise)
   path.lineTo(-2.89, -Math.sign(start) * radius)
   path.absarc(-2.89, 0, radius, -start, start, clockwise)
   path.closePath()
   return path
 }
 const shell = stadium(new T.Shape(), 1.58, true)
 shell.holes.push(stadium(new T.Path(), 1.23, false))
 const extrude = (shape, depth) => new T.ExtrudeGeometry(shape, {depth, bevelEnabled:false, curveSegments:12})
 brushed.wrapS = brushed.wrapT = T.RepeatWrapping
 brushed.repeat.set(.12, .12)
 mesh(extrude(shell, front - rear), mat(0xffffff,.86,.28,{map:brushed}), 0, cy, rear)
 mesh(extrude(stadium(new T.Shape(), 1.23, true), stop - rear), steel, 0, cy, rear)
 mesh(new T.ShapeGeometry(stadium(new T.Shape(), 1.23, true)), black, 0, cy, stop + .002)
 box(6.6, .68, 4.6, ink, 0, cy, stop + 2.3, .09)
 for (const side of sides) {
   for (let j = 0; j < 12; j++)
     box(.23, .04, 3.85, gold, (j - 5.5) * .5, cy + side * .34, stop + 2.18)
   for (const z of [-3, .8]) {
     box(.38, 1.75, 1.05, steel, side * 4.41, .875, z, .05)
     box(.85, .16, 1.24, tin, side * 4.32 + .06, .08, z, .04)
   }
 }
 }else if(r==='J_BAT'){
 box(7.9,4.6,1.5,white,0,2.35,-2.8)
 for(const a of sides){
 box(.8,4.6,7.55,white,3.55*a,2.35,.98,.08)
 box(.54,.54,6,gold,a,2.12,.83,.05)
 box(.65,.36,2.3,tin,a,.18,-3.78)
 box(1.75,.62,5.7,white,2.25*a,4.35,.8,.08)
 }
 box(7.6,.6,7.2,white,0,.36,1)
 box(6.4,.7,3.7,white,0,4.31,-.65,.12)
 box(2.65,.54,2.7,white,0,4.39,2.35,.08)
 box(2.15,.31,.74,white,0,4.79,2.12,.06)
 for(const a of sides)box(.46,.38,2.48,tin,a*3.91,.2,2.8,.06)
 }else if(r==='J_SWD'){
 box(6.55,1.1,3.5,ink)
 for(const a of sides){
 box(.47,4.38,3.6,ink,a*3.06,2.21,0,.07)
 for(let j=-2;j<=2;j++){
 box(.4,4.6,.4,gold,j*1.27,2.33,a*.635,.065)
 box(.52,.22,2,tin,j*1.27,.11,a*1.64)
 }
 box(2.39,4.2,.4,ink,a*2,2.1,1.58,.04)
 }
 box(6.5,4.2,.4,ink,0,2.1,-1.58,.04)
 }else if(r==='SW_PWR'){
 box(8.8,2.9,3.54,ink,0,1.48,0,.16);box(9,.38,3.7,tin,0,3,0,.12)
 for(const a of sides){box(.63,3,3.6,steel,a*4.21);cyl(.39,.09,steel,a*3,3.2)}
 for(let j=-1;j<=1;j++)box(1.08,.26,2.1,tin,j*2.5,.13,-2.63)
 box(2,1.68,2.66,black,1.15,1.63,2.94,.1)
 for(let j=0;j<4;j++)box(.16,.15,2.35,ink,.4+j*.5,2.47,3)
 }else{
 box(3,1.1,2.5,ink,0,.57,0,.13);box(3,.25,2.5,tin,0,1.21,0,.09)
 cyl(.92,.09,steel,0,1.35);cyl(.77,.47,black,0,1.58)
 for(const a of sides)box(.63,.32,1.3,tin,a*1.61)
 }
 for(const a of g.children)if(a.isMesh){a.material=a.material.clone();materials.add(a.material);a.base=a.material.color.clone()}
 }
 console.log('S03_PLACEMENTS='+parts.length)
 let selected,hover,flight,mode=opt.origin==='1'?'origin':opt.heat==='1'?'cost':'',led=opt.led==='1',frame
 function refresh(){
 $('#heat').classList.toggle('active',mode==='cost')
 $('#origin').classList.toggle('active',mode==='origin')
 $('#origins').hidden=mode!=='origin'
 $('#legend').hidden=mode!=='cost'
 $('#led').classList.toggle('active',led)
 halo.visible=lamp.visible=led;diode.emissive.set(led?0xff6500:0);diode.emissiveIntensity=4
 for(const a of parts){
 const mark=a===selected&&a.userData.refdes==='J_USB'?0:a===hover||a===selected?0xc87f4a:selected&&a.userData.line===selected.userData.line?0x6e4528:0
 for(const child of a.children)if(child.isMesh){
 const m=child.material
 m.color.copy(child.base)
 if(mode==='origin')m.color.set(originColor(a.userData.line))
 else if(mode==='cost'){m.color.lerp(hot(a.userData.line),.94);m.color.multiplyScalar(.78)}
 if(m!==diode||!led)m.emissive.set(mark)
 }}
 dirty=true
 }
 for(const [id,value] of [['#heat','cost'],['#origin','origin']]){
   $(id).onclick=()=>{mode=mode===value?'':value;refresh()}
 }
 $('#led').onclick=()=>{led=!led;refresh()}
 const direction=v=>v==='Top'?new V(0,100,.001):v==='Bottom'?new V(0,-100,-.001):new V(44,84,58).setLength(100)
 function fly(end,target,zoom,instant){
 const from=cam.position.clone().sub(controls.target),start=controls.target.clone(),z=cam.zoom
 const a=new T.Spherical().setFromVector3(from),b=new T.Spherical().setFromVector3(end)
 const delta=T.MathUtils.euclideanModulo(b.theta-a.theta+Math.PI,2*Math.PI)-Math.PI
 controls.enableDamping=false;controls.update();controls.enableDamping=true
 const time=performance.now()
 flight=now=>{
 let t=instant?1:Math.min(1,Math.max(0,(now-time)/670));t=t*t*(3-2*t)
 controls.target.lerpVectors(start,target,t)
 cam.position.setFromSphericalCoords(100,a.phi+(b.phi-a.phi)*t,a.theta+delta*t).add(controls.target)
 cam.zoom=z+(zoom-z)*t;cam.updateProjectionMatrix()
 if(t===1)flight=null
 }
 flight(time)
 }
 function active(v){root.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('active',b.dataset.v===v))}
 function view(v,instant=false){
 if(v==='Reset'){v='Isometric';selected=null;info.hidden=true;$('aside').classList.remove('inspecting');showPeek(null);refresh()}
 active(v);fly(direction(v),new V(),v==='Isometric'?1:1.19,instant)
 }
 function select(part,instant=false){
 hover=null;selected=part;refresh();tip.hidden=true
 if(!part){
   info.hidden=true;$('aside').classList.remove('inspecting');showPeek(null)
   if(mobile()&&pane==='inspect')showInspectEmpty()
   return view('Isometric',instant)
 }
 inspect(part.userData);showPeek(part);active('')
 if(mobile()){
   if(pane==='ledger')setPane('inspect')
   else if(pane!=='inspect')setPane('board')
   else {$('aside').classList.add('inspecting');info.hidden=false}
 }else{
   info.hidden=false;$('aside').classList.add('inspecting')
 }
 const size=new T.Box3().setFromObject(part).getSize(new V())
 const usb=part.userData.refdes==='J_USB'
 fly(usb?new V(14,13,98):new V(18,92,39),part.position.clone().add(new V(0,size.y*.4,0)),usb?4:Math.min(5,25/Math.max(size.x,size.z)),instant)
 }
 list.onclick=e=>{const b=e.target.closest('button');if(b){select(parts.find(a=>a.userData.refdes===b.dataset.ref));if(mobile())setPane('inspect')}}
 root.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>view(b.dataset.v))
 controls.addEventListener('start',()=>{flight=null;active('')})
 controls.addEventListener('change',()=>dirty=true)
 const ray=new T.Raycaster()
 function pick(e){
 const rect=canvas.getBoundingClientRect()
 ray.setFromCamera({x:(e.clientX-rect.left)/rect.width*2-1,y:1-(e.clientY-rect.top)/rect.height*2},cam)
 const p=ray.intersectObjects(scene.children).find(i=>i.object.isMesh)?.object.parent
 return parts.includes(p)?p:null
 }
 const pointers=new Set()
 let tap=null
 canvas.addEventListener('pointerdown',e=>{
   pointers.add(e.pointerId)
   tap=pointers.size===1?{id:e.pointerId,x:e.clientX,y:e.clientY,type:e.pointerType,moved:false}:null
 })
 canvas.addEventListener('pointermove',e=>{
   if(tap&&tap.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>(tap.type==='touch'?12:5))tap.moved=true
 })
 canvas.addEventListener('pointerup',e=>{
   pointers.delete(e.pointerId)
   if(tap&&tap.id===e.pointerId&&!tap.moved&&pointers.size===0)select(pick(e))
   if(pointers.size===0)tap=null
 })
 canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);tap=null})
 canvas.onpointerleave=()=>{hover=null;refresh();tip.hidden=true}
 canvas.onpointermove=e=>{
 if(e.pointerType==='touch')return
 const a=e.buttons||flight?null:pick(e)
 if(hover!==a){hover=a;refresh()}
 canvas.style.cursor=a?'pointer':'grab';tip.hidden=!a
 if(a){
 const {refdes,line:l}=a.userData
 tip.textContent=flag(l)+' '+refdes+' · '+l.mpn+' · '+money(l.order_per_board_usd)+'/board'+(l.designators.length>1?' shared across '+l.designators.length+' pcs':'')
 tip.style.left=Math.max(0,Math.min(stage.clientWidth-tip.offsetWidth,e.offsetX+15))+'px';tip.style.top=Math.max(0,e.offsetY-45)+'px'
 }}
 const escape=e=>{if(e.key==='Escape'&&selected)select(null)}
 window.addEventListener('keydown',escape)
 function resize(){
 const w=stage.clientWidth||1,h=stage.clientHeight||1
 renderer.setSize(w,h)
 const half=Math.max(29,31*h/w,24*h/Math.max(100,h-155))
 cam.top=half;cam.bottom=-half;cam.right=half*w/h;cam.left=-cam.right;cam.updateProjectionMatrix();dirty=true
 }
 const observer=new ResizeObserver(resize);observer.observe(stage);resize()
 refresh();view(({top:'Top',bottom:'Bottom'})[opt.view]||'Isometric',true)
 controls.update()
 if(opt.select)select(parts.find(p=>p.userData.refdes===opt.select),true)
 function draw(now){
 if(dead)return
 flight?.(now);controls.update()
 if(dirty){renderer.render(scene,cam);dirty=false}
 frame=requestAnimationFrame(draw)
 }
 draw(performance.now())
 return ()=>{
 dead=true;cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('keydown',escape);controls.dispose()
 scene.traverse(a=>{if(a.isMesh)a.geometry.dispose()});materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());halo.material.dispose();key.shadow.dispose();renderer.dispose();host.remove()
 }
}
