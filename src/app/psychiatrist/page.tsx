"use client";

import { useState, type ReactNode } from "react";
import { ActionButton, Card, Empty, LoadState, Pill, PortalShell, VoicePlayer, api, inputCls, resultTone, useData } from "@/components/ui";
import { formatDateTimeWAT } from "@/lib/assessment";

type Row = { id: string; officerName: string; serviceNumber: string; agency: string; submittedAt: string | null };
type List = { toReview: Row[]; done: (Row & { result: string; signedAt: string; signedBy: string; certificateUrl: string | null })[] };
type Detail = {
  id: string;
  status: string;
  officer: { name: string; serviceNumber: string; rank: string; agency: string; photoUrl: string | null };
  center: string;
  submittedAt: string | null;
  summary: { answered: number; total: number; highFlags: number; someFlags: number; consistency: number };
  answers: { number: number; topic: string; question: string; answer: string; flag: "high" | "some" | null }[];
  voice: { prompt: string; url: string; durationSec: number | null }[];
  decision: { result: string; notes: string; signedAt: string; signedBy?: string } | null;
};

const RESULTS = [
  { id: "fit", label: "Fit" },
  { id: "unfit", label: "Unfit" },
  { id: "needs_review", label: "Needs more review" },
] as const;

export default function PsychiatristPortal() {
  const [tab, setTab] = useState<"review" | "done">("review");
  const [open, setOpen] = useState<string | null>(null);
  const { data, error, reload } = useData<List>("/api/psychiatrist");
  const tabs = [
    { id: "review", label: "To review", count: data?.toReview.length },
    { id: "done", label: "Done" },
  ] as const;

  return (
    <PortalShell title="Psychiatrist" tabs={tabs} tab={tab} onTab={(t) => { setTab(t); setOpen(null); }}>
      {open ? (
        <Review id={open} onSigned={reload} onBack={() => { setOpen(null); reload(); }} />
      ) : !data ? (
        <LoadState error={error} retry={reload} />
      ) : tab === "review" ? (
        data.toReview.length === 0 ? (
          <Empty>No tests to review. Well done.</Empty>
        ) : (
          <div className="bg-white border border-[#e2e5e3] rounded-[8px] divide-y divide-[#eef0ef]">
            {data.toReview.map((r) => (
              <button key={r.id} onClick={() => setOpen(r.id)} className="w-full text-left px-4 py-3 flex flex-wrap items-center gap-3 hover:bg-[#F4F6F5] cursor-pointer">
                <div className="flex-1 min-w-[160px]">
                  <div className="font-semibold text-[16px]">{r.officerName}</div>
                  <div className="text-[13px] text-[#6a716c]">{r.agency}</div>
                </div>
                <div className="text-[14px] text-[#4a514c]">Sent {formatDateTimeWAT(r.submittedAt)}</div>
                <span className="text-[#1B7339] font-semibold">Open →</span>
              </button>
            ))}
          </div>
        )
      ) : data.done.length === 0 ? (
        <Empty>No decisions yet.</Empty>
      ) : (
        <div className="bg-white border border-[#e2e5e3] rounded-[8px] divide-y divide-[#eef0ef]">
          {data.done.map((r) => (
            <div key={r.id} className="px-4 py-3 flex flex-wrap items-center gap-3">
              <button onClick={() => setOpen(r.id)} className="flex-1 min-w-[160px] text-left cursor-pointer">
                <div className="font-semibold text-[16px] underline decoration-[#c9cdca]">{r.officerName}</div>
                <div className="text-[13px] text-[#6a716c]">
                  {formatDateTimeWAT(r.signedAt)} · {r.signedBy}
                </div>
              </button>
              <Pill tone={resultTone(r.result)}>{r.result}</Pill>
              {r.certificateUrl && (
                <a href={r.certificateUrl} target="_blank" rel="noopener" className="text-[14px] text-[#1B7339] underline">
                  Certificate
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </PortalShell>
  );
}

const MANY_FLAGS = 5;

function Review({ id, onBack, onSigned }: { id: string; onBack: () => void; onSigned: () => Promise<void> }) {
  const { data, error, reload } = useData<Detail>(`/api/psychiatrist/${id}`);
  const [result, setResult] = useState<string>("");
  const [notes, setNotes] = useState("");

  if (!data) return <LoadState error={error} retry={reload} />;
  const flagged = data.answers.filter((a) => a.flag);
  const s = data.summary;
  const manyFlagsFit = result === "fit" && s.highFlags >= MANY_FLAGS;
  const noteNeeded = (!!result && result !== "fit") || manyFlagsFit;

  const sign = async () => {
    if (!result) throw new Error("Pick Fit, Unfit or Needs more review.");
    if (noteNeeded && notes.trim().length < 5) throw new Error(manyFlagsFit ? "Add a note to sign Fit." : "Add a short note.");
    await api(`/api/psychiatrist/${id}`, { method: "POST", json: { result, notes } });
    await Promise.all([reload(), onSigned()]);
    return "Signed ✓";
  };

  return (
    <>
      <button onClick={onBack} className="text-[15px] font-semibold text-[#1B7339] cursor-pointer">
        ← Back to list
      </button>

      <Card className="flex flex-wrap gap-4 items-center">
        {data.officer.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data.officer.photoUrl} alt="Officer photo from the test" className="w-[96px] h-[96px] object-cover rounded-[8px] bg-[#eef0ef]" />
        ) : (
          <div className="w-[96px] h-[96px] rounded-[8px] bg-[#eef0ef] flex items-center justify-center text-[13px] text-[#6a716c]">No photo</div>
        )}
        <div className="flex-1 min-w-[200px]">
          <h2 className="font-heading font-bold text-[22px]">{data.officer.name}</h2>
          <div className="text-[15px] text-[#4a514c]">
            {data.officer.rank} · <span className="font-mono">{data.officer.serviceNumber}</span>
          </div>
          <div className="text-[14px] text-[#6a716c]">
            {data.officer.agency} · {data.center} · {formatDateTimeWAT(data.submittedAt)}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Answered" value={`${s.answered} / ${s.total}`} />
        <Stat label="Strong flags" value={s.highFlags} warn={s.highFlags > 0} />
        <Stat label="Mild flags" value={s.someFlags} />
        <Stat label="Consistency" value={`${s.consistency}%`} warn={s.consistency < 70} hint="Do paired questions agree?" />
      </div>

      <Card>
        <h3 className="font-heading font-bold text-[18px] mb-3">Flagged answers ({flagged.length})</h3>
        {flagged.length === 0 ? (
          <p className="text-[15px] text-[#6a716c]">No answers flagged.</p>
        ) : (
          <AnswerList items={flagged} />
        )}
      </Card>

      <Card>
        <h3 className="font-heading font-bold text-[18px] mb-3">Voice answers</h3>
        {data.voice.length === 0 ? (
          <p className="text-[15px] text-[#6a716c]">No voice answers.</p>
        ) : (
          <div className="space-y-3">
            {data.voice.map((v) => (
              <div key={v.url}>
                <div className="text-[15px] font-semibold mb-1">{v.prompt}</div>
                <VoicePlayer src={v.url} durationSec={v.durationSec} />
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <details>
          <summary className="font-heading font-bold text-[18px] cursor-pointer">All answers ({data.answers.length})</summary>
          <div className="mt-3">
            <AnswerList items={data.answers} />
          </div>
        </details>
      </Card>

      {data.decision ? (
        <Card className="border-2 border-[#1B7339]">
          <div className="text-[15px]">
            Decision:{" "}
            <Pill tone={resultTone(({ fit: "Fit", unfit: "Unfit" } as Record<string, string>)[data.decision.result] ?? "Needs review")}>
              {RESULTS.find((r) => r.id === data.decision!.result)?.label}
            </Pill>
          </div>
          <div className="text-[14px] text-[#4a514c] mt-2">
            Signed by {data.decision.signedBy} · {formatDateTimeWAT(data.decision.signedAt)}
          </div>
          {data.decision.notes && <p className="text-[15px] mt-2">{data.decision.notes}</p>}
        </Card>
      ) : (
        <Card className="border-2 border-[#121814]">
          <h3 className="font-heading font-bold text-[20px]">Your decision</h3>
          <p className="text-[14px] text-[#4a514c] mt-1 mb-4">You decide. Unfit means referral, not punishment.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Decision">
            {RESULTS.map((r) => (
              <button
                key={r.id}
                role="radio"
                aria-checked={result === r.id}
                onClick={() => setResult(r.id)}
                className={`py-3.5 rounded-[6px] border-2 text-[17px] font-semibold cursor-pointer ${
                  result === r.id ? "border-[#1B7339] bg-[#1B7339] text-white" : "border-[#c9cdca] bg-white hover:border-[#1B7339]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          {manyFlagsFit && (
            <div role="alert" className="mt-4 p-3 rounded-[6px] bg-[#b8791f1f] border border-[#b8791f] text-[15px] font-semibold text-[#8a5e12]">
              This officer has many red flags. Are you sure? Add a note.
            </div>
          )}
          <label className="block mt-4">
            <span className="block text-[14px] font-semibold mb-1.5">Notes {noteNeeded ? "(needed)" : "(optional)"}</span>
            <textarea className={inputCls + " min-h-[96px]"} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
          <ActionButton className="mt-4" big onClick={sign} busyText="Signing…">
            Sign and submit
          </ActionButton>
        </Card>
      )}
    </>
  );
}

function Stat({ label, value, warn, hint }: { label: string; value: ReactNode; warn?: boolean; hint?: string }) {
  return (
    <div className="bg-white border border-[#e2e5e3] rounded-[8px] p-3">
      <div className="text-[13px] text-[#6a716c]">{label}</div>
      <div className={`font-heading font-bold text-[22px] ${warn ? "text-[#b83a2f]" : ""}`}>{value}</div>
      {hint && <div className="text-[12px] text-[#6a716c]">{hint} Low means check closely.</div>}
    </div>
  );
}

function AnswerList({ items }: { items: Detail["answers"] }) {
  return (
    <ol className="divide-y divide-[#eef0ef]">
      {items.map((a) => (
        <li key={a.number} className="py-2.5 flex gap-3">
          <span className="text-[13px] text-[#6a716c] w-[28px] shrink-0 pt-0.5">Q{a.number}</span>
          <div className="flex-1">
            <div className="text-[15px]">{a.question}</div>
            <div className="text-[13px] text-[#6a716c]">{a.topic}</div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-semibold text-[15px]">{a.answer}</div>
            {a.flag && <Pill tone={a.flag === "high" ? "red" : "amber"}>{a.flag === "high" ? "Strong flag" : "Mild flag"}</Pill>}
          </div>
        </li>
      ))}
    </ol>
  );
}
