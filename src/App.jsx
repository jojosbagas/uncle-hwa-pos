import React, { useState, useMemo, useEffect } from "react";
import { Plus, Minus, Trash2, X, Search, Coffee, Receipt, BarChart3, Settings, Check, Loader2 } from "lucide-react";
import { supabase } from "./supabaseClient";

const ADDONS_BY_CAT = {
  "Coffee and Milk Base": [{ id: "a1", name: "Add Oat Side", price: 3000 }],
  "Teman Ngopi": [{ id: "a2", name: "Add Keju", price: 2000 }],
  "Non-Coffee": [],
};

const CATS = ["Coffee and Milk Base", "Non-Coffee", "Teman Ngopi"];
const rupiah = (n) => "Rp " + n.toLocaleString("id-ID");

export default function App() {
  const [menu, setMenu] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [activeCat, setActiveCat] = useState(CATS[0]);
  const [search, setSearch] = useState("");
  const [view, setView] = useState("kasir");
  const [payModal, setPayModal] = useState(false);
  const [payMethod, setPayMethod] = useState("Tunai");
  const [cashGiven, setCashGiven] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [addonPicker, setAddonPicker] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadMenu();
    loadHistory();
  }, []);

  async function loadMenu() {
    const { data, error } = await supabase.from("menu").select("*").order("created_at");
    if (!error) setMenu(data || []);
    setLoading(false);
  }

  async function loadHistory() {
    const { data, error } = await supabase.from("transactions").select("*").order("date", { ascending: false });
    if (!error) setHistory(data || []);
  }

  const filteredMenu = useMemo(() => {
    let list = menu.filter((m) => m.cat === activeCat);
    if (search.trim()) list = menu.filter((m) => m.name.toLowerCase().includes(search.toLowerCase()));
    return list;
  }, [menu, activeCat, search]);

  const total = cart.reduce((sum, i) => sum + (i.price + i.addons.reduce((a, ad) => a + ad.price, 0)) * i.qty, 0);
  const itemCount = cart.reduce((s, i) => s + i.qty, 0);

  function addToCart(item, addons = []) {
    const key = item.id + "-" + addons.map((a) => a.name).sort().join(",");
    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      return [...prev, { key, menuId: item.id, name: item.name, price: item.price, qty: 1, addons }];
    });
  }

  function openAddonPicker(item) {
    const addons = ADDONS_BY_CAT[item.cat] || [];
    addons.length === 0 ? addToCart(item, []) : setAddonPicker(item);
  }

  function changeQty(key, delta) {
    setCart((prev) => prev.map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c)).filter((c) => c.qty > 0));
  }

  function removeItem(key) {
    setCart((prev) => prev.filter((c) => c.key !== key));
  }

  function clearCart() {
    setCart([]);
  }

  function checkout() {
    if (cart.length === 0) return;
    setPayModal(true);
    setPayMethod("Tunai");
    setCashGiven("");
  }

  async function confirmPayment() {
    const cash = Number(cashGiven) || 0;
    if (payMethod === "Tunai" && cash < total) return;
    setSaving(true);
    const trx = {
      id: "TRX" + Date.now(),
      date: new Date().toISOString(),
      items: cart,
      total,
      method: payMethod,
      cash: payMethod === "Tunai" ? cash : total,
      change: payMethod === "Tunai" ? cash - total : 0,
    };
    const { error } = await supabase.from("transactions").insert(trx);
    setSaving(false);
    if (error) {
      alert("Gagal menyimpan transaksi: " + error.message);
      return;
    }
    setHistory((h) => [trx, ...h]);
    setReceipt(trx);
    setPayModal(false);
    setCart([]);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F1E6] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#4B2E2B]" size={28} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F1E6] text-[#1A1613] flex">
      <aside className="w-16 md:w-20 bg-[#1A1613] flex flex-col items-center py-5 gap-2 shrink-0">
        <div className="w-9 h-9 rounded-full bg-[#E8B96A] flex items-center justify-center mb-4 font-display font-bold text-[#1A1613]">UH</div>
        <NavBtn icon={<Coffee size={20} />} label="Kasir" active={view === "kasir"} onClick={() => setView("kasir")} />
        <NavBtn icon={<Settings size={20} />} label="Menu" active={view === "kelola"} onClick={() => setView("kelola")} />
        <NavBtn icon={<Receipt size={20} />} label="Riwayat" active={view === "riwayat"} onClick={() => setView("riwayat")} />
        <NavBtn icon={<BarChart3 size={20} />} label="Laporan" active={view === "laporan"} onClick={() => setView("laporan")} />
      </aside>

      {view === "kasir" && (
        <KasirView
          activeCat={activeCat} setActiveCat={setActiveCat} search={search} setSearch={setSearch}
          filteredMenu={filteredMenu} openAddonPicker={openAddonPicker} cart={cart} changeQty={changeQty}
          removeItem={removeItem} clearCart={clearCart} total={total} itemCount={itemCount} checkout={checkout}
        />
      )}
      {view === "kelola" && <KelolaView menu={menu} reload={loadMenu} />}
      {view === "riwayat" && <RiwayatView history={history} />}
      {view === "laporan" && <LaporanView history={history} />}

      {addonPicker && (
        <AddonModal item={addonPicker} addons={ADDONS_BY_CAT[addonPicker.cat] || []}
          onClose={() => setAddonPicker(null)}
          onConfirm={(chosen) => { addToCart(addonPicker, chosen); setAddonPicker(null); }} />
      )}
      {payModal && (
        <PayModal total={total} method={payMethod} setMethod={setPayMethod} cash={cashGiven} setCash={setCashGiven}
          saving={saving} onClose={() => setPayModal(false)} onConfirm={confirmPayment} />
      )}
      {receipt && <ReceiptModal trx={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}

function NavBtn({ icon, label, active, onClick }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 w-full py-2 transition-colors ${active ? "text-[#E8B96A]" : "text-[#C89F73]/50 hover:text-[#C89F73]"}`}>
      {icon}
      <span className="text-[9px] hidden md:block">{label}</span>
      {active && <span className="w-1 h-1 rounded-full bg-[#E8B96A]" />}
    </button>
  );
}

function KasirView(props) {
  const { activeCat, setActiveCat, search, setSearch, filteredMenu, openAddonPicker, cart, changeQty, removeItem, clearCart, total, itemCount, checkout } = props;
  const [cartOpen, setCartOpen] = useState(false);
  return (
    <div className="flex-1 flex flex-col md:flex-row min-w-0 min-h-screen md:min-h-0">
      <div className="flex-1 min-w-0 flex flex-col p-4 md:p-8 pb-24 md:pb-8">
        <header className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="font-display text-2xl md:text-4xl font-bold">Uncle Hwa</h1>
            <p className="text-[#4B2E2B]/70 text-xs md:text-sm">Kasir · pilih menu untuk mulai transaksi</p>
          </div>
          <div className="relative w-full sm:w-auto">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4B2E2B]/50" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari menu..."
              className="pl-9 pr-3 py-2 rounded-full bg-white border border-[#C89F73]/40 text-sm outline-none focus:border-[#4B2E2B] w-full sm:w-56" />
          </div>
        </header>
        {!search && (
          <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
            {CATS.map((c) => (
              <button key={c} onClick={() => setActiveCat(c)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${activeCat === c ? "bg-[#1A1613] text-[#F7F1E6]" : "bg-white text-[#4B2E2B] border border-[#C89F73]/40 hover:border-[#4B2E2B]"}`}>
                {c}
              </button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 overflow-y-auto pr-1">
          {filteredMenu.length === 0 && <p className="text-[#4B2E2B]/50 text-sm col-span-full">Menu tidak ditemukan.</p>}
          {filteredMenu.map((item) => (
            <button key={item.id} onClick={() => openAddonPicker(item)}
              className="text-left bg-white rounded-2xl p-4 border border-[#C89F73]/30 hover:border-[#E8B96A] hover:shadow-md transition-all group">
              <div className="w-full aspect-square rounded-xl bg-gradient-to-br from-[#4B2E2B] to-[#1A1613] mb-3 flex items-center justify-center">
                <Coffee size={28} className="text-[#E8B96A]/70 group-hover:text-[#E8B96A] transition-colors" />
              </div>
              <p className="font-semibold text-sm leading-tight">{item.name}</p>
              {item.note && <p className="text-[11px] text-[#4B2E2B]/60 mt-0.5">{item.note}</p>}
              <p className="text-[#C89F73] font-bold text-sm mt-2">{rupiah(item.price)}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Tombol keranjang mengambang, khusus mobile */}
      <button
        onClick={() => setCartOpen(true)}
        className="md:hidden fixed bottom-4 left-4 right-4 z-30 bg-[#1A1613] text-[#F7F1E6] rounded-full py-3.5 px-5 flex items-center justify-between shadow-lg"
      >
        <span className="flex items-center gap-2 text-sm font-medium">
          <Coffee size={16} /> {itemCount} item
        </span>
        <span className="font-display font-bold">{rupiah(total)}</span>
      </button>

      {/* Overlay keranjang untuk mobile */}
      {cartOpen && (
        <div className="md:hidden fixed inset-0 bg-black/40 z-40" onClick={() => setCartOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl max-h-[85vh] flex flex-col p-5">
            <div className="w-10 h-1 bg-[#C89F73]/40 rounded-full mx-auto mb-4" />
            <CartPanel cart={cart} changeQty={changeQty} removeItem={removeItem} clearCart={clearCart} total={total} itemCount={itemCount} checkout={() => { setCartOpen(false); checkout(); }} />
          </div>
        </div>
      )}

      {/* Panel keranjang tetap di sisi kanan, khusus desktop */}
      <div className="hidden md:flex w-[340px] shrink-0 bg-white border-l border-[#C89F73]/30 flex-col p-5">
        <CartPanel cart={cart} changeQty={changeQty} removeItem={removeItem} clearCart={clearCart} total={total} itemCount={itemCount} checkout={checkout} />
      </div>
    </div>
  );
}

function CartPanel({ cart, changeQty, removeItem, clearCart, total, itemCount, checkout }) {
  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-lg">Keranjang</h2>
        {cart.length > 0 && (
          <button onClick={clearCart} className="text-xs text-[#4B2E2B]/50 hover:text-red-600 flex items-center gap-1">
            <Trash2 size={13} /> Kosongkan
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {cart.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center text-[#4B2E2B]/40 gap-2 py-10">
              <Coffee size={32} />
              <p className="text-sm">Belum ada item.<br />Pilih menu di sebelah kiri.</p>
            </div>
          )}
          {cart.map((c) => {
            const addonTotal = c.addons.reduce((a, ad) => a + ad.price, 0);
            const lineTotal = (c.price + addonTotal) * c.qty;
            return (
              <div key={c.key} className="bg-[#F7F1E6] rounded-xl p-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{c.name}</p>
                    {c.addons.map((a) => <p key={a.name} className="text-[11px] text-[#4B2E2B]/60">+ {a.name}</p>)}
                  </div>
                  <button onClick={() => removeItem(c.key)} className="text-[#4B2E2B]/40 hover:text-red-600 shrink-0"><X size={15} /></button>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-2 bg-white rounded-full px-1 py-1 border border-[#C89F73]/30">
                    <button onClick={() => changeQty(c.key, -1)} className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[#F7F1E6]"><Minus size={12} /></button>
                    <span className="text-sm font-medium w-4 text-center">{c.qty}</span>
                    <button onClick={() => changeQty(c.key, 1)} className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[#F7F1E6]"><Plus size={12} /></button>
                  </div>
                  <span className="font-bold text-sm text-[#4B2E2B]">{rupiah(lineTotal)}</span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="pt-4 mt-2 border-t border-[#C89F73]/30 space-y-3">
          <div className="flex justify-between text-sm text-[#4B2E2B]/70"><span>{itemCount} item</span><span>Subtotal</span></div>
          <div className="flex justify-between items-baseline">
            <span className="font-display font-bold text-lg">Total</span>
            <span className="font-display font-bold text-2xl text-[#4B2E2B]">{rupiah(total)}</span>
          </div>
          <button onClick={checkout} disabled={cart.length === 0}
            className="w-full py-3 rounded-full bg-[#E8B96A] text-[#1A1613] font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#dba84f] transition-colors">
            Bayar
          </button>
        </div>
    </>
  );
}

function AddonModal({ item, addons, onClose, onConfirm }) {
  const [chosen, setChosen] = useState([]);
  const toggle = (a) => setChosen((prev) => (prev.find((x) => x.name === a.name) ? prev.filter((x) => x.name !== a.name) : [...prev, a]));
  return (
    <Overlay onClose={onClose}>
      <h3 className="font-display font-bold text-xl mb-1">{item.name}</h3>
      <p className="text-[#4B2E2B]/60 text-sm mb-4">{rupiah(item.price)} · pilih tambahan (opsional)</p>
      <div className="space-y-2 mb-6">
        {addons.map((a) => {
          const active = !!chosen.find((x) => x.name === a.name);
          return (
            <button key={a.name} onClick={() => toggle(a)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm ${active ? "border-[#E8B96A] bg-[#E8B96A]/10" : "border-[#C89F73]/30"}`}>
              <span className="flex items-center gap-2">
                <span className={`w-4 h-4 rounded border flex items-center justify-center ${active ? "bg-[#E8B96A] border-[#E8B96A]" : "border-[#C89F73]/50"}`}>
                  {active && <Check size={11} className="text-[#1A1613]" />}
                </span>
                {a.name}
              </span>
              <span className="text-[#4B2E2B]/70">+{rupiah(a.price)}</span>
            </button>
          );
        })}
      </div>
      <div className="flex gap-2">
        <button onClick={onClose} className="flex-1 py-3 rounded-full border border-[#C89F73]/40 font-medium text-sm">Batal</button>
        <button onClick={() => onConfirm(chosen)} className="flex-1 py-3 rounded-full bg-[#1A1613] text-[#F7F1E6] font-medium text-sm">Tambah ke keranjang</button>
      </div>
    </Overlay>
  );
}

function PayModal({ total, method, setMethod, cash, setCash, saving, onClose, onConfirm }) {
  const cashNum = Number(cash) || 0;
  const change = cashNum - total;
  const canConfirm = (method !== "Tunai" || cashNum >= total) && !saving;
  return (
    <Overlay onClose={onClose}>
      <h3 className="font-display font-bold text-xl mb-4">Pembayaran</h3>
      <div className="bg-[#F7F1E6] rounded-xl p-4 mb-4 flex justify-between items-baseline">
        <span className="text-sm text-[#4B2E2B]/70">Total tagihan</span>
        <span className="font-display font-bold text-2xl">{rupiah(total)}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 mb-4">
        {["Tunai", "QRIS", "Transfer"].map((m) => (
          <button key={m} onClick={() => setMethod(m)}
            className={`py-2.5 rounded-xl text-sm font-medium border ${method === m ? "bg-[#1A1613] text-[#F7F1E6] border-[#1A1613]" : "border-[#C89F73]/40 text-[#4B2E2B]"}`}>
            {m}
          </button>
        ))}
      </div>
      {method === "Tunai" && (
        <div className="mb-4">
          <label className="text-xs text-[#4B2E2B]/60 mb-1 block">Uang diterima</label>
          <input type="number" value={cash} onChange={(e) => setCash(e.target.value)} placeholder="0"
            className="w-full px-4 py-3 rounded-xl border border-[#C89F73]/40 outline-none focus:border-[#4B2E2B] text-lg font-medium" />
          <div className="flex gap-2 mt-2">
            {[total, Math.ceil(total / 5000) * 5000, Math.ceil(total / 10000) * 10000, Math.ceil(total / 50000) * 50000]
              .filter((v, i, a) => a.indexOf(v) === i).slice(0, 4).map((v) => (
                <button key={v} onClick={() => setCash(String(v))} className="px-3 py-1.5 rounded-full bg-[#F7F1E6] text-xs font-medium border border-[#C89F73]/30">{rupiah(v)}</button>
              ))}
          </div>
          {cash !== "" && (
            <p className={`mt-2 text-sm font-medium ${change < 0 ? "text-red-600" : "text-[#4B2E2B]"}`}>
              {change < 0 ? `Kurang ${rupiah(Math.abs(change))}` : `Kembalian: ${rupiah(change)}`}
            </p>
          )}
        </div>
      )}
      <div className="flex gap-2">
        <button onClick={onClose} className="flex-1 py-3 rounded-full border border-[#C89F73]/40 font-medium text-sm">Batal</button>
        <button onClick={onConfirm} disabled={!canConfirm} className="flex-1 py-3 rounded-full bg-[#E8B96A] text-[#1A1613] font-bold text-sm disabled:opacity-40 flex items-center justify-center gap-2">
          {saving && <Loader2 size={14} className="animate-spin" />}
          Konfirmasi
        </button>
      </div>
    </Overlay>
  );
}

function ReceiptModal({ trx, onClose }) {
  return (
    <Overlay onClose={onClose}>
      <div className="text-center mb-4">
        <div className="w-10 h-10 rounded-full bg-[#E8B96A] flex items-center justify-center mx-auto mb-2"><Check size={18} className="text-[#1A1613]" /></div>
        <h3 className="font-display font-bold text-xl">Pembayaran Berhasil</h3>
        <p className="text-xs text-[#4B2E2B]/50">{trx.id}</p>
      </div>
      <div className="border-t border-dashed border-[#C89F73]/50 pt-3 space-y-1.5 mb-3 max-h-56 overflow-y-auto">
        {trx.items.map((c) => {
          const addonTotal = c.addons.reduce((a, ad) => a + ad.price, 0);
          return (
            <div key={c.key} className="flex justify-between text-sm">
              <span>{c.qty}x {c.name}{c.addons.length ? " +" + c.addons.map((a) => a.name).join(", +") : ""}</span>
              <span>{rupiah((c.price + addonTotal) * c.qty)}</span>
            </div>
          );
        })}
      </div>
      <div className="border-t border-dashed border-[#C89F73]/50 pt-3 space-y-1 mb-4">
        <div className="flex justify-between font-bold"><span>Total</span><span>{rupiah(trx.total)}</span></div>
        <div className="flex justify-between text-xs text-[#4B2E2B]/60"><span>Metode</span><span>{trx.method}</span></div>
        {trx.method === "Tunai" && (
          <>
            <div className="flex justify-between text-xs text-[#4B2E2B]/60"><span>Tunai</span><span>{rupiah(trx.cash)}</span></div>
            <div className="flex justify-between text-xs text-[#4B2E2B]/60"><span>Kembalian</span><span>{rupiah(trx.change)}</span></div>
          </>
        )}
      </div>
      <div className="flex gap-2">
        <button onClick={() => window.print()} className="flex-1 py-3 rounded-full border border-[#C89F73]/40 font-medium text-sm">Cetak</button>
        <button onClick={onClose} className="flex-1 py-3 rounded-full bg-[#1A1613] text-[#F7F1E6] font-medium text-sm">Selesai</button>
      </div>
    </Overlay>
  );
}

function Overlay({ children, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">{children}</div>
    </div>
  );
}

function KelolaView({ menu, reload }) {
  const [form, setForm] = useState({ cat: CATS[0], name: "", note: "", price: "" });
  const [editId, setEditId] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!form.name.trim() || !form.price) return;
    setBusy(true);
    if (editId) {
      await supabase.from("menu").update({ ...form, price: Number(form.price) }).eq("id", editId);
      setEditId(null);
    } else {
      await supabase.from("menu").insert({ ...form, price: Number(form.price) });
    }
    setForm({ cat: CATS[0], name: "", note: "", price: "" });
    await reload();
    setBusy(false);
  }

  function edit(item) {
    setEditId(item.id);
    setForm({ cat: item.cat, name: item.name, note: item.note || "", price: String(item.price) });
  }

  async function remove(id) {
    setBusy(true);
    await supabase.from("menu").delete().eq("id", id);
    if (editId === id) { setEditId(null); setForm({ cat: CATS[0], name: "", note: "", price: "" }); }
    await reload();
    setBusy(false);
  }

  return (
    <div className="flex-1 p-5 md:p-8 overflow-y-auto">
      <h1 className="font-display text-3xl font-bold mb-1">Kelola Menu</h1>
      <p className="text-[#4B2E2B]/60 text-sm mb-6">Tambah, ubah, atau hapus menu kapan saja — tersimpan permanen di database.</p>
      <div className="grid lg:grid-cols-[340px_1fr] gap-6">
        <div className="bg-white rounded-2xl p-5 border border-[#C89F73]/30 h-fit">
          <h3 className="font-semibold mb-3">{editId ? "Edit menu" : "Tambah menu baru"}</h3>
          <div className="space-y-3">
            <select value={form.cat} onChange={(e) => setForm({ ...form, cat: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-[#C89F73]/40 text-sm outline-none">
              {CATS.map((c) => <option key={c}>{c}</option>)}
            </select>
            <input placeholder="Nama menu" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-[#C89F73]/40 text-sm outline-none" />
            <input placeholder="Keterangan (opsional)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-[#C89F73]/40 text-sm outline-none" />
            <input type="number" placeholder="Harga" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-[#C89F73]/40 text-sm outline-none" />
            <div className="flex gap-2">
              {editId && (
                <button onClick={() => { setEditId(null); setForm({ cat: CATS[0], name: "", note: "", price: "" }); }} className="flex-1 py-2.5 rounded-full border border-[#C89F73]/40 text-sm font-medium">Batal</button>
              )}
              <button onClick={submit} disabled={busy} className="flex-1 py-2.5 rounded-full bg-[#1A1613] text-[#F7F1E6] text-sm font-medium disabled:opacity-50">
                {editId ? "Simpan perubahan" : "Tambah menu"}
              </button>
            </div>
          </div>
        </div>
        <div className="space-y-6">
          {CATS.map((cat) => (
            <div key={cat}>
              <h3 className="font-semibold text-sm text-[#4B2E2B]/70 uppercase tracking-wide mb-2">{cat}</h3>
              <div className="bg-white rounded-2xl border border-[#C89F73]/30 divide-y divide-[#C89F73]/15">
                {menu.filter((m) => m.cat === cat).map((item) => (
                  <div key={item.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="font-medium text-sm">{item.name}</p>
                      {item.note && <p className="text-xs text-[#4B2E2B]/50">{item.note}</p>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[#C89F73] font-bold text-sm">{rupiah(item.price)}</span>
                      <button onClick={() => edit(item)} className="text-xs text-[#4B2E2B]/60 hover:text-[#1A1613] underline">Edit</button>
                      <button onClick={() => remove(item.id)} className="text-[#4B2E2B]/40 hover:text-red-600"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
                {menu.filter((m) => m.cat === cat).length === 0 && <p className="px-4 py-3 text-xs text-[#4B2E2B]/40">Belum ada menu di kategori ini.</p>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function RiwayatView({ history }) {
  const [dateFilter, setDateFilter] = useState("");
  const filtered = dateFilter ? history.filter((h) => h.date.slice(0, 10) === dateFilter) : history;
  return (
    <div className="flex-1 p-5 md:p-8 overflow-y-auto">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold mb-1">Riwayat Transaksi</h1>
          <p className="text-[#4B2E2B]/60 text-sm">{filtered.length} transaksi</p>
        </div>
        <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="px-3 py-2 rounded-lg border border-[#C89F73]/40 text-sm outline-none" />
      </div>
      <div className="space-y-3">
        {filtered.length === 0 && <p className="text-sm text-[#4B2E2B]/50">Belum ada transaksi.</p>}
        {filtered.map((h) => (
          <div key={h.id} className="bg-white rounded-2xl border border-[#C89F73]/30 p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <p className="font-semibold text-sm">{h.id}</p>
                <p className="text-xs text-[#4B2E2B]/50">{new Date(h.date).toLocaleString("id-ID")}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-[#4B2E2B]">{rupiah(h.total)}</p>
                <p className="text-xs text-[#4B2E2B]/50">{h.method}</p>
              </div>
            </div>
            <p className="text-xs text-[#4B2E2B]/60">{h.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function LaporanView({ history }) {
  const totalOmzet = history.reduce((s, h) => s + h.total, 0);
  const totalTrx = history.length;
  const menuCount = {};
  history.forEach((h) => h.items.forEach((i) => { menuCount[i.name] = (menuCount[i.name] || 0) + i.qty; }));
  const topMenu = Object.entries(menuCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return (
    <div className="flex-1 p-5 md:p-8 overflow-y-auto">
      <h1 className="font-display text-3xl font-bold mb-1">Laporan Penjualan</h1>
      <p className="text-[#4B2E2B]/60 text-sm mb-6">Ringkasan seluruh transaksi</p>
      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        <div className="bg-[#1A1613] text-[#F7F1E6] rounded-2xl p-5">
          <p className="text-xs text-[#C89F73] mb-1">Total Omzet</p>
          <p className="font-display font-bold text-3xl">{rupiah(totalOmzet)}</p>
        </div>
        <div className="bg-white border border-[#C89F73]/30 rounded-2xl p-5">
          <p className="text-xs text-[#4B2E2B]/60 mb-1">Total Transaksi</p>
          <p className="font-display font-bold text-3xl text-[#4B2E2B]">{totalTrx}</p>
        </div>
      </div>
      <h3 className="font-semibold text-sm text-[#4B2E2B]/70 uppercase tracking-wide mb-2">Menu Terlaris</h3>
      <div className="bg-white rounded-2xl border border-[#C89F73]/30 divide-y divide-[#C89F73]/15">
        {topMenu.length === 0 && <p className="px-4 py-3 text-xs text-[#4B2E2B]/40">Belum ada data penjualan.</p>}
        {topMenu.map(([name, qty], idx) => (
          <div key={name} className="flex items-center justify-between px-4 py-3">
            <span className="text-sm font-medium">{idx + 1}. {name}</span>
            <span className="text-sm text-[#C89F73] font-bold">{qty} terjual</span>
          </div>
        ))}
      </div>
    </div>
  );
}
