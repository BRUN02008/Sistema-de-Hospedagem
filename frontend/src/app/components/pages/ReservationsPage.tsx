import { useState } from "react";
import { Plus, Edit2, Trash2, X, ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { Store, Reservation, ReservationStatus } from "../../store/useStore";
import { isAccommodationAvailable } from "../../store/useStore";
import { getAccommodationGallery } from "../../utils/accommodationImages";
import { getSuiteImage } from "../../utils/suiteImages";

const STATUS_CFG: Record<ReservationStatus, { label: string; bg: string; text: string }> = {
  confirmado: { label: "Confirmado", bg: "#2d501615", text: "#2d5016" },
  pendente: { label: "Pendente", bg: "#c4882a15", text: "#c4882a" },
  cancelado: { label: "Cancelado", bg: "#b9323215", text: "#b93232" },
  hospedado: { label: "Hospedado", bg: "#1e5f7415", text: "#1e5f74" },
  concluído: { label: "Concluído", bg: "#1a2e1420", text: "#1a2e14" },
};

const PAYMENT_METHODS = ["Pix", "Dinheiro", "Cartão de Crédito", "Cartão de Débito", "Transferência Bancária"] as const;

function fmt(d: string) { return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : "—"; }
function fmtShort(d: string) { return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : "—"; }

const ACCOMMODATION_COLORS: Record<string, string> = { CAI01: "#2d6a4f", KAM01: "#355070", GUA01: "#9c6644", TIC01: "#6d597a", KAN01: "#bc6c25", FLU01: "#0077b6" };
function accommodationColor(id: string) { return ACCOMMODATION_COLORS[id] || "#1e5f74"; }
const MONTHS = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];

// ─── Reservation Modal ────────────────────────────────────────────────────────

