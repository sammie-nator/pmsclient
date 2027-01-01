import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Home } from "lucide-react";
import api from "../lib/api";
import Panel from "./Panel";
import Button from "./Button";

export default function HousesView({ basePath, refreshKey }) {
  const [units, setUnits] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [error, setError] = useState("");
  // Kept in the URL so the browser's Back button returns to the same house
  const [params, setParams] = useSearchParams();
  const selected = params.get("house");

  useEffect(() => {
    Promise.all([api.get("/properties"), api.get("/tenants", { params: { status: "active", limit: 1000 } })])
      .then(([p, t]) => {
        setUnits(p.data.filter((u) => u.status !== "deactivated"));
        setTenants(t.data);
        setError("");
      })
      .catch(() => setError("Could not load houses. Please refresh."));
  }, [refreshKey]);

  if (error) return <p className="text-sm text-rose">{error}</p>;
  if (!units) return <p className="text-sm text-ink-muted">Loading houses…</p>;
  if (!units.length) return <p className="text-sm text-ink-muted">No houses yet. Add them under Properties.</p>;

  const occupants = {};
  for (const t of tenants) {
    if (t.property) (occupants[t.property._id] ||= []).push(t);
  }

  const houses = {};
  for (const u of units) (houses[u.buildingName || u.name] ||= []).push(u);

  const rooms = houses[selected];

  if (!rooms) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Object.keys(houses).sort().map((name) => {
          const list = houses[name];
          const taken = list.filter((u) => occupants[u._id]).length;
          return (
            <button key={name} type="button" onClick={() => setParams({ house: name })} className="text-left">
              <Panel bodyClassName="p-5" className="hover:bg-surface-raised/60 transition-colors">
                <Home size={18} className="mb-3 text-signal" />
                <p className="text-sm font-medium text-ink">{name}</p>
                <p className="text-xs text-ink-faint">{list[0].area}</p>
                <p className="mt-3 text-xs text-ink-muted">{taken} of {list.length} rooms occupied</p>
              </Panel>
            </button>
          );
        })}
      </div>
    );
  }

  const sorted = [...rooms].sort(
    (a, b) => (a.floorNumber ?? 0) - (b.floorNumber ?? 0) ||
      (a.unitCode || a.name).localeCompare(b.unitCode || b.name, undefined, { numeric: true })
  );

  return (
    <div>
      <Button variant="ghost" onClick={() => setParams({})}>
        <ArrowLeft size={14} /> All houses
      </Button>
      <h2 className="my-3 text-sm font-semibold text-ink">{selected}</h2>
      <Panel bodyClassName="p-0">
        <div className="divide-y divide-border">
          {sorted.map((u) => (
            <div key={u._id} className="flex items-start gap-4 px-5 py-4">
              <p className="w-20 shrink-0 text-sm font-medium text-ink">{u.unitCode || u.name}</p>
              <div className="min-w-0 flex-1 space-y-2">
                {occupants[u._id] ? (
                  occupants[u._id].map((t) => (
                    <Link key={t._id} to={`${basePath}/${t._id}`} className="flex items-center justify-between gap-3 hover:text-signal">
                      <span className="min-w-0">
                        <span className="block truncate text-sm text-ink">{t.fullName}</span>
                        <span className="block text-xs text-ink-faint">{t.phone}</span>
                      </span>
                      <ArrowRight size={14} className="shrink-0 text-ink-faint" />
                    </Link>
                  ))
                ) : (
                  <p className="text-sm text-ink-faint">
                    Not occupied{u.status === "maintenance" ? " (under maintenance)" : ""}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
