"use client";
import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { ShieldCheck, Key, Coins, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function AdminDashboardPage() {
  const { treasuryPools, transactions, approveKyc, kycStatus } = useAppStore();
  const [adminPin, setAdminPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [nominalAcc, setNominalAcc] = useState("50000");
  const [generatedCode, setGeneratedCode] = useState("");

  const totalFeeCollected = Object.values(treasuryPools || {}).reduce((a, b) => a + b, 0);

  const handleGenerateLocalAcc = async () => {
    const res = await fetch("/api/admin/gen-acc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Number(nominalAcc), pin: adminPin }),
    });
    const data = await res.json();
    if (data.code) setGeneratedCode(data.code);
    else alert(data.error || "Gagal membuat kode.");
  };

  if (!unlocked) {
    return (
      <div className="p-6 max-w-md mx-auto min-h-screen flex flex-col justify-center space-y-4 text-white">
        <div className="p-5 rounded-3xl bg-[#131822] border border-blue-500/30 space-y-4 text-center">
          <ShieldCheck className="w-10 h-10 text-blue-400 mx-auto" />
          <h1 className="text-base font-extrabold">Panel Admin Multi Trading</h1>
          <p className="text-xs text-gray-400">Masukkan PIN Admin (default: 085251) untuk mengelola kas fee & Kode ACC.</p>
          <input
            type="password"
            value={adminPin}
            onChange={(e) => setAdminPin(e.target.value)}
            placeholder="PIN Admin"
            className="w-full px-4 py-3 rounded-xl bg-[#0B0E14] border border-gray-800 text-center text-sm text-white outline-none"
          />
          <button
            onClick={() => {
              if (adminPin === "085251") setUnlocked(true);
              else alert("PIN Admin salah!");
            }}
            className="w-full py-3 rounded-xl bg-blue-600 font-bold text-xs"
          >
            Buka Dashboard Admin
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-md mx-auto space-y-4 pb-24 text-white">
      <div className="flex items-center justify-between">
        <Link href="/wallet" className="flex items-center gap-1.5 text-xs text-gray-400">
          <ArrowLeft className="w-4 h-4" /> Kembali
        </Link>
        <h1 className="text-sm font-extrabold text-blue-400">ADMIN CONTROL PANEL</h1>
      </div>

      <section className="p-4 rounded-2xl bg-gradient-to-br from-[#162238] to-[#0D111A] border border-blue-500/30 space-y-2">
        <div className="flex items-center gap-2 text-xs text-blue-300">
          <Coins className="w-4 h-4" /> Total Pendapatan Fee Platform
        </div>
        <p className="text-2xl font-extrabold text-emerald-400">Rp {Math.round(totalFeeCollected).toLocaleString("id-ID")}</p>
        <div className="space-y-1 pt-2 border-t border-gray-800 text-[11px]">
          {Object.entries(treasuryPools || {}).map(([pool, val]) => (
            <div key={pool} className="flex justify-between text-gray-300">
              <span>{pool}</span>
              <span className="font-bold">Rp {Math.round(val).toLocaleString("id-ID")}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="p-4 rounded-2xl bg-[#131822] border border-gray-800 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-white">
          <Key className="w-4 h-4 text-amber-400" /> Generator Kode ACC Instan
        </div>
        <input
          type="number"
          value={nominalAcc}
          onChange={(e) => setNominalAcc(e.target.value)}
          placeholder="Nominal Rupiah (misal 50000)"
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white"
        />
        <button onClick={handleGenerateLocalAcc} className="w-full py-2.5 rounded-xl bg-emerald-600 font-bold text-xs">
          Buat Kode ACC Deposit
        </button>
        {generatedCode && (
          <div className="p-3 rounded-xl bg-[#0B0E14] border border-emerald-500/40 text-center space-y-1">
            <p className="text-[10px] text-gray-400">Salin dan kirim ke pengguna:</p>
            <p className="text-xs font-mono font-bold text-emerald-400 select-all">{generatedCode}</p>
          </div>
        )}
      </section>

      <section className="p-4 rounded-2xl bg-[#131822] border border-gray-800 flex items-center justify-between text-xs">
        <div>
          <p className="font-bold">Status KYC Akun Ini: <span className="text-amber-400">{kycStatus}</span></p>
          <p className="text-[11px] text-gray-400">Setujui verifikasi identitas pengguna</p>
        </div>
        <button onClick={approveKyc} className="px-3 py-2 rounded-xl bg-blue-600 font-bold">ACC KYC</button>
      </section>

      <section className="p-4 rounded-2xl bg-[#131822] border border-gray-800 space-y-2">
        <h2 className="text-xs font-bold text-gray-300">Log Transaksi Terakhir ({transactions.length})</h2>
        {transactions.slice(0, 10).map((t) => (
          <div key={t.id} className="flex justify-between text-[11px] py-1.5 border-b border-gray-800/70">
            <span>{t.type} - {t.asset}</span>
            <span className="font-bold text-gray-200">Rp {Math.round(t.totalIDR).toLocaleString("id-ID")}</span>
          </div>
        ))}
      </section>
    </div>
  );
}
