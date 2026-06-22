
import { useState, useEffect } from "react";

// ── palette ────────────────────────────────────────────────────────────────
const C = {
  navy:    "#0F1E36",
  navyMid: "#172947",
  navyLine:"rgba(255,255,255,0.09)",
  gold:    "#C9A84C",
  goldSoft:"rgba(201,168,76,0.15)",
  red:     "#C0392B",
  green:   "#1E8A5E",
  blue:    "#2563EB",
  fog:     "#F5F6F8",
  fogLine: "rgba(15,30,54,0.10)",
  ink:     "#0F1E36",
  muted:   "#6B7A92",
  white:   "#FFFFFF",
};

// ── storage helpers ────────────────────────────────────────────────────────
async function load(key) {
  try {
    const r = await window.storage.get(key, true);
    return r ? JSON.parse(r.value) : null;
  } catch { return null; }
}
async function save(key, val) {
  try { await window.storage.set(key, JSON.stringify(val), true); } catch {}
}
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }

// ── seed data ──────────────────────────────────────────────────────────────
const SEED_PROCESSOS = [
  { id:"p1", numero:"0001234-55.2024.8.26.0001", vara:"2ª Vara Cível de SP", exequente:"Banco Alfa S.A.", devedor:"João da Silva", cpf:"123.456.789-00", valor:85000, status:"ativo", advogado:"Dra. Maria Souza", criado:"2024-03-10" },
  { id:"p2", numero:"0002345-66.2024.8.26.0001", vara:"5ª Vara Cível de SP", exequente:"Financeira Beta", devedor:"Construtora XYZ Ltda", cpf:"12.345.678/0001-99", valor:320000, status:"ativo", advogado:"Dr. Carlos Lima", criado:"2024-05-20" },
];
const SEED_BENS = [
  { id:"b1", processoId:"p1", tipo:"imovel", descricao:"Apartamento – Rua das Flores 100, apto 52, SP", valor:420000, status:"localizado", data:"2024-06-01" },
  { id:"b2", processoId:"p1", tipo:"veiculo", descricao:"Honda Civic 2021 – ABC-1234", valor:95000, status:"bloqueado", data:"2024-06-15" },
  { id:"b3", processoId:"p2", tipo:"conta", descricao:"Conta corrente – Banco do Brasil ag. 1234-5", valor:18000, status:"bloqueado", data:"2024-07-02" },
];
const SEED_DILIG = [
  { id:"d1", processoId:"p1", tipo:"BACEN JUD", resultado:"2 contas localizadas, saldo R$ 3.200", responsavel:"Dra. Maria Souza", data:"2024-06-10", status:"concluida" },
  { id:"d2", processoId:"p1", tipo:"RENAJUD", resultado:"Veículo bloqueado – Honda Civic ABC-1234", responsavel:"Dra. Maria Souza", data:"2024-06-15", status:"concluida" },
  { id:"d3", processoId:"p2", tipo:"INFOJUD", resultado:"Aguardando retorno da Receita Federal", responsavel:"Dr. Carlos Lima", data:"2024-07-10", status:"pendente" },
];

// ── formatters ─────────────────────────────────────────────────────────────
const fmt = (n) => n?.toLocaleString("pt-BR", { style:"currency", currency:"BRL" }) ?? "–";
const fmtDate = (s) => s ? new Date(s+"T12:00").toLocaleDateString("pt-BR") : "–";
const STATUS_BEM = { localizado:"Localizado", bloqueado:"Bloqueado", penhorado:"Penhorado", alienado:"Alienado" };
const STATUS_DILIG = { pendente:"Pendente", concluida:"Concluída", sem_retorno:"Sem retorno" };
const TIPO_BEM = { imovel:"Imóvel", veiculo:"Veículo", conta:"Conta bancária", outro:"Outro" };
const TIPO_DILIG = ["BACEN JUD","RENAJUD","INFOJUD","CCS","Oficial de Justiça","Redes Sociais","Cartório","Outro"];

