/* Dados fictícios, arquivo de dados, 4 índices (1 primário + 3 secundários) e persistência no IndexedDB. */
// ---------- Dados fictícios ----------
// Gerador pseudoaleatório com semente fixa: os mesmos dados a cada carregamento.
let seed=42;const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const R=n=>Math.floor(rnd()*n);
const FN=["Ana","Bruno","Carla","Diego","Elisa","Fábio","Gabriela","Hugo","Isabela","João","Karina","Lucas","Marina","Nelson","Olívia","Paulo","Rafaela","Sérgio","Talita","Vitor"];
const LN=["Silva","Souza","Costa","Pereira","Lima","Ferreira","Ribeiro","Alves","Rocha","Martins","Barros","Cardoso","Moura","Teixeira"];
const ESP=["Clínico Geral","Cardiologia","Pediatria","Ortopedia","Dermatologia","Ginecologia","Neurologia","Oftalmologia"];
const fmtCpf=d=>d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,"$1.$2.$3-$4");
const cpfs=[],meds=[];
for(let i=0;i<800;i++){let d="";for(let k=0;k<11;k++)d+=R(10);cpfs.push({cpf:fmtCpf(d),nome:FN[R(20)]+" "+LN[R(14)]+" "+LN[R(14)]})}
for(let i=0;i<40;i++)meds.push({crm:"CRM-MA "+(10100+i*7),nome:"Dr(a). "+FN[R(20)]+" "+LN[R(14)],esp:ESP[i%8]});
// MED = cadastro de médicos (pequeno, fica em memória). Os registros guardam só o CRM.
const MED={};meds.forEach(m=>MED[m.crm]=m);

// ---------- Arquivo de dados + 4 índices (cada um em seu arquivo) ----------
// dados: registros de tamanho fixo (96 B), 42 por página, na ordem de inserção (slot = código-1).
// pk  = índice PRIMÁRIO: código da consulta -> posição do registro.
// cpf, crm, data = índices SECUNDÁRIOS: (valor, código) -> posição do registro.
let DATA,tPk,tCpf,tCrm,tData,PERSIST=false;
const putStr=(d,o,len,s)=>{let e=enc.encode(s);while(e.length>len){s=s.slice(0,-1);e=enc.encode(s)}for(let i=0;i<len;i++)d.setUint8(o+i,i<e.length?e[i]:0)};
const getStr=(d,o,len)=>{let n=0;while(n<len&&d.getUint8(o+n))n++;return dec.decode(new Uint8Array(d.buffer,d.byteOffset+o,n))};
function wrRec(slot,r){const p=Math.floor(slot/RPP);while(DATA.n<=p)DATA.alloc();const d=DATA.wr(p),o=(slot%RPP)*RECSZ;
 d.setUint32(o,r.id);putStr(d,o+4,14,r.cpf);putStr(d,o+18,40,r.nome);putStr(d,o+58,16,r.crm);putStr(d,o+74,10,r.data);putStr(d,o+84,5,r.hora)}
function rdRec(d,slot){const o=(slot%RPP)*RECSZ,r={id:d.getUint32(o),cpf:getStr(d,o+4,14),nome:getStr(d,o+18,40),crm:getStr(d,o+58,16),data:getStr(d,o+74,10),hora:getStr(d,o+84,5)};
 const m=MED[r.crm]||{};r.med=m.nome||"?";r.esp=m.esp||"?";return r}
// Lê vários registros lendo cada página de dados uma única vez.
function lerRecs(slots){const pg=new Set(),rows=slots.map(s=>{const p=Math.floor(s/RPP);pg.add(p);return rdRec(DATA.view(p),s)});DATA.reads+=pg.size;return{rows,pages:pg.size}}
// Agendar = gravar o registro no arquivo de dados e inserir nos 4 índices.
function addC(cpf,nome,m,data,hora){const id=tPk.n+1,slot=id-1;wrRec(slot,{id,cpf,nome,crm:m.crm,data,hora});
 tPk.insert(mkKey("",id),slot);tCpf.insert(mkKey(cpf,id),slot);tCrm.insert(mkKey(m.crm,id),slot);tData.insert(mkKey(data,id),slot);return id}
const faixa=(t,v)=>t.range(mkKey(v,0),mkKey(v,0xFFFFFFFF));
// Impede dois atendimentos no mesmo horário para o mesmo médico ou o mesmo paciente.
function conflito(cpf,crm,data,hora){
 if(lerRecs(faixa(tCrm,crm).vals).rows.some(r=>r.data===data&&r.hora===hora))return"Esse médico já tem consulta nesse horário.";
 if(lerRecs(faixa(tCpf,cpf).vals).rows.some(r=>r.data===data&&r.hora===hora))return"Esse paciente já tem consulta nesse horário.";return""}
function gerar(){const oc=new Set();let n=0;
 while(n<4000){const data=new Date(Date.UTC(2026,9,1+R(92))).toISOString().slice(0,10),h=8+R(10),hora=String(h).padStart(2,"0")+":"+(R(2)?"30":"00"),
   p=cpfs[R(800)],m=meds[R(40)],k1=m.crm+data+hora,k2=p.cpf+data+hora;
  if(oc.has(k1)||oc.has(k2))continue;oc.add(k1);oc.add(k2);addC(p.cpf,p.nome,m,data,hora);n++}}
function novaBase(){DATA=new PagedFile("dados");tPk=new BTree(new PagedFile("pk"));tCpf=new BTree(new PagedFile("cpf"));tCrm=new BTree(new PagedFile("crm"));tData=new BTree(new PagedFile("data"))}

// ---------- Persistência dos arquivos (IndexedDB) ----------
const NAMES=["dados","pk","cpf","crm","data"],VER=2;
const idbRun=(mode,fn)=>new Promise((ok,no)=>{const r=indexedDB.open("agenda-btree",1);r.onupgradeneeded=()=>r.result.createObjectStore("f");r.onerror=()=>no(r.error);
 r.onsuccess=()=>{const tx=r.result.transaction("f",mode),q=fn(tx.objectStore("f"));tx.oncomplete=()=>ok(q&&q.result);tx.onerror=tx.onabort=()=>no(tx.error)}});
async function salvar(){try{await idbRun("readwrite",st=>{[DATA,tPk.f,tCpf.f,tCrm.f,tData.f].forEach((f,i)=>st.put(f.dump(),NAMES[i]));st.put(VER,"v")});PERSIST=true}catch(e){PERSIST=false}}
async function boot(){let ok=false;
 try{if(await idbRun("readonly",st=>st.get("v"))===VER){const b=[];for(const n of NAMES)b.push(await idbRun("readonly",st=>st.get(n)));
  if(b.every(x=>x&&x.byteLength>0&&x.byteLength%PAGE===0)){DATA=new PagedFile("dados",b[0]);[tPk,tCpf,tCrm,tData]=b.slice(1).map((x,i)=>new BTree(new PagedFile(NAMES[i+1],x)));ok=tPk.n>0;PERSIST=ok}}}catch(e){}
 if(!ok){novaBase();gerar();await salvar()}
 [DATA,tPk.f,tCpf.f,tCrm.f,tData.f].forEach(f=>f.reads=f.writes=0)}
const ready=boot();