function addDays(date: string, days: number) {
  const [year, month, day] = date.split('-').map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + days));
  return `${result.getUTCFullYear()}-${String(result.getUTCMonth()+1).padStart(2,'0')}-${String(result.getUTCDate()).padStart(2,'0')}`;
}
function ReservationModal({ store, reservation, onClose }: { store: Store; reservation?: Reservation; onClose: () => void }) {
  const { accommodations, reservations, services, addReservation, updateReservation } = store;
  const availableServices = services.filter(item=>item.available);
  const [form,setForm]=useState({guest:reservation?.guest||'',phone:reservation?.phone||'',email:reservation?.email||'',accommodationId:reservation?.accommodationId||accommodations[0]?.id||'',checkin:reservation?.checkin||'',checkinTime:reservation?.checkinTime||'12:00',nights:reservation?Math.max(1,Math.round((new Date(`${reservation.checkout}T${reservation.checkoutTime||'12:00'}`).getTime()-new Date(`${reservation.checkin}T${reservation.checkinTime||'12:00'}`).getTime())/86400000)):1,guests:reservation?.guests||2,paymentMethod:(reservation?.paymentMethod||'Pix') as Reservation['paymentMethod'],paymentMethod2:reservation?.paymentMethod2||'',notes:reservation?.notes||'',optionals:reservation?.optionals?.map(o=>({id:o.id,qty:o.quantity,notes:o.notes}))||[] as {id:string;qty:number;notes:string}[]});
  const [error,setError]=useState('');
  const accommodation=accommodations.find(item=>item.id===form.accommodationId);
  const checkout=form.checkin?addDays(form.checkin,Math.max(1,form.nights)):'';
  const nights=Math.max(1,form.nights||1), lodging=(accommodation?.price||0)*nights;
  const optionsTotal=form.optionals.reduce((sum,o)=>sum+(availableServices.find(s=>s.id===o.id)?.value||0)*o.qty,0), total=lodging+optionsTotal;
  function toggle(id:string){setForm(f=>({...f,optionals:f.optionals.some(o=>o.id===id)?f.optionals.filter(o=>o.id!==id):[...f.optionals,{id,qty:1,notes:''}]}));}
  function saveReservation(){
    if(!form.guest.trim()||!form.checkin||!accommodation){setError('Preencha o hospede, a acomodacao e o check-in.');return;}
    if(accommodation.price<=0){setError('Configure a diaria desta acomodacao antes de criar a reserva.');return;}
    if(form.guests>accommodation.capacity){setError(`A acomodacao comporta ate ${accommodation.capacity} hospede(s).`);return;}
    if(!isAccommodationAvailable(form.accommodationId,`${form.checkin}T${form.checkinTime}`,`${checkout}T${form.checkinTime}`,reservations,reservation?.id)){setError('Acomodacao indisponivel no periodo selecionado.');return;}
    const optionals=form.optionals.map(o=>{const svc=availableServices.find(s=>s.id===o.id)!;return{id:svc.id,name:svc.name,unitValue:svc.value,quantity:o.qty,total:svc.value*o.qty,notes:o.notes};});
    const data={guest:form.guest.trim(),phone:form.phone.trim(),email:form.email.trim(),accommodationId:form.accommodationId,accommodationName:accommodation.name,checkin:form.checkin,checkout,checkinTime:form.checkinTime,checkoutTime:'12:00',value:total,originalValue:total,packageId:'',packageName:'',packageValue:0,optionals,discountPercent:0,discountAmount:0,guests:form.guests,paymentMethod:form.paymentMethod as Reservation['paymentMethod'],paymentMethod2:form.paymentMethod2||undefined,paidPercent:reservation?.paidPercent||0,paymentPlan:reservation?.paymentPlan||'50_50',notes:form.notes.trim()};
    if(reservation)updateReservation(reservation.id,data);else addReservation(data);onClose();
  }
  const field={background:'#f0ead8',border:'1px solid rgba(44,35,18,0.12)',fontSize:'0.9rem'};
  return <div className="reservation-fullscreen">
    <header className="flex items-center justify-between px-4 md:px-8 py-4 border-b" style={{background:'#fdfaf5',borderColor:'rgba(44,35,18,0.1)'}}><div className="flex items-center gap-3"><button onClick={onClose} className="w-10 h-10 rounded-xl flex items-center justify-center" style={{background:'#ede8df'}} aria-label="Voltar"><ChevronLeft/></button><div><div style={{fontSize:'.7rem',color:'#7a7060',textTransform:'uppercase'}}>Hospedagem | {reservation?'Edicao':'Nova operacao'}</div><h1 style={{fontFamily:"'Playfair Display',serif",fontSize:'1.35rem',color:'#1a2e14',fontWeight:600}}>{reservation?'Editar reserva':'Nova reserva'}</h1></div></div><button onClick={onClose} aria-label="Fechar" className="w-10 h-10 rounded-xl flex items-center justify-center" style={{background:'#ede8df'}}><X/></button></header>
    <div className="reservation-fullscreen-content"><div className="reservation-form-grid">
      <section className="reservation-section"><h2>Dados do hospede</h2><label>Nome completo *<input value={form.guest} onChange={e=>setForm({...form,guest:e.target.value})} className="w-full p-3 rounded-xl" style={field}/></label><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label>Telefone<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} className="w-full p-3 rounded-xl" style={field}/></label><label>E-mail<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="w-full p-3 rounded-xl" style={field}/></label></div><label>Observacoes<textarea value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} className="w-full p-3 rounded-xl" style={field}/></label></section>
      <section className="reservation-section"><h2>Periodo e acomodacao</h2><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{accommodations.filter(a=>a.status!=="manuten\u00e7\u00e3o").map(a=>{const image=getAccommodationGallery(a.id)[0]||getSuiteImage(a.id,a.image);return <button type="button" key={a.id} onClick={()=>setForm({...form,accommodationId:a.id})} className="overflow-hidden rounded-xl text-left" style={{background:'#f0ead8',border:form.accommodationId===a.id?'2px solid #2d5016':'2px solid transparent'}}>{image&&<img src={image} alt={a.name} className="w-full h-28 object-cover"/>}<span className="block p-3"><strong>{a.name}</strong><small className="block">R$ {a.price.toLocaleString('pt-BR')} / diária</small></span></button>})}</div><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label>Check-in<input type="date" value={form.checkin} onChange={e=>setForm({...form,checkin:e.target.value})} className="w-full p-3 rounded-xl" style={field}/></label><label>Horário de check-in<input type="time" value={form.checkinTime} onChange={e=>setForm({...form,checkinTime:e.target.value})} className="w-full p-3 rounded-xl" style={field}/></label></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label>Quantidade de diárias<input type="number" min="1" value={form.nights} onChange={e=>setForm({...form,nights:Math.max(1,Number(e.target.value))})} className="w-full p-3 rounded-xl" style={field}/></label><label>Hóspedes<input type="number" min="1" max={accommodation?.capacity} value={form.guests} onChange={e=>setForm({...form,guests:Math.max(1,Number(e.target.value))})} className="w-full p-3 rounded-xl" style={field}/></label></div><div className="rounded-xl p-4" style={{background:'#f0ead8'}}><strong>Check-out calculado</strong><div>{checkout?`${fmt(checkout)} às 12:00`:'Informe o check-in'} · {nights} diária(s)</div><small>O dia do check-out fica reservado para limpeza. A acomodação volta a ficar disponível no dia seguinte.</small></div></section>
      <section className="reservation-section"><h2>Servicos Adicionais</h2><div className="flex flex-col gap-2">{availableServices.map(s=>{const selected=form.optionals.find(o=>o.id===s.id);return <div key={s.id} className="flex items-center gap-3 rounded-xl p-3" style={{background:'#f0ead8'}}><input type="checkbox" checked={!!selected} onChange={()=>toggle(s.id)}/><span className="flex-1">{s.name}<small className="block">R$ {s.value.toLocaleString('pt-BR')} / {s.quantityLabel||'unidade'}</small></span>{selected&&<input aria-label={`Quantidade ${s.name}`} type="number" min="1" value={selected.qty} onChange={e=>setForm({...form,optionals:form.optionals.map(o=>o.id===s.id?{...o,qty:Math.max(1,Number(e.target.value))}:o)})} className="w-20 p-2 rounded-lg" style={field}/>}</div>})}</div></section>
      <section className="reservation-section"><h2>Pagamento e resumo</h2><label>Forma de pagamento<select value={form.paymentMethod} onChange={e=>setForm({...form,paymentMethod:e.target.value as Reservation['paymentMethod']})} className="w-full p-3 rounded-xl" style={field}>{PAYMENT_METHODS.map(m=><option key={m}>{m}</option>)}</select></label><label>Segundo método (opcional)<select value={form.paymentMethod2} onChange={e=>setForm({...form,paymentMethod2:e.target.value})} className="w-full p-3 rounded-xl" style={field}><option value="">Não se aplica</option>{PAYMENT_METHODS.map(m=><option key={m}>{m}</option>)}</select></label><div className="rounded-2xl p-4" style={{background:'#1a2e14',color:'#f7f4ef'}}><div className="flex justify-between"><span>Diarias ({nights} x R$ {(accommodation?.price||0).toLocaleString('pt-BR')})</span><span>R$ {lodging.toLocaleString('pt-BR')}</span></div><div className="flex justify-between mt-2"><span>Servicos adicionais</span><span>R$ {optionsTotal.toLocaleString('pt-BR')}</span></div><div className="flex justify-between mt-3 pt-3 border-t" style={{borderColor:'#ffffff30',fontWeight:700,fontSize:'1.1rem'}}><span>Total</span><span>R$ {total.toLocaleString('pt-BR')}</span></div><div className="mt-2 text-sm" style={{color:'#d4a84b'}}>Entrada (50%): R$ {Math.round(total/2).toLocaleString('pt-BR')} | saldo no check-in: R$ {Math.ceil(total/2).toLocaleString('pt-BR')}</div></div></section>
    </div>{error&&<div className="max-w-5xl mx-auto mt-4 p-3 rounded-xl" style={{background:'#b9323212',color:'#b93232'}}>{error}</div>}</div>
    <footer className="flex justify-end gap-3 px-4 md:px-8 py-4 border-t" style={{background:'#fdfaf5',borderColor:'rgba(44,35,18,0.1)'}}><button onClick={onClose} className="px-5 py-3 rounded-xl" style={{background:'#ede8df'}}>Cancelar</button><button onClick={saveReservation} className="px-5 py-3 rounded-xl" style={{background:'#1a2e14',color:'#f7f4ef'}}>{reservation?'Salvar alteracoes':'Criar reserva'}</button></footer>
  </div>;
}

