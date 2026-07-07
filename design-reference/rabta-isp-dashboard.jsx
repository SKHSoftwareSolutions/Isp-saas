import React, { useState, useMemo } from "react";
import {
  LayoutDashboard, Users, FileText, Wifi, Search, ChevronLeft,
  Send, Ban, RotateCcw, Eye, CheckCircle2, AlertTriangle, Clock,
  Router, Zap, TrendingUp, Wallet, CalendarClock, UserCheck,
  MessageCircle, Phone, MapPin, Settings, LogOut, Plus, Check, X,
  UserPlus, Banknote
} from "lucide-react";

/* ---------------------------------- theme ---------------------------------- */

const T = {
  teal: "#0E5E56",
  tealDark: "#0A453F",
  tealTint: "#E4EFED",
  ink: "#122421",
  sub: "#5B6E6A",
  bg: "#F4F7F6",
  line: "#E2E9E7",
  card: "#FFFFFF",
  green: "#15803D", greenBg: "#DCFCE7",
  amber: "#B45309", amberBg: "#FEF3C7",
  red: "#B91C1C", redBg: "#FEE2E2",
  blue: "#1D4ED8", blueBg: "#DBEAFE",
};

const fontDisplay = { fontFamily: "'Bricolage Grotesque', sans-serif" };
const fontBody = { fontFamily: "'Instrument Sans', sans-serif" };
const nums = { fontVariantNumeric: "tabular-nums" };

const rs = (n) => "Rs " + Number(n).toLocaleString("en-PK");

/* ---------------------------------- data ---------------------------------- */

const PACKAGES = {
  basic:    { name: "10 Mbps Basic",     fee: 1500 },
  home:     { name: "20 Mbps Home",      fee: 2500 },
  homePlus: { name: "30 Mbps Home Plus", fee: 3500 },
  business: { name: "50 Mbps Business",  fee: 5000 },
  fiber:    { name: "100 Mbps Fiber Pro", fee: 8000 },
};

const AREAS = ["Johar Town", "Wapda Town", "Model Town", "Gulberg III", "DHA Phase 5", "Samanabad"];
const AREA_ROUTER = {
  "Johar Town": "RTR-JT-01", "Wapda Town": "RTR-WT-02", "Model Town": "RTR-MT-03",
  "Gulberg III": "RTR-GB-04", "DHA Phase 5": "RTR-DH-05", "Samanabad": "RTR-SM-06",
};

/* Clients can either use a preset PACKAGES key (seed data) or carry their own
   custom speed/price/address (new clients added via the SaaS-wide form).
   These helpers read the right source so the rest of the app doesn't care which. */
const pkgLabel = (c) =>
  c.speedMbps ? `${c.speedMbps} Mbps` : (PACKAGES[c.pkg] ? PACKAGES[c.pkg].name : "Custom plan");
const pkgFee = (c) =>
  c.price != null ? c.price : (PACKAGES[c.pkg] ? PACKAGES[c.pkg].fee : 0);
const clientAddress = (c) => c.address || c.area || "—";
const formatClientId = (id) => `RBT-${String(id).padStart(5, "0")}`;
const formatCnic = (digits) =>
  digits && digits.length === 13 ? `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}` : digits || "—";

const slugify = (name) =>
  name.trim().toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/).filter(Boolean).join(".") || "client";
const randomDigits = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");
const randomPassword = () => {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
};

const INITIAL_CLIENTS = [
  { id: 1,  name: "Ahmed Raza",      area: "Johar Town",   phone: "0300-4571122", pkg: "home",     status: "Active",    due: "5 Jul 2026",  router: "RTR-JT-01", onu: "ONU-4412", joined: "Mar 2024" },
  { id: 2,  name: "Bilal Khan",      area: "Wapda Town",   phone: "0321-8834501", pkg: "basic",    status: "Suspended", due: "28 Jun 2026", router: "RTR-WT-02", onu: "ONU-2098", joined: "Aug 2023" },
  { id: 3,  name: "Ayesha Siddiqui", area: "Model Town",   phone: "0333-2210984", pkg: "homePlus", status: "Active",    due: "8 Jul 2026",  router: "RTR-MT-03", onu: "ONU-3157", joined: "Jan 2025" },
  { id: 4,  name: "Muhammad Usman",  area: "Gulberg III",  phone: "0345-7761230", pkg: "business", status: "Overdue",   due: "1 Jul 2026",  router: "RTR-GB-04", onu: "ONU-5501", joined: "Nov 2022" },
  { id: 5,  name: "Fatima Noor",     area: "Johar Town",   phone: "0302-9915647", pkg: "home",     status: "Active",    due: "10 Jul 2026", router: "RTR-JT-01", onu: "ONU-4433", joined: "Jun 2024" },
  { id: 6,  name: "Zain Malik",      area: "DHA Phase 5",  phone: "0311-4402318", pkg: "fiber",    status: "Active",    due: "6 Jul 2026",  router: "RTR-DH-05", onu: "ONU-7720", joined: "Feb 2023" },
  { id: 7,  name: "Hassan Ali",      area: "Samanabad",    phone: "0334-6673302", pkg: "basic",    status: "Overdue",   due: "30 Jun 2026", router: "RTR-SM-06", onu: "ONU-1284", joined: "Sep 2024" },
  { id: 8,  name: "Sana Tariq",      area: "Model Town",   phone: "0322-5540019", pkg: "home",     status: "Active",    due: "12 Jul 2026", router: "RTR-MT-03", onu: "ONU-3190", joined: "Apr 2025" },
  { id: 9,  name: "Imran Qureshi",   area: "Gulberg III",  phone: "0301-7789034", pkg: "business", status: "Active",    due: "7 Jul 2026",  router: "RTR-GB-04", onu: "ONU-5544", joined: "Dec 2023" },
  { id: 10, name: "Rabia Shahzad",   area: "Wapda Town",   phone: "0336-2201458", pkg: "home",     status: "Overdue",   due: "29 Jun 2026", router: "RTR-WT-02", onu: "ONU-2144", joined: "Jul 2024" },
  { id: 11, name: "Kamran Javed",    area: "Johar Town",   phone: "0304-8812760", pkg: "homePlus", status: "Active",    due: "9 Jul 2026",  router: "RTR-JT-01", onu: "ONU-4470", joined: "Oct 2024" },
  { id: 12, name: "Nadia Hussain",   area: "DHA Phase 5",  phone: "0325-4437891", pkg: "fiber",    status: "Active",    due: "4 Jul 2026",  router: "RTR-DH-05", onu: "ONU-7738", joined: "May 2023" },
];

const REVENUE = [
  { m: "Jan", v: 352000 }, { m: "Feb", v: 368000 }, { m: "Mar", v: 361000 },
  { m: "Apr", v: 389000 }, { m: "May", v: 402000 }, { m: "Jun", v: 412500 },
];

const INITIAL_ACTIVITY = [
  { icon: "paid",    text: "Ahmed Raza paid Rs 2,500 — June invoice cleared", time: "12 min ago" },
  { icon: "remind",  text: "Payment reminder sent to Rabia Shahzad on WhatsApp", time: "40 min ago" },
  { icon: "suspend", text: "Bilal Khan suspended for non-payment (32 days overdue)", time: "2 hrs ago" },
  { icon: "paid",    text: "Zain Malik paid Rs 8,000 — Fiber Pro renewed", time: "5 hrs ago" },
  { icon: "new",     text: "New client Sana Tariq connected on RTR-MT-03", time: "Yesterday" },
];

