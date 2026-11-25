/* Interface: busca, agendamento e relatório diário. */
// ---------- UI ----------
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function stats(){const c=[["Consultas",tPk.n],["Página de disco",PAGE+" B"],["Chaves por nó (máx.)",tPk.mk+" (t="+tPk.t+")"],["Altura · primário",tPk.h],["Altura · CPF",tCpf.h],["Altura · CRM",tCrm.h],["Altura · Data",tData.h],["Armazenamento",PERSIST?"arquivos no IndexedDB":"só memória"]];
 $("stats").innerHTML=c.map(([a,b])=>`<div class="chip">${a}: <b>${b}</b></div>`).join("")}
const MES=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
function table(rows){return`<div class="list">${rows.map(c=>{const p=c.data.split("-");return`<article class="dr"><div class="when"><b>${p[2]}</b><span>${MES[+p[1]-1]} ${p[0]}</span><em>${c.hora}</em></div><div class="who"><h3>${esc(c.nome)}</h3><p>CPF ${esc(c.cpf)}</p></div><div class="doc"><strong>${esc(c.med)}</strong><span class="tag">${esc(c.esp)}</span><small>${esc(c.crm)}</small></div><span class="ok">Agendada</span></article>`}).join("")}</div>`}
const NOMEIDX={id:"primário (código)",cpf:"secundário (CPF)",crm:"secundário (CRM)",data:"secundário (Data)"},PH={cpf:"ex.: 123.456.789-00",crm:"ex.: CRM-MA 10100",data:"",id:"ex.: 1"};
let AM={cpf:[],crm:[]};
function ex(){const by=$("by").value,q=$("q");q.type=by==="data"?"date":by==="id"?"number":"text";q.placeholder=PH[by];q.value="";
 const s=by==="cpf"?AM.cpf:by==="crm"?AM.crm:by==="id"?["1","2"]:["2026-10-15","2026-11-20"];
 $("ex").innerHTML="Exemplos: "+s.map(v=>`<a>${v}</a>`).join("");$("ex").querySelectorAll("a").forEach(a=>a.onclick=()=>{q.value=a.textContent;busca()})}
// Busca pelo índice escolhido e compara páginas de disco lidas: Árvore B x busca sequencial no arquivo de dados.
async function busca(){await ready;const by=$("by").value;let v=$("q").value.trim();if(!v)return;
 const t0=performance.now(),tr={id:tPk,cpf:tCpf,crm:tCrm,data:tData}[by];let r;
 if(by==="id"){const n=parseInt(v.replace(/\D/g,""),10),f=n>0&&n<=0xFFFFFFFF?tr.find(mkKey("",n)):{val:null,v:0};r={vals:f.val===null?[]:[f.val],v:f.v}}
 else{if(by==="cpf"){const d=v.replace(/\D/g,"");if(d.length===11)v=fmtCpf(d)}r=v.length<=16?faixa(tr,v):{vals:[],v:0}}
 const L=lerRecs(r.vals),seq=Math.ceil(tPk.n/RPP),ms=(performance.now()-t0).toFixed(2);
 $("bres").innerHTML=`<div class="m"><div><b>${r.v+L.pages}</b><span>páginas lidas com o índice (${r.v} no índice + ${L.pages} nos dados)</span></div><div class="s"><b>${seq}</b><span>páginas lidas numa busca sequencial</span></div></div>
 <div class="path">Índice ${NOMEIDX[by]} · altura ${tr.h} · até ${tr.mk+1} filhos por nó · ${ms} ms</div>
 ${L.rows.length?`<p><b>${L.rows.length}</b> consulta(s) encontrada(s)</p>`+table(L.rows):"<p>Nenhuma consulta encontrada para este valor.</p>"}`}
// Relatório: busca a data no índice, lê os registros e ordena por horário. Roda os 3 algoritmos e compara.
async function relatorio(){await ready;const d=$("rdata").value;if(!d)return;const sel=$("ralg").value,r=faixa(tData,d),L=lerRecs(r.vals);
 const ALG={merge:["Merge Sort",mergeSort],quick:["Quick Sort",quickSort],heap:["Heap Sort",heapSort]},cmps={};let rows=[];
 for(const k in ALG){let c=0;const o=ALG[k][1](L.rows,(a,b)=>(c++,porHora(a,b)));cmps[k]=c;if(k===sel)rows=o}
 $("rres").innerHTML=`<p class="note">${rows.length} atendimentos em ${d.split("-").reverse().join("/")} · localizados com ${r.v} nós do índice e ${L.pages} páginas de dados · ordenados por horário com <b>${ALG[sel][0]}</b>.</p>
 <p class="note">Comparações realizadas: ${Object.keys(ALG).map(k=>ALG[k][0]+" "+cmps[k]).join(" · ")}</p>`+(rows.length?table(rows):"")}
// Agendar = recusar conflito de horário, gravar no arquivo de dados e inserir nos 4 índices.
async function agendar(){await ready;const d=$("acpf").value.replace(/\D/g,""),nome=$("anome").value.trim(),data=$("adata").value,hora=$("ahora").value,msg=$("amsg");
 if(d.length!==11||!nome||!data||!hora){msg.style.color="var(--mut)";msg.textContent="Preencha CPF (11 dígitos), nome, data e hora.";return}
 const m=meds[$("acrm").selectedIndex],cpf=fmtCpf(d),err=conflito(cpf,m.crm,data,hora);
 if(err){msg.style.color="#b91c1c";msg.textContent=err;return}
 const id=addC(cpf,nome,m,data,hora);await salvar();stats();
 msg.style.color="var(--ok)";msg.textContent=`Consulta #${id} agendada, gravada nos arquivos e indexada. Busque pelo CPF ${cpf} para conferir.`}
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{document.querySelectorAll(".tabs button").forEach(x=>x.classList.toggle("on",x===b));
 ["b","a","r"].forEach(s=>$(s).classList.toggle("hide",s!==b.dataset.t))});
$("acrm").innerHTML=meds.map(m=>`<option>${esc(m.crm)} — ${esc(m.esp)}</option>`).join("");
$("by").onchange=ex;$("bgo").onclick=busca;$("q").onkeydown=e=>{if(e.key==="Enter")busca()};$("ago").onclick=agendar;$("rgo").onclick=relatorio;
$("reset").onclick=async()=>{try{await idbRun("readwrite",st=>st.clear())}catch(e){}location.reload()};
ready.then(()=>{const r=lerRecs([0,1]).rows;AM={cpf:[r[0].cpf,r[1].cpf],crm:[meds[0].crm,meds[5].crm]};stats();ex()});