// ── color chips ────────────────────────────────────────────────────────────
function Chip({ label, color }) {
  const map = {
    ativo:{ bg:"#E8F5F0", tx:"#1E8A5E" }, encerrado:{ bg:"#FEE2E2", tx:"#B91C1C" },
    localizado:{ bg:"#EFF6FF", tx:"#1D4ED8" }, bloqueado:{ bg:"#FEF9EC", tx:"#B45309" },
    penhorado:{ bg:"#F3E8FF", tx:"#7C3AED" }, alienado:{ bg:"#E8F5F0", tx:"#1E8A5E" },
    pendente:{ bg:"#FEF9EC", tx:"#B45309" }, concluida:{ bg:"#E8F5F0", tx:"#1E8A5E" },
    sem_retorno:{ bg:"#FEE2E2", tx:"#B91C1C" },
  };
  const s = map[color || label] || { bg:"#F3F4F6", tx:"#374151" };
  return <span style={{ background:s.bg, color:s.tx, borderRadius:4, fontSize:11, fontWeight:700, padding:"2px 9px", whiteSpace:"nowrap", textTransform:"uppercase", letterSpacing:"0.04em" }}>{label}</span>;
}

// ── modal ──────────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(15,30,54,0.55)", zIndex:100, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
      <div style={{ background:C.white, borderRadius:8, width:"100%", maxWidth:540, maxHeight:"88vh", overflow:"auto", boxShadow:"0 20px 60px rgba(0,0,0,0.25)" }}>
        <div style={{ padding:"20px 24px 16px", borderBottom:`1px solid ${C.fogLine}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <span style={{ fontWeight:700, fontSize:16, color:C.navy }}>{title}</span>
          <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", fontSize:22, color:C.muted, lineHeight:1 }}>×</button>
        </div>
        <div style={{ padding:"20px 24px 24px" }}>{children}</div>
      </div>
    </div>
  );
}

// ── field ──────────────────────────────────────────────────────────────────
function Field({ label, children }) {
  return <div style={{ marginBottom:14 }}>
    <label style={{ display:"block", fontSize:12, fontWeight:600, color:C.muted, marginBottom:5, textTransform:"uppercase", letterSpacing:"0.05em" }}>{label}</label>
    {children}
  </div>;
}
const inp = { width:"100%", padding:"9px 12px", border:`1px solid ${C.fogLine}`, borderRadius:4, fontSize:14, color:C.ink, outline:"none", background:C.fog, boxSizing:"border-box" };
const sel = { ...inp, cursor:"pointer" };

// ── button ─────────────────────────────────────────────────────────────────
function Btn({ onClick, children, variant="primary", small }) {
  const base = { border:"none", borderRadius:4, cursor:"pointer", fontWeight:600, display:"inline-flex", alignItems:"center", gap:6, fontSize:small?12:13, padding:small?"6px 12px":"9px 18px" };
  const v = {
    primary:{ background:C.gold, color:C.navy },
    ghost:{ background:"transparent", color:C.navy, border:`1px solid ${C.fogLine}` },
    danger:{ background:"#FEE2E2", color:C.red },
  };
  return <button onClick={onClick} style={{ ...base, ...v[variant] }}>{children}</button>;
}

// ══════════════════════════════════════════════════════════════════════════
export default function App() {
  const [view, setView] = useState("dashboard");
  const [processos, setProcessos] = useState([]);
  const [bens, setBens] = useState([]);
  const [dilig, setDilig] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sel_proc, setSelProc] = useState(null); // processo selecionado p/ detalhe
  const [modal, setModal] = useState(null);      // "add_proc" | "add_bem" | "add_dilig" | "rel"

  // ── load ──
  useEffect(() => {
    (async () => {
      const [p, b, d] = await Promise.all([load("exec_processos"), load("exec_bens"), load("exec_dilig")]);
      setProcessos(p ?? SEED_PROCESSOS);
      setBens(b ?? SEED_BENS);
      setDilig(d ?? SEED_DILIG);
      setLoading(false);
    })();
  }, []);

  const saveAll = async (p, b, d) => {
    await Promise.all([save("exec_processos", p), save("exec_bens", b), save("exec_dilig", d)]);
  };

  // ── actions ──
  const addProcesso = (data) => {
    const np = [...processos, { ...data, id:uid(), criado:new Date().toISOString().slice(0,10) }];
    setProcessos(np); saveAll(np, bens, dilig);
  };
  const addBem = (data) => {
    const nb = [...bens, { ...data, id:uid(), data:new Date().toISOString().slice(0,10) }];
    setBens(nb); saveAll(processos, nb, dilig);
  };
  const addDilig = (data) => {
    const nd = [...dilig, { ...data, id:uid(), data:new Date().toISOString().slice(0,10) }];
    setDilig(nd); saveAll(processos, bens, nd);
  };
  const updateBemStatus = (id, status) => {
    const nb = bens.map(b => b.id===id ? {...b, status} : b);
    setBens(nb); saveAll(processos, nb, dilig);
  };
  const updateDiligStatus = (id, status) => {
    const nd = dilig.map(d => d.id===id ? {...d, status} : d);
    setDilig(nd); saveAll(processos, bens, nd);
  };

  if (loading) return <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", background:C.fog, color:C.muted, fontFamily:"sans-serif" }}>Carregando…</div>;

  const procBens = sel_proc ? bens.filter(b => b.processoId === sel_proc.id) : [];
  const procDilig = sel_proc ? dilig.filter(d => d.processoId === sel_proc.id) : [];
  const totalBloq = bens.filter(b => b.status==="bloqueado"||b.status==="penhorado").reduce((a,b)=>a+b.valor,0);

  return (
    <div style={{ fontFamily:"'Inter', system-ui, sans-serif", minHeight:"100vh", display:"flex", background:C.fog }}>

      {/* ── sidebar ── */}
      <div style={{ width:220, background:C.navy, display:"flex", flexDirection:"column", flexShrink:0, minHeight:"100vh" }}>
        <div style={{ padding:"22px 20px 16px", borderBottom:`1px solid ${C.navyLine}` }}>
          <div style={{ fontSize:11, fontWeight:700, color:C.gold, letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:4 }}>ExecTracker</div>
          <div style={{ fontSize:10, color:"rgba(255,255,255,0.4)", letterSpacing:"0.05em" }}>Controle de Execuções</div>
        </div>
        <nav style={{ padding:"12px 0", flex:1 }}>
          {[["dashboard","◈  Dashboard"],["processos","⊞  Processos"],["bens","◉  Bens"],["diligencias","◎  Diligências"]].map(([k,l]) => (
            <button key={k} onClick={()=>{setView(k); setSelProc(null);}} style={{ display:"block", width:"100%", textAlign:"left", padding:"10px 20px", background: view===k ? C.goldSoft : "none", color: view===k ? C.gold : "rgba(255,255,255,0.6)", border:"none", cursor:"pointer", fontSize:13, fontWeight: view===k?600:400, borderLeft: view===k ? `2px solid ${C.gold}` : "2px solid transparent", letterSpacing:"0.01em" }}>{l}</button>
          ))}
        </nav>
        <div style={{ padding:"16px 20px", borderTop:`1px solid ${C.navyLine}` }}>
          <div style={{ fontSize:10, color:"rgba(255,255,255,0.3)" }}>{processos.length} processo{processos.length!==1?"s":""} ativos</div>
        </div>
      </div>

      {/* ── main ── */}
      <div style={{ flex:1, overflow:"auto" }}>

        {/* ── DASHBOARD ── */}
        {view==="dashboard" && (
          <div style={{ padding:28 }}>
            <h1 style={{ margin:"0 0 6px", fontSize:22, fontWeight:700, color:C.navy }}>Dashboard</h1>
            <p style={{ margin:"0 0 24px", color:C.muted, fontSize:14 }}>Visão geral dos processos e bens</p>

            {/* cards */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(180px,1fr))", gap:14, marginBottom:28 }}>
              {[
                { label:"Processos ativos", val:processos.filter(p=>p.status==="ativo").length, color:C.blue },
                { label:"Bens localizados", val:bens.length, color:C.green },
                { label:"Bloqueios / penhoras", val:bens.filter(b=>b.status==="bloqueado"||b.status==="penhorado").length, color:C.gold },
                { label:"Total bloqueado", val:fmt(totalBloq), color:C.red },
              ].map((c,i) => (
                <div key={i} style={{ background:C.white, borderRadius:6, padding:"18px 20px", border:`1px solid ${C.fogLine}`, borderTop:`3px solid ${c.color}` }}>
                  <div style={{ fontSize:11, color:C.muted, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8 }}>{c.label}</div>
                  <div style={{ fontSize:24, fontWeight:700, color:C.navy }}>{c.val}</div>
                </div>
              ))}
            </div>

            {/* recent */}
            <div style={{ background:C.white, borderRadius:6, border:`1px solid ${C.fogLine}` }}>
              <div style={{ padding:"14px 20px", borderBottom:`1px solid ${C.fogLine}`, fontWeight:600, fontSize:14, color:C.navy }}>Últimas diligências</div>
              {dilig.slice(-5).reverse().map(d => {
                const proc = processos.find(p=>p.id===d.processoId);
                return (
                  <div key={d.id} style={{ padding:"12px 20px", borderBottom:`1px solid ${C.fogLine}`, display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12 }}>
                    <div>
                      <div style={{ fontSize:13, fontWeight:600, color:C.navy, marginBottom:2 }}>{d.tipo}</div>
                      <div style={{ fontSize:12, color:C.muted }}>{proc?.devedor} · {fmtDate(d.data)}</div>
                      <div style={{ fontSize:12, color:C.ink, marginTop:4 }}>{d.resultado}</div>
                    </div>
                    <Chip label={STATUS_DILIG[d.status]} color={d.status} />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── PROCESSOS ── */}
        {view==="processos" && !sel_proc && (
          <div style={{ padding:28 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
              <div>
                <h1 style={{ margin:"0 0 4px", fontSize:22, fontWeight:700, color:C.navy }}>Processos</h1>
                <p style={{ margin:0, color:C.muted, fontSize:14 }}>{processos.length} processo{processos.length!==1?"s":""}</p>
              </div>
              <Btn onClick={()=>setModal("add_proc")}>+ Novo processo</Btn>
            </div>
            <div style={{ background:C.white, borderRadius:6, border:`1px solid ${C.fogLine}` }}>
              <div style={{ display:"grid", gridTemplateColumns:"2fr 1.5fr 1fr 1fr 80px", padding:"10px 20px", borderBottom:`1px solid ${C.fogLine}`, fontSize:11, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:"0.06em", gap:12 }}>
                <span>Processo / Devedor</span><span>Exequente</span><span>Valor</span><span>Status</span><span></span>
              </div>
              {processos.map(p => (
                <div key={p.id} style={{ display:"grid", gridTemplateColumns:"2fr 1.5fr 1fr 1fr 80px", padding:"13px 20px", borderBottom:`1px solid ${C.fogLine}`, alignItems:"center", gap:12, cursor:"pointer" }} onClick={()=>{ setSelProc(p); setView("processos"); }}>
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, color:C.navy }}>{p.devedor}</div>
                    <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{p.numero}</div>
                  </div>
                  <div style={{ fontSize:13, color:C.ink }}>{p.exequente}</div>
                  <div style={{ fontSize:13, fontWeight:600, color:C.navy }}>{fmt(p.valor)}</div>
                  <Chip label={p.status==="ativo"?"Ativo":"Encerrado"} color={p.status} />
                  <Btn small variant="ghost" onClick={e=>{e.stopPropagation(); setSelProc(p); setView("processos");}}>Ver</Btn>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── DETALHE PROCESSO ── */}
        {view==="processos" && sel_proc && (
          <div style={{ padding:28 }}>
            <button onClick={()=>setSelProc(null)} style={{ background:"none", border:"none", color:C.muted, cursor:"pointer", fontSize:13, marginBottom:16, display:"flex", alignItems:"center", gap:6 }}>← Voltar aos processos</button>
            <div style={{ background:C.white, borderRadius:6, border:`1px solid ${C.fogLine}`, marginBottom:20 }}>
              <div style={{ padding:"16px 24px", borderBottom:`1px solid ${C.fogLine}`, display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                <div>
                  <div style={{ fontSize:18, fontWeight:700, color:C.navy, marginBottom:4 }}>{sel_proc.devedor}</div>
                  <div style={{ fontSize:12, color:C.muted }}>{sel_proc.numero} · {sel_proc.vara}</div>
                </div>
                <Chip label={sel_proc.status==="ativo"?"Ativo":"Encerrado"} color={sel_proc.status} />
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", padding:"16px 24px", gap:16 }}>
                {[["Exequente",sel_proc.exequente],["CPF/CNPJ",sel_proc.cpf],["Valor executado",fmt(sel_proc.valor)],["Advogado",sel_proc.advogado],["Distribuído",fmtDate(sel_proc.criado)]].map(([k,v])=>(
                  <div key={k}><div style={{ fontSize:11, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>{k}</div><div style={{ fontSize:14, fontWeight:600, color:C.navy }}>{v}</div></div>
                ))}
              </div>
            </div>

            {/* bens do processo */}
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
              <h2 style={{ margin:0, fontSize:16, fontWeight:700, color:C.navy }}>Bens localizados</h2>
              <Btn small onClick={()=>setModal("add_bem")}>+ Adicionar bem</Btn>
            </div>
            <div style={{ background:C.white, borderRadius:6, border:`1px solid ${C.fogLine}`, marginBottom:20 }}>
              {procBens.length===0 && <div style={{ padding:"20px 24px", color:C.muted, fontSize:14 }}>Nenhum bem localizado ainda.</div>}
              {procBens.map(b => (
                <div key={b.id} style={{ padding:"12px 20px", borderBottom:`1px solid ${C.fogLine}`, display:"flex", justifyContent:"space-between", alignItems:"center", gap:12 }}>
                  <div>
                    <div style={{ fontSize:12, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:2 }}>{TIPO_BEM[b.tipo]}</div>
                    <div style={{ fontSize:13, color:C.navy, fontWeight:500 }}>{b.descricao}</div>
                    <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>{fmtDate(b.data)} · {fmt(b.valor)}</div>
                  </div>
                  <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                    <Chip label={STATUS_BEM[b.status]} color={b.status} />
                    <select value={b.status} onChange={e=>updateBemStatus(b.id, e.target.value)} style={{ ...sel, width:"auto", fontSize:11, padding:"4px 8px" }}>
                      {Object.entries(STATUS_BEM).map(([k,v])=><option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>

            {/* diligências do processo */}
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
              <h2 style={{ margin:0, fontSize:16, fontWeight:700, color:C.navy }}>Diligências</h2>
              <Btn small onClick={()=>setModal("add_dilig")}>+ Registrar diligência</Btn>
            </div>
            <div style={{ background:C.white, borderRadius:6, border:`1px solid ${C.fogLine}` }}>
              {procDilig.length===0 && <div style={{ padding:"20px 24px", color:C.muted, fontSize:14 }}>Nenhuma diligência registrada.</div>}
              {procDilig.map(d => (
                <div key={d.id} style={{ padding:"12px 20px", borderBottom:`1px solid ${C.fogLine}`, display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12 }}>
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, color:C.navy, marginBottom:2 }}>{d.tipo}</div>
                    <div style={{ fontSize:12, color:C.muted }}>{fmtDate(d.data)} · {d.responsavel}</div>
                    <div style={{ fontSize:13, color:C.ink, marginTop:4 }}>{d.resultado}</div>
                  </div>
                  <div style={{ display:"flex", gap:8, alignItems:"center", flexShrink:0 }}>
                    <Chip label={STATUS_DILIG[d.status]} color={d.status} />
                    <select value={d.status} onChange={e=>updateDiligStatus(d.id, e.target.value)} style={{ ...sel, width:"auto", fontSize:11, padding:"4px 8px" }}>
                      {Object.entries(STATUS_DILIG).map(([k,v])=><option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── BENS GLOBAL ── */}
        {view==="bens" && (
          <div style={{ padding:28 }}>
            <h1 style={{ margin:"0 0 6px", fontSize:22, fontWeight:700, color:C.navy }}>Bens</h1>
            <p style={{ margin:"0 0 20px", color:C.muted, fontSize:14 }}>Todos os bens localizados</p>
            <div style={{ background:C.white, borderRadius:6, border:`1px solid ${C.fogLine}` }}>
              <div style={{ display:"grid", gridTemplateColumns:"1.5fr 2fr 1fr 1fr 1fr", padding:"10px 20px", borderBottom:`1px solid ${C.fogLine}`, fontSize:11, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:"0.06em", gap:12 }}>
                <span>Tipo</span><span>Descrição</span><span>Devedor</span><span>Valor</span><span>Status</span>
              </div>
              {bens.map(b => {
                const proc = processos.find(p=>p.id===b.processoId);
                return (
                  <div key={b.id} style={{ display:"grid", gridTemplateColumns:"1.5fr 2fr 1fr 1fr 1fr", padding:"12px 20px", borderBottom:`1px solid ${C.fogLine}`, alignItems:"center", gap:12 }}>
                    <span style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase" }}>{TIPO_BEM[b.tipo]}</span>
                    <span style={{ fontSize:13, color:C.navy }}>{b.descricao}</span>
                    <span style={{ fontSize:13, color:C.ink }}>{proc?.devedor ?? "–"}</span>
                    <span style={{ fontSize:13, fontWeight:600, color:C.navy }}>{fmt(b.valor)}</span>
                    <Chip label={STATUS_BEM[b.status]} color={b.status} />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── DILIGÊNCIAS GLOBAL ── */}
        {view==="diligencias" && (
          <div style={{ padding:28 }}>
            <h1 style={{ margin:"0 0 6px", fontSize:22, fontWeight:700, color:C.navy }}>Diligências</h1>
            <p style={{ margin:"0 0 20px", color:C.muted, fontSize:14 }}>Histórico de todas as diligências</p>
            <div style={{ background:C.white, borderRadius:6, border:`1px solid ${C.fogLine}` }}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1.5fr 1.5fr 1fr 1fr", padding:"10px 20px", borderBottom:`1px solid ${C.fogLine}`, fontSize:11, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:"0.06em", gap:12 }}>
                <span>Data</span><span>Tipo</span><span>Resultado</span><span>Responsável</span><span>Status</span>
              </div>
              {dilig.slice().reverse().map(d => {
                const proc = processos.find(p=>p.id===d.processoId);
                return (
                  <div key={d.id} style={{ display:"grid", gridTemplateColumns:"1fr 1.5fr 1.5fr 1fr 1fr", padding:"12px 20px", borderBottom:`1px solid ${C.fogLine}`, alignItems:"flex-start", gap:12 }}>
                    <div>
                      <div style={{ fontSize:13, color:C.navy }}>{fmtDate(d.data)}</div>
                      <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{proc?.devedor}</div>
                    </div>
                    <span style={{ fontSize:13, fontWeight:600, color:C.navy }}>{d.tipo}</span>
                    <span style={{ fontSize:13, color:C.ink }}>{d.resultado}</span>
                    <span style={{ fontSize:13, color:C.muted }}>{d.responsavel}</span>
                    <Chip label={STATUS_DILIG[d.status]} color={d.status} />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ══ MODAIS ══ */}

      {modal==="add_proc" && <AddProcessoModal onClose={()=>setModal(null)} onSave={d=>{addProcesso(d); setModal(null);}} />}
      {modal==="add_bem" && sel_proc && <AddBemModal processoId={sel_proc.id} onClose={()=>setModal(null)} onSave={d=>{addBem(d); setModal(null);}} />}
      {modal==="add_dilig" && sel_proc && <AddDiligModal processoId={sel_proc.id} onClose={()=>setModal(null)} onSave={d=>{addDilig(d); setModal(null);}} />}
    </div>
  );
}

// ── modal forms ────────────────────────────────────────────────────────────
function AddProcessoModal({ onClose, onSave }) {
  const [f, setF] = useState({ numero:"", vara:"", exequente:"", devedor:"", cpf:"", valor:"", advogado:"", status:"ativo" });
  const set = (k,v) => setF(p=>({...p,[k]:v}));
  return (
    <Modal title="Novo processo" onClose={onClose}>
      <Field label="Número do processo"><input style={inp} value={f.numero} onChange={e=>set("numero",e.target.value)} placeholder="0000000-00.0000.0.00.0000" /></Field>
      <Field label="Vara / juízo"><input style={inp} value={f.vara} onChange={e=>set("vara",e.target.value)} /></Field>
      <Field label="Exequente"><input style={inp} value={f.exequente} onChange={e=>set("exequente",e.target.value)} /></Field>
      <Field label="Devedor"><input style={inp} value={f.devedor} onChange={e=>set("devedor",e.target.value)} /></Field>
      <Field label="CPF / CNPJ"><input style={inp} value={f.cpf} onChange={e=>set("cpf",e.target.value)} /></Field>
      <Field label="Valor executado (R$)"><input style={inp} type="number" value={f.valor} onChange={e=>set("valor",Number(e.target.value))} /></Field>
      <Field label="Advogado responsável"><input style={inp} value={f.advogado} onChange={e=>set("advogado",e.target.value)} /></Field>
      <div style={{ display:"flex", justifyContent:"flex-end", gap:10, marginTop:20 }}>
        <Btn variant="ghost" onClick={onClose}>Cancelar</Btn>
        <Btn onClick={()=>onSave(f)}>Salvar processo</Btn>
      </div>
    </Modal>
  );
}

function AddBemModal({ processoId, onClose, onSave }) {
  const [f, setF] = useState({ processoId, tipo:"imovel", descricao:"", valor:"", status:"localizado" });
  const set = (k,v) => setF(p=>({...p,[k]:v}));
  return (
    <Modal title="Registrar bem" onClose={onClose}>
      <Field label="Tipo de bem"><select style={sel} value={f.tipo} onChange={e=>set("tipo",e.target.value)}>{Object.entries(TIPO_BEM).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Field>
      <Field label="Descrição"><textarea style={{...inp, minHeight:64, resize:"vertical"}} value={f.descricao} onChange={e=>set("descricao",e.target.value)} placeholder="Endereço, placa, banco/agência…" /></Field>
      <Field label="Valor estimado (R$)"><input style={inp} type="number" value={f.valor} onChange={e=>set("valor",Number(e.target.value))} /></Field>
      <Field label="Status"><select style={sel} value={f.status} onChange={e=>set("status",e.target.value)}>{Object.entries(STATUS_BEM).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Field>
      <div style={{ display:"flex", justifyContent:"flex-end", gap:10, marginTop:20 }}>
        <Btn variant="ghost" onClick={onClose}>Cancelar</Btn>
        <Btn onClick={()=>onSave(f)}>Salvar bem</Btn>
      </div>
    </Modal>
  );
}

function AddDiligModal({ processoId, onClose, onSave }) {
  const [f, setF] = useState({ processoId, tipo:"BACEN JUD", resultado:"", responsavel:"", status:"pendente" });
  const set = (k,v) => setF(p=>({...p,[k]:v}));
  return (
    <Modal title="Registrar diligência" onClose={onClose}>
      <Field label="Tipo de diligência"><select style={sel} value={f.tipo} onChange={e=>set("tipo",e.target.value)}>{TIPO_DILIG.map(t=><option key={t} value={t}>{t}</option>)}</select></Field>
      <Field label="Resultado / observação"><textarea style={{...inp, minHeight:80, resize:"vertical"}} value={f.resultado} onChange={e=>set("resultado",e.target.value)} placeholder="Descreva o resultado ou pendência…" /></Field>
      <Field label="Responsável"><input style={inp} value={f.responsavel} onChange={e=>set("responsavel",e.target.value)} placeholder="Nome do advogado" /></Field>
      <Field label="Status"><select style={sel} value={f.status} onChange={e=>set("status",e.target.value)}>{Object.entries(STATUS_DILIG).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Field>
      <div style={{ display:"flex", justifyContent:"flex-end", gap:10, marginTop:20 }}>
        <Btn variant="ghost" onClick={onClose}>Cancelar</Btn>
        <Btn onClick={()=>onSave(f)}>Salvar diligência</Btn>
      </div>
    </Modal>
  );
}
