// Apps Script Web App ka URL yahan quotes ke andar paste karein (/exec wala link)
const API = 'https://script.google.com/macros/s/AKfycbz0HHRApLn3glsLGc90yoaG5nyUliZn5s3-tTUepxRNBvKysOdsXLoNEoJsS-u1KAl91A/exec';

let pass = sessionStorage.getItem('wp') || '', D = {}, tab = 'Dashboard', q = '', range = 'all';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isT = v => ['T','TRUE'].includes(String(v ?? '').trim().toUpperCase());
const money = n => '₹' + Number(n).toLocaleString('en-IN');
const busy = t => { $('busyT').textContent = t || 'Please wait...'; $('busy').classList.add('on'); };
const idle = () => $('busy').classList.remove('on');
const fixImg = u => { u = String(u||'').trim(); const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]+)/); return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w600' : u; };

async function call(body){
  if(!API) throw new Error('admin.html me API link (Apps Script URL) paste nahi kiya');
  const r = await fetch(API, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({pass, ...body})});
  const j = await r.json();
  if(!j.ok) throw new Error(j.error || 'Error');
  return j;
}
async function doLogin(){
  pass = $('pw').value; $('lerr').textContent = '';
  try{ busy('Login ho raha hai...'); await refresh(true); sessionStorage.setItem('wp', pass); }
  catch(e){ $('lerr').textContent = e.message; pass = ''; }
  idle();
}
function logout(){ sessionStorage.removeItem('wp'); location.reload(); }
async function refresh(first){
  busy('Data aa raha hai...');
  try{
    D = (await call({action:'list'})).data;
    $('login').hidden = true; $('app').hidden = false; draw();
  }catch(e){ if(first) throw e; alert(e.message); $('login').hidden = false; $('app').hidden = true; }
  idle();
}
document.querySelectorAll('.tab').forEach(b => b.onclick = () => {
  tab = b.dataset.t; q = '';
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === b)); draw();
});

function draw(){
  $('fab').hidden = tab === 'Settings' || tab === 'Orders' || tab === 'Dashboard';
  $('fab').textContent = tab === 'Products' ? '+ Add Product' : '+ Add Banner';
  if(tab === 'Dashboard') return drawDash();
  if(tab === 'Settings') return drawSettings();
  if(tab === 'Orders') return drawOrders();
  const rows = D[tab].rows.slice().reverse().filter(r => !q || Object.values(r).join(' ').toLowerCase().includes(q));
  let h = `<input placeholder="Search..." value="${esc(q)}" oninput="q=this.value.toLowerCase();draw();this.nextElementSibling&&0" id="sq"><div class="sm" style="margin-top:6px">${rows.length} item</div>`;
  h += rows.map(r => tab === 'Products' ? pItem(r) : bItem(r)).join('') || '<div class="sm" style="padding:30px;text-align:center">Abhi kuch nahi hai. + Add dabayein.</div>';
  $('main').innerHTML = h;
  const s = $('sq'); if(q){ s.focus(); s.setSelectionRange(q.length, q.length); }
}
function pItem(r){
  const op = +r.OriginalPrice || 0, sp = +r.SalePrice || op, off = op > sp ? Math.round((op - sp) / op * 100) : 0;
  return `<div class="item glass"><img src="${esc(fixImg(r.Image1))}" alt=""><div class="t"><div class="nm">${esc(r.Name)}</div>
  <div class="sm">${esc(r.ProductID)} • ${esc(r.Category)}</div><div class="sm">Return: <b>${r.ReturnDays === '' || r.ReturnDays === undefined ? 'default' : esc(r.ReturnDays) + ' days'}</b> • Stock: <b>${r.Quantity === '' || r.Quantity === undefined ? '-' : esc(r.Quantity)}</b></div><div class="sm"><b>${money(sp)}</b> ${off ? `<s>${money(op)}</s> ${off}% off` : ''}</div>
  <button class="pill ${isT(r.Upload)?'on':'off'}" onclick="flip(${r._row},'Upload','${isT(r.Upload)?'F':'T'}')">${isT(r.Upload)?'Live':'Hidden'}</button>
  <button class="pill ${isT(r.Banner)?'on':'off'}" onclick="flip(${r._row},'Banner','${isT(r.Banner)?'F':'T'}')">Banner: ${isT(r.Banner)?'ON':'OFF'}</button></div>
  <div class="acts"><button class="btn s" onclick="editRow(${r._row})">Edit</button><button class="btn s d" onclick="del(${r._row})">Delete</button></div></div>`;
}
function bItem(r){
  return `<div class="item glass"><img src="${esc(fixImg(r.Image))}" alt=""><div class="t"><div class="nm">${esc(r.Link) || '(link nahi)'}</div>
  <button class="pill ${isT(r.Upload)?'on':'off'}" onclick="flip(${r._row},'Upload','${isT(r.Upload)?'F':'T'}')">${isT(r.Upload)?'Live':'Hidden'}</button></div>
  <div class="acts"><button class="btn s" onclick="editRow(${r._row})">Edit</button><button class="btn s d" onclick="del(${r._row})">Delete</button></div></div>`;
}
async function flip(row, col, val){
  busy('Save ho raha hai...');
  try{ await call({action:'save', tab, row, values:{[col]:val}}); D[tab].rows.find(r => r._row === row)[col] = val; draw(); }catch(e){ alert(e.message); }
  idle();
}
async function del(row){
  if(!confirm('Pakka delete karna hai?')) return;
  busy('Delete ho raha hai...');
  try{ await call({action:'delete', tab, row}); await refresh(); }catch(e){ alert(e.message); }
  idle();
}