export function ReservationsPage({ store }: { store: Store }) {
  const { reservations, checkinReservation, checkoutReservation, deleteReservation, cancelReservation, updateReservation } = store;
  const [tab, setTab] = useState<"list" | "calendar">("list");
  const [modal, setModal] = useState<Reservation | null | "new">(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | "todos">("todos");
  const [calDate, setCalDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<string | null>(null);

  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  const filtered = reservations.filter(r =>
    (statusFilter === "todos" || r.status === statusFilter) &&
    (r.guest.toLowerCase().includes(search.toLowerCase()) ||
      r.accommodationName.toLowerCase().includes(search.toLowerCase()) ||
      r.id.toLowerCase().includes(search.toLowerCase()))
  );

  const selected = reservations.find(r => r.id === selectedId) || null;

  function recordPayment(reservation: Reservation, targetPercent: number) {
    const currentPercent = reservation.paidPercent || 0;
    if (targetPercent <= currentPercent) return;
    const amount = Math.round(reservation.value * (targetPercent - currentPercent) / 100);
    store.addTransaction({ date: new Date().toISOString().slice(0, 10), description: `Reserva ${reservation.id} ? ${reservation.guest}`, category: "Diarias da hospedagem", type: "receita", value: amount, method: reservation.paymentMethod, reservationId: reservation.id });
    updateReservation(reservation.id, { paidPercent: targetPercent });
  }

  if (modal !== null) {
    return <ReservationModal store={store} reservation={modal === "new" ? undefined : modal} onClose={() => setModal(null)} />;
  }

  function getResForDay(day: number) {
    const ds = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return reservations.filter(r => r.status !== "cancelado" && (r.status !== "concluído" || ds === r.checkout) && ds >= r.checkin && ds <= r.checkout);
  }

  function shortAccommodationName(name: string) { return name.trim().split(/\s+/).at(-1) || name; }

  return (
    <div className="flex flex-col gap-4 md:gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.4rem", color: "#1a2e14", fontWeight: 600 }}>Gestão de Reservas</h1>
          <p style={{ fontSize: "0.8rem", color: "#7a7060" }}>{reservations.length} reservas registradas</p>
        </div>
        <button onClick={() => setModal("new")} className="flex items-center gap-2 px-3 md:px-4 py-2.5 rounded-xl" style={{ background: "#1a2e14", color: "#f7f4ef", fontSize: "0.875rem", fontWeight: 500 }}>
          <Plus size={16} /> <span className="hidden sm:inline">Nova Reserva</span><span className="sm:hidden">Nova</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2">
        <div className="flex gap-2 flex-wrap items-center">
          <div className="flex gap-1 p-1 rounded-xl" style={{ background: "#ede8df" }}>
            {(["list", "calendar"] as const).map(t => (
              <button key={t} onClick={() => setTab(t)} className="px-3 py-1.5 rounded-lg" style={{ background: tab === t ? "#fdfaf5" : "transparent", fontSize: "0.82rem", color: tab === t ? "#1c1a17" : "#7a7060", fontWeight: tab === t ? 500 : 400 }}>
                {t === "list" ? "Lista" : "Calendário"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl flex-1 min-w-40" style={{ background: "#fdfaf5", border: "1px solid rgba(44,35,18,0.08)" }}>
            <Search size={14} style={{ color: "#7a7060" }} />
            <input placeholder="Buscar hóspede, acomodação…" value={search} onChange={e => setSearch(e.target.value)} className="flex-1 outline-none bg-transparent" style={{ fontSize: "0.82rem", color: "#1c1a17", minWidth: 0 }} />
          </div>
        </div>
        {/* Status filter chips — wrap on mobile */}
        <div className="flex gap-1 flex-wrap p-1 rounded-xl" style={{ background: "#ede8df" }}>
          {(["todos", "hospedado", "confirmado", "pendente", "concluído", "cancelado"] as const).map(s => (
            <button key={s} onClick={() => setStatusFilter(s)} className="px-2.5 py-1 rounded-lg" style={{ background: statusFilter === s ? "#fdfaf5" : "transparent", fontSize: "0.72rem", color: statusFilter === s ? "#1c1a17" : "#7a7060" }}>
              {s === "todos" ? "Todos" : STATUS_CFG[s as ReservationStatus]?.label || s}
            </button>
          ))}
        </div>
      </div>

      {tab === "list" ? (
        <>
          {/* Mobile card list */}
          <div className="flex flex-col gap-2 md:hidden">
            {filtered.map(r => (
              <div key={r.id} onClick={() => setSelectedId(r.id === selectedId ? null : r.id)}
                className="rounded-2xl p-4 cursor-pointer"
                style={{ background: selectedId === r.id ? "#f0ead8" : "#fdfaf5", border: `1px solid ${selectedId === r.id ? "rgba(44,35,18,0.15)" : "rgba(44,35,18,0.07)"}` }}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0 mr-2">
                    <div style={{ fontSize: "0.925rem", color: "#1c1a17", fontWeight: 600 }}>{r.guest}</div>
                    <div style={{ fontSize: "0.75rem", color: "#7a7060" }}>{r.phone}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full flex-shrink-0" style={{ fontSize: "0.65rem", background: STATUS_CFG[r.status].bg, color: STATUS_CFG[r.status].text, fontWeight: 700, textTransform: "uppercase" }}>
                    {STATUS_CFG[r.status].label}
                  </span>
                </div>
                <div style={{ fontSize: "0.8rem", color: "#1a2e14", fontWeight: 500, marginBottom: 6 }}>{r.accommodationName}</div>
                <div className="flex items-center gap-3 flex-wrap" style={{ fontSize: "0.75rem", color: "#7a7060" }}>
                  <span>⬐ {fmtShort(r.checkin)}{r.checkinTime ? " " + r.checkinTime : ""}</span>
                  <span>→ {fmtShort(r.checkout)}{r.checkoutTime ? " " + r.checkoutTime : ""}</span>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div>
                    <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "0.925rem", color: "#2d5016", fontWeight: 700 }}>R$ {r.value.toLocaleString("pt-BR")}</div>
                    {(r.paidPercent ?? 0) > 0 && (
                      <div style={{ fontSize: "0.68rem", color: (r.paidPercent ?? 0) >= 100 ? "#2d5016" : "#c4882a" }}>Pago: {r.paidPercent}%</div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={e => { e.stopPropagation(); setModal(r); }} className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "#2d501615", color: "#2d5016" }}><Edit2 size={13} /></button>
                    <button onClick={e => { e.stopPropagation(); deleteReservation(r.id, r.guest, r.accommodationName); if (selectedId === r.id) setSelectedId(null); }} className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "#b9323215", color: "#b93232" }}><Trash2 size={13} /></button>
                  </div>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="py-10 text-center rounded-2xl" style={{ background: "#fdfaf5", fontSize: "0.875rem", color: "#7a7060" }}>Nenhuma reserva encontrada</div>
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block rounded-2xl overflow-hidden" style={{ background: "#fdfaf5", border: "1px solid rgba(44,35,18,0.08)" }}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ background: "#f0ead8", borderBottom: "1px solid rgba(44,35,18,0.07)" }}>
                    {["Hóspede", "Acomodação", "Check-in", "Check-out", "Servi?os", "Valor Total", "% Pago", "Status", ""].map(h => (
                      <th key={h} className="px-3 py-3 text-left" style={{ fontSize: "0.67rem", color: "#7a7060", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r, i) => (
                    <tr key={r.id} onClick={() => setSelectedId(r.id === selectedId ? null : r.id)} className="cursor-pointer" style={{ borderBottom: i < filtered.length - 1 ? "1px solid rgba(44,35,18,0.05)" : "none", background: selectedId === r.id ? "#f0ead8" : "transparent" }}>
                      <td className="px-3 py-3">
                        <div style={{ fontSize: "0.875rem", color: "#1c1a17", fontWeight: 500 }}>{r.guest}</div>
                        <div style={{ fontSize: "0.72rem", color: "#7a7060" }}>{r.phone}</div>
                      </td>
                      <td className="px-3 py-3" style={{ fontSize: "0.8rem", color: "#7a7060", whiteSpace: "nowrap" }}>{r.accommodationName}</td>
                      <td className="px-3 py-3">
                        <div style={{ fontSize: "0.78rem", fontFamily: "'DM Mono', monospace", color: "#1c1a17", whiteSpace: "nowrap" }}>{fmt(r.checkin)}</div>
                        {r.checkinTime && <div style={{ fontSize: "0.68rem", color: "#7a7060" }}>{r.checkinTime}</div>}
                      </td>
                      <td className="px-3 py-3">
                        <div style={{ fontSize: "0.78rem", fontFamily: "'DM Mono', monospace", color: "#1c1a17", whiteSpace: "nowrap" }}>{fmt(r.checkout)}</div>
                        {r.checkoutTime && <div style={{ fontSize: "0.68rem", color: "#7a7060" }}>{r.checkoutTime}</div>}
                      </td>
                      <td className="px-3 py-3" style={{ fontSize: "0.75rem", color: "#7a7060" }}>{(r.optionals?.length || 0) > 0 ? `${r.optionals.length} item` : "—"}</td>
                      <td className="px-3 py-3">
                        <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "0.85rem", color: "#2d5016", fontWeight: 600, whiteSpace: "nowrap" }}>R$ {r.value.toLocaleString("pt-BR")}</div>
                      </td>
                      <td className="px-3 py-3">
                        {(r.paidPercent ?? 0) > 0 ? (
                          <div>
                            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "0.8rem", color: (r.paidPercent ?? 0) >= 100 ? "#2d5016" : "#c4882a", fontWeight: 600 }}>{r.paidPercent}%</div>
                            <div className="w-14 h-1 rounded-full mt-1" style={{ background: "#ede8df" }}>
                              <div className="h-full rounded-full" style={{ width: `${r.paidPercent}%`, background: (r.paidPercent ?? 0) >= 100 ? "#2d5016" : "#c4882a" }} />
                            </div>
                          </div>
                        ) : <span style={{ fontSize: "0.72rem", color: "#b93232" }}>Não pago</span>}
                      </td>
                      <td className="px-3 py-3">
                        <span className="px-2.5 py-1 rounded-full" style={{ fontSize: "0.65rem", background: STATUS_CFG[r.status].bg, color: STATUS_CFG[r.status].text, fontWeight: 600, textTransform: "uppercase", whiteSpace: "nowrap" }}>
                          {STATUS_CFG[r.status].label}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1.5">
                          <button onClick={e => { e.stopPropagation(); setModal(r); }} className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "#2d501615", color: "#2d5016" }}><Edit2 size={12} /></button>
                          <button onClick={e => { e.stopPropagation(); deleteReservation(r.id, r.guest, r.accommodationName); if (selectedId === r.id) setSelectedId(null); }} className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "#b9323215", color: "#b93232" }}><Trash2 size={12} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && <tr><td colSpan={10} className="px-5 py-10 text-center" style={{ fontSize: "0.875rem", color: "#7a7060" }}>Nenhuma reserva encontrada</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-2xl p-4 md:p-5" style={{ background: "#fdfaf5", border: "1px solid rgba(44,35,18,0.08)" }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              {selectedCalendarDay && <button onClick={() => setSelectedCalendarDay(null)} className="px-3 py-2 rounded-lg" style={{background:'#ede8df',color:'#1a2e14'}}>← Mês</button>}
              <h3 style={{ fontFamily: "'Playfair Display', serif", color: "#1a2e14", fontWeight: 600 }}>{selectedCalendarDay ? `Acomodações · ${fmt(selectedCalendarDay)}` : `${MONTHS[month]} ${year}`}</h3>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setCalDate(new Date(year, month - 1, 1))} className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "#ede8df" }}><ChevronLeft size={15} /></button>
              <button onClick={() => setCalDate(new Date(year, month + 1, 1))} className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "#ede8df" }}><ChevronRight size={15} /></button>
            </div>
          </div>
          {!selectedCalendarDay && <><div className="grid grid-cols-7 gap-1 mb-1">
            {["D","S","T","Q","Q","S","S"].map((d, i) => (
              <div key={i} className="text-center py-1" style={{ fontSize: "0.65rem", color: "#7a7060", fontWeight: 600, textTransform: "uppercase" }}>{d}</div>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mb-3">{store.accommodations.map(accommodation=><span key={accommodation.id} className="flex items-center gap-1" style={{fontSize:'.65rem',color:'#7a7060'}}><span className="inline-block w-2 h-2 rounded-full" style={{background:accommodationColor(accommodation.id)}}/>{accommodation.name}</span>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDay }).map((_, i) => <div key={i} />)}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dayRes = getResForDay(day);
              const isToday = day === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
              return (
                <button type="button" key={day} onClick={() => setSelectedCalendarDay(`${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`)} title={dayRes.length ? `${dayRes.length} reserva(s) ocupando este dia. Clique para ver todas.` : "Clique para ver as acomodações do dia"} className="w-full text-left rounded-lg p-1 min-h-16 md:min-h-20 md:rounded-xl overflow-hidden" style={{ background: isToday ? "#1a2e1415" : "#f0ead8", border: isToday ? "1.5px solid #1a2e14" : "1px solid transparent" }}>
                  <span style={{ fontSize: "0.7rem", color: isToday ? "#1a2e14" : "#7a7060", fontWeight: isToday ? 600 : 400 }}>{day}</span>
                  <span className="mt-1 flex flex-col gap-0.5">{dayRes.slice(0, 2).map(reservation => <span key={reservation.id} className="block truncate rounded px-0.5" style={{ background: `${accommodationColor(reservation.accommodationId)}20`, color: accommodationColor(reservation.accommodationId), fontSize: "0.55rem", lineHeight: "1rem", fontWeight: 700 }}>{shortAccommodationName(reservation.accommodationName)}</span>)}</span>
                  {dayRes.length > 2 && <span className="block mt-0.5 text-center rounded" style={{background:'#1a2e14',color:'#fff',fontSize:'.55rem',lineHeight:'1rem',fontWeight:700}}>2+</span>}
                </button>
              );
            })}
          </div></>}
          {selectedCalendarDay && <div className="flex flex-col gap-3">{store.accommodations.map(accommodation=>{
            const booking=reservations.find(r=>r.accommodationId===accommodation.id&&r.status!=='cancelado'&&(r.status!=='concluído'||selectedCalendarDay===r.checkout)&&r.checkin<=selectedCalendarDay&&r.checkout>=selectedCalendarDay);
            const cleaning=booking?.checkout===selectedCalendarDay;
            const label=accommodation.status==='manutenção'?'Manutenção':cleaning?'Limpeza':booking?.status==='hospedado'?'Ocupada':booking?'Reservada':'Disponível';
            const color=accommodationColor(accommodation.id);
            const colors=accommodation.status==='manutenção'?STATUS_CFG.cancelado:booking?{bg:`${color}20`,text:color}:{bg:'#2d501615',text:'#2d5016'};
            return <div key={accommodation.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl" style={{background:'#f0ead8',borderLeft:`5px solid ${color}`}}><div className="flex-1 min-w-0"><strong>{accommodation.name}</strong><div style={{fontSize:'.8rem',color:'#7a7060'}}>{booking?cleaning?`${booking.guest} · Checkout ${booking.checkoutTime||'12:00'} · reservado para limpeza`:`${booking.guest} · ${booking.checkinTime||'—'} → ${booking.checkoutTime||'—'}`:'Sem reserva nesta data'}</div></div><span className="px-3 py-1 rounded-full w-fit" style={{background:colors.bg,color:colors.text,fontSize:'.75rem',fontWeight:600}}>{label}</span>{booking&&<button onClick={()=>setSelectedId(booking.id)} className="px-3 py-2 rounded-lg" style={{background:'#1a2e14',color:'#fff'}}>Detalhes</button>}</div>;
          })}</div>}
        </div>
      )}

      {/* Detail panel */}
      {selected && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            style={{ background: "rgba(10,18,7,0.35)" }}
            onClick={() => setSelectedId(null)}
          />
          {/* Panel: bottom sheet on mobile, right sidebar on md+ */}
          <div
            className="fixed z-50 flex flex-col inset-x-0 bottom-0 w-full rounded-t-[20px] max-h-[82vh] md:inset-y-0 md:right-0 md:left-auto md:bottom-auto md:w-80 md:rounded-none md:max-h-none"
            style={{ background: "#fdfaf5", borderTop: "1px solid rgba(44,35,18,0.1)", boxShadow: "0 -8px 40px rgba(0,0,0,0.18)" }}
          >
              <div className="flex items-center justify-between px-5 py-4 border-b flex-shrink-0" style={{ borderColor: "rgba(44,35,18,0.08)" }}>
                <h3 style={{ fontFamily: "'Playfair Display', serif", color: "#1a2e14", fontWeight: 600 }}>{selected.accommodationName}</h3>
                <button onClick={() => setSelectedId(null)} className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "#ede8df" }}><X size={13} /></button>
              </div>
              <div className="flex-1 px-5 py-4 overflow-y-auto flex flex-col gap-3">
                <div>
                  <div style={{ fontFamily: "'Playfair Display', serif", fontSize: "1rem", color: "#1a2e14" }}>{selected.guest}</div>
                  <div style={{ fontSize: "0.8rem", color: "#7a7060" }}>{selected.phone}</div>
                  {selected.email && <div style={{ fontSize: "0.75rem", color: "#7a7060" }}>{selected.email}</div>}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { l: "Check-in", v: `${fmt(selected.checkin)}${selected.checkinTime ? " " + selected.checkinTime : ""}` },
                    { l: "Check-out", v: `${fmt(selected.checkout)}${selected.checkoutTime ? " " + selected.checkoutTime : ""}` },
                    { l: "Hóspedes", v: `${selected.guests}` },
                    { l: "Forma de pagamento", v: selected.paymentMethod + (selected.paymentMethod2 ? ` + ${selected.paymentMethod2}` : "") },
                  ].map(({ l, v }) => (
                    <div key={l} className="p-2.5 rounded-xl" style={{ background: "#f0ead8", gridColumn: l === "Forma de pagamento" ? "1/-1" : undefined }}>
                      <div style={{ fontSize: "0.62rem", color: "#7a7060", textTransform: "uppercase", letterSpacing: "0.05em" }}>{l}</div>
                      <div style={{ fontSize: "0.8rem", color: "#1c1a17", fontWeight: 500, marginTop: 1 }}>{v}</div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl" style={{background:'#f0ead8'}}><div style={{fontSize:'.62rem',color:'#7a7060',textTransform:'uppercase'}}>Diárias</div><div>{Math.max(1,Math.round((new Date(`${selected.checkout}T${selected.checkoutTime||'14:00'}`).getTime()-new Date(`${selected.checkin}T${selected.checkinTime||'14:00'}`).getTime())/86400000))}</div></div>
                  <div className="p-2.5 rounded-xl" style={{background:'#f0ead8'}}><div style={{fontSize:'.62rem',color:'#7a7060',textTransform:'uppercase'}}>Serviços</div><div>R$ {(selected.optionals||[]).reduce((sum,item)=>sum+item.total,0).toLocaleString('pt-BR')}</div></div>
                </div>
                {(selected.optionals?.length || 0) > 0 && (
                  <div>
                    <div style={{ fontSize: "0.62rem", color: "#7a7060", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 5 }}>Opcionais</div>
                    <div className="flex flex-col gap-1.5">
                      {selected.optionals.map(opt => (
                        <div key={opt.id} className="flex justify-between px-3 py-2 rounded-lg" style={{ background: "#f0ead8", fontSize: "0.82rem" }}>
                          <span style={{ color: "#1c1a17" }}>{opt.name}{opt.quantity > 1 ? ` ×${opt.quantity}` : ""}</span>
                          <span style={{ fontFamily: "'DM Mono', monospace", color: "#2d5016" }}>+R$ {opt.total}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="rounded-xl overflow-hidden" style={{ border: "1px solid rgba(44,35,18,0.1)" }}>
                  <div className="flex items-center justify-between px-3 py-2.5" style={{ background: "#1a2e14" }}>
                    <span style={{ fontSize: "0.82rem", color: "rgba(247,244,239,0.6)" }}>Valor Total</span>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "1rem", color: "#d4a84b", fontWeight: 700 }}>R$ {selected.value.toLocaleString("pt-BR")}</span>
                  </div>
                  {(selected.paidPercent ?? 0) > 0 && (
                    <div className="px-3 py-2" style={{ background: "#f0ead8" }}>
                      <div className="flex justify-between mb-1" style={{ fontSize: "0.75rem" }}>
                        <span style={{ color: "#7a7060" }}>Pago ({selected.paidPercent}%)</span>
                        <span style={{ fontFamily: "'DM Mono', monospace", color: "#2d5016", fontWeight: 600 }}>R$ {Math.round(selected.value * (selected.paidPercent ?? 0) / 100).toLocaleString("pt-BR")}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full" style={{ background: "#ede8df" }}>
                        <div className="h-full rounded-full" style={{ width: `${selected.paidPercent}%`, background: (selected.paidPercent ?? 0) >= 100 ? "#2d5016" : "#c4882a" }} />
                      </div>
                    </div>
                  )}
                </div>
                <section className="p-3 rounded-xl" style={{background:'#f0ead8'}}>
                  <div style={{fontSize:'.68rem',fontWeight:700,color:'#7a7060',textTransform:'uppercase',marginBottom:8}}>Histórico de pagamentos</div>
                  {store.transactions.filter(transaction=>transaction.reservationId===selected.id).map(transaction=><div key={transaction.id} className="flex justify-between gap-2 py-1" style={{fontSize:'.76rem'}}><span>{fmt(transaction.date)} · {transaction.method}</span><strong>R$ {transaction.value.toLocaleString('pt-BR')}</strong></div>)}
                  {store.transactions.every(transaction=>transaction.reservationId!==selected.id)&&<div style={{fontSize:'.78rem',color:'#7a7060'}}>Nenhum pagamento registrado.</div>}
                  <div className="flex justify-between mt-2 pt-2 border-t" style={{borderColor:'#1a2e1420',fontSize:'.78rem'}}><span>Saldo restante</span><strong>R$ {Math.max(0,selected.value-Math.round(selected.value*(selected.paidPercent||0)/100)).toLocaleString('pt-BR')}</strong></div>
                </section>
                <span className="px-3 py-1.5 rounded-full w-fit" style={{ fontSize: "0.72rem", background: STATUS_CFG[selected.status].bg, color: STATUS_CFG[selected.status].text, fontWeight: 600, textTransform: "uppercase" }}>
                  {STATUS_CFG[selected.status].label}
                </span>
                {selected.notes && <div className="p-3 rounded-xl" style={{ background: "#f0ead8", fontSize: "0.82rem", color: "#7a7060" }}>{selected.notes}</div>}
              </div>
              <div className="px-5 pb-5 pt-3 flex flex-col gap-2 border-t flex-shrink-0" style={{ borderColor: "rgba(44,35,18,0.06)" }}>
                {selected.status === "pendente" && (
                  <button onClick={() => { if (selected.paymentPlan === "50_50") recordPayment(selected, 50); updateReservation(selected.id, { status: "confirmado" }); }} className="w-full py-2.5 rounded-xl" style={{ background: "#2d5016", color: "#f7f4ef", fontSize: "0.875rem" }}>✓ Confirmar · Entrada de 50%</button>
                )}
                {selected.status === "confirmado" && (
                  <button onClick={() => { if (selected.paymentPlan === "50_50") recordPayment(selected, 100); checkinReservation(selected.id, selected.guest, selected.accommodationName, selected.accommodationId); }} className="w-full py-2.5 rounded-xl" style={{ background: "#1a2e14", color: "#f7f4ef", fontSize: "0.875rem" }}>✓ Fazer Check-in</button>
                )}
                {selected.status === "hospedado" && (
                  <button onClick={() => checkoutReservation(selected.id, selected.guest, selected.accommodationName, selected.accommodationId)} className="w-full py-2.5 rounded-xl" style={{ background: "#1e5f74", color: "#f7f4ef", fontSize: "0.875rem" }}>✓ Checkout → Concluído</button>
                )}
                <button onClick={() => setModal(selected)} className="w-full py-2.5 rounded-xl" style={{ background: "#ede8df", fontSize: "0.875rem", color: "#1c1a17" }}>✎ Editar</button>
                {selected.status !== "cancelado" && selected.status !== "concluído" && (
                  <button onClick={() => { cancelReservation(selected.id, selected.accommodationId, selected.guest, selected.accommodationName); setSelectedId(null); }} className="w-full py-2.5 rounded-xl" style={{ background: "#b9323215", color: "#b93232", fontSize: "0.875rem" }}>Cancelar Reserva</button>
                )}
              </div>
            </div>
          </>
        )}
    </div>
  );
}
