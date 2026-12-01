"use client";

import { useState } from "react";
import { ActionButton, Card, Empty, Field, LoadState, Pill, PortalShell, api, inputCls, resultTone, useData } from "@/components/ui";
import { formatDateTimeWAT, watLocalInput } from "@/lib/assessment";

type Data = {
  agency: string;
  officers: { id: string; fullName: string; serviceNumber: string; rank: string }[];
  centers: { id: string; name: string }[];
  results: { id: string; officerName: string; serviceNumber: string; date: string; center: string; status: string; result: string; certificateUrl: string | null }[];
};

const TABS = [
  { id: "officers", label: "Officers" },
  { id: "schedule", label: "Schedule" },
  { id: "results", label: "Results" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** WAT wall-clock "YYYY-MM-DDTHH:mm" → ISO. */
const fromWatInput = (v: string) => new Date(`${v}:00+01:00`).toISOString();

export default function AgencyPortal() {
  const [tab, setTab] = useState<Tab>("officers");
  const { data, error, reload } = useData<Data>("/api/agency");

  return (
    <PortalShell title="Agency" tabs={TABS} tab={tab} onTab={setTab}>
      {!data ? (
        <LoadState error={error} retry={reload} />
      ) : tab === "officers" ? (
        <Officers data={data} reload={reload} onSchedule={() => setTab("schedule")} />
      ) : tab === "schedule" ? (
        <Schedule data={data} reload={reload} onDone={() => setTab("results")} />
      ) : (
        <Results data={data} />
      )}
    </PortalShell>
  );
}

function Officers({ data, reload, onSchedule }: { data: Data; reload: () => Promise<void>; onSchedule: () => void }) {
  const [fullName, setFullName] = useState("");
  const [serviceNumber, setServiceNumber] = useState("");
  const [rank, setRank] = useState("");

  const add = async () => {
    await api("/api/agency/officers", { method: "POST", json: { fullName, serviceNumber, rank } });
    setFullName("");
    setServiceNumber("");
    setRank("");
    await reload();
    return "Officer added ✓";
  };

  return (
    <>
      <Card>
        <h2 className="font-heading font-bold text-[20px] mb-4">Add officer</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Full name">
            <input className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Ada Obi" />
          </Field>
          <Field label="Service number">
            <input className={inputCls} value={serviceNumber} onChange={(e) => setServiceNumber(e.target.value)} placeholder="e.g. NPF/2024/01234" />
          </Field>
          <Field label="Rank">
            <input className={inputCls} value={rank} onChange={(e) => setRank(e.target.value)} placeholder="e.g. Sergeant" />
          </Field>
        </div>
        <ActionButton className="mt-4" big onClick={add} busyText="Adding…">
          Add officer
        </ActionButton>
      </Card>

      <h2 className="font-heading font-bold text-[18px]">Officers ({data.officers.length})</h2>
      {data.officers.length === 0 ? (
        <Empty>No officers yet. Add one above.</Empty>
      ) : (
        <div className="bg-white border border-[#e2e5e3] rounded-[8px] divide-y divide-[#eef0ef]">
          {data.officers.map((o) => (
            <div key={o.id} className="px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1">
              <div className="font-semibold text-[16px] flex-1 min-w-[160px]">{o.fullName}</div>
              <div className="text-[14px] text-[#4a514c] font-mono">{o.serviceNumber}</div>
              <div className="text-[14px] text-[#4a514c] w-[100px]">{o.rank}</div>
            </div>
          ))}
        </div>
      )}
      {data.officers.length > 0 && (
        <button onClick={onSchedule} className="text-[15px] font-semibold text-[#1B7339] underline cursor-pointer">
          Book a test →
        </button>
      )}
    </>
  );
}

function Schedule({ data, reload, onDone }: { data: Data; reload: () => Promise<void>; onDone: () => void }) {
  const [officerId, setOfficerId] = useState("");
  const [centerId, setCenterId] = useState("");
  const [when, setWhen] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return watLocalInput(d).slice(0, 11) + "09:00";
  });

  if (data.officers.length === 0) return <Empty>No officers yet. Add one first.</Empty>;
  if (data.centers.length === 0) return <Empty>No test centres yet.</Empty>;

  const schedule = async () => {
    if (!officerId) throw new Error("Pick an officer.");
    if (!centerId) throw new Error("Pick a centre.");
    if (!when) throw new Error("Pick a date and time.");
    await api("/api/agency/assessments", { method: "POST", json: { officerId, centerId, scheduledFor: fromWatInput(when) } });
    await reload();
    setTimeout(onDone, 900);
    return "Test booked ✓";
  };

  return (
    <Card className="max-w-[560px]">
      <h2 className="font-heading font-bold text-[20px] mb-4">Book a test</h2>
      <div className="space-y-4">
        <Field label="Officer">
          <select className={inputCls} value={officerId} onChange={(e) => setOfficerId(e.target.value)}>
            <option value="">Pick an officer</option>
            {data.officers.map((o) => (
              <option key={o.id} value={o.id}>
                {o.fullName} · {o.serviceNumber}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Test centre">
          <select className={inputCls} value={centerId} onChange={(e) => setCenterId(e.target.value)}>
            <option value="">Pick a centre</option>
            {data.centers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date and time (WAT)">
          <input type="datetime-local" className={inputCls} value={when} onChange={(e) => setWhen(e.target.value)} />
        </Field>
        <ActionButton big onClick={schedule} busyText="Booking…">
          Schedule test
        </ActionButton>
      </div>
    </Card>
  );
}

function Results({ data }: { data: Data }) {
  if (data.results.length === 0) return <Empty>No tests yet. Book one in Schedule.</Empty>;
  return (
    <>
    <div className="sm:hidden space-y-3" data-testid="result-cards">
      {data.results.map((r) => (
        <div key={r.id} className="bg-white border border-[#e2e5e3] rounded-[8px] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-semibold text-[16px]">{r.officerName}</div>
              <div className="text-[13px] text-[#6a716c]">{r.center}</div>
            </div>
            <Pill tone={resultTone(r.result)}>{r.result}</Pill>
          </div>
          <div className="mt-2 text-[14px] text-[#4a514c]">
            {formatDateTimeWAT(r.date)} · {r.status}
          </div>
          {r.certificateUrl && (
            <a href={r.certificateUrl} target="_blank" rel="noopener" className="inline-block mt-2 text-[14px] text-[#1B7339] underline">
              Certificate
            </a>
          )}
        </div>
      ))}
    </div>
    <div className="hidden sm:block bg-white border border-[#e2e5e3] rounded-[8px] overflow-x-auto">
      <table className="w-full text-[15px]">
        <thead className="bg-[#F4F6F5] text-left text-[13px] text-[#4a514c]">
          <tr>
            <th className="px-4 py-3">Officer</th>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Result</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#eef0ef]">
          {data.results.map((r) => (
            <tr key={r.id}>
              <td className="px-4 py-3">
                <div className="font-semibold">{r.officerName}</div>
                <div className="text-[13px] text-[#6a716c]">{r.center}</div>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{formatDateTimeWAT(r.date)}</td>
              <td className="px-4 py-3 whitespace-nowrap">{r.status}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                <Pill tone={resultTone(r.result)}>{r.result}</Pill>
                {r.certificateUrl && (
                  <a href={r.certificateUrl} target="_blank" rel="noopener" className="block text-[13px] text-[#1B7339] underline mt-1">
                    Certificate
                  </a>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