/* ---------- Settings ---------- */
const SKEYS = [['StoreName','Dukaan ka naam'],['WhatsApp','WhatsApp number (country code ke saath, jaise 919876543210)'],['Instagram','Instagram link'],['Facebook','Facebook link'],['YouTube','YouTube link'],['AboutUs','About Us text'],['ShippingCost','Courier / packing cost per order in ₹ (optional, used to calculate profit)']];
function drawSettings(){
  const m = {}; D.Settings.rows.forEach(r => m[String(r.Key).trim()] = r.Value);
  $('main').innerHTML = SKEYS.map(([k,l]) => `<label>${l}</label>` + (k === 'AboutUs' ? `<textarea rows="5" id="s_${k}">${esc(m[k])}</textarea>` : `<input id="s_${k}" value="${esc(m[k])}">`)).join('') +
    '<button class="btn" style="width:100%;margin-top:16px" onclick="saveSet()">Settings Save karein</button>' +
    `<div class="glass" style="padding:14px;border-radius:18px;margin-top:26px"><h3>Password badlein</h3>
    <label>Purana password</label><input id="pw0" type="password" autocomplete="off">
    <label>Naya password (kam se kam 6 akshar)</label><input id="pw1" type="password" autocomplete="new-password">
    <label>Naya password dobara</label><input id="pw2" type="password" autocomplete="new-password">
    <label>Security question (used to reset a forgotten password)${D.hasQuestion ? ' - leave the answer blank to keep the current one' : ' *'}</label>
    <select id="sq0" onchange="$('sq1').hidden = this.value !== '__own'"><option>What was the name of your first school?</option><option>In which city were you born?</option><option>What was the name of your first pet?</option><option>What is your best friend's name?</option><option>What was your childhood nickname?</option><option value="__own">Write my own question</option></select>
    <input id="sq1" placeholder="Type your own question" hidden>
    <label>Answer${D.hasQuestion ? '' : ' *'}</label><input id="sa0" autocomplete="off" placeholder="Remember this answer exactly">
    <button class="btn" style="width:100%;margin-top:14px" onclick="changePw()">Password badlein</button></div>`;
}
async function saveSet(){
  const v = {}; SKEYS.forEach(([k]) => v[k] = $('s_' + k).value.trim());
  busy('Save ho raha hai...');
  try{ await call({action:'saveSettings', values:v}); await refresh(); alert('Save ho gaya'); }catch(e){ alert(e.message); }
  idle();
}

