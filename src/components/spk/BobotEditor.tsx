"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { updateBobot } from "@/features/spk/actions";
import { validateBobotTotal } from "@/features/spk/mapping";

interface BobotItem {
  code: string;
  name: string;
  weight: number;
  attribute: string;
}

export function BobotEditor({ criteria }: { criteria: BobotItem[] }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(criteria.map((c) => [c.code, String(c.weight)]))
  );
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const total = Object.values(values).reduce((acc, v) => acc + (parseFloat(v) || 0), 0);
  const totalValid = Math.abs(total - 1) <= 1e-9;

  // Auto-save: simpan otomatis 600ms setelah total bobot valid dan berubah
  const lastSavedRef = useRef<string | null>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      lastSavedRef.current = JSON.stringify(
        Object.fromEntries(criteria.map((c) => [c.code, c.weight]))
      );
      return;
    }

    const timer = setTimeout(() => {
      const weights = Object.fromEntries(
        Object.entries(values).map(([k, v]) => [k, parseFloat(v) || 0])
      );
      const check = validateBobotTotal(weights);
      if (!check.ok) return;
      const serialized = JSON.stringify(weights);
      if (serialized === lastSavedRef.current) return;

      setError("");
      setSaved(false);
      startTransition(async () => {
        const fd = new FormData();
        for (const [k, v] of Object.entries(weights)) fd.set(`bobot_${k}`, String(v));
        const res = await updateBobot(fd);
        if (!res.success) {
          setError(res.error ?? "Gagal menyimpan bobot.");
          return;
        }
        lastSavedRef.current = serialized;
        setSaved(true);
        router.refresh();
      });
    }, 600);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values]);

  if (criteria.length === 0) {
    return (
      <div className="bg-white border border-line rounded-2xl py-12 text-center max-w-xl">
        <p className="text-[14px] font-semibold text-ink-900">Belum ada kriteria</p>
        <p className="text-[13px] text-ink-500 mt-1">
          Bobot kosong karena kriteria belum diatur. Gunakan tombol "Pulihkan Default" di Beranda Modul.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-xl">
      <p className="text-[12px] text-ink-500">
        Bobot tersimpan otomatis saat total mencapai 1,0 (100%).
      </p>

      <div className="bg-white border border-line rounded-2xl overflow-hidden">
        <table className="w-full">
          <thead className="bg-surface-muted">
            <tr>
              {["Kode", "Kriteria", "Jenis", "Bobot"].map((h) => (
                <th key={h} className="px-3.5 py-2.5 text-left text-[11px] font-bold uppercase tracking-wider text-ink-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {criteria.map((c) => (
              <tr key={c.code}>
                <td className="px-3.5 py-2.5 text-[13px] font-semibold">{c.code}</td>
                <td className="px-3.5 py-2.5 text-[13px]">{c.name}</td>
                <td className="px-3.5 py-2.5">
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${c.attribute === "COST" ? "bg-[#FDEDF3] text-[#D14D8B]" : "bg-brand-100 text-brand-700"}`}>
                    {c.attribute}
                  </span>
                </td>
                <td className="px-3.5 py-2.5">
                  <input
                    type="number"
                    name={`bobot_${c.code}`}
                    min={0}
                    max={1}
                    step={0.05}
                    value={values[c.code]}
                    onChange={(e) => setValues({ ...values, [c.code]: e.target.value })}
                    required
                    aria-label={`Bobot ${c.name}`}
                    className="w-24 border border-line rounded-lg px-2.5 py-1.5 text-[13px] font-mono bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-brand-600"
                  />
                </td>
              </tr>
            ))}
            <tr className="bg-surface-tint">
              <td colSpan={3} className="px-3.5 py-2.5 text-[13px] font-bold">Total</td>
              <td className={`px-3.5 py-2.5 text-[13px] font-mono font-bold ${totalValid ? "text-eco" : "text-red-600"}`}>
                {total.toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {!totalValid && (
        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          Total bobot {total.toFixed(2)} — atur hingga tepat 1,0 (100%) agar tersimpan otomatis.
        </p>
      )}
      {error && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>
      )}
      {isPending && (
        <p className="text-[11px] text-ink-500 flex items-center gap-1.5">
          <Loader2 className="w-3 h-3 animate-spin" /> Menyimpan bobot...
        </p>
      )}
      {saved && !isPending && (
        <p className="text-xs text-eco bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
          Bobot tersimpan otomatis. Hasil perangkingan diperbarui.
        </p>
      )}
    </div>
  );
}