const ROUTERS = [
  { id: "RTR-JT-01", model: "MikroTik hEX S",   area: "Johar Town",  online: true,  sync: "2 min ago", clients: 64, uptime: "41 days" },
  { id: "RTR-WT-02", model: "MikroTik RB2011",  area: "Wapda Town",  online: true,  sync: "1 min ago", clients: 48, uptime: "17 days" },
  { id: "RTR-MT-03", model: "MikroTik hAP ac²", area: "Model Town",  online: true,  sync: "4 min ago", clients: 52, uptime: "63 days" },
  { id: "RTR-GB-04", model: "MikroTik CCR1009", area: "Gulberg III", online: true,  sync: "just now",  clients: 71, uptime: "89 days" },
  { id: "RTR-DH-05", model: "MikroTik hEX S",   area: "DHA Phase 5", online: false, sync: "3 hrs ago", clients: 38, uptime: "—" },
  { id: "RTR-SM-06", model: "MikroTik RB3011",  area: "Samanabad",   online: true,  sync: "6 min ago", clients: 45, uptime: "28 days" },
];

const WHATSAPP_LOGS = {
  default: (name) => [
    { from: "system", text: `Reminder: ${name.split(" ")[0]} sahab, your monthly internet bill is due. Please pay to avoid interruption. — Rabta Networks`, time: "1 Jul, 10:02 AM" },
    { from: "client", text: "Ok bhai, will pay by evening insha'Allah", time: "1 Jul, 11:45 AM" },
    { from: "system", text: "Thank you! You can pay via JazzCash 0300-1234567 or at our Johar Town office.", time: "1 Jul, 11:46 AM" },
  ],
  overdue: (name) => [
    { from: "system", text: `Reminder: ${name.split(" ")[0]} sahab, your bill was due on 1 Jul. Amount pending. — Rabta Networks`, time: "1 Jul, 10:02 AM" },
    { from: "system", text: "Second reminder: your payment is now 2 days overdue. Service may be paused after 7 days.", time: "3 Jul, 9:15 AM" },
    { from: "client", text: "Sorry for delay, salary comes on 5th. Will clear it then.", time: "3 Jul, 9:58 AM" },
  ],
  suspended: (name) => [
    { from: "system", text: `Reminder: ${name.split(" ")[0]} sahab, your bill is 25 days overdue. Please clear dues to keep your connection.`, time: "23 Jun, 10:00 AM" },
    { from: "system", text: "Your connection has been paused due to non-payment. Pay your dues to reconnect the same day.", time: "28 Jun, 12:30 PM" },
    { from: "client", text: "I was out of city. Reconnect kar dein, I'll pay tomorrow morning.", time: "29 Jun, 8:12 PM" },
  ],
};

const genHistory = (client) => {
  const fee = pkgFee(client);
  const months = ["May 2026", "Apr 2026", "Mar 2026", "Feb 2026", "Jan 2026"];
  return months.map((m, i) => ({
    month: m,
    amount: fee,
    status: "Paid",
    date: `${3 + (client.id % 5)} ${m.split(" ")[0]} 2026`,
    method: i % 3 === 0 ? "Cash" : i % 3 === 1 ? "JazzCash" : "Bank transfer",
  }));
};

/* Invoices carry `paid` so partial payments are first-class */
const genInvoices = (clients) =>
  clients.map((c) => {
    const amount = pkgFee(c);
    let paid = 0;
    if (c.status === "Active" && c.id % 3 !== 0) paid = amount; // most active clients already paid July
    return {
      id: `INV-2607-${String(c.id).padStart(3, "0")}`,
      clientId: c.id, client: c.name, pkg: pkgLabel(c),
      amount, paid, issued: "1 Jul 2026", due: c.due,
      overdue: c.status === "Overdue" || c.status === "Suspended",
      method: paid ? "Cash" : null,
    };
  });

const invStatus = (inv) =>
  inv.paid >= inv.amount ? "Paid" : inv.paid > 0 ? "Partial" : inv.overdue ? "Overdue" : "Unpaid";

/* ------------------------------- small parts ------------------------------- */

const Badge = ({ status }) => {
  const map = {
    Active:    { bg: T.greenBg, fg: T.green },
    Paid:      { bg: T.greenBg, fg: T.green },
    Partial:   { bg: T.blueBg,  fg: T.blue },
    Overdue:   { bg: T.amberBg, fg: T.amber },
    Unpaid:    { bg: "#EEF2F1", fg: T.sub },
    Suspended: { bg: T.redBg,   fg: T.red },
  };
  const s = map[status] || map.Unpaid;
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap"
      style={{ background: s.bg, color: s.fg }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.fg }} />
      {status}
    </span>
  );
};

const Card = ({ children, className = "", style = {} }) => (
  <div className={`rounded-2xl bg-white ${className}`}
    style={{ border: `1px solid ${T.line}`, boxShadow: "0 1px 3px rgba(18,36,33,0.05)", ...style }}>
    {children}
  </div>
);

const Toast = ({ toast }) =>
  !toast ? null : (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-white max-w-[92vw]"
      style={{ background: T.ink, boxShadow: "0 8px 24px rgba(18,36,33,0.25)", ...fontBody }}>
      <Check size={16} style={{ color: "#6EE7B7" }} /> <span className="truncate">{toast}</span>
    </div>
  );

const Modal = ({ title, subtitle, onClose, children }) => (
  <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-6"
    style={{ background: "rgba(18,36,33,0.45)" }} onMouseDown={onClose}>
    <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl p-6 max-h-[92vh] overflow-y-auto"
      style={{ boxShadow: "0 20px 60px rgba(18,36,33,0.3)", ...fontBody }}
      onMouseDown={(e) => e.stopPropagation()}>
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold" style={{ ...fontDisplay, color: T.ink }}>{title}</h2>
          {subtitle && <p className="text-xs mt-0.5" style={{ color: T.sub }}>{subtitle}</p>}
        </div>
        <button onClick={onClose} aria-label="Close" className="p-2 rounded-lg hover:bg-gray-100 focus-visible:outline focus-visible:outline-2" style={{ color: T.sub, outlineColor: T.teal }}>
          <X size={18} />
        </button>
      </div>
      {children}
    </div>
  </div>
);

const Field = ({ label, children }) => (
  <label className="flex flex-col gap-1.5 text-sm">
    <span className="font-semibold" style={{ color: T.ink }}>{label}</span>
    {children}
  </label>
);

const inputCls = "w-full px-3.5 py-2.5 rounded-xl text-sm bg-white outline-none focus:ring-2";
const inputStyle = { border: `1px solid ${T.line}`, color: T.ink, "--tw-ring-color": T.teal };

/* ---------------------------- add client modal ----------------------------- */

