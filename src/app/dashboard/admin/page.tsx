"use client";
import { useT } from "@/components/i18n";
import { Activity, Boxes, Cpu, Download, KeyRound, ScrollText, Search, Users } from "lucide-react";
import { useState } from "react";
import { Badge, Button, Card, CardHeader, cx, ErrorState, Input, PageHeader, Select, Skeleton, Stat } from "@/components/ui";
import { api, fmtDate, useApi } from "@/lib/client";
import type { Role } from "@/lib/types";

type U = { id: string; name: string; email: string; role: Role; demo: boolean; disabled?: boolean; createdAt: string; farms: number; emailVerified: boolean };
type Stats = { counts: Record<string, number>; models: { name: string; version: string; kind: string; status: string }[]; integrations: { name: string; configured: boolean; note: string }[]; system: { uptimeSec: number; rssMb: number; node: string; env: string } };

export default function AdminPage() {
  const { t } = useT();
  const [tab, setTab] = useState<"overview" | "users" | "audit">("overview");
  return (
    <>
      <PageHeader eyebrow={<Badge tone="red"><KeyRound className="size-3" />Super admin</Badge>} title={t("page.admin.title")} subtitle={t("page.admin.subtitle")} />
      <div className="inline-flex rounded-full border border-line bg-card p-1 mb-5">
        {(["overview", "users", "audit"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={cx("rounded-full px-4 h-8 text-sm capitalize", tab === t ? "bg-forest text-cream dark:bg-lime dark:text-forest" : "text-muted")}>{t}</button>)}
      </div>
      {tab === "overview" && <Overview />}
      {tab === "users" && <UsersTab />}
      {tab === "audit" && <Audit />}
    </>
  );
}

function Overview() {
  const q = useApi<Stats>("/api/v1/admin/stats", { poll: 30000 });
  if (q.error) return <ErrorState message={q.error} />;
  if (!q.data) return <Skeleton className="h-96" />;
  const { counts, models, integrations, system } = q.data;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        <Stat label="Users" value={counts.users} sub={`${counts.farmers} farmers · ${counts.experts} experts`} icon={<Users className="size-4" />} />
        <Stat label="Farms" value={counts.farms} sub={`${counts.zones} zones`} icon={<Boxes className="size-4" />} />
        <Stat label="Sensors" value={counts.sensors} sub={`${counts.readings.toLocaleString()} readings stored`} icon={<Cpu className="size-4" />} />
        <Stat label="AI scans" value={counts.scans} sub={`${counts.pendingReviews} awaiting expert review`} />
        <Stat label="Consultations" value={counts.consultations} sub={`${counts.contactMessages} contact messages`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="AI model versions" icon={<Cpu className="size-4" />} />
          <div className="p-4 space-y-2">{models.map((m) => <div key={m.name} className="rounded-xl border border-line p-3 text-sm"><div className="flex justify-between"><b>{m.name}</b><Badge tone="green">{m.status}</Badge></div><p className="text-xs text-muted mt-1">{m.version} · {m.kind}</p></div>)}</div>
        </Card>
        <Card>
          <CardHeader title="API integrations" />
          <div className="p-4 space-y-2">{integrations.map((i) => <div key={i.name} className="flex items-center justify-between gap-2 text-sm border-b border-line pb-2"><span>{i.name}<br /><span className="text-xs text-muted">{i.note}</span></span><Badge tone={i.configured ? "green" : "amber"}>{i.configured ? "configured" : "fallback"}</Badge></div>)}</div>
        </Card>
        <Card>
          <CardHeader title="System health" icon={<Activity className="size-4" />} />
          <div className="p-4 space-y-2 text-sm">
            {[["Status", "Operational"], ["Uptime", `${Math.floor(system.uptimeSec / 3600)} h ${Math.floor((system.uptimeSec % 3600) / 60)} m`], ["Memory (RSS)", `${system.rssMb} MB`], ["Runtime", system.node], ["Environment", system.env]].map(([k, v]) => <div key={k} className="flex justify-between border-b border-line pb-2"><span className="text-muted">{k}</span><span>{v}</span></div>)}
          </div>
        </Card>
      </div>
    </div>
  );
}

function UsersTab() {
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const data = useApi<{ users: U[]; total: number; page: number; pages: number }>(`/api/v1/admin/users?q=${encodeURIComponent(q)}&role=${role}&page=${page}`);
  const update = async (userId: string, body: Record<string, unknown>) => {
    try { await api("/api/v1/admin/users", { method: "PATCH", body: { userId, ...body } }); data.reload(true); } catch (e) { alert((e as Error).message); }
  };
  const exportCsv = () => {
    const rows = data.data?.users ?? [];
    const csv = ["name,email,role,farms,verified,disabled,created", ...rows.map((u) => [u.name, u.email, u.role, u.farms, u.emailVerified, !!u.disabled, u.createdAt].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "users.csv";
    a.click();
  };
  return (
    <Card>
      <div className="flex flex-wrap gap-2 p-4 border-b border-line">
        <div className="relative flex-1 min-w-48"><Search className="absolute left-3 top-3 size-4 text-muted" /><Input className="pl-9" placeholder="Search name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
        <Select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} className="w-auto"><option value="">All roles</option><option value="farmer">Farmer</option><option value="expert">Expert</option><option value="manager">Manager</option><option value="admin">Admin</option></Select>
        <Button variant="secondary" onClick={exportCsv}><Download className="size-4" />Export</Button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[720px]">
          <thead className="text-xs text-muted text-left"><tr><th className="p-3 font-normal">User</th><th className="font-normal">Role</th><th className="font-normal">Farms</th><th className="font-normal">Joined</th><th className="font-normal">Status</th><th /></tr></thead>
          <tbody>
            {data.loading && !data.data ? <tr><td colSpan={6} className="p-4"><Skeleton className="h-24" /></td></tr> : data.data?.users.map((u) => (
              <tr key={u.id} className="border-t border-line">
                <td className="p-3"><b>{u.name}</b><br /><span className="text-xs text-muted">{u.email}</span></td>
                <td><Select value={u.role} onChange={(e) => update(u.id, { role: e.target.value })} className="h-8 w-auto text-xs"><option value="farmer">farmer</option><option value="expert">expert</option><option value="manager">manager</option><option value="admin">admin</option></Select></td>
                <td>{u.farms}</td>
                <td className="text-muted">{fmtDate(u.createdAt)}</td>
                <td>{u.disabled ? <Badge tone="red">disabled</Badge> : <Badge tone="green">active</Badge>}</td>
                <td className="pr-3 text-right"><Button size="sm" variant="ghost" onClick={() => update(u.id, { disabled: !u.disabled })}>{u.disabled ? "Enable" : "Disable"}</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.data && <div className="flex items-center justify-between p-3 text-sm text-muted border-t border-line"><span>{data.data.total} users</span><span className="flex gap-2"><Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</Button><span className="self-center">{page}/{data.data.pages}</span><Button size="sm" variant="secondary" disabled={page >= data.data.pages} onClick={() => setPage(page + 1)}>Next</Button></span></div>}
    </Card>
  );
}

function Audit() {
  const [q, setQ] = useState("");
  const data = useApi<{ logs: { id: string; action: string; userName?: string; at: string; ip?: string; meta?: Record<string, unknown> }[] }>(`/api/v1/admin/audit?q=${encodeURIComponent(q)}`, { poll: 15000 });
  return (
    <Card>
      <CardHeader title="Audit log" subtitle="Security-relevant actions across the tenant" icon={<ScrollText className="size-4" />} action={<Input className="h-9 w-56" placeholder="Filter action (e.g. auth)" value={q} onChange={(e) => setQ(e.target.value)} />} />
      <div className="p-4 space-y-1 font-mono text-xs max-h-[600px] overflow-y-auto">
        {data.data?.logs.map((l) => <div key={l.id} className="flex gap-3 border-b border-line py-1.5"><span className="text-muted w-36 shrink-0">{fmtDate(l.at, true)}</span><span className="text-leaf w-48 shrink-0">{l.action}</span><span className="truncate">{l.userName ?? "—"} {l.meta ? JSON.stringify(l.meta) : ""}</span></div>)}
        {data.data?.logs.length === 0 && <p className="text-muted">No entries.</p>}
      </div>
    </Card>
  );
}
