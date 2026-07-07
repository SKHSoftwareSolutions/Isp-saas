"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Wifi, Router as RouterIcon, Zap, Clock, Plus, Pencil } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/components/ui/useToast";
import { RouterModal } from "./RouterModal";
import { syncRouterAction } from "./actions";
import { timeAgo } from "@/lib/format";
import type { Router } from "@/data/routers";

export function NetworkClient({
  routers,
  clientCounts,
}: {
  routers: Router[];
  clientCounts: Record<string, number>;
}) {
  const router = useRouter();
  const { message, showToast } = useToast();
  const [modalFor, setModalFor] = useState<"new" | Router | null>(null);
  const [syncing, setSyncing] = useState<string | null>(null);

  const online = routers.filter((r) => r.online).length;
  const offline = routers.filter((r) => !r.online);

  const onSync = async (routerId: string) => {
    setSyncing(routerId);
    const result = await syncRouterAction(routerId);
    setSyncing(null);
    if (result.error) showToast(result.error);
    else showToast(result.message ?? "Synced");
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-5">
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-teal-tint">
            <Wifi size={18} className="text-teal" />
          </span>
          <div>
            <p className="font-semibold font-display text-ink">
              {online} of {routers.length} routers online
            </p>
            <p className="text-xs text-sub">
              {offline.length === 0 ? "All areas connected — network looks healthy." : `${offline.length} router${offline.length === 1 ? "" : "s"} need attention.`}
            </p>
          </div>
        </div>
        <button
          onClick={() => setModalFor("new")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-teal hover:-translate-y-0.5 transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
        >
          <Plus size={15} /> Add router
        </button>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {routers.map((r) => (
          <Card key={r.id} className={`p-5 flex flex-col gap-4 ${!r.online ? "!border-red-300" : ""}`}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${r.online ? "bg-teal-tint" : "bg-red-bg"}`}>
                  <RouterIcon size={18} className={r.online ? "text-teal" : "text-red"} />
                </span>
                <div>
                  <p className="font-semibold text-sm text-ink">{r.name}</p>
                  <p className="text-xs text-sub">
                    {r.model} · {r.area}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalFor(r)}
                className="p-1.5 rounded-lg hover:bg-teal-tint text-sub focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                title="Edit"
              >
                <Pencil size={14} />
              </button>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full self-start ${
                r.online ? "bg-green-bg text-green" : "bg-red-bg text-red"
              }`}
            >
              <span className="relative flex w-1.5 h-1.5">
                {r.online && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green opacity-60" />}
                <span className={`relative inline-flex rounded-full w-1.5 h-1.5 ${r.online ? "bg-green" : "bg-red"}`} />
              </span>
              {r.online ? "Online" : "Offline"}
            </span>

            <div className="grid grid-cols-2 gap-2 text-center rounded-xl py-3 bg-[#FAFCFB] border border-line">
              <div>
                <p className="text-base font-bold font-display tabular-nums text-ink">{clientCounts[r.id] ?? 0}</p>
                <p className="text-[11px] text-sub">clients</p>
              </div>
              <div className="border-l border-line">
                <p className="text-base font-bold font-display inline-flex items-center gap-1 justify-center text-ink">
                  <Clock size={13} className="text-sub" />
                </p>
                <p className="text-[11px] text-sub">{r.last_sync_at ? `synced ${timeAgo(r.last_sync_at)}` : "never synced"}</p>
              </div>
            </div>

            <button
              onClick={() => onSync(r.id)}
              disabled={syncing === r.id}
              className={`w-full py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal ${
                r.online ? "bg-teal-tint text-teal hover:bg-teal-tint" : "bg-red-bg text-red hover:bg-red-100"
              }`}
            >
              <Zap size={14} className="inline mr-1.5 -mt-0.5" />
              {syncing === r.id ? "Syncing…" : "Sync now"}
            </button>
          </Card>
        ))}
        {routers.length === 0 && (
          <Card className="p-8 text-center text-sm text-sub col-span-full">No routers yet — add your first one above.</Card>
        )}
      </div>

      {modalFor && (
        <RouterModal
          initial={modalFor === "new" ? null : modalFor}
          onClose={() => setModalFor(null)}
          onSuccess={(msg) => {
            setModalFor(null);
            showToast(msg);
            router.refresh();
          }}
        />
      )}

      <Toast message={message} />
    </div>
  );
}