const AddClientModal = ({ onClose, onSave }) => {
  const [f, setF] = useState({
    name: "", phone: "", cnic: "", address: "", city: "",
    speed: "20", price: "2500", due: "5 Aug 2026",
    username: "", password: "",
  });
  const [showPass, setShowPass] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const generateCredentials = () => {
    setF((cur) => ({
      ...cur,
      username: `${slugify(cur.name)}${randomDigits(3)}`,
      password: randomPassword(),
    }));
    setShowPass(true);
  };

  const speedNum = Number(f.speed);
  const priceNum = Number(f.price);
  const cnicDigits = f.cnic.replace(/\D/g, "");
  const valid =
    f.name.trim().length >= 3 &&
    f.phone.trim().length >= 7 &&
    cnicDigits.length === 13 &&
    f.address.trim().length >= 5 &&
    speedNum > 0 &&
    priceNum > 0 &&
    f.username.trim().length >= 3 &&
    f.password.trim().length >= 4;

  return (
    <Modal title="Add new client" subtitle="Creates the client and their first invoice — anywhere in Pakistan" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <Field label="Full name">
          <input className={inputCls} style={inputStyle} placeholder="e.g. Waqas Ahmed" value={f.name} onChange={set("name")} autoFocus />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Phone (WhatsApp)">
            <input className={inputCls} style={inputStyle} placeholder="03XX-XXXXXXX" value={f.phone} onChange={set("phone")} />
          </Field>
          <Field label="CNIC">
            <input className={inputCls} style={{ ...inputStyle, ...nums }} placeholder="42101-1234567-1" value={f.cnic} onChange={set("cnic")} maxLength={15} />
          </Field>
        </div>
        <Field label="Installation address">
          <textarea rows={2} className={inputCls + " resize-none"} style={inputStyle}
            placeholder="House / street, area, city — e.g. House 12-B, Satellite Town, Rawalpindi"
            value={f.address} onChange={set("address")} />
        </Field>
        <Field label="City (optional)">
          <input className={inputCls} style={inputStyle} placeholder="e.g. Rawalpindi" value={f.city} onChange={set("city")} />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Speed (Mbps)">
            <input type="number" min="1" className={inputCls} style={{ ...inputStyle, ...nums }} placeholder="e.g. 20" value={f.speed} onChange={set("speed")} />
          </Field>
          <Field label="Monthly price (Rs)">
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold" style={{ color: T.sub }}>Rs</span>
              <input type="number" min="1" className={inputCls + " pl-10"} style={{ ...inputStyle, ...nums }} placeholder="e.g. 2500" value={f.price} onChange={set("price")} />
            </div>
          </Field>
        </div>
        <Field label="First due date">
          <select className={inputCls} style={inputStyle} value={f.due} onChange={set("due")}>
            {["1 Aug 2026", "5 Aug 2026", "10 Aug 2026", "15 Aug 2026"].map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>

        <div className="rounded-xl p-4 flex flex-col gap-3" style={{ background: "#FAFCFB", border: `1px solid ${T.line}` }}>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sm" style={{ color: T.ink }}>PPPoE login (given to the client)</span>
            <button type="button" onClick={generateCredentials}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors hover:bg-teal-100 focus-visible:outline focus-visible:outline-2"
              style={{ background: T.tealTint, color: T.teal, outlineColor: T.teal }}>
              <RotateCcw size={13} /> Generate
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Username">
              <input className={inputCls} style={inputStyle} placeholder="e.g. waqas.ahmed201" value={f.username} onChange={set("username")} />
            </Field>
            <Field label="Password">
              <div className="relative">
                <input type={showPass ? "text" : "password"} className={inputCls + " pr-10"} style={inputStyle}
                  placeholder="e.g. Xk4mQ9tPav" value={f.password} onChange={set("password")} />
                <button type="button" onClick={() => setShowPass((s) => !s)} aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded focus-visible:outline focus-visible:outline-2"
                  style={{ color: T.sub, outlineColor: T.teal }}>
                  <Eye size={15} />
                </button>
              </div>
            </Field>
          </div>
        </div>

        <div className="rounded-xl px-4 py-3 text-xs flex items-center gap-2" style={{ background: T.tealTint, color: T.tealDark }}>
          <Router size={14} className="shrink-0" />
          Router and ONU ID will be auto-assigned once a technician logs the installation.
        </div>
        <div className="flex gap-3 pt-1">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-semibold focus-visible:outline focus-visible:outline-2"
            style={{ border: `1px solid ${T.line}`, color: T.sub, outlineColor: T.teal }}>Cancel</button>
          <button disabled={!valid} onClick={() => onSave({ ...f, speed: speedNum, price: priceNum, cnic: cnicDigits })}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: T.teal, outlineColor: T.teal }}>

            Add client
          </button>
        </div>
        {!valid && <p className="text-xs -mt-1" style={{ color: T.sub }}>Enter the client's name, phone, 13-digit CNIC, address, speed, price and PPPoE login to continue.</p>}
      </div>
    </Modal>
  );
};

/* ----------------------------- payment modal ------------------------------- */

const METHODS = ["Cash", "JazzCash", "EasyPaisa", "Bank transfer"];

