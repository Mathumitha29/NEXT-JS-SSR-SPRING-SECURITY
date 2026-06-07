"use client";

import { useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

const PRESET_ENDPOINTS = [
  { label: "User Info",     method: "GET", path: "/api/userInfo" },
  { label: "Menu",          method: "GET", path: "/api/menu" },
  { label: "View Details",  method: "GET", path: "/api/viewDetails" },
  { label: "Admin Details", method: "GET", path: "/api/adminDetails" },
  { label: "Debug Claims",  method: "GET", path: "/api/debug/claims" },
  { label: "Health",        method: "GET", path: "/actuator/health" },
];

const METHODS = ["GET", "POST", "PUT", "DELETE", "PATCH"] as const;
type Method = (typeof METHODS)[number];
type ReqTab = "params" | "auth" | "headers" | "body";
type ResTab = "body" | "headers";
type AuthType = "session" | "bearer" | "apiKey" | "basic" | "none";

const AUTH_TYPES: { value: AuthType; label: string }[] = [
  { value: "session",  label: "Session Token (auto)" },
  { value: "bearer",   label: "Bearer Token" },
  { value: "apiKey",   label: "API Key" },
  { value: "basic",    label: "Basic Auth" },
  { value: "none",     label: "No Auth" },
];

interface KVRow { id: number; key: string; value: string; enabled: boolean }
interface ApiResponse {
  status: number; statusText: string;
  headers: Record<string, string>; body: string; elapsed: number;
}

let _id = 0;
const newRow = (): KVRow => ({ id: ++_id, key: "", value: "", enabled: true });

function tryFormatJson(text: string) {
  try { return JSON.stringify(JSON.parse(text), null, 2); } catch { return text; }
}

function StatusBadge({ status }: { status: number }) {
  const cls = status < 300 ? "bg-green-100 text-green-800 ring-green-200"
            : status < 400 ? "bg-yellow-100 text-yellow-800 ring-yellow-200"
                           : "bg-red-100 text-red-800 ring-red-200";
  return <span className={`inline-flex items-center rounded px-2.5 py-0.5 text-xs font-bold ring-1 ${cls}`}>{status}</span>;
}

function KVTable({ rows, onChange, onRemove, onAdd, keyPlaceholder = "Key", valuePlaceholder = "Value" }: {
  rows: KVRow[];
  onChange: (id: number, field: keyof KVRow, val: string | boolean) => void;
  onRemove: (id: number) => void;
  onAdd: () => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}) {
  return (
    <div>
      <div className="overflow-hidden rounded-md border border-gray-200">
        <div className="grid grid-cols-[32px_1fr_1fr_32px] border-b border-gray-100 bg-gray-50 px-2 py-1.5 text-xs font-medium uppercase tracking-wider text-gray-500">
          <span /><span>{keyPlaceholder}</span><span>{valuePlaceholder}</span><span />
        </div>
        {rows.map(row => (
          <div key={row.id} className="grid grid-cols-[32px_1fr_1fr_32px] items-center border-b border-gray-50 last:border-0">
            <div className="flex justify-center">
              <input type="checkbox" checked={row.enabled}
                onChange={e => onChange(row.id, "enabled", e.target.checked)}
                className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600" />
            </div>
            <input type="text" value={row.key} placeholder={keyPlaceholder}
              onChange={e => onChange(row.id, "key", e.target.value)}
              className={`border-r border-gray-100 px-3 py-2 font-mono text-sm focus:bg-blue-50 focus:outline-none ${!row.enabled ? "opacity-40" : ""}`} />
            <input type="text" value={row.value} placeholder={valuePlaceholder}
              onChange={e => onChange(row.id, "value", e.target.value)}
              className={`border-r border-gray-100 px-3 py-2 font-mono text-sm focus:bg-blue-50 focus:outline-none ${!row.enabled ? "opacity-40" : ""}`} />
            <button onClick={() => onRemove(row.id)}
              className="flex items-center justify-center text-gray-300 hover:text-red-400 focus:outline-none">
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
              </svg>
            </button>
          </div>
        ))}
      </div>
      <button onClick={onAdd}
        className="mt-3 flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800">
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
        </svg>
        Add row
      </button>
    </div>
  );
}

export default function ApiTesterPage() {
  const [method, setMethod] = useState<Method>("GET");
  const [url, setUrl]       = useState(`${API_BASE}/api/userInfo`);
  const [reqTab, setReqTab] = useState<ReqTab>("params");

  // Params tab
  const [paramRows, setParamRows] = useState<KVRow[]>([newRow()]);

  // Auth tab
  const [authType, setAuthType]     = useState<AuthType>("session");
  const [bearerToken, setBearerToken] = useState("");
  const [apiKeyName, setApiKeyName] = useState("X-API-Key");
  const [apiKeyValue, setApiKeyValue] = useState("");
  const [apiKeyIn, setApiKeyIn]     = useState<"header" | "query">("header");
  const [basicUser, setBasicUser]   = useState("");
  const [basicPass, setBasicPass]   = useState("");

  // Headers tab
  const [headerRows, setHeaderRows] = useState<KVRow[]>([newRow()]);

  // Body tab
  const [body, setBody] = useState("");

  // Response
  const [loading,  setLoading]  = useState(false);
  const [response, setResponse] = useState<ApiResponse | null>(null);
  const [resTab,   setResTab]   = useState<ResTab>("body");
  const [error,    setError]    = useState<string | null>(null);

  // ── KV helpers ─────────────────────────────────────────────────────────────
  const makeHandlers = (
    set: React.Dispatch<React.SetStateAction<KVRow[]>>
  ) => ({
    onChange: (id: number, field: keyof KVRow, val: string | boolean) =>
      set(rows => rows.map(r => r.id === id ? { ...r, [field]: val } : r)),
    onRemove: (id: number) =>
      set(rows => rows.length > 1 ? rows.filter(r => r.id !== id) : rows),
    onAdd: () => set(rows => [...rows, newRow()]),
  });

  const paramHandlers  = makeHandlers(setParamRows);
  const headerHandlers = makeHandlers(setHeaderRows);

  // ── Build URL with active query params ────────────────────────────────────
  const buildFinalUrl = () => {
    const activeParams = paramRows.filter(r => r.enabled && r.key.trim());
    if (!activeParams.length) return url;
    const qs = activeParams
      .map(r => `${encodeURIComponent(r.key.trim())}=${encodeURIComponent(r.value)}`)
      .join("&");
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}${qs}`;
  };

  // ── Send ───────────────────────────────────────────────────────────────────
  const send = async () => {
    if (!url.trim()) return;
    setLoading(true);
    setError(null);
    setResponse(null);

    const customHeaders: Record<string, string> = {};
    headerRows.filter(r => r.enabled && r.key.trim())
      .forEach(r => { customHeaders[r.key.trim()] = r.value; });

    const authConfig = {
      type: authType,
      token: bearerToken,
      apiKeyName, apiKeyValue, apiKeyIn,
      username: basicUser,
      password: basicPass,
    };

    try {
      const res = await fetch("/api/proxy-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: buildFinalUrl(),
          method,
          body: body.trim() || undefined,
          customHeaders: Object.keys(customHeaders).length ? customHeaders : undefined,
          authConfig,
        }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); }
      else            { setResponse(data as ApiResponse); setResTab("body"); }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setLoading(false);
    }
  };

  const loadPreset = (p: (typeof PRESET_ENDPOINTS)[number]) => {
    setMethod(p.method as Method);
    setUrl(`${API_BASE}${p.path}`);
    setBody("");
    setParamRows([newRow()]);
    setResponse(null);
    setError(null);
  };

  const activeParamCount  = paramRows.filter(r => r.enabled && r.key.trim()).length;
  const activeHeaderCount = headerRows.filter(r => r.enabled && r.key.trim()).length;

  const tabLabel = (t: ReqTab) => {
    if (t === "params")  return <>Params{activeParamCount > 0  && <Badge n={activeParamCount}  />}</>;
    if (t === "auth")    return <>Authorization{authType !== "session" && <Dot />}</>;
    if (t === "headers") return <>Headers{activeHeaderCount > 0 && <Badge n={activeHeaderCount} />}</>;
    return "Body";
  };

  return (
    <div className="flex flex-col gap-5">

      {/* Page header */}
      <div>
        <h1 className="text-xl font-semibold text-gray-900">API Tester</h1>
        <p className="mt-1 text-sm text-gray-500">
          Test Spring Boot endpoints — session Bearer token is attached automatically.
        </p>
      </div>

      {/* ── URL bar ── */}
      <div className="flex gap-2">
        <select value={method} onChange={e => setMethod(e.target.value as Method)}
          className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500">
          {METHODS.map(m => <option key={m}>{m}</option>)}
        </select>

        <input type="text" value={url} onChange={e => setUrl(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()}
          placeholder="http://localhost:8080/api/..."
          className="flex-1 rounded-md border border-gray-300 px-3 py-2 font-mono text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />

        <button onClick={send} disabled={loading || !url.trim()}
          className="min-w-[90px] rounded-md bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500">
          {loading ? (
            <span className="flex items-center justify-center gap-1.5">
              <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
              </svg>
              Sending
            </span>
          ) : "Send"}
        </button>
      </div>

      {/* ── Preset buttons ── */}
      <div className="flex flex-wrap gap-2">
        {PRESET_ENDPOINTS.map(p => (
          <button key={p.path} onClick={() => loadPreset(p)}
            className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700">
            {p.label}
          </button>
        ))}
      </div>

      {/* ── Request panel ── */}
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">

        {/* Request tabs */}
        <div className="flex border-b border-gray-100 bg-gray-50">
          {(["params", "auth", "headers", "body"] as ReqTab[]).map(tab => (
            <button key={tab} onClick={() => setReqTab(tab)}
              className={`flex items-center gap-1 px-4 py-2.5 text-sm font-medium transition-colors focus:outline-none ${
                reqTab === tab ? "border-b-2 border-blue-500 bg-white text-blue-600" : "text-gray-500 hover:text-gray-700"
              }`}>
              {tabLabel(tab)}
            </button>
          ))}
        </div>

        {/* ── Params tab ── */}
        {reqTab === "params" && (
          <div className="p-4">
            <p className="mb-3 text-xs text-gray-500">
              Enabled params are appended to the URL as query string before sending.
            </p>
            <KVTable rows={paramRows} keyPlaceholder="Parameter" valuePlaceholder="Value"
              {...paramHandlers} />
          </div>
        )}

        {/* ── Auth tab ── */}
        {reqTab === "auth" && (
          <div className="p-4">
            <div className="mb-4 flex items-center gap-3">
              <label className="text-sm font-medium text-gray-700 shrink-0">Type</label>
              <select value={authType} onChange={e => setAuthType(e.target.value as AuthType)}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500">
                {AUTH_TYPES.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
              </select>
            </div>

            {authType === "session" && (
              <p className="rounded-md bg-blue-50 px-4 py-3 text-sm text-blue-700">
                The Bearer token from your current login session will be forwarded automatically.
              </p>
            )}

            {authType === "bearer" && (
              <div className="space-y-2">
                <label className="block text-xs font-medium text-gray-600">Token</label>
                <textarea value={bearerToken} onChange={e => setBearerToken(e.target.value)}
                  placeholder="Paste JWT (without 'Bearer ' prefix)…"
                  rows={4} spellCheck={false}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 font-mono text-xs text-gray-800 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
            )}

            {authType === "apiKey" && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Key name</label>
                    <input type="text" value={apiKeyName} onChange={e => setApiKeyName(e.target.value)}
                      placeholder="X-API-Key"
                      className="w-full rounded-md border border-gray-300 px-3 py-2 font-mono text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Value</label>
                    <input type="text" value={apiKeyValue} onChange={e => setApiKeyValue(e.target.value)}
                      placeholder="your-api-key"
                      className="w-full rounded-md border border-gray-300 px-3 py-2 font-mono text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                </div>
                <div className="flex gap-4">
                  {(["header", "query"] as const).map(loc => (
                    <label key={loc} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                      <input type="radio" name="apiKeyIn" value={loc}
                        checked={apiKeyIn === loc} onChange={() => setApiKeyIn(loc)} />
                      Add to {loc === "header" ? "Header" : "Query Params"}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {authType === "basic" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Username</label>
                  <input type="text" value={basicUser} onChange={e => setBasicUser(e.target.value)}
                    autoComplete="off"
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Password</label>
                  <input type="password" value={basicPass} onChange={e => setBasicPass(e.target.value)}
                    autoComplete="new-password"
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
                </div>
              </div>
            )}

            {authType === "none" && (
              <p className="rounded-md bg-gray-50 px-4 py-3 text-sm text-gray-500">
                No Authorization header will be sent with this request.
              </p>
            )}
          </div>
        )}

        {/* ── Headers tab ── */}
        {reqTab === "headers" && (
          <div className="p-4">
            <p className="mb-3 text-xs text-gray-500">
              Custom headers are merged on top of Authorization and Content-Type.
            </p>
            <KVTable rows={headerRows} keyPlaceholder="Header name" valuePlaceholder="Value"
              {...headerHandlers} />
          </div>
        )}

        {/* ── Body tab ── */}
        {reqTab === "body" && (
          <textarea value={body} onChange={e => setBody(e.target.value)}
            placeholder={'{\n  "key": "value"\n}'}
            rows={10} spellCheck={false}
            className="w-full px-4 py-3 font-mono text-sm text-gray-800 focus:outline-none" />
        )}
      </div>

      {/* ── Error ── */}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* ── Response panel ── */}
      {response && (
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-100 bg-gray-50 px-4 py-2.5">
            <StatusBadge status={response.status} />
            <span className="text-sm text-gray-500">{response.statusText}</span>
            <span className="ml-auto rounded bg-gray-100 px-2 py-0.5 font-mono text-xs text-gray-500">
              {response.elapsed} ms
            </span>
          </div>

          <div className="flex border-b border-gray-100">
            {(["body", "headers"] as ResTab[]).map(tab => (
              <button key={tab} onClick={() => setResTab(tab)}
                className={`px-4 py-2 text-sm font-medium capitalize transition-colors focus:outline-none ${
                  resTab === tab ? "border-b-2 border-blue-500 text-blue-600" : "text-gray-500 hover:text-gray-700"
                }`}>
                {tab}
                {tab === "headers" && (
                  <span className="ml-1.5 rounded-full bg-gray-100 px-1.5 py-0.5 text-xs text-gray-500">
                    {Object.keys(response.headers).length}
                  </span>
                )}
              </button>
            ))}
          </div>

          {resTab === "body" && (
            <pre className="max-h-[500px] overflow-auto px-4 py-4 font-mono text-sm leading-relaxed text-gray-800">
              {response.body ? tryFormatJson(response.body) : "(empty response)"}
            </pre>
          )}

          {resTab === "headers" && (
            <div className="divide-y divide-gray-50">
              {Object.entries(response.headers).map(([k, v]) => (
                <div key={k} className="flex px-4 py-2 text-sm">
                  <span className="w-56 shrink-0 font-medium text-gray-500">{k}</span>
                  <span className="break-all text-gray-800">{v}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Tiny helper components ──────────────────────────────────────────────────
function Badge({ n }: { n: number }) {
  return (
    <span className="ml-1.5 rounded-full bg-blue-100 px-1.5 py-0.5 text-xs font-medium text-blue-700">
      {n}
    </span>
  );
}

function Dot() {
  return <span className="ml-1.5 h-1.5 w-1.5 rounded-full bg-orange-400 inline-block" />;
}
