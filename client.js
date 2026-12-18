/**
 * dsh-decimal-ledger — Browser UI (Apple HIG Decimal Ledger Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-decimal-ledger",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-decimal-ledger-panel";
    const SIDE_ID = "dsh-decimal-ledger-side";
    const API_BASE = "/dsh-decimal-ledger/api";
    const STYLE_ID = "dsh-decimal-ledger-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "Decimal Ledger",
        "subtitle": "Direct Balance Set · Unbalanced Post · <=0 Transfer · Currency Mix · Mutable Journal",
        "auditTab": "Ledger Bugs",
        "guardTab": "BigInt Journal Gen",
        "hits": "Ledger Bugs",
        "scanBtn": "Audit Ledger Logic",
        "genBtn": "Generate Ledger Engine",
        "noScan": "Click Audit Ledger Logic to catch single-sided money bugs and negative transfer exploits.",
        "cleanMsg": "Journal postings balance strictly in integer minor units without mutable mutations."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "Decimal Ledger 复式账本审计",
        "subtitle": "裸改余额 · 单边记账失衡 · 负数转账 · 跨币种直加 · 篡改流水表",
        "auditTab": "账本缺陷",
        "guardTab": "复式引擎生成",
        "hits": "账本隐患",
        "scanBtn": "审计账本代码",
        "genBtn": "生成 BigInt 复式记账",
        "noScan": "点击「审计账本代码」，抓出转负数套现、借贷不平与直接覆写余额表的高危缺陷。",
        "cleanMsg": "复式记账引擎按最小货币单位整数校验借贷平衡，流水不可篡改！"
      }
    };

    const CSS = `
.dl-root { --dl-bg:#f5f5f7; --dl-surface:#ffffff; --dl-glass:rgba(255,255,255,0.78); --dl-fill:rgba(118,118,128,0.12); --dl-border:rgba(60,60,67,0.12); --dl-text:#1d1d1f; --dl-text-2:rgba(29,29,31,0.68); --dl-blue:#0071e3; --dl-green:#248a3d; --dl-red:#d70015; --dl-red-tint:rgba(255,59,48,0.14); --dl-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --dl-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--dl-font); color:var(--dl-text); background:var(--dl-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .dl-root,[data-theme="dark"] .dl-root,[data-color-mode="dark"] .dl-root { --dl-bg:#000000; --dl-surface:#1c1c1e; --dl-glass:rgba(28,28,30,0.78); --dl-fill:rgba(118,118,128,0.24); --dl-border:rgba(255,255,255,0.12); --dl-text:#f5f5f7; --dl-text-2:rgba(245,245,247,0.70); --dl-blue:#0a84ff; --dl-green:#30d158; --dl-red:#ff453a; --dl-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .dl-root { --dl-bg:#000000; --dl-surface:#1c1c1e; --dl-glass:rgba(28,28,30,0.78); --dl-fill:rgba(118,118,128,0.24); --dl-border:rgba(255,255,255,0.12); --dl-text:#f5f5f7; --dl-text-2:rgba(245,245,247,0.70); --dl-blue:#0a84ff; --dl-green:#30d158; --dl-red:#ff453a; --dl-red-tint:rgba(255,69,58,0.18); } }
.dl-num { font-variant-numeric:tabular-nums; }
.dl-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--dl-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--dl-border); flex-wrap:wrap; }
.dl-seg { display:inline-flex; padding:2px; gap:2px; background:var(--dl-fill); border-radius:10px; }
.dl-seg button { border:0; background:transparent; color:var(--dl-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.dl-seg button[aria-selected="true"] { background:var(--dl-surface); color:var(--dl-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.dl-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--dl-fill); color:var(--dl-text); }
.dl-btn-primary { background:var(--dl-blue); color:#fff; }
.dl-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.dl-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.dl-card { background:var(--dl-surface); border:1px solid var(--dl-border); border-radius:14px; padding:13px 15px; }
.dl-kpi-label { font-size:11px; color:var(--dl-text-2); font-weight:500; }
.dl-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.dl-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--dl-border); background:var(--dl-fill); cursor:pointer; }
.dl-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.dl-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--dl-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--dl-text); font-family:var(--dl-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M4 5L20 5L20 19L4 19L4 5M12 5L12 19M7 10L10 10M14 10L17 10M7 14L10 14M14 14L17 14" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "dl-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("currency=USD scale=2 maxMinorUnits=1000000000");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "dl-root" },
        h("div", { className: "dl-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--dl-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "dl-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "dl-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "dl-btn dl-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "dl-body" },
          h("div", { className: "dl-bento dl-num" },
            h("div", { className: "dl-card" }, h("div", { className: "dl-kpi-label" }, t.filesScanned), h("div", { className: "dl-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "dl-card" }, h("div", { className: "dl-kpi-label" }, t.hits), h("div", { className: "dl-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--dl-red)" : "var(--dl-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "dl-card" }, h("div", { className: "dl-kpi-label" }, t.critical), h("div", { className: "dl-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--dl-red)" : "var(--dl-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "dl-card" }, h("div", { className: "dl-kpi-label" }, t.liveAlerts), h("div", { className: "dl-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "dl-card", style: { color: "var(--dl-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "dl-card", style: { color: "var(--dl-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "dl-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--dl-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "dl-badge", style: { background: "var(--dl-red-tint)", color: "var(--dl-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--dl-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--dl-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "dl-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "dl-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "dl-btn dl-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--dl-mono)", fontSize: 11.5, background: "var(--dl-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "dl-pill dl-num", onClick, title: "Open Decimal Ledger" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `LEDGER · ${c} bugs` : "LEDGER · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 112, label: () => "Decimal Ledger" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "Decimal Ledger",
          guide: [{ id: "dlguide", order: 102, title: () => "Decimal Ledger", description: () => "Double-Entry Accounting & Ledger Integrity Auditor" }],
        }), "dsh-decimal-ledger: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-decimal-ledger-hdr", order: 84 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