async function changePw(){
  const o = $('pw0').value, n = $('pw1').value, n2 = $('pw2').value, ans = $('sa0').value.trim();
  const qs = $('sq0').value === '__own' ? $('sq1').value.trim() : $('sq0').value;
  if(o !== pass) return alert('Purana password galat hai');
  if(n.length < 6) return alert('Naya password kam se kam 6 akshar ka ho');
  if(n !== n2) return alert('Dono naye password same nahi hain');
  if(!D.hasQuestion && !ans) return alert('Please enter a security question and answer. It is needed to reset a forgotten password.');
  if(ans && !qs) return alert('Please type your security question.');
  busy('Password badal raha hai...');
  try{ await call({action:'changePass', oldPass:o, newPass:n, question:ans ? qs : '', answer:ans}); D.hasQuestion = true; pass = n; sessionStorage.setItem('wp', n); alert('Password badal gaya. Ab naye password se login karein.'); drawSettings(); }
  catch(e){ alert(e.message); }
  idle();
}

/* ---------- Orders ---------- */
const nz = v => parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, '')) || 0;
const inr = n => (n < 0 ? '-' : '') + '₹' + Math.round(Math.abs(n)).toLocaleString('en-IN');
function drawOrders(){
  const names = {}; D.Products.rows.forEach(p => names[String(p.ProductID).trim()] = p.Name);
  const rows = (D.Orders || []).filter(o => !q || Object.values(o).join(' ').toLowerCase().includes(q));
  const col = s => ({Delivered:'on', Placed:'', Cancelled:'off', Returned:'off'}[s] ?? 'off');
  const B = (no, label, fn, cls) => `<button class="btn s ${cls || ''}" onclick="${fn}('${esc(no)}'${label[1] ? ",'" + label[1] + "'" : ''})">${label[0]}</button>`;
  $('main').innerHTML = `<div class="glass" style="padding:14px;border-radius:18px;margin-bottom:12px"><b>Mark an order as delivered</b>
    <div class="sm">When the customer has received the product, enter the Order No. here. The return period starts today, and Cash on Delivery money is added as received.</div>
    <input id="dno" placeholder="Order No. (for example OD-261221-3CPPK)" autocapitalize="characters">
    <button class="btn" style="width:100%;margin-top:10px" onclick="markNo()">Mark delivered</button></div>
    <input placeholder="Search orders..." value="${esc(q)}" oninput="q=this.value.toLowerCase();drawOrders();" id="sq">
    <div class="sm" style="margin-top:6px">${rows.length} orders</div>` +
    (rows.map(o => {
      const win = o.ReturnDays === '' ? 'default' : o.ReturnDays + ' days', on = o.Method === 'Online', tot = o.Total !== '' ? nz(o.Total) : nz(o.UnitPrice) * nz(o.Qty);
      let acts = '';
      if(o.Status === 'Placed'){
        acts += B(o.OrderNo, ['Delivered', 'Delivered'], 'setSt', 'ok');
        if(on && o.PayStatus === 'Pending') acts += B(o.OrderNo, ['Payment received', 'Paid'], 'setPay', 'ok') + B(o.OrderNo, ['Not paid', 'NotPaid'], 'setPay', 'd');
      }
      if(o.Status === 'Cancel requested') acts += B(o.OrderNo, ['Accept cancel', 'Cancelled'], 'setSt', 'd') + B(o.OrderNo, ['Reject', 'Placed'], 'setSt', 'g');
      if(o.Status === 'Return requested') acts += B(o.OrderNo, ['Accept return', 'Returned'], 'setSt', 'd') + B(o.OrderNo, ['Reject', 'Delivered'], 'setSt', 'g');
      return `<div class="item glass"><div class="t"><div class="nm">${esc(o.OrderNo)}</div>
      <div class="sm">${esc(names[String(o.ProductID).trim()] || o.ProductID)} • Qty ${esc(o.Qty)} • ${esc(String(o.Time).slice(0,10))}</div>
      <div class="sm"><b>${inr(tot)}</b> • ${on ? 'Online payment' : 'Cash on Delivery'} • Payment: <b>${esc(o.PayStatus || 'Pending')}</b></div>
      <div class="sm">Return period: ${esc(win)}${o.DeliveredOn ? ' • Delivered: ' + esc(o.DeliveredOn) : ''}${o.RequestOn ? ' • Request: ' + esc(o.RequestOn) : ''}</div>
      <span class="pill ${col(o.Status)}" style="${o.Status === 'Placed' ? 'background:#e0e7ff;color:#3730a3' : ''}">${esc(o.Status || 'Placed')}</span></div>
      <div class="acts">${acts}</div></div>`;
    }).join('') || '<div class="sm" style="padding:30px;text-align:center">No orders yet.</div>');
  if(q){ const s = $('sq'); s.focus(); s.setSelectionRange(q.length, q.length); }
}
async function setPay(no, payment){
  if(payment === 'NotPaid' && !confirm('Payment was not received. This will CANCEL the order and put the stock back. Continue?')) return;
  busy('Saving...');
  try{ await call({action:'setPayment', orderNo:no, payment}); await refresh(); tab = 'Orders'; draw(); }catch(e){ alert(e.message); }
  idle();
}
function markNo(){ const v = $('dno').value.trim().toUpperCase(); if(!v) return alert('Enter the Order No.'); setSt(v, 'Delivered'); }
async function setSt(no, status){
  busy('Saving...');
  try{ await call({action:'setStatus', orderNo:no, status}); await refresh(); tab = 'Orders'; draw(); }catch(e){ alert(e.message); }
  idle();
}
/* ---------- Dashboard ---------- */
const COL = ['#6366f1', '#ec4899', '#16a34a', '#f59e0b', '#06b6d4', '#64748b'];
function inRange(o){
  if(range === 'all') return true;
  const t = new Date(); t.setHours(0,0,0,0);
  const days = Math.round((t - new Date(String(o.Time).slice(0,10) + 'T00:00:00')) / 864e5);
  return days <= ({today:0, w:6, m:29}[range]);
}
function compute(){
  const prods = {}; D.Products.rows.forEach(p => prods[String(p.ProductID).trim()] = p);
  const per = {}, byDay = {};
  const P = id => per[id] || (per[id] = {id, name:(prods[id] || {}).Name || id, img:(prods[id] || {}).Image1 || '', sold:0, ret:0, rev:0, cost:0});
  const ship = nz((D.Settings.rows.find(r => String(r.Key).trim() === 'ShippingCost') || {}).Value);
  const T = {orders:0, delivered:0, units:0, retUnits:0, retVal:0, rev:0, cost:0, ship:0, pendCOD:0, pendOnl:0, heldOnl:0, cancelled:0, returning:0, open:0, cod:0, onl:0};
  (D.Orders || []).filter(inRange).forEach(o => {
    const id = String(o.ProductID).trim(), q = nz(o.Qty), unit = nz(o.UnitPrice);
    const cp = o.CostPrice !== '' ? nz(o.CostPrice) : nz((prods[id] || {}).CostPrice), total = o.Total !== '' ? nz(o.Total) : unit * q;
    const on = o.Method === 'Online', st = o.Status, p = P(id);
    T.orders++; on ? T.onl++ : T.cod++;
    if(st === 'Delivered'){
      T.delivered++; T.units += q; T.rev += total; T.cost += cp * q; T.ship += ship; p.sold += q; p.rev += total; p.cost += cp * q;
      const dd = String(o.DeliveredOn || o.Time).slice(0,10); byDay[dd] = (byDay[dd] || 0) + total;
    }else if(st === 'Returned'){ T.retUnits += q; T.retVal += total; p.ret += q; }
    else if(st === 'Cancelled') T.cancelled++;
    else if(st === 'Return requested') T.returning++;
    else { T.open++; if(on){ o.PayStatus === 'Pending' ? T.pendOnl += total : T.heldOnl += total; } else T.pendCOD += total; }
  });
  let stockVal = 0, stockUnits = 0, live = 0, out = 0;
  D.Products.rows.forEach(p => { const n = parseInt(p.Quantity); if(String(p.Upload).toUpperCase().startsWith('T')) live++; if(!isNaN(n)){ stockUnits += n; stockVal += n * nz(p.CostPrice); if(n === 0) out++; } });
  T.profit = T.rev - T.cost - T.ship; T.stockVal = stockVal; T.stockUnits = stockUnits; T.live = live; T.out = out; T.total = D.Products.rows.length;
  return {T, per:Object.values(per).sort((x, y) => y.rev - x.rev), byDay};
}
function donut(items){
  const tot = items.reduce((s, i) => s + i.v, 0); if(!tot) return '<div class="sm">No data yet.</div>';
  const R = 52, C = 2 * Math.PI * R; let off = 0;
  const arcs = items.filter(i => i.v > 0).map(i => { const len = i.v / tot * C, s = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${i.c}" stroke-width="22" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`; off += len; return s; }).join('');
  return `<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><svg viewBox="0 0 140 140" width="140" height="140">${arcs}<text x="70" y="66" text-anchor="middle" font-size="11" fill="#6b7280">Total</text><text x="70" y="84" text-anchor="middle" font-size="18" font-weight="800">${tot}</text></svg>
  <div class="legend" style="flex-direction:column">${items.map(i => `<span><i style="background:${i.c}"></i>${i.l}: <b>${i.v}</b></span>`).join('')}</div></div>`;
}
function bars(groups, names, colors, fmtv){
  if(!groups.length) return '<div class="sm">No data yet.</div>';
  const W = 340, Hh = 170, pad = 22, max = Math.max(1, ...groups.flatMap(g => g.v)), gw = (W - pad) / groups.length, bw = Math.min(16, (gw - 8) / names.length);
  let s = `<svg viewBox="0 0 ${W} ${Hh + 30}" width="100%">` + [0, .5, 1].map(t => `<line x1="${pad}" x2="${W}" y1="${Hh - t * (Hh - 14)}" y2="${Hh - t * (Hh - 14)}" stroke="#eee"/>`).join('');
  groups.forEach((g, i) => {
    const x0 = pad + i * gw + (gw - bw * names.length) / 2;
    g.v.forEach((v, k) => { const h = Math.max(0, v) / max * (Hh - 14); s += `<rect x="${x0 + k * bw}" y="${Hh - h}" width="${bw - 2}" height="${h}" rx="3" fill="${colors[k]}"/>`; });
    if(groups.length <= 8 || i % 3 === 0) s += `<text x="${pad + i * gw + gw / 2}" y="${Hh + 14}" text-anchor="middle" font-size="9" fill="#6b7280">${esc(String(g.l).slice(0, 10))}</text>`;
  });
  return s + `<text x="0" y="12" font-size="9" fill="#6b7280">${fmtv(max)}</text></svg><div class="legend">${names.map((n, k) => `<span><i style="background:${colors[k]}"></i>${n}</span>`).join('')}</div>`;
}
function setRange(r){ range = r; drawDash(); }
function drawDash(){
  const {T, per, byDay} = compute();
  const card = (c, e, l, v, s) => `<div class="k ${c}"><div class="e">${e}</div><div class="l">${l}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
  const margin = T.rev > 0 ? Math.round(T.profit / T.rev * 100) : 0;
  const days = []; for(let i = 13; i >= 0; i--){ const d = new Date(); d.setDate(d.getDate() - i); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); days.push({l:k.slice(8) + '/' + k.slice(5, 7), v:[byDay[k] || 0]}); }
  const top = per.filter(p => p.rev > 0 || p.sold > 0).slice(0, 6);
  $('main').innerHTML = `<div class="rng">${[['all', 'All time'], ['today', 'Today'], ['w', '7 days'], ['m', '30 days']].map(([k, l]) => `<button class="${range === k ? 'on' : ''}" onclick="setRange('${k}')">${l}</button>`).join('')}</div>
  <div class="cards">
    ${card('c1', '📦', 'Total products', T.total, T.live + ' live • ' + T.out + ' out of stock')}
    ${card('c3', '🛒', 'Total orders', T.orders, T.delivered + ' delivered')}
    ${card('c4', '✅', 'Units sold (delivered)', T.units, inr(T.rev) + ' sales')}
    ${card('c7', '↩️', 'Units returned', T.retUnits, inr(T.retVal) + ' refunded' + (T.returning ? ' • ' + T.returning + ' pending' : ''))}
    ${card('c4', '💰', 'Sales (money received)', inr(T.rev), 'COD collected + online paid')}
    ${card('c6', '🏷️', 'Cost of sold items', inr(T.cost), T.ship ? 'plus ' + inr(T.ship) + ' courier' : '')}
    ${card(T.profit >= 0 ? 'c2' : 'c7', T.profit >= 0 ? '📈' : '📉', 'Profit', inr(T.profit), margin + '% margin')}
    ${card('c1', '🏦', 'Stock value (at cost)', inr(T.stockVal), T.stockUnits + ' pieces in stock')}
    ${card('c3', '💼', 'Total investment', inr(T.cost + T.stockVal), 'sold items + stock')}
    ${card('c5', '⏳', 'Pending COD (to collect)', inr(T.pendCOD), 'added when delivered')}
    ${card('c5', '💳', 'Online payment awaited', inr(T.pendOnl), T.heldOnl ? inr(T.heldOnl) + ' paid, not delivered' : 'not paid yet')}
    ${card('c6', '❌', 'Cancelled orders', T.cancelled, '')}
  </div>
  <div class="chart glass"><h3>Sales, cost and profit by product</h3>${bars(top.map(p => ({l:p.name, v:[p.rev, p.cost, p.rev - p.cost]})), ['Sales', 'Cost', 'Profit'], ['#6366f1', '#94a3b8', '#16a34a'], inr)}</div>
  <div class="chart glass"><h3>Sales in the last 14 days</h3>${bars(days, ['Sales'], ['#ec4899'], inr)}</div>
  <div class="chart glass"><h3>Order status</h3>${donut([{l:'Delivered', v:T.delivered, c:'#16a34a'}, {l:'Open', v:T.open, c:'#6366f1'}, {l:'Return requested', v:T.returning, c:'#f59e0b'}, {l:'Returned', v:T.retUnits ? per.reduce((s, p) => s + (p.ret ? 1 : 0), 0) : 0, c:'#ec4899'}, {l:'Cancelled', v:T.cancelled, c:'#94a3b8'}])}</div>
  <div class="chart glass"><h3>Payment method</h3>${donut([{l:'Cash on Delivery', v:T.cod, c:'#f59e0b'}, {l:'Online payment', v:T.onl, c:'#06b6d4'}])}</div>
  <div class="chart glass"><h3>Products</h3>${per.length || D.Products.rows.length ? D.Products.rows.slice().reverse().map(p => { const x = per.find(z => z.id === String(p.ProductID).trim()) || {sold:0, ret:0, rev:0, cost:0}, pr = x.rev - x.cost;
    return `<div class="prow"><img src="${esc(fixImg(p.Image1))}" alt=""><div style="flex:1;min-width:0"><div class="nm">${esc(p.Name)}</div><div class="sm">Sold ${x.sold} • Returned ${x.ret} • Stock ${p.Quantity === '' ? '-' : esc(p.Quantity)} • Cost ${inr(nz(p.CostPrice))}</div></div>
    <div style="text-align:right"><div class="sm">${inr(x.rev)}</div><div class="${pr >= 0 ? 'up' : 'dn2'}">${inr(pr)}</div></div></div>`; }).join('') : '<div class="sm">No products yet.</div>'}</div>
  <div class="sm" style="margin-top:12px">Profit = sales received − cost of sold items${T.ship ? ' − courier cost' : ''}. Add "ShippingCost" in Settings to include courier cost. Pending COD money is added to sales when you mark the order delivered.</div>`;
}
/* ---------- Forgot password ---------- */
async function forgot(){
  busy('Please wait...');
  try{
    const j = await call({action:'getQuestion'});
    $('login').innerHTML = `<h2>Reset password</h2><div class="sm" style="margin-top:8px">Answer your security question</div>
      <div style="font-weight:700;margin-top:10px">${esc(j.question)}</div>
      <input id="fa1" placeholder="Your answer" autocomplete="off"><input id="fp1" type="password" placeholder="New password (min 6 characters)"><input id="fp2" type="password" placeholder="New password again">
      <button class="btn" style="width:100%;margin-top:12px" onclick="doReset()">Reset password</button><div class="err" id="lerr2"></div>
      <a href="#" style="display:block;margin-top:14px;font-size:.9rem" onclick="location.reload();return false">Back to login</a>`;
  }catch(e){ $('lerr').textContent = e.message; }
  idle();
}
async function doReset(){
  const a = $('fa1').value, p1 = $('fp1').value, p2 = $('fp2').value;
  if(!a) return $('lerr2').textContent = 'Please enter your answer.';
  if(p1.length < 6) return $('lerr2').textContent = 'The new password must be at least 6 characters.';
  if(p1 !== p2) return $('lerr2').textContent = 'The two passwords do not match.';
  busy('Resetting...');
  try{ await call({action:'resetPass', answer:a, newPass:p1}); alert('Password reset. Please log in with your new password.'); location.reload(); }
  catch(e){ $('lerr2').textContent = e.message; }
  idle();
}
/* ---------- Image upload ---------- */
function shrink(file, max = 1200){
  return new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .85).split(',')[1]);
    };
    img.onerror = () => rej(new Error('Ye photo nahi khul payi (png ya jpg chunein)'));
    img.src = u;
  });
}
async function pick(i){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = false;
  inp.onchange = async () => {
    const f = inp.files[0]; if(!f) return;
    busy('Photo upload ho rahi hai...');
    try{
      const data = await shrink(f);
      const j = await call({action:'upload', data, mime:'image/jpeg', name:(f.name || 'photo').replace(/\.\w+$/, '') + '_' + Date.now() + '.jpg'});
      imgs[i] = j.url; drawSlots();
    }catch(e){ alert(e.message); }
    idle();
  };
  inp.click();
}
let imgs = [], editing = null, wide = false;
function drawSlots(){
  $('slots').innerHTML = imgs.map((u, i) => `<div class="slot" onclick="pick(${i})">${u ? `<img src="${esc(fixImg(u))}"><button class="rm" onclick="event.stopPropagation();imgs[${i}]='';drawSlots()">✕</button>` : '+ Photo<br>(gallery)'}</div>`).join('');
}

/* ---------- Forms ---------- */
const flag = (id, on, label) => `<button type="button" class="pill ${on?'on':'off'}" id="${id}" data-v="${on?'T':'F'}" onclick="this.dataset.v=this.dataset.v==='T'?'F':'T';this.className='pill '+(this.dataset.v==='T'?'on':'off');this.textContent='${label}: '+(this.dataset.v==='T'?'ON':'OFF')">${label}: ${on?'ON':'OFF'}</button>`;
function nextId(){ let n = D.Products.rows.length + 1, id; const ids = new Set(D.Products.rows.map(r => String(r.ProductID).trim())); do{ id = 'P' + String(n++).padStart(3, '0'); }while(ids.has(id)); return id; }
function addNew(){ editing = null; tab === 'Products' ? pForm({}) : bForm({}); }
function editRow(row){ editing = row; const r = D[tab].rows.find(x => x._row === row); tab === 'Products' ? pForm(r) : bForm(r); }
function openForm(html){ $('form').innerHTML = html; $('ov').classList.add('on'); window.scrollTo(0, 0); $('ov').scrollTop = 0; }
function closeForm(){ $('ov').classList.remove('on'); }
const cats = () => [...new Set(D.Products.rows.map(r => r.Category).filter(Boolean))];

function pForm(r){
  imgs = [1,2,3,4,5].map(i => r['Image' + i] || ''); wide = false;
  const kw = i => esc(r['Search' + i]);
  openForm(`<button class="btn s g" onclick="closeForm()">← Back</button><h2 style="margin-top:10px">${editing ? 'Product Edit' : 'Naya Product'}</h2>
  <label>Product ID (har product ka alag)</label><input id="f_id" value="${esc(r.ProductID || nextId())}">
  <label>Name</label><input id="f_name" value="${esc(r.Name)}">
  <label>Category</label><input id="f_cat" list="cl" value="${esc(r.Category)}"><datalist id="cl">${cats().map(c => `<option value="${esc(c)}">`).join('')}</datalist>
  <label>Description</label><textarea id="f_desc" rows="4">${esc(r.Description ?? r.Discription)}</textarea>
  <div class="g2"><div><label>Original Price</label><input id="f_op" type="number" inputmode="decimal" value="${esc(r.OriginalPrice)}" oninput="calc()"></div>
  <div><label>Sale Price</label><input id="f_sp" type="number" inputmode="decimal" value="${esc(r.SalePrice)}" oninput="calc()"></div></div><div class="disc" id="disc"></div>
  <label>Cost price: what you paid for 1 piece (₹)</label><input id="f_cost" type="number" inputmode="decimal" value="${esc(r.CostPrice)}" oninput="calc()">
  <div class="g2"><div><label>Extra charge for Cash on Delivery (₹)</label><input id="f_cod" type="number" inputmode="decimal" value="${esc(r.CODCharge)}" placeholder="0"></div>
  <div><label>Extra charge for Online payment (₹)</label><input id="f_onl" type="number" inputmode="decimal" value="${esc(r.OnlineCharge)}" placeholder="0"></div></div>
  <label>Return period after delivery, in days (0 = no returns, blank = store default)</label><input id="f_ret" type="number" inputmode="numeric" min="0" value="${esc(r.ReturnDays)}">
  <label>Quantity in stock (number of pieces) *</label><input id="f_qty" type="number" inputmode="numeric" min="0" value="${esc(r.Quantity)}">
  <label>Photos (4-5, gallery se chunein - png ya jpg)</label><div class="slots" id="slots"></div>
  <label>Search words (5)</label><div class="g2">${[1,2,3,4,5].map(i => `<input id="f_k${i}" placeholder="Word ${i}" value="${kw(i)}">`).join('')}</div>
  <div class="sw">${flag('f_up', isT(r.Upload), 'Upload')}${flag('f_bn', isT(r.Banner), 'Banner')}</div>
  <div class="bar"><button class="btn g" onclick="closeForm()">Cancel</button><button class="btn ok" onclick="saveP()">Save</button></div>`);
  drawSlots(); calc();
}
function calc(){
  const op = +$('f_op').value, sp = +$('f_sp').value;
  const cs = +($('f_cost') ? $('f_cost').value : 0), pr = (sp || op) - cs;
  $('disc').textContent = (op > sp && sp > 0 ? `Discount: ${Math.round((op - sp) / op * 100)}% (automatic)` : '') + (cs > 0 && (sp || op) ? `  •  Profit per piece: ${pr >= 0 ? '' : '-'}₹${Math.abs(Math.round(pr))}` : '');
}
async function saveP(){
  const g = id => $(id).value.trim(), ph = imgs.filter(Boolean);
  if(!g('f_id') || !g('f_name') || !g('f_sp') && !g('f_op')) return alert('ID, Name aur Price zaroori hai');
  if(!ph.length) return alert('Kam se kam 1 photo daalein');
  if(g('f_qty') === '' || +g('f_qty') < 0) return alert('Quantity (stock) likhna zaroori hai');
  const v = {ProductID:g('f_id'), Name:g('f_name'), Category:g('f_cat'), Description:g('f_desc'), OriginalPrice:g('f_op'), SalePrice:g('f_sp') || g('f_op'), Quantity:g('f_qty'), ReturnDays:g('f_ret'), CostPrice:g('f_cost'), CODCharge:g('f_cod'), OnlineCharge:g('f_onl'), Upload:$('f_up').dataset.v, Banner:$('f_bn').dataset.v};
  for(let i = 1; i <= 5; i++){ v['Image' + i] = ph[i-1] || ''; v['Search' + i] = g('f_k' + i); }
  await submit(v);
}
function bForm(r){
  imgs = [r.Image || '']; wide = true;
  openForm(`<button class="btn s g" onclick="closeForm()">← Back</button><h2 style="margin-top:10px">${editing ? 'Banner Edit' : 'Naya Banner'}</h2>
  <label>Banner photo (lambi photo, jaise 1200x400)</label><div class="slots wide" id="slots" style="grid-template-columns:1fr"></div>
  <label>Link (click par khulega, khali chhod sakte hain)</label><input id="b_link" value="${esc(r.Link)}" placeholder="https://...">
  <div class="sw">${flag('b_up', editing ? isT(r.Upload) : true, 'Upload')}</div>
  <div class="bar"><button class="btn g" onclick="closeForm()">Cancel</button><button class="btn ok" onclick="saveB()">Save</button></div>`);
  drawSlots();
}
async function saveB(){
  if(!imgs[0]) return alert('Banner photo daalein');
  await submit({Image:imgs[0], Link:$('b_link').value.trim(), Upload:$('b_up').dataset.v});
}
async function submit(values){
  busy('Save ho raha hai...');
  try{ await call({action:'save', tab, row:editing, values}); closeForm(); await refresh(); }catch(e){ alert(e.message); }
  idle();
}

if(pass){ refresh(); } else { $('login').hidden = false; }
$('pw').addEventListener('keydown', e => { if(e.key === 'Enter') doLogin(); });
