"use client";

import { useState } from "react";
import { ActionButton, Card, Empty, Field, LoadState, Pill, PortalShell, api, inputCls, useData } from "@/components/ui";
import { formatDateTimeWAT } from "@/lib/assessment";

type Data = {
  center: string;
  alerts: { id: string; text: string }[];
  today: { id: string; officerName: string; serviceNumber: string; time: string; status: string; statusLabel: string; pin: string | null }[];
  stations: { id: string; label: string; state: "Free" | "In use" | "Offline" | "Not set up"; isThisComputer: boolean }[];
  live: { id: string; officerName: string; station: string; step: string; percent: number }[];
};

const time = (iso: string) => formatDateTimeWAT(iso).split(", ")[1] ?? "";

export default function ProctorPortal() {
  const [tab, setTab] = useState<"today" | "stations" | "live">("today");
  const { data, error, reload } = useData<Data>("/api/proctor", 5000);
  const tabs = [
    { id: "today", label: "Today", count: data?.today.filter((t) => t.status === "scheduled").length },
    { id: "stations", label: "Stations" },
    { id: "live", label: "Live", count: data?.live.length },
  ] as const;

  return (
    <PortalShell title="Proctor" tabs={tabs} tab={tab} onTab={setTab}>
      {data?.alerts.map((a) => (
        <div key={a.id} role="alert" className="flex flex-wrap items-center gap-3 p-4 bg-[#b83a2f] text-white rounded-[8px]">
          <span className="text-[16px] font-semibold flex-1 min-w-[200px]">⚠ {a.text} Check their ID.</span>
          <ActionButton
            variant="plain"
            busyText="…"
            onClick={async () => {
              await api("/api/proctor/dismiss-alert", { method: "POST", json: { assessmentId: a.id } });
              await reload();
            }}
          >
            Seen
          </ActionButton>
        </div>
      ))}
      {!data ? (
        <LoadState error={error} retry={reload} />
      ) : tab === "today" ? (
        <Today data={data} reload={reload} />
      ) : tab === "stations" ? (
        <Stations data={data} />
      ) : (
        <Live data={data} />
      )}
    </PortalShell>
  );
}

function Today({ data, reload }: { data: Data; reload: () => Promise<void> }) {
  const [shown, setShown] = useState<{ name: string; pin: string } | null>(null);

  const checkIn = async (id: string, name: string) => {
    const r = await api<{ pin: string }>("/api/proctor/check-in", { method: "POST", json: { assessmentId: id } });
    setShown({ name, pin: r.pin });
    await reload();
    return "Checked in ✓";
  };

  return (
    <>
      {shown && (
        <Card className="text-center border-2 border-[#1B7339]">
          <div className="text-[16px]">Give this PIN to {shown.name}</div>
          <div data-testid="pin" className="font-mono font-bold text-[48px] tracking-[0.2em] text-[#1B7339] my-2">
            {shown.pin}
          </div>
          <button onClick={() => setShown(null)} className="text-[15px] underline cursor-pointer">
            Close
          </button>
        </Card>
      )}
      <h2 className="font-heading font-bold text-[18px]">Booked today · {data.center}</h2>
      {data.today.length === 0 ? (
        <Empty>No officers booked today.</Empty>
      ) : (
        <div className="bg-white border border-[#e2e5e3] rounded-[8px] divide-y divide-[#eef0ef]">
          {data.today.map((t) => (
            <div key={t.id} className="px-4 py-3 flex flex-wrap items-center gap-3">
              <div className="w-[56px] font-mono text-[15px] text-[#4a514c]">{time(t.time)}</div>
              <div className="flex-1 min-w-[160px]">
                <div className="font-semibold text-[16px]">{t.officerName}</div>
                <div className="text-[13px] text-[#6a716c] font-mono">{t.serviceNumber}</div>
              </div>
              {t.status === "scheduled" ? (
                <ActionButton onClick={() => checkIn(t.id, t.officerName)} busyText="Checking in…">
                  Check in
                </ActionButton>
              ) : t.status === "checked_in" && t.pin ? (
                <button onClick={() => setShown({ name: t.officerName, pin: t.pin! })} className="cursor-pointer">
                  <Pill tone="blue">PIN {t.pin}</Pill>
                </button>
              ) : (
                <Pill tone={t.status === "in_progress" ? "amber" : "grey"}>{t.statusLabel}</Pill>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function Stations({ data }: { data: Data }) {
  const [pick, setPick] = useState("");
  const thisPc = data.stations.find((s) => s.isThisComputer);

  const register = async () => {
    if (!pick) throw new Error("Pick a station.");
    const r = await api<{ label: string }>("/api/proctor/register-station", { method: "POST", json: { workstationId: pick } });
    // This computer is now for officers: sign the proctor out and open the officer screen.
    setTimeout(async () => {
      await api("/api/auth/logout", { method: "POST" }).catch(() => {});
      // Full page load: the station page needs its own camera/microphone permission headers.
      window.location.replace("/officer-station");
    }, 1500);
    return `This computer is ${r.label} ✓ Signing you out…`;
  };

  return (
    <>
      <Card>
        <h2 className="font-heading font-bold text-[20px]">Register this computer</h2>
        <p className="text-[15px] text-[#4a514c] mt-1 mb-4">
          {thisPc ? `This computer is ${thisPc.label}.` : "Do this on the officer's computer."} You will be signed out after.
        </p>
        {data.stations.length === 0 ? (
          <Empty>No stations at this centre yet.</Empty>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <Field label="Station label">
              <select className={inputCls + " sm:w-[220px]"} value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">Pick a station</option>
                {data.stations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
            <ActionButton onClick={register} busyText="Registering…">
              Register this computer
            </ActionButton>
          </div>
        )}
      </Card>

      <h2 className="font-heading font-bold text-[18px]">Stations</h2>
      {data.stations.length === 0 ? (
        <Empty>No stations yet.</Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.stations.map((s) => (
            <div key={s.id} className="bg-white border border-[#e2e5e3] rounded-[8px] px-4 py-3 flex items-center justify-between">
              <div>
                <div className="font-heading font-bold text-[18px]">{s.label}</div>
                {s.isThisComputer && <div className="text-[13px] text-[#6a716c]">This computer</div>}
              </div>
              <Pill tone={s.state === "Free" ? "green" : s.state === "In use" ? "amber" : "grey"}>{s.state}</Pill>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function Live({ data }: { data: Data }) {
  if (data.live.length === 0) return <Empty>No one is testing now.</Empty>;
  return (
    <div className="space-y-3">
      {data.live.map((l) => (
        <div key={l.id} className="bg-white border border-[#e2e5e3] rounded-[8px] px-4 py-3">
          <div className="flex flex-wrap justify-between gap-2">
            <div className="font-semibold text-[16px]">{l.officerName}</div>
            <div className="text-[14px] text-[#4a514c]">
              {l.station} · <strong>{l.step}</strong>
            </div>
          </div>
          <div className="h-2 bg-[#eef0ef] rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-[#1B7339]" style={{ width: `${l.percent}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
