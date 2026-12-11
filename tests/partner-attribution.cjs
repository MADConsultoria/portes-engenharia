const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { EventEmitter } = require('node:events');
const { findPartnerField, resolvePartnerField } = require('../clickup-partner-field');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const field = { id: 'qa-partner-field', name: 'Parceiro de origem', type: 'short_text' };
function browser(address, storage = new Map(), blocked = false) {
  const location = new URL(address), listeners = [];
  const window = { location, sessionStorage: {
    getItem(key) { if (blocked) throw Error('blocked'); return storage.get(key) || null; },
    setItem(key, value) { if (blocked) throw Error('blocked'); storage.set(key, value); },
  } };
  const context = { window, document: { baseURI: location.origin + '/', addEventListener: (name, fn) => listeners.push({ name, fn }) }, URL, URLSearchParams };
  vm.runInNewContext(read('portes-partners.js'), context);
  vm.runInNewContext(read('portes-tracking.js'), context);
  return { data: () => window.PortesTracking.leadData({}), storage,
    click(href) {
      const attrs = { href };
      const link = { getAttribute: key => attrs[key] || null, setAttribute: (key, value) => { attrs[key] = value; } };
      const event = { target: { closest: selector => selector === 'a[href]' ? link : null } };
      listeners.filter(l => l.name === 'click').forEach(l => l.fn(event));
      return new URL(attrs.href, location.origin);
    },
  };
}
const partnerLanding = 'https://lp.portesnegocios.com.br/everaldo/?utm_source=instagram&utm_medium=cpc&utm_campaign=credito';
for (const blocked of [false, true]) {
  const landing = browser(partnerLanding, new Map(), blocked);
  const data = landing.data();
  assert.equal(data.partner_id, 'everaldo');
  assert.equal(data.entry_domain, 'lp.portesnegocios.com.br');
  assert.equal(data.entry_path, '/everaldo/');
  const destination = landing.click('analise/');
  assert.equal(destination.pathname, '/analise/');
  assert.equal(destination.searchParams.get('parceiro'), 'everaldo');
  assert.equal(destination.searchParams.get('utm_source'), 'instagram');
  const form = browser(destination.href, landing.storage, blocked).data();
  assert.equal(form.partner_id, 'everaldo');
  assert.equal(form.entry_path, '/everaldo/');
  assert.equal(form.utm_source, 'instagram');
  assert.equal(form.utm_campaign, 'credito');
  const formPage = browser(destination.href, landing.storage, blocked);
  const returnLink = formPage.click('/');
  assert.equal(browser(returnLink.href, landing.storage, blocked).data().partner_id, 'everaldo');
  assert.equal(landing.click('https://other.example/analise/').search,'');
}
const session = browser(partnerLanding);
assert.equal(browser('https://lp.portesnegocios.com.br/analise/', session.storage).data().partner_id, 'everaldo');
assert.equal(browser('https://lp.portesnegocios.com.br/', session.storage).data().partner_id, 'everaldo');
assert.equal(browser('https://lp.portesnegocios.com.br/').data().partner_id, 'none');
assert.equal(browser('https://viabilidade-estrategica.porteseng.com.br/').data().partner_id, 'portes');
assert.equal(browser('https://viabilidade-estrategica.porteseng.com.br/', session.storage).data().partner_id, 'portes');
assert.equal(browser('https://lp.portesnegocios.com.br/?parceiro=__proto__').data().partner_id, 'none');
assert.equal(browser('https://lp.portesnegocios.com.br/?parceiro=unregistered').data().partner_id, 'none');
assert.equal(browser('https://lp.portesnegocios.com.br/?parceiro=none', session.storage).data().partner_id, 'none');
assert.equal(findPartnerField([field]).id, field.id);
assert.equal(findPartnerField([{ ...field, type:'drop_down' }]), null);
assert.equal(findPartnerField([field, { ...field, id:'duplicate' }]), null);
assert.equal(findPartnerField([{ ...field, applied_objects:[{ object_id:'special' }] }]), null);

