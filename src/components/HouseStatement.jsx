import { useEffect, useState } from "react";
import api from "../lib/api";
import { formatKES } from "../lib/format";
import Panel from "./Panel";
import { Field, Input, Select } from "./FormField";

const ITEMS = [["all", "All charges"], ["rent", "Rent"], ["garbage", "Garbage"], ["water", "Water"], ["other", "Other charges"]];
const COLS = ["Balance b/f", "Current charge", "Paid", "Balance c/f"];

function figures(rows, item) {
  const picked = item === "all" ? Object.values(rows) : [rows[item]].filter(Boolean);
  const sum = (k) => picked.reduce((n, r) => n + r[k], 0);
  const [bf, current, paid] = [sum("broughtForward"), sum("current"), sum("paid")];
  return [bf, current, paid, bf + current - paid];
}

export default function HouseStatement() {
  const [month, setMonth] = useState(new Date().toLocaleDateString("en-CA").slice(0, 7));
  const [building, setBuilding] = useState("");
  const [item, setItem] = useState("all");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    setError("");
    if (!month) return;
    let stale = false;
    api
      .get("/billing/statement", { params: { month } })
      .then((res) => !stale && setData(res.data.statements))
      .catch((err) => !stale && setError(err.response?.data?.error || "Could not load the report."));
    return () => { stale = true; };
  }, [month]);

  const buildings = [...new Set((data || []).map((s) => s.building))];
  const lines = (data || [])
    .filter((s) => !building || s.building === building)
    .map((s) => ({ ...s, values: figures(s.rows, item) }));
  const totals = COLS.map((_, i) => lines.reduce((n, l) => n + l.values[i], 0));
  const money = (values) => values.map((v, i) => <td key={i} className="py-2 pl-4 text-right font-mono">{formatKES(v)}</td>);

  return (
    <Panel title="Monthly house report" bodyClassName="p-4" className="mb-5">
      <div className="flex flex-wrap gap-3">
        <Field label="Month">
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </Field>
        <Field label="Building">
          <Select value={building} onChange={(e) => setBuilding(e.target.value)}>
            <option value="">All buildings</option>
            {buildings.map((b) => <option key={b} value={b}>{b}</option>)}
          </Select>
        </Field>
        <Field label="Item">
          <Select value={item} onChange={(e) => setItem(e.target.value)}>
            {ITEMS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </Select>
        </Field>
      </div>

      {error && <p className="mt-3 text-sm text-rose">{error}</p>}
      {!data && !error && month && <p className="mt-3 text-sm text-ink-faint">Loading report…</p>}

      {data && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr className="text-xs text-ink-faint">
                {!building && <th className="py-2 pr-4 text-left">Building</th>}
                <th className="py-2 text-left">House no.</th>
                <th className="py-2 pl-4 text-left">Tenant</th>
                {COLS.map((c) => <th key={c} className="py-2 pl-4 text-right">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.key} className="border-t border-border text-ink">
                  {!building && <td className="py-2 pr-4">{l.building}</td>}
                  <td className="py-2">{l.house}</td>
                  <td className="py-2 pl-4">{l.tenant}</td>
                  {money(l.values)}
                </tr>
              ))}
              <tr className="border-t border-border font-semibold text-ink">
                <td className="py-2" colSpan={building ? 2 : 3}>Total</td>
                {money(totals)}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
