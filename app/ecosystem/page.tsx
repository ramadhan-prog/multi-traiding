"use client";
import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { Users, Gift, Smartphone, ShieldCheck, ArrowLeft } from "lucide-react";
import Link from "next/link";

const PRO_TRADERS = [
  { id: "tr-1", name: "DanzAlpha_Pro", pair: "BTC/USDT", winRate: "84%", roiPct: 142.5 },
  { id: "tr-2", name: "NusantaraWhale", pair: "SOL/USDT", winRate: "79%", roiPct: 98.2 },
];

export default function EcosystemPage() {
  const { idrBalance, kycStatus, referralCode, streakDays, copiedTraders, submitKyc, claimDailyCheckIn, redeemReferralCode, followProTrader, payDigitalBill } = useAppStore();
  const [tab, setTab] = useState<"COPY" | "REWARD" | "PAY" | "KYC">("COPY");
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copyAmount, setCopyAmount] = useState("50000");
  const [refInput, setRefInput] = useState("");
  const [billService, setBillService] = useState("Pulsa All Operator");
  const [billTarget, setBillTarget] = useState("");
  const [billNominal, setBillNominal] = useState("25000");
  const [kycName, setKycName] = useState("");
  const [kycNik, setKycNik] = useState("");

  return (
    <div className="p-4 max-w-md mx-auto space-y-4 pb-24 text-white">
      <div className="flex items-center justify-between">
        <Link href="/wallet" className="flex items-center gap-1.5 text-xs text-gray-400"><ArrowLeft className="w-4 h-4" /> Wallet</Link>
        <span className="text-xs text-emerald-400 font-bold">IDR: Rp {Math.round(idrBalance).toLocaleString("id-ID")}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-[#131822] border border-gray-800 text-[11px] font-bold">
        {[{ id: "COPY", label: "Copy", icon: Users }, { id: "REWARD", label: "Misi", icon: Gift }, { id: "PAY", label: "Triv Pay", icon: Smartphone }, { id: "KYC", label: "KYC", icon: ShieldCheck }].map((item) => (
          <button key={item.id} onClick={() => { setTab(item.id as any); setFeedback(null); }} className={`py-2 rounded-xl flex flex-col items-center gap-1 ${tab === item.id ? "bg-blue-600 text-white" : "text-gray-400"}`}>
            <item.icon className="w-3.5 h-3.5" /><span>{item.label}</span>
          </button>
        ))}
      </div>
      {feedback && <div className={`p-3 rounded-xl text-xs ${feedback.ok ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"}`}>{feedback.msg}</div>}
      {tab === "COPY" && (
        <section className="space-y-3">
          <input type="number" value={copyAmount} onChange={(e) => setCopyAmount(e.target.value)} placeholder="Modal Copy Trading (Min. Rp 20.000)" className="w-full px-3 py-2.5 rounded-xl bg-[#131822] border border-gray-800 text-xs" />
          {PRO_TRADERS.map((tr) => (
            <div key={tr.id} className="p-4 rounded-2xl bg-[#131822] border border-gray-800 flex items-center justify-between">
              <div><p className="font-bold text-sm">{tr.name}</p><p className="text-[11px] text-gray-400">{tr.pair} • Win {tr.winRate} • <span className="text-emerald-400 font-bold">+{tr.roiPct}%</span></p></div>
              <button onClick={() => { const r = followProTrader(tr.id, tr.name, tr.pair, Number(copyAmount), tr.roiPct); setFeedback({ ok: r.success, msg: r.message }); }} className="px-4 py-2 rounded-xl bg-blue-600 font-bold text-xs">Salin</button>
            </div>
          ))}
        </section>
      )}
      {tab === "REWARD" && (
        <section className="space-y-3 text-xs">
          <button onClick={() => { const r = claimDailyCheckIn(); setFeedback({ ok: r.success, msg: r.message }); }} className="w-full py-3 rounded-xl bg-amber-500 text-black font-extrabold">Klaim Check-In Harian (+Rp 1.500) • Streak {streakDays}x</button>
          <div className="p-4 rounded-2xl bg-[#131822] border border-gray-800 space-y-2">
            <p className="text-gray-400">Kode Referral Anda: <span className="text-blue-400 font-mono font-bold">{referralCode}</span></p>
            <input type="text" value={refInput} onChange={(e) => setRefInput(e.target.value.toUpperCase())} placeholder="Masukkan Kode Teman (MTR-XXXXX)" className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-gray-800 font-mono" />
            <button onClick={() => { const r = redeemReferralCode(refInput); setFeedback({ ok: r.success, msg: r.message }); }} className="w-full py-2.5 rounded-xl bg-blue-600 font-bold">Klaim Bonus Rp 5.000</button>
          </div>
        </section>
      )}
      {tab === "PAY" && (
        <section className="p-4 rounded-2xl bg-[#131822] border border-gray-800 space-y-3 text-xs">
          <select value={billService} onChange={(e) => setBillService(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-gray-800">
            <option value="Pulsa All Operator">Pulsa All Operator</option><option value="Token Listrik PLN">Token Listrik PLN</option><option value="Voucher Game">Voucher Game</option>
          </select>
          <input type="text" value={billTarget} onChange={(e) => setBillTarget(e.target.value)} placeholder="Nomor HP / ID Pelanggan" className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-gray-800" />
          <input type="number" value={billNominal} onChange={(e) => setBillNominal(e.target.value)} placeholder="Nominal (Rp)" className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-gray-800" />
          <button onClick={() => { const r = payDigitalBill(billService, billTarget, Number(billNominal)); setFeedback({ ok: r.success, msg: r.message }); }} className="w-full py-3 rounded-xl bg-emerald-600 font-bold">Bayar Tagihan</button>
        </section>
      )}
      {tab === "KYC" && (
        <section className="p-4 rounded-2xl bg-[#131822] border border-gray-800 space-y-3 text-xs">
          <p className="font-bold">Status KYC: <span className="text-amber-400">{kycStatus}</span></p>
          <input type="text" value={kycName} onChange={(e) => setKycName(e.target.value)} placeholder="Nama Lengkap KTP" className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-gray-800" />
          <input type="text" value={kycNik} onChange={(e) => setKycNik(e.target.value)} placeholder="NIK KTP" className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-gray-800" />
          <button onClick={() => { submitKyc(kycName, kycNik); setFeedback({ ok: true, msg: "Pengajuan KYC terkirim! ACC lewat /admin." }); }} className="w-full py-3 rounded-xl bg-blue-600 font-bold">Ajukan KYC</button>
        </section>
      )}
    </div>
  );
}