const PaymentModal = ({ invoice, onClose, onSave }) => {
  const remaining = invoice.amount - invoice.paid;
  const [amount, setAmount] = useState(remaining);
  const [method, setMethod] = useState("Cash");
  const num = Number(amount) || 0;
  const valid = num > 0 && num <= remaining;
  const willBePartial = valid && num < remaining;

  const quick = [
    { label: `Full — ${rs(remaining)}`, val: remaining },
    { label: `Half — ${rs(Math.round(remaining / 2))}`, val: Math.round(remaining / 2) },
  ];

  return (
    <Modal title="Record payment" subtitle={`${invoice.client} · ${invoice.pkg} · ${invoice.id}`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="rounded-xl p-4 flex items-center justify-between" style={{ background: "#FAFCFB", border: `1px solid ${T.line}` }}>
          <div>
            <p className="text-xs" style={{ color: T.sub }}>Remaining on this invoice</p>
            <p className="text-xl font-bold" style={{ ...fontDisplay, ...nums, color: T.ink }}>{rs(remaining)}</p>
          </div>
          {invoice.paid > 0 && (
            <div className="text-right">
              <p className="text-xs" style={{ color: T.sub }}>Already paid</p>
              <p className="text-sm font-semibold" style={{ ...nums, color: T.blue }}>{rs(invoice.paid)} of {rs(invoice.amount)}</p>
            </div>
          )}
        </div>

        <Field label="Amount received">
          <div className="flex gap-2 mb-2">
            {quick.map((q) => (
              <button key={q.label} onClick={() => setAmount(q.val)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2"
                style={{
                  background: num === q.val ? T.teal : T.tealTint,
                  color: num === q.val ? "#fff" : T.tealDark,
                  outlineColor: T.teal, ...nums,
                }}>
                {q.label}
              </button>
            ))}
          </div>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold" style={{ color: T.sub }}>Rs</span>
            <input type="number" min="1" max={remaining} value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={inputCls + " pl-10"} style={{ ...inputStyle, ...nums }} />
          </div>
        </Field>

        <Field label="Payment method">
          <div className="grid grid-cols-2 gap-2">
            {METHODS.map((m) => (
              <button key={m} onClick={() => setMethod(m)}
                className="py-2.5 rounded-xl text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2"
                style={{
                  background: method === m ? T.tealTint : "#fff",
                  border: `1px solid ${method === m ? T.teal : T.line}`,
                  color: method === m ? T.tealDark : T.sub,
                  outlineColor: T.teal,
                }}>
                {m}
              </button>
            ))}
          </div>
        </Field>

        {willBePartial && (
          <div className="rounded-xl px-4 py-3 text-xs flex items-center gap-2" style={{ background: T.blueBg, color: T.blue }}>
            <Banknote size={14} className="shrink-0" />
            Partial payment — <b style={nums}>{rs(remaining - num)}</b> will stay pending on this invoice.
          </div>
        )}
        {!valid && num > remaining && (
          <p className="text-xs" style={{ color: T.red }}>Amount can't be more than the remaining {rs(remaining)}.</p>
        )}

        <div className="flex gap-3 pt-1">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-semibold focus-visible:outline focus-visible:outline-2"
            style={{ border: `1px solid ${T.line}`, color: T.sub, outlineColor: T.teal }}>Cancel</button>
          <button disabled={!valid} onClick={() => onSave(num, method)}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ background: T.green, outlineColor: T.green }}>
            Record {valid ? rs(num) : "payment"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

/* --------------------------------- chart ---------------------------------- */

const RevenueChart = () => {
  const W = 560, H = 200, PAD = { l: 8, r: 8, t: 16, b: 28 };
  const min = 330000, max = 430000;
  const x = (i) => PAD.l + (i * (W - PAD.l - PAD.r)) / (REVENUE.length - 1);
  const y = (v) => PAD.t + (1 - (v - min) / (max - min)) * (H - PAD.t - PAD.b);
  const pts = REVENUE.map((d, i) => [x(i), y(d.v)]);
  const line = pts.map((p, i) => (i === 0 ? `M ${p[0]} ${p[1]}` : `L ${p[0]} ${p[1]}`)).join(" ");
  const area = `${line} L ${x(REVENUE.length - 1)} ${H - PAD.b} L ${x(0)} ${H - PAD.b} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Revenue trend, last 6 months">
      <defs>
        <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={T.teal} stopOpacity="0.22" />
          <stop offset="100%" stopColor={T.teal} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={PAD.l} x2={W - PAD.r} y1={PAD.t + f * (H - PAD.t - PAD.b)} y2={PAD.t + f * (H - PAD.t - PAD.b)}
          stroke={T.line} strokeDasharray="3 4" />
      ))}
      <path d={area} fill="url(#rev)" />
      <path d={line} fill="none" stroke={T.teal} strokeWidth="2.5" strokeLinecap="round" />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p[0]} cy={p[1]} r={i === pts.length - 1 ? 5 : 3.5} fill="#fff" stroke={T.teal} strokeWidth="2" />
          <text x={p[0]} y={H - 8} textAnchor="middle" fontSize="11" fill={T.sub} style={fontBody}>{REVENUE[i].m}</text>
        </g>
      ))}
      <text x={pts[pts.length - 1][0] - 6} y={pts[pts.length - 1][1] - 12} textAnchor="end" fontSize="12" fontWeight="700" fill={T.teal} style={{ ...fontBody, ...nums }}>
        Rs 412,500
      </text>
    </svg>
  );
};

/* ------------------------------ screen: home ------------------------------- */

const StatCard = ({ icon: Icon, label, value, hint, tone }) => (
  <Card className="p-5 flex flex-col gap-3">
    <div className="flex items-center justify-between">
      <span className="text-xs font-semibold uppercase" style={{ color: T.sub, letterSpacing: "0.07em" }}>{label}</span>
      <span className="w-8 h-8 rounded-lg flex items-center justify-center"
        style={{ background: tone === "warn" ? T.amberBg : T.tealTint }}>
        <Icon size={16} style={{ color: tone === "warn" ? T.amber : T.teal }} />
      </span>
    </div>
    <div>
      <div className="text-2xl font-bold" style={{ ...fontDisplay, ...nums, color: T.ink }}>{value}</div>
      <div className="text-xs mt-1" style={{ color: T.sub }}>{hint}</div>
    </div>
  </Card>
);

const ActivityIcon = ({ type }) => {
  const map = {
    paid:    { I: CheckCircle2,  bg: T.greenBg,  fg: T.green },
    partial: { I: Banknote,      bg: T.blueBg,   fg: T.blue },
    remind:  { I: Send,          bg: T.tealTint, fg: T.teal },
    suspend: { I: AlertTriangle, bg: T.redBg,    fg: T.red },
    new:     { I: UserCheck,     bg: T.tealTint, fg: T.teal },
  };
  const { I, bg, fg } = map[type] || map.remind;
  return (
    <span className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ background: bg }}>
      <I size={15} style={{ color: fg }} />
    </span>
  );
};

const Dashboard = ({ clients, invoices, activity, go }) => {
  const active = clients.filter((c) => c.status === "Active").length;
  const overdueClients = clients.filter((c) => c.status === "Overdue");
  const pending = invoices.reduce((s, i) => s + (i.amount - i.paid), 0);
  const collected = invoices.reduce((s, i) => s + i.paid, 0);
  const dueThisWeek = clients.filter((c) => c.due.includes("Jul") && parseInt(c.due) <= 10 && c.status === "Active").length;

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl p-6 md:p-8 text-white relative overflow-hidden"
        style={{ background: `linear-gradient(120deg, ${T.tealDark} 0%, ${T.teal} 70%)` }}>
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full opacity-10" style={{ background: "#fff" }} />
        <div className="absolute -right-2 top-16 w-32 h-32 rounded-full opacity-10" style={{ background: "#fff" }} />
        <p className="text-sm opacity-80" style={fontBody}>Assalam-o-Alaikum, Imran sahab · Friday, 3 July 2026</p>
        <h1 className="mt-2 text-2xl md:text-[28px] leading-snug font-semibold max-w-2xl" style={fontDisplay}>
          You've collected <span style={nums}>{rs(collected + 380000)}</span> so far this month.
          {" "}{rs(pending)} is still pending across {invoices.filter((i) => i.paid < i.amount).length} invoices.
        </h1>
        <button onClick={() => go("clients", { filter: "Overdue" })}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-white transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          style={{ color: T.tealDark, ...fontBody }}>
          Review overdue clients <ChevronLeft size={15} className="rotate-180" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Active clients" value={active + 306} hint="+12 since last month" />
        <StatCard icon={Wallet} label="Collected this month" value={rs(collected + 380000)} hint="July collection so far" />
        <StatCard icon={AlertTriangle} label="Pending amount" value={rs(pending)} hint={`${overdueClients.length} clients overdue`} tone="warn" />
        <StatCard icon={CalendarClock} label="Due this week" value={dueThisWeek + 24} hint="Reminders scheduled for Monday" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Card className="p-6 lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-base" style={{ ...fontDisplay, color: T.ink }}>Revenue trend</h2>
              <p className="text-xs mt-0.5" style={{ color: T.sub }}>Last 6 months · collections in PKR</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
              style={{ background: T.greenBg, color: T.green }}>
              <TrendingUp size={13} /> +17% vs Jan
            </span>
          </div>
          <RevenueChart />
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="font-semibold text-base mb-1" style={{ ...fontDisplay, color: T.ink }}>Recent activity</h2>
          <p className="text-xs mb-4" style={{ color: T.sub }}>Payments, reminders and connection changes</p>
          <ul className="flex flex-col">
            {activity.slice(0, 7).map((a, i) => (
              <li key={i} className="flex gap-3 py-3" style={{ borderTop: i ? `1px solid ${T.line}` : "none" }}>
                <ActivityIcon type={a.icon} />
                <div className="min-w-0">
                  <p className="text-sm leading-snug" style={{ color: T.ink }}>{a.text}</p>
                  <p className="text-xs mt-0.5" style={{ color: T.sub }}>{a.time}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
};

/* ----------------------------- screen: clients ----------------------------- */

const ClientsScreen = ({ clients, invoices, go, onSuspend, onRemind, onOpenPay, onOpenAdd, initialFilter }) => {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState(initialFilter || "All");
  const filters = ["All", "Active", "Overdue", "Suspended"];

  const balanceOf = (id) => {
    const inv = invoices.find((i) => i.clientId === id);
    return inv ? inv.amount - inv.paid : 0;
  };

  const rows = useMemo(
    () =>
      clients.filter(
        (c) =>
          (filter === "All" || c.status === filter) &&
          (c.name.toLowerCase().includes(q.toLowerCase()) ||
            clientAddress(c).toLowerCase().includes(q.toLowerCase()) ||
            pkgLabel(c).toLowerCase().includes(q.toLowerCase()))
      ),
    [clients, q, filter]
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: T.sub }} />
          <input value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, area or package…"
            className={inputCls + " pl-10"} style={inputStyle} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {filters.map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className="px-3.5 py-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2"
              style={{
                background: filter === f ? T.teal : "#fff",
                color: filter === f ? "#fff" : T.sub,
                border: `1px solid ${filter === f ? T.teal : T.line}`,
                outlineColor: T.teal,
              }}>
              {f}
            </button>
          ))}
          <button onClick={onOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ background: T.teal, outlineColor: T.teal }}>
            <UserPlus size={15} /> Add client
          </button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: 900 }}>
            <thead>
              <tr style={{ background: "#FAFCFB", borderBottom: `1px solid ${T.line}` }}>
                {["ID", "Client", "Package", "Monthly fee", "Balance", "Status", "Due date", "Actions"].map((h) => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold uppercase"
                    style={{ color: T.sub, letterSpacing: "0.06em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const bal = balanceOf(c.id);
                const inv = invoices.find((i) => i.clientId === c.id);
                const partial = inv && inv.paid > 0 && inv.paid < inv.amount;
                return (
                  <tr key={c.id} className="hover:bg-[#FAFCFB] transition-colors" style={{ borderBottom: `1px solid ${T.line}` }}>
                    <td className="px-5 py-4 font-mono text-xs" style={{ color: T.sub }}>{formatClientId(c.id)}</td>
                    <td className="px-5 py-4">
                      <button onClick={() => go("detail", { id: c.id })} className="text-left focus-visible:outline focus-visible:outline-2 rounded" style={{ outlineColor: T.teal }}>
                        <div className="font-semibold" style={{ color: T.ink }}>{c.name}</div>
                        <div className="text-xs mt-0.5 flex items-center gap-1" style={{ color: T.sub }}>
                          <MapPin size={11} /> <span className="truncate max-w-[220px]">{clientAddress(c)}</span>
                        </div>
                      </button>
                    </td>
                    <td className="px-5 py-4" style={{ color: T.ink }}>{pkgLabel(c)}</td>
                    <td className="px-5 py-4 font-semibold" style={{ ...nums, color: T.ink }}>{rs(pkgFee(c))}</td>
                    <td className="px-5 py-4" style={nums}>
                      {bal === 0 ? (
                        <span className="text-xs font-semibold" style={{ color: T.green }}>Cleared</span>
                      ) : (
                        <div>
                          <span className="font-semibold" style={{ color: partial ? T.blue : T.amber }}>{rs(bal)}</span>
                          {partial && <div className="text-[11px]" style={{ color: T.sub }}>of {rs(inv.amount)}</div>}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4"><Badge status={partial && c.status === "Active" ? "Partial" : c.status} /></td>
                    <td className="px-5 py-4" style={{ ...nums, color: c.status === "Overdue" ? T.amber : T.sub }}>{c.due}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        {bal > 0 && (
                          <button title="Record payment" onClick={() => onOpenPay(c.id)}
                            className="p-2 rounded-lg transition-colors hover:bg-green-50 focus-visible:outline focus-visible:outline-2"
                            style={{ color: T.green, outlineColor: T.green }}>
                            <Banknote size={16} />
                          </button>
                        )}
                        <button title={c.status === "Suspended" ? "Reconnect" : "Suspend"} onClick={() => onSuspend(c.id)}
                          className="p-2 rounded-lg transition-colors hover:bg-red-50 focus-visible:outline focus-visible:outline-2"
                          style={{ color: c.status === "Suspended" ? T.green : T.red, outlineColor: T.teal }}>
                          {c.status === "Suspended" ? <RotateCcw size={16} /> : <Ban size={16} />}
                        </button>
                        <button title="Send reminder" onClick={() => onRemind(c.name)}
                          className="p-2 rounded-lg transition-colors hover:bg-teal-50 focus-visible:outline focus-visible:outline-2"
                          style={{ color: T.teal, outlineColor: T.teal }}>
                          <Send size={16} />
                        </button>
                        <button title="View details" onClick={() => go("detail", { id: c.id })}
                          className="p-2 rounded-lg transition-colors hover:bg-teal-50 focus-visible:outline focus-visible:outline-2"
                          style={{ color: T.sub, outlineColor: T.teal }}>
                          <Eye size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm" style={{ color: T.sub }}>
                    No clients match "{q}". Try a different name, or add them as a new client.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="text-xs" style={{ color: T.sub }}>Showing {rows.length} of {clients.length} clients · click a name to open the full profile</p>
    </div>
  );
};

/* --------------------------- screen: client detail -------------------------- */

const ClientDetail = ({ client, invoices, go, onSuspend, onRemind, onOpenPay }) => {
  const history = genHistory(client);
  const inv = invoices.find((i) => i.clientId === client.id);
  const bal = inv ? inv.amount - inv.paid : 0;
  const log =
    client.status === "Suspended" ? WHATSAPP_LOGS.suspended(client.name)
    : client.status === "Overdue" ? WHATSAPP_LOGS.overdue(client.name)
    : WHATSAPP_LOGS.default(client.name);
  const suspended = client.status === "Suspended";

  return (
    <div className="flex flex-col gap-5">
      <button onClick={() => go("clients")} className="inline-flex items-center gap-1.5 text-sm font-medium self-start focus-visible:outline focus-visible:outline-2 rounded px-1"
        style={{ color: T.teal, outlineColor: T.teal }}>
        <ChevronLeft size={16} /> Back to clients
      </button>

      <Card className="p-6 flex flex-col md:flex-row md:items-center gap-5 justify-between">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold text-white shrink-0"
            style={{ background: T.teal, ...fontDisplay }}>
            {client.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
          </div>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold" style={{ ...fontDisplay, color: T.ink }}>{client.name}</h1>
              <span className="text-xs font-mono px-2 py-0.5 rounded-md" style={{ background: T.tealTint, color: T.tealDark }}>{formatClientId(client.id)}</span>
              <Badge status={inv && inv.paid > 0 && inv.paid < inv.amount && client.status === "Active" ? "Partial" : client.status} />
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-sm" style={{ color: T.sub }}>
              <span className="inline-flex items-center gap-1"><Phone size={13} /> {client.phone}</span>
              <span className="inline-flex items-center gap-1"><MapPin size={13} /> {clientAddress(client)}</span>
              {client.cnic && <span>CNIC {formatCnic(client.cnic)}</span>}
              <span>Client since {client.joined}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2.5 flex-wrap">
          {bal > 0 && (
            <button onClick={() => onOpenPay(client.id)}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 text-white transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ background: T.green, outlineColor: T.green }}>
              <Banknote size={15} /> Record payment
            </button>
          )}
          <button onClick={() => onRemind(client.name)}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 bg-white transition-colors hover:bg-teal-50 focus-visible:outline focus-visible:outline-2"
            style={{ border: `1px solid ${T.line}`, color: T.teal, outlineColor: T.teal }}>
            <Send size={15} /> Send reminder
          </button>
          <button onClick={() => onSuspend(client.id)}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 text-white transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ background: suspended ? T.green : T.red, outlineColor: suspended ? T.green : T.red }}>
            {suspended ? <><RotateCcw size={15} /> Reconnect client</> : <><Ban size={15} /> Suspend client</>}
          </button>
        </div>
      </Card>

      {bal > 0 && inv && (
        <div className="rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between"
          style={{ background: inv.paid > 0 ? T.blueBg : T.amberBg }}>
          <p className="text-sm font-medium" style={{ color: inv.paid > 0 ? T.blue : T.amber }}>
            {inv.paid > 0
              ? <>Partial payment received — <b style={nums}>{rs(inv.paid)}</b> paid, <b style={nums}>{rs(bal)}</b> still pending on {inv.id}.</>
              : <><b style={nums}>{rs(bal)}</b> pending on invoice {inv.id}, due {inv.due}.</>}
          </p>
          <button onClick={() => onOpenPay(client.id)}
            className="self-start sm:self-auto px-4 py-2 rounded-lg text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ background: inv.paid > 0 ? T.blue : T.amber, outlineColor: T.teal }}>
            Record payment
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-6">
          <h2 className="font-semibold mb-4" style={{ ...fontDisplay, color: T.ink }}>Connection details</h2>
          {[
            ["Client ID", formatClientId(client.id)],
            ["CNIC", formatCnic(client.cnic)],
            ["Package", pkgLabel(client)],
            ["Monthly fee", rs(pkgFee(client))],
            ["Router", client.router],
            ["ONU / device ID", client.onu],
            ["IP assignment", `192.168.${10 + (client.id % 40)}.${40 + (client.id * 3) % 200} (PPPoE)`],
            ["Next due date", client.due],
          ].map(([k, v], i) => (
            <div key={k} className="flex justify-between py-2.5 text-sm" style={{ borderTop: i ? `1px solid ${T.line}` : "none" }}>
              <span style={{ color: T.sub }}>{k}</span>
              <span className="font-semibold text-right" style={{ ...nums, color: T.ink }}>{v}</span>
            </div>
          ))}
          {(client.username || client.password) && (
            <div className="mt-4 rounded-xl p-4" style={{ background: T.tealTint }}>
              <p className="text-xs font-semibold mb-2" style={{ color: T.tealDark }}>PPPoE login given to client</p>
              <div className="flex justify-between text-sm py-1">
                <span style={{ color: T.tealDark }}>Username</span>
                <span className="font-mono font-semibold" style={{ color: T.ink }}>{client.username || "—"}</span>
              </div>
              <div className="flex justify-between text-sm py-1">
                <span style={{ color: T.tealDark }}>Password</span>
                <span className="font-mono font-semibold" style={{ color: T.ink }}>{client.password || "—"}</span>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="font-semibold mb-4" style={{ ...fontDisplay, color: T.ink }}>Payment history</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" style={{ minWidth: 480 }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${T.line}` }}>
                  {["Month", "Amount", "Status", "Paid on", "Method"].map((h) => (
                    <th key={h} className="text-left pb-2.5 text-xs font-semibold uppercase" style={{ color: T.sub, letterSpacing: "0.06em" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {inv && (
                  <tr style={{ borderBottom: `1px solid ${T.line}`, background: "#FAFCFB" }}>
                    <td className="py-3 pl-2 font-medium" style={{ color: T.ink }}>Jul 2026 (current)</td>
                    <td className="py-3" style={{ ...nums, color: T.ink }}>
                      {inv.paid > 0 && inv.paid < inv.amount ? `${rs(inv.paid)} / ${rs(inv.amount)}` : rs(inv.amount)}
                    </td>
                    <td className="py-3"><Badge status={invStatus(inv)} /></td>
                    <td className="py-3" style={{ ...nums, color: T.sub }}>{inv.paid > 0 ? "3 Jul 2026" : "—"}</td>
                    <td className="py-3" style={{ color: T.sub }}>{inv.method || "—"}</td>
                  </tr>
                )}
                {history.map((p) => (
                  <tr key={p.month} style={{ borderBottom: `1px solid ${T.line}` }}>
                    <td className="py-3 pl-2 font-medium" style={{ color: T.ink }}>{p.month}</td>
                    <td className="py-3" style={{ ...nums, color: T.ink }}>{rs(p.amount)}</td>
                    <td className="py-3"><Badge status={p.status} /></td>
                    <td className="py-3" style={{ ...nums, color: T.sub }}>{p.date}</td>
                    <td className="py-3" style={{ color: T.sub }}>{p.method}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "#DCF8C6" }}>
            <MessageCircle size={16} style={{ color: "#128C7E" }} />
          </span>
          <div>
            <h2 className="font-semibold" style={{ ...fontDisplay, color: T.ink }}>WhatsApp log</h2>
            <p className="text-xs" style={{ color: T.sub }}>Reminders sent from Rabta and replies from {client.name.split(" ")[0]}</p>
          </div>
        </div>
        <div className="rounded-xl p-4 md:p-6 flex flex-col gap-3" style={{ background: "#EFEAE2" }}>
          {log.map((m, i) => (
            <div key={i} className={`max-w-[85%] md:max-w-[65%] rounded-xl px-3.5 py-2.5 text-sm shadow-sm ${m.from === "system" ? "self-end" : "self-start"}`}
              style={{
                background: m.from === "system" ? "#D9FDD3" : "#FFFFFF",
                color: "#111B21",
                borderTopRightRadius: m.from === "system" ? 4 : 12,
                borderTopLeftRadius: m.from === "client" ? 4 : 12,
              }}>
              <p className="leading-snug">{m.text}</p>
              <p className="text-[10px] mt-1 text-right" style={{ color: "#667781", ...nums }}>{m.time}{m.from === "system" ? " ✓✓" : ""}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

/* ----------------------------- screen: billing ----------------------------- */

const BillingScreen = ({ invoices, onOpenPay, onRemind, onGenerate }) => {
  const [filter, setFilter] = useState("All");
  const filters = ["All", "Paid", "Partial", "Unpaid", "Overdue"];
  const rows = invoices.filter((i) => filter === "All" || invStatus(i) === filter);
  const collected = invoices.reduce((s, i) => s + i.paid, 0);
  const pending = invoices.reduce((s, i) => s + (i.amount - i.paid), 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex gap-2 flex-wrap">
          {filters.map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className="px-3.5 py-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2"
              style={{
                background: filter === f ? T.teal : "#fff",
                color: filter === f ? "#fff" : T.sub,
                border: `1px solid ${filter === f ? T.teal : T.line}`,
                outlineColor: T.teal,
              }}>
              {f}
            </button>
          ))}
        </div>
        <button onClick={onGenerate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ background: T.teal, outlineColor: T.teal }}>
          <Plus size={15} /> Generate invoices for July
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase" style={{ color: T.sub, letterSpacing: "0.07em" }}>Collected</p>
          <p className="text-2xl font-bold mt-1" style={{ ...fontDisplay, ...nums, color: T.green }}>{rs(collected)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase" style={{ color: T.sub, letterSpacing: "0.07em" }}>Still pending</p>
          <p className="text-2xl font-bold mt-1" style={{ ...fontDisplay, ...nums, color: T.amber }}>{rs(pending)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase" style={{ color: T.sub, letterSpacing: "0.07em" }}>Partial payments</p>
          <p className="text-2xl font-bold mt-1" style={{ ...fontDisplay, ...nums, color: T.blue }}>
            {invoices.filter((i) => invStatus(i) === "Partial").length} invoices
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: 920 }}>
            <thead>
              <tr style={{ background: "#FAFCFB", borderBottom: `1px solid ${T.line}` }}>
                {["Invoice", "Client", "Package", "Amount", "Due date", "Status", "Actions"].map((h) => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold uppercase" style={{ color: T.sub, letterSpacing: "0.06em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((inv) => {
                const st = invStatus(inv);
                return (
                  <tr key={inv.id} className="hover:bg-[#FAFCFB] transition-colors" style={{ borderBottom: `1px solid ${T.line}` }}>
                    <td className="px-5 py-4 font-mono text-xs" style={{ color: T.sub }}>{inv.id}</td>
                    <td className="px-5 py-4 font-semibold" style={{ color: T.ink }}>{inv.client}</td>
                    <td className="px-5 py-4" style={{ color: T.sub }}>{inv.pkg}</td>
                    <td className="px-5 py-4 font-semibold" style={{ ...nums, color: T.ink }}>
                      {st === "Partial" ? (
                        <div>
                          <span style={{ color: T.blue }}>{rs(inv.paid)}</span>
                          <span className="text-xs font-normal" style={{ color: T.sub }}> of {rs(inv.amount)}</span>
                          <div className="mt-1.5 h-1.5 rounded-full w-24 overflow-hidden" style={{ background: T.line }}>
                            <div className="h-full rounded-full" style={{ background: T.blue, width: `${(inv.paid / inv.amount) * 100}%` }} />
                          </div>
                        </div>
                      ) : rs(inv.amount)}
                    </td>
                    <td className="px-5 py-4" style={{ ...nums, color: T.sub }}>{inv.due}</td>
                    <td className="px-5 py-4"><Badge status={st} /></td>
                    <td className="px-5 py-4">
                      <div className="flex gap-2">
                        {st !== "Paid" ? (
                          <>
                            <button onClick={() => onOpenPay(inv.clientId)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors hover:bg-green-100 focus-visible:outline focus-visible:outline-2 whitespace-nowrap"
                              style={{ background: T.greenBg, color: T.green, outlineColor: T.green }}>
                              Record payment
                            </button>
                            <button onClick={() => onRemind(inv.client)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors hover:bg-teal-100 focus-visible:outline focus-visible:outline-2 whitespace-nowrap"
                              style={{ background: T.tealTint, color: T.teal, outlineColor: T.teal }}>
                              Send reminder
                            </button>
                          </>
                        ) : (
                          <span className="text-xs inline-flex items-center gap-1" style={{ color: T.sub }}>
                            <CheckCircle2 size={13} style={{ color: T.green }} /> Cleared · {inv.method}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm" style={{ color: T.sub }}>
                    No {filter.toLowerCase()} invoices right now.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

/* ----------------------------- screen: network ----------------------------- */

const NetworkScreen = () => {
  const online = ROUTERS.filter((r) => r.online).length;
  return (
    <div className="flex flex-col gap-5">
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: T.tealTint }}>
            <Wifi size={18} style={{ color: T.teal }} />
          </span>
          <div>
            <p className="font-semibold" style={{ ...fontDisplay, color: T.ink }}>
              {online} of {ROUTERS.length} routers online
            </p>
            <p className="text-xs" style={{ color: T.sub }}>
              {ROUTERS.length - online === 0 ? "All areas connected — network looks healthy." : `${ROUTERS.length - online} router needs attention — clients in that area may be offline.`}
            </p>
          </div>
        </div>
        <span className="text-xs px-3 py-1.5 rounded-full font-semibold self-start sm:self-auto"
          style={{ background: T.amberBg, color: T.amber }}>
          DHA Phase 5 offline since 11:40 AM
        </span>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {ROUTERS.map((r) => (
          <Card key={r.id} className="p-5 flex flex-col gap-4" style={!r.online ? { border: `1px solid #FCA5A5` } : {}}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: r.online ? T.tealTint : T.redBg }}>
                  <Router size={18} style={{ color: r.online ? T.teal : T.red }} />
                </span>
                <div>
                  <p className="font-semibold text-sm" style={{ color: T.ink }}>{r.id}</p>
                  <p className="text-xs" style={{ color: T.sub }}>{r.model} · {r.area}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
                style={{ background: r.online ? T.greenBg : T.redBg, color: r.online ? T.green : T.red }}>
                <span className="relative flex w-1.5 h-1.5">
                  {r.online && <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60" style={{ background: T.green }} />}
                  <span className="relative inline-flex rounded-full w-1.5 h-1.5" style={{ background: r.online ? T.green : T.red }} />
                </span>
                {r.online ? "Online" : "Offline"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center rounded-xl py-3" style={{ background: "#FAFCFB", border: `1px solid ${T.line}` }}>
              <div>
                <p className="text-base font-bold" style={{ ...fontDisplay, ...nums, color: T.ink }}>{r.clients}</p>
                <p className="text-[11px]" style={{ color: T.sub }}>clients</p>
              </div>
              <div style={{ borderLeft: `1px solid ${T.line}`, borderRight: `1px solid ${T.line}` }}>
                <p className="text-base font-bold" style={{ ...fontDisplay, ...nums, color: T.ink }}>{r.uptime}</p>
                <p className="text-[11px]" style={{ color: T.sub }}>uptime</p>
              </div>
              <div>
                <p className="text-base font-bold inline-flex items-center gap-1 justify-center" style={{ ...fontDisplay, color: r.online ? T.ink : T.red }}>
                  <Clock size={13} style={{ color: T.sub }} />
                </p>
                <p className="text-[11px]" style={{ color: r.online ? T.sub : T.red }}>synced {r.sync}</p>
              </div>
            </div>
            {!r.online && (
              <button className="w-full py-2 rounded-lg text-sm font-semibold transition-colors hover:bg-red-100 focus-visible:outline focus-visible:outline-2"
                style={{ background: T.redBg, color: T.red, outlineColor: T.red }}>
                <Zap size={14} className="inline mr-1.5 -mt-0.5" />Retry connection
              </button>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
};

/* ---------------------------------- shell ---------------------------------- */

const NAV = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "clients", label: "Clients", icon: Users },
  { key: "billing", label: "Billing", icon: FileText },
  { key: "network", label: "Network", icon: Wifi },
];

const TITLES = {
  dashboard: ["Overview", "Everything happening in your network today"],
  clients: ["Clients", "Search, filter and manage your subscriber base"],
  detail: ["Client profile", "Connection, payments and message history"],
  billing: ["Billing & invoices", "Monthly invoices and collection status"],
  network: ["Network status", "Your MikroTik routers and connected agents"],
};

export default function RabtaISP() {
  const [screen, setScreen] = useState("dashboard");
  const [detailId, setDetailId] = useState(null);
  const [clientFilter, setClientFilter] = useState(null);
  const [clients, setClients] = useState(INITIAL_CLIENTS);
  const [invoices, setInvoices] = useState(() => genInvoices(INITIAL_CLIENTS));
  const [activity, setActivity] = useState(INITIAL_ACTIVITY);
  const [toast, setToast] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [payClientId, setPayClientId] = useState(null);

  const notify = (msg) => {
    setToast(msg);
    window.clearTimeout(notify._t);
    notify._t = window.setTimeout(() => setToast(null), 2800);
  };

  const logActivity = (icon, text) =>
    setActivity((a) => [{ icon, text, time: "Just now" }, ...a]);

  const go = (s, opts = {}) => {
    setScreen(s);
    if (opts.id) setDetailId(opts.id);
    setClientFilter(opts.filter || null);
  };

  const onSuspend = (id) => {
    setClients((cs) =>
      cs.map((c) => {
        if (c.id !== id) return c;
        const next = c.status === "Suspended" ? "Active" : "Suspended";
        notify(next === "Suspended" ? `${c.name} suspended — connection paused` : `${c.name} reconnected — back online`);
        logActivity(next === "Suspended" ? "suspend" : "new",
          next === "Suspended" ? `${c.name} suspended manually` : `${c.name} reconnected`);
        return { ...c, status: next };
      })
    );
  };

  const onRemind = (name) => {
    notify(`WhatsApp reminder sent to ${name}`);
    logActivity("remind", `Payment reminder sent to ${name} on WhatsApp`);
  };

  const onAddClient = (f) => {
    const id = Math.max(...clients.map((c) => c.id)) + 1;
    const address = [f.address.trim(), f.city.trim()].filter(Boolean).join(", ");
    const client = {
      id, name: f.name.trim(), address, phone: f.phone.trim(), cnic: f.cnic,
      speedMbps: f.speed, price: f.price,
      username: f.username.trim(), password: f.password.trim(),
      status: "Active", due: f.due, router: "Pending assignment",
      onu: `ONU-${8000 + id}`, joined: "Jul 2026",
    };
    setClients((cs) => [client, ...cs]);
    setInvoices((inv) => [{
      id: `INV-2607-${String(id).padStart(3, "0")}`,
      clientId: id, client: client.name, pkg: `${f.speed} Mbps`,
      amount: f.price, paid: 0, issued: "3 Jul 2026", due: f.due,
      overdue: false, method: null,
    }, ...inv]);
    setAddOpen(false);
    notify(`${client.name} added — PPPoE login "${client.username}" ready to share`);
    logActivity("new", `New client ${client.name} (${formatClientId(id)}) added at ${address}`);
  };

  const onRecordPayment = (amount, method) => {
    const inv = invoices.find((i) => i.clientId === payClientId);
    if (!inv) return;
    const newPaid = inv.paid + amount;
    const cleared = newPaid >= inv.amount;
    setInvoices((list) => list.map((i) => (i.id === inv.id ? { ...i, paid: newPaid, method } : i)));
    if (cleared) {
      setClients((cs) => cs.map((c) =>
        c.id === payClientId && (c.status === "Overdue" || c.status === "Suspended")
          ? { ...c, status: "Active" } : c));
    }
    setPayClientId(null);
    notify(cleared
      ? `${rs(amount)} recorded via ${method} — ${inv.client}'s invoice cleared`
      : `${rs(amount)} recorded via ${method} — ${rs(inv.amount - newPaid)} still pending`);
    logActivity(cleared ? "paid" : "partial", cleared
      ? `${inv.client} paid ${rs(amount)} via ${method} — invoice cleared`
      : `${inv.client} made a partial payment of ${rs(amount)} (${rs(inv.amount - newPaid)} pending)`);
  };

  const onGenerate = () => {
    const missing = clients.filter((c) => !invoices.some((i) => i.clientId === c.id));
    if (missing.length === 0) {
      notify("July invoices already generated for all clients");
      return;
    }
    setInvoices((inv) => [
      ...missing.map((c) => ({
        id: `INV-2607-${String(c.id).padStart(3, "0")}`,
        clientId: c.id, client: c.name, pkg: pkgLabel(c),
        amount: pkgFee(c), paid: 0, issued: "3 Jul 2026", due: c.due,
        overdue: false, method: null,
      })), ...inv]);
    notify(`${missing.length} invoices generated and queued on WhatsApp`);
  };

  const detailClient = clients.find((c) => c.id === detailId);
  const payInvoice = invoices.find((i) => i.clientId === payClientId);
  const [title, subtitle] = TITLES[screen];

  return (
    <div className="min-h-screen w-full" style={{ background: T.bg, ...fontBody, color: T.ink }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Instrument+Sans:wght@400;500;600;700&display=swap');
        * { -webkit-font-smoothing: antialiased; }
        input[type=number]::-webkit-inner-spin-button { opacity: 0.4; }
        @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
      `}</style>

      <div className="flex min-h-screen">
        <aside className="hidden md:flex flex-col w-60 shrink-0 p-4 gap-1 sticky top-0 h-screen"
          style={{ background: "#FFFFFF", borderRight: `1px solid ${T.line}` }}>
          <div className="flex items-center gap-2.5 px-2 py-3 mb-3">
            <span className="w-9 h-9 rounded-xl flex items-center justify-center text-white" style={{ background: T.teal }}>
              <Wifi size={18} />
            </span>
            <div>
              <p className="font-bold leading-none text-lg" style={fontDisplay}>Rabta</p>
              <p className="text-[11px] mt-0.5" style={{ color: T.sub }}>ISP management</p>
            </div>
          </div>

          {NAV.map(({ key, label, icon: Icon }) => {
            const isActive = screen === key || (key === "clients" && screen === "detail");
            return (
              <button key={key} onClick={() => go(key)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2"
                style={{
                  background: isActive ? T.tealTint : "transparent",
                  color: isActive ? T.tealDark : T.sub,
                  outlineColor: T.teal,
                }}>
                <Icon size={17} /> {label}
                {key === "network" && (
                  <span className="ml-auto w-2 h-2 rounded-full" style={{ background: T.red }} title="1 router offline" />
                )}
              </button>
            );
          })}

          <div className="mt-auto flex flex-col gap-1 pt-3" style={{ borderTop: `1px solid ${T.line}` }}>
            <button className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium focus-visible:outline focus-visible:outline-2" style={{ color: T.sub, outlineColor: T.teal }}>
              <Settings size={17} /> Settings
            </button>
            <div className="flex items-center gap-3 px-3 py-2.5">
              <span className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: T.tealDark }}>IA</span>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">Imran Aslam</p>
                <p className="text-[11px] truncate" style={{ color: T.sub }}>Rabta Networks, Lahore</p>
              </div>
              <LogOut size={15} className="ml-auto shrink-0" style={{ color: T.sub }} />
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          <div className="md:hidden flex items-center gap-1 px-3 py-2 overflow-x-auto sticky top-0 z-20"
            style={{ background: "#fff", borderBottom: `1px solid ${T.line}` }}>
            <span className="w-8 h-8 rounded-lg flex items-center justify-center text-white mr-1 shrink-0" style={{ background: T.teal }}>
              <Wifi size={15} />
            </span>
            {NAV.map(({ key, label }) => (
              <button key={key} onClick={() => go(key)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap"
                style={{
                  background: screen === key || (key === "clients" && screen === "detail") ? T.tealTint : "transparent",
                  color: screen === key || (key === "clients" && screen === "detail") ? T.tealDark : T.sub,
                }}>
                {label}
              </button>
            ))}
          </div>

          <div className="px-4 md:px-8 py-6 md:py-8 max-w-6xl mx-auto">
            <header className="mb-6">
              <h1 className="text-2xl md:text-3xl font-bold" style={{ ...fontDisplay, color: T.ink }}>{title}</h1>
              <p className="text-sm mt-1" style={{ color: T.sub }}>{subtitle}</p>
            </header>

            {screen === "dashboard" && <Dashboard clients={clients} invoices={invoices} activity={activity} go={go} />}
            {screen === "clients" && (
              <ClientsScreen clients={clients} invoices={invoices} go={go} onSuspend={onSuspend} onRemind={onRemind}
                onOpenPay={setPayClientId} onOpenAdd={() => setAddOpen(true)}
                initialFilter={clientFilter} key={clientFilter || "all"} />
            )}
            {screen === "detail" && detailClient && (
              <ClientDetail client={detailClient} invoices={invoices} go={go} onSuspend={onSuspend} onRemind={onRemind} onOpenPay={setPayClientId} />
            )}
            {screen === "billing" && (
              <BillingScreen invoices={invoices} onOpenPay={setPayClientId} onRemind={onRemind} onGenerate={onGenerate} />
            )}
            {screen === "network" && <NetworkScreen />}
          </div>
        </main>
      </div>

      {addOpen && <AddClientModal onClose={() => setAddOpen(false)} onSave={onAddClient} />}
      {payClientId && payInvoice && (
        <PaymentModal invoice={payInvoice} onClose={() => setPayClientId(null)} onSave={onRecordPayment} />
      )}
      <Toast toast={toast} />
    </div>
  );
}