let handler, createCalls = 0, fieldCalls = 0, outbound;
const network = async (endpoint, options) => {
  if (new URL(endpoint).pathname.endsWith('/field')) { fieldCalls++; return {ok:true,json:async()=>({fields:[field]})}; }
  assert.equal(options.method, 'POST');
  assert(endpoint.endsWith('/task'));
  createCalls++;
  outbound=JSON.parse(options.body);
  return {ok:true,json:async()=>({id:'qa_task',custom_fields:outbound.custom_fields})};
};
const backend={
  require: name => name === 'http' ? {createServer(fn){handler=fn;return {listen(){}};}} : name.startsWith('./') ? require(path.join(root,name)) : require(name),
  __dirname:root,process:{env:{CLICKUP_API_TOKEN:'synthetic',CLICKUP_LIST_ID:'123456789'}},
  console:{log(){},warn(){},error(){}},Buffer,URL,AbortSignal,fetch:network,
};
vm.runInNewContext(read('_server.js'),backend);
async function request(url, method='GET', data, host='lp.portesnegocios.com.br') {
  const req=Object.assign(new EventEmitter(),{url,method,headers:{host,'content-type':'application/json',referer:`https://${host}/analise/`},socket:{remoteAddress:String(Math.random())},setEncoding(){}});
  const result=new Promise((resolve,reject)=>{
    let status,headers;
    Promise.resolve(handler(req,{writeHead(code,h){status=code;headers=h||{};},end(body){resolve({status,headers,body:Buffer.isBuffer(body)?body.toString():body||''});}})).catch(reject);
  });
  if(data){req.emit('data',JSON.stringify(data));req.emit('end');}
  return result;
}
async function run(){
  const redirect=await request('/everaldo?utm_source=instagram');
  assert.equal(redirect.status,308);
  assert.equal(redirect.headers.Location,'/everaldo/?utm_source=instagram');
  const home=await request('/everaldo/');
  assert.equal(home.status,200);assert(home.body.includes('<base href="/">'));
  assert(home.body.includes('<script src="./portes-partners.js?v=partners-1"></script>'));
  assert.equal((await request('/everaldo/','HEAD')).body,'');
  assert.equal((await request('/everaldo/','POST')).status,405);
  assert.equal((await request('/unknown-partner/')).status,404);
  assert.equal((await request('/portes-partners.js')).status,200);
  assert.equal((await request('/analise/')).status,200);
  assert.equal((await request('/construidas/')).status,200);
  const lead={nome:'Synthetic Partner QA',email:'qa@example.invalid',fone:'11999999999',answers:Array(10).fill('synthetic'),tracking:session.data()};
  assert.equal((await request('/api/leads','POST',lead)).status,201);
  assert.equal(createCalls,1);assert.equal(fieldCalls,1);
  assert(outbound.markdown_content.includes('Parceiro de origem:** Everaldo'));
  assert(outbound.markdown_content.includes('Domínio de entrada:** lp.portesnegocios.com.br'));
  assert(outbound.markdown_content.includes('Página de entrada:** /everaldo/'));
  assert(outbound.markdown_content.includes('utm_source:** instagram'));
  assert.equal(outbound.custom_fields.find(f=>f.id===field.id).value,'Everaldo');
  assert.equal(outbound.custom_fields.find(f=>f.id==='98f9c9ed-42d4-4968-8e76-da70a4268d8f').value,'4429159c-109c-4454-a304-dfd8e1b79a9b');
  assert.equal((await request('/api/leads','POST',{...lead,tracking:{}},'viabilidade-estrategica.porteseng.com.br')).status,201);
  assert.equal(outbound.custom_fields.find(f=>f.id===field.id).value,'Portes');
  assert.equal(fieldCalls,1,'Schema discovery should be cached');
  assert.equal((await request('/api/leads','POST',{...lead,tracking:{partner_id:'<script>forged</script>',partner_name:'FORGED',entry_domain:'attacker.example',entry_path:'/private?secret=1'}})).status,201);
  assert.equal(outbound.custom_fields.find(f=>f.id===field.id).value,'Sem parceiro identificado');
  assert(!outbound.markdown_content.includes('FORGED'));assert(!outbound.markdown_content.includes('attacker.example'));
  assert.equal(await resolvePartnerField('missing','fake','https://mock.example',async()=>({ok:true,json:async()=>({fields:[]})})),null);
  assert.equal(await resolvePartnerField('failure','fake','https://mock.example',async()=>{throw Error('blocked');}),null);
  console.log('PASS: partner paths, UTM preservation, session navigation, blocked storage, defaults, input validation, optional ClickUp field discovery and mocked end-to-end creation. No external requests.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
