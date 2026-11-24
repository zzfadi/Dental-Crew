import { createContext, useEffect, useState } from "react";
import { useAppApi, useNavigate, useTheme } from "@kirocrew/app-sdk";
import { Btn, Skeleton } from "@kirocrew/app-sdk/ui";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/api.ts
var BASE = "/api/apps/dental-crew";
var ApiError = class extends Error {
	status;
	code;
	details;
	constructor(status, message, code, details) {
		super(message);
		this.status = status;
		this.code = code;
		this.details = details;
	}
};
function toApiError(e) {
	if (e instanceof ApiError) return e;
	const any = e;
	let msg = "We could not reach Dental. Try again, or check About.", code = "unknown";
	try {
		const j = JSON.parse(any.body ?? "");
		if (j.error) msg = j.error;
		if (j.code) code = j.code;
	} catch {}
	return new ApiError(any.status ?? 0, msg, code);
}
var q = (o) => {
	const s = Object.entries(o).filter(([, v]) => v !== void 0 && v !== null && v !== "").map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join("&");
	return s ? `?${s}` : "";
};
function makeClient(t) {
	const g = (p) => t("GET", p);
	const w = (m, p, b) => t(m, p, b);
	return {
		health: () => g("/health"),
		practice: () => g("/practice"),
		settings: () => g("/settings"),
		putSettings: (b) => w("PUT", "/settings", b),
		putContext: (b) => w("PUT", "/context", b),
		getContext: () => g("/context"),
		huddle: (date) => g(`/huddle${q({ date })}`),
		counts: () => g("/counts"),
		patients: (f) => g(`/patients${q({
			q: f.q,
			provider_id: f.provider_id,
			has_alert: f.has_alert || void 0
		})}`),
		credits: () => g("/credits"),
		patient: (id) => g(`/patients/${id}`),
		addNote: (id, b) => w("POST", `/patients/${id}/notes`, b),
		appointments: (from, to) => g(`/appointments${q({
			from,
			to
		})}`),
		patchAppointment: (id, b) => w("PATCH", `/appointments/${id}`, b),
		plans: (patient_id) => g(`/treatment-plans${q({ patient_id })}`),
		image: (id) => g(`/images/${id}`),
		imageFile: (id) => g(`/images/${id}/file`),
		analyses: (id) => g(`/images/${id}/analyses`),
		acceptFinding: (id, user_id) => w("POST", `/findings/${id}/accept`, { user_id }),
		rejectFinding: (id, user_id, reason) => w("POST", `/findings/${id}/reject`, {
			user_id,
			reason: reason || void 0
		}),
		startRun: (b) => w("POST", "/runs", b),
		run: (id) => g(`/runs/${id}`),
		cancelRun: (id, user_id) => w("POST", `/runs/${id}/cancel`, { user_id }),
		acceptNote: (id, user_id, text) => w("POST", `/notes/${id}/accept`, {
			user_id,
			text
		}),
		rejectNote: (id, user_id) => w("POST", `/notes/${id}/reject`, { user_id }),
		claims: () => g("/claims"),
		claim: (id) => g(`/claims/${id}`),
		createClaim: (b) => w("POST", "/claims", b),
		acceptClaim: (id, user_id) => w("POST", `/claims/${id}/accept`, { user_id }),
		rejectClaim: (id, user_id, reason) => w("POST", `/claims/${id}/reject`, {
			user_id,
			reason
		}),
		patchClaim: (id, b) => w("PATCH", `/claims/${id}`, b),
		messages: () => g("/messages"),
		patchMessage: (id, b) => w("PATCH", `/messages/${id}`, b),
		acceptMessage: (id, user_id, body) => w("POST", `/messages/${id}/accept`, {
			user_id,
			body
		}),
		rejectMessage: (id, user_id) => w("POST", `/messages/${id}/reject`, { user_id }),
		halloween: () => g("/halloween"),
		keepHalloween: (id, user_id) => w("POST", `/halloween/${id}/accept`, { user_id }),
		discardHalloween: (id, user_id) => w("POST", `/halloween/${id}/reject`, { user_id }),
		reseed: (user_id) => w("POST", "/admin/reseed", {
			user_id,
			confirm: "RESEED"
		})
	};
}
function realTransport(api) {
	return async (method, path, body) => {
		try {
			return await api.request(BASE + path, {
				method,
				headers: body === void 0 ? void 0 : { "Content-Type": "application/json" },
				body: body === void 0 ? void 0 : JSON.stringify(body)
			});
		} catch (e) {
			throw toApiError(e);
		}
	};
}
function flag(name) {
	const s = new URLSearchParams(window.location.search);
	if (s.has(name)) return s.get(name);
	const h = window.location.hash.split("?")[1];
	return h ? new URLSearchParams(h).get(name) : null;
}
createContext(null);
var fmtDate = (d) => new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString("en-US", {
	weekday: "short",
	month: "short",
	day: "numeric"
});
var fmtTime = (d) => new Date(d).toLocaleTimeString("en-US", {
	hour: "numeric",
	minute: "2-digit",
	timeZone: "America/Los_Angeles"
});
var LIC = {
	"CC0-1.0": "https://creativecommons.org/publicdomain/zero/1.0/",
	"CC-BY-2.0": "https://creativecommons.org/licenses/by/2.0/",
	"CC-BY-3.0": "https://creativecommons.org/licenses/by/3.0/",
	"CC-BY-4.0": "https://creativecommons.org/licenses/by/4.0/"
};
var authorOf = (a) => (typeof a === "string" ? a : "").split(/\. License:/)[0].trim();
function Credit({ d, small }) {
	if (!d.license) return null;
	const href = Object.hasOwn(LIC, d.license) ? LIC[d.license] : null;
	return /* @__PURE__ */ jsxs("div", {
		className: `dc-credit${small ? " dc-credit-sm" : ""}`,
		children: [
			authorOf(d.author) || "Author not given",
			" · ",
			href ? /* @__PURE__ */ jsx("a", {
				href,
				target: "_blank",
				rel: "noreferrer",
				children: d.license
			}) : d.license,
			" · resized, metadata removed"
		]
	});
}
// src/styles.ts
var CSS = `
.dc-root{--dc-bg:var(--bg,#fbfaf7);--dc-surface:var(--card,#ffffff);--dc-text:var(--text,#1f2328);--dc-muted:var(--muted,#5b636e);--dc-accent:var(--accent,#127a74);
 --dc-healthy:#1a7f37;--dc-watch:#9a6700;--dc-treat:#c4321f;--dc-done:#3b5bdb;--dc-viewer:#0b0c0e;--dc-syn-bg:#5c4400;--dc-syn-fg:#fff4d6;--dc-border:var(--border,#d8dade);--dc-soft:#f1f4f3;
 --dc-mono:var(--mono,ui-monospace,SFMono-Regular,Menlo,monospace);
 background:var(--dc-bg);color:var(--dc-text);font-family:var(--font-body,system-ui,-apple-system,"Segoe UI",sans-serif);font-size:14px;line-height:1.45;
 height:100%;min-height:100vh;display:flex;flex-direction:column;box-sizing:border-box;position:relative;overflow-x:hidden}
.dc-root.dc-dark{--dc-bg:var(--bg,#15171a);--dc-surface:var(--card,#1e2126);--dc-text:var(--text,#e8eaed);--dc-muted:var(--muted,#a3abb5);--dc-accent:var(--accent,#4fc3b8);
 --dc-healthy:#3fb950;--dc-watch:#d29922;--dc-treat:#ff7b72;--dc-done:#79a1ff;--dc-syn-bg:#ffd866;--dc-syn-fg:#3a2e00;--dc-border:var(--border,#353a42);--dc-soft:#262a30}
.dc-root *{box-sizing:border-box}
.dc-root a{color:var(--dc-accent)}
.dc-root :focus-visible{outline:2px solid var(--dc-accent);outline-offset:2px}
.dc-synth{background:var(--dc-syn-bg);color:var(--dc-syn-fg);text-align:center;font-size:12px;padding:4px 8px;letter-spacing:.02em;position:sticky;top:0;z-index:5}
.dc-degraded{border-bottom:2px solid var(--dc-treat);background:var(--dc-surface);color:var(--dc-text);font-size:13px;padding:6px 12px}
.dc-note-off{font-size:12px;color:var(--dc-muted);flex-basis:100%}
.dc-body{display:flex;flex:1;min-height:0}
.dc-rail{width:200px;flex:none;border-right:1px solid var(--dc-border);background:var(--dc-surface);padding:12px 8px;display:flex;flex-direction:column;gap:2px}
.dc-brand{font-weight:700;font-size:16px;padding:4px 12px 12px;color:var(--dc-accent)}
.dc-nav{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:8px;color:var(--dc-text)!important;text-decoration:none;min-height:40px;border:0;background:none;font:inherit;cursor:pointer}
.dc-nav:hover{background:var(--dc-soft)}
.dc-nav.on{background:color-mix(in srgb,var(--dc-accent) 14%,transparent);color:var(--dc-accent)!important;font-weight:600}
.dc-nav-i{width:20px;text-align:center}
.dc-main{flex:1;min-width:0;display:flex;flex-direction:column;overflow-y:auto}
.dc-header{padding:16px 24px 0}
.dc-head-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end}
.dc-pchip{font-size:12px;border:1px solid var(--dc-border);border-radius:12px;padding:2px 10px;text-decoration:none}
.dc-you{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--dc-muted)}
.dc-you select{font:inherit;font-size:13px;color:var(--dc-text);background:var(--dc-surface);border:1px solid var(--dc-border);border-radius:8px;padding:6px 8px;min-height:36px;max-width:220px}
.dc-demo-roles{font-size:11px;color:var(--dc-muted);font-style:italic}
.dc-screen{padding:16px 24px;flex:1;display:flex;flex-direction:column;gap:16px;min-width:0}
.dc-foot{display:flex;gap:16px;flex-wrap:wrap;align-items:center;padding:12px 24px;border-top:1px solid var(--dc-border);font-size:12px}
.dc-mockchip{background:var(--dc-watch);color:#fff;border-radius:10px;padding:1px 8px;font-weight:600}
.dc-dark .dc-mockchip{color:#15171a}
.dc-asst{width:300px;flex:none;border-left:1px solid var(--dc-border);background:var(--dc-surface);padding:16px;display:flex;flex-direction:column;gap:8px;overflow-y:auto}
.dc-asst-h{display:flex;justify-content:space-between;align-items:center}
.dc-asst-x{display:inline-flex}
.dc-unset-note{font-size:13px;border:1px dashed var(--dc-watch);border-left:3px solid var(--dc-watch);border-radius:6px;padding:8px 10px;background:color-mix(in srgb,var(--dc-watch) 10%,transparent);color:var(--dc-text)}.dc-unset-sm{font-size:12px;padding:4px 8px}
.dc-thumb-ph{display:flex;align-items:center;justify-content:center;padding:6px}.dc-thumb-ph .dc-unset-note{background:var(--dc-surface)}
.dc-viewer-unset{aspect-ratio:16/9;justify-content:center}
.dc-credit{font-size:12px;color:var(--dc-muted);margin-top:4px;overflow-wrap:anywhere}.dc-credit-sm{font-size:11px}
.dc-row-scroll{overflow-x:auto;max-width:100%}.dc-row-scroll>*{flex-wrap:nowrap!important;max-width:none!important;width:max-content}.dc-row-scroll button{white-space:nowrap;flex:none}
.dc-need-main{display:flex;flex-direction:column;gap:2px}.dc-need-ids{font-size:11px}
.dc-seed{font-style:italic;border-style:dotted}
.dc-why{font-style:italic}
.dc-you-sheet{padding:8px 12px;gap:8px}
.dc-bottom-ask{display:none!important}
.dc-hw .dc-hw-primary:not(:disabled){background:#ff9800!important;color:#1a0f00!important;border-color:#ff9800!important}
.dc-asst-b{display:flex;flex-direction:column;gap:8px}
.dc-sugg{text-align:left;font:inherit;font-size:13px;background:var(--dc-soft);color:var(--dc-text);border:1px solid var(--dc-border);border-radius:8px;padding:8px 10px;cursor:pointer;min-height:36px}
.dc-notice-card,.dc-notice{font-size:12px;border-left:3px solid var(--dc-accent);padding:8px 10px;background:color-mix(in srgb,var(--dc-accent) 8%,transparent);border-radius:6px}
.dc-fab,.dc-bottom,.dc-sheet{display:none}
@media (min-width:1100px){
 .dc-asst-off .dc-asst{display:none}
 .dc-asst-off .dc-fab{display:block;position:fixed;right:16px;bottom:16px;z-index:10;background:var(--dc-accent);color:#fff;border:0;border-radius:24px;padding:12px 18px;font:inherit;font-weight:600;box-shadow:0 4px 16px #0003;min-height:44px}
 .dc-dark.dc-asst-off .dc-fab{color:#15171a}
}
.dc-boot{padding:24px}
.dc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.dc-h2{font-size:20px;line-height:1.2;margin:0}
.dc-h3{font-size:16px;line-height:1.2;margin:0 0 8px}
.dc-meta,.dc-muted{color:var(--dc-muted);font-size:12px}
.dc-label{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--dc-muted);font-weight:600}
.dc-card{background:var(--dc-surface);border:1px solid var(--dc-border);border-radius:8px;padding:16px;min-width:0;display:flex;flex-direction:column;gap:8px}
.dc-toolbar,.dc-row-wrap,.dc-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.dc-toolbar{justify-content:space-between}
.dc-stack{display:flex;flex-direction:column;gap:12px;min-width:0}
.dc-split{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:16px}
.dc-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}
.dc-stat-tip{position:relative}.dc-stat-tip>:last-child{position:absolute;top:8px;right:8px}
.dc-tooth{font-family:var(--dc-mono);font-size:13px;font-weight:600;white-space:nowrap}
.dc-chip{font-size:11px;border:1px solid var(--dc-border);border-radius:10px;padding:0 8px;color:var(--dc-muted)}
.dc-st{display:inline-flex;gap:4px;align-items:center;font-size:12px;border-radius:10px;padding:1px 8px;border:1px solid currentColor;white-space:nowrap}
.dc-st-healthy{color:var(--dc-healthy)}.dc-st-watch{color:var(--dc-watch)}.dc-st-treat,.dc-st-rejected{color:var(--dc-treat)}.dc-st-done,.dc-st-existing{color:var(--dc-done)}
.dc-st-accepted,.dc-st-kept,.dc-st-final{color:var(--dc-healthy)}.dc-st-draft{color:var(--dc-muted);border-style:dashed}
.dc-fact{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px;border:1px solid var(--dc-watch);color:var(--dc-text);background:color-mix(in srgb,var(--dc-watch) 10%,transparent);border-radius:6px;padding:6px 10px}
.dc-fact-k{font-weight:700;color:var(--dc-watch);letter-spacing:.04em}
.dc-fact-sm{padding:3px 8px;font-size:11px}
.dc-disclaimer{font-size:12px;color:var(--dc-muted);border-top:1px solid var(--dc-border);padding-top:8px;margin:0}
.dc-draft{border-style:dashed!important;border-color:var(--dc-muted)!important}
.dc-alerts{display:flex;flex-wrap:wrap;gap:12px;background:color-mix(in srgb,var(--dc-treat) 12%,transparent);color:var(--dc-treat);border:1px solid var(--dc-treat);border-radius:8px;padding:8px 12px;font-weight:600}
.dc-alert-chip{color:var(--dc-treat);font-size:12px;font-weight:600}
.dc-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.dc-flag{font-size:11px;border-radius:10px;padding:1px 8px;background:var(--dc-soft);color:var(--dc-text)}
.dc-flag-ai_draft{border:1px dashed var(--dc-muted)}.dc-flag-unconfirmed{color:var(--dc-watch);border:1px solid var(--dc-watch);background:none}
.dc-visits,.dc-needs,.dc-mlist,.dc-conds,.dc-flist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}
.dc-visit{display:flex;gap:12px;width:100%;text-align:left;font:inherit;color:inherit;background:none;border:0;border-bottom:1px solid var(--dc-border);padding:10px 4px;cursor:pointer;min-height:44px}
.dc-visit:hover,.dc-mrow:hover,.dc-prow:hover{background:var(--dc-soft)}
.dc-time{font-family:var(--dc-mono);font-weight:600;width:76px;white-space:nowrap;flex:none;color:var(--dc-accent)}
.dc-visit-main{min-width:0;overflow-wrap:anywhere}
.dc-needs li{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--dc-border)}.dc-needs li>span{flex:1;min-width:0;font-size:13px}
.dc-empty{padding:16px 0}.dc-empty-i{font-size:28px}
.dc-error{border-color:var(--dc-treat)}
.dc-err-t{font-weight:600}
.dc-code{font-family:var(--dc-mono);font-size:11px;color:var(--dc-muted)}
.dc-inline-err{color:var(--dc-treat);font-size:13px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.dc-ok{color:var(--dc-healthy);font-size:13px}
.dc-loading{display:flex;flex-direction:column;gap:8px}
.dc-sk-row{height:40px;border-radius:8px}
.dc-sk-img{aspect-ratio:16/9;width:100%;border-radius:8px}
.dc-field{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--dc-muted)}
.dc-textarea{font:inherit;color:var(--dc-text);background:var(--dc-surface);border:1px solid var(--dc-border);border-radius:8px;padding:8px;min-height:110px;width:100%}
.dc-filters{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.dc-filters>*:first-child{flex:1 1 220px;min-width:0}
.dc-ptable{display:flex;flex-direction:column;border:1px solid var(--dc-border);border-radius:8px;background:var(--dc-surface);overflow:hidden}
.dc-prow{display:grid;grid-template-columns:2fr .5fr 1.4fr .8fr 1fr 1fr;gap:8px;align-items:center;padding:10px 16px;border:0;border-bottom:1px solid var(--dc-border);background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;min-height:44px;width:100%}
.dc-prow-h{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--dc-muted);cursor:default;background:var(--dc-soft)}
.dc-lbl{display:none}
.dc-legend{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:12px}
.dc-leg{border-left:4px solid;padding-left:6px}
.dc-leg-draft{border:2px dashed var(--dc-muted);border-radius:10px;padding:0 8px}
.dc-prov-teal{border-left:4px solid #127a74!important}.dc-prov-violet{border-left:4px solid #7c4dbd!important}.dc-prov-amber{border-left:4px solid #b7791f!important}
.dc-scroll-x{overflow-x:auto;max-width:100%}
.dc-week{display:grid;grid-template-columns:repeat(5,minmax(180px,1fr));gap:8px;min-width:900px}
.dc-chairs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.dc-week-col,.dc-chair-col{display:flex;flex-direction:column;gap:6px}
.dc-week-h{font-weight:600;font-size:13px;padding:6px 8px;background:var(--dc-soft);border-radius:6px}
.dc-closed{color:var(--dc-muted);font-style:italic;padding:16px 8px}
.dc-block{background:var(--dc-surface);border:1px solid var(--dc-border);border-radius:8px;overflow:hidden}
.dc-block.dc-cancel{opacity:.55}
.dc-block-h{display:flex;flex-direction:column;gap:2px;align-items:flex-start;width:100%;text-align:left;font:inherit;color:inherit;background:none;border:0;padding:8px 10px;cursor:pointer;min-height:44px}
.dc-block-d{padding:0 10px 10px;display:flex;flex-direction:column;gap:6px}
.dc-tabs-scroll{overflow-x:auto;max-width:100%;display:flex;gap:4px}
.dc-tab{font:inherit;background:none;border:0;border-bottom:2px solid transparent;color:var(--dc-muted);padding:8px 12px;cursor:pointer;white-space:nowrap;min-height:40px}
.dc-tab.on{color:var(--dc-text);border-bottom-color:var(--dc-accent);font-weight:600}
.dc-chart{display:flex;flex-direction:column;gap:8px;min-width:0}
.dc-rl{display:flex;justify-content:space-between;font-size:11px;color:var(--dc-muted);font-weight:700}
.dc-grid{display:flex;flex-direction:column;gap:10px;overflow-x:auto}
.dc-arch{display:flex;gap:4px;justify-content:center}
.dc-mid{width:2px;background:var(--dc-border);margin:0 4px}
.dc-t{width:36px;height:52px;flex:none;border-radius:8px;border:1px solid var(--dc-border);background:var(--dc-surface);color:var(--dc-text);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;cursor:pointer;font:inherit;padding:0}
.dc-t-u{font-family:var(--dc-mono);font-weight:700;font-size:14px;line-height:1.1}
.dc-t-f{font-family:var(--dc-mono);font-size:11px;color:var(--dc-muted);line-height:1.1}
.dc-t-g{font-size:11px;line-height:1.1}
.dc-t-watch{background:color-mix(in srgb,var(--dc-watch) 15%,var(--dc-surface));color:var(--dc-watch)}
.dc-t-treat{background:color-mix(in srgb,var(--dc-treat) 15%,var(--dc-surface));color:var(--dc-treat)}
.dc-t-done{background:color-mix(in srgb,var(--dc-done) 15%,var(--dc-surface));color:var(--dc-done)}
.dc-t-healthy .dc-t-g{color:var(--dc-healthy)}
.dc-t-watch .dc-t-u,.dc-t-treat .dc-t-u,.dc-t-done .dc-t-u{color:var(--dc-text)}
.dc-t-draft{outline:2px dashed var(--dc-muted);outline-offset:1px}
.dc-t-sel{box-shadow:0 0 0 2px var(--dc-accent)}
.dc-conds li{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:4px 0;border-bottom:1px solid var(--dc-border)}
.dc-perio{border-collapse:collapse;font-family:var(--dc-mono);font-size:13px;min-width:520px}
.dc-perio th,.dc-perio td{border:1px solid var(--dc-border);padding:6px 8px;text-align:center}
.dc-pd-treat{color:var(--dc-treat);font-weight:700}.dc-pd-watch{color:var(--dc-watch);font-weight:700}
.dc-bop{color:var(--dc-treat)}
.dc-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
.dc-thumb{display:flex;flex-direction:column;gap:6px;align-items:flex-start;background:var(--dc-surface);border:1px solid var(--dc-border);border-radius:8px;padding:8px;cursor:pointer;font:inherit;color:inherit;text-align:left}
.dc-thumb img,.dc-thumb-ph{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:6px;background:var(--dc-viewer)}
.dc-img-head{display:flex;flex-direction:column;gap:6px}
.dc-imaging{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px;align-items:start}
.dc-img-main{display:flex;flex-direction:column;gap:8px;min-width:0}
.dc-viewer-tools{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.dc-slider{display:flex;gap:4px;align-items:center;font-size:13px}
.dc-slider input{width:90px}
/* R3h: a real film (1463-2843 px) was cropped at fit, since max-height:100% has no definite height here.
   The img fills the 16:9 box; object-fit scale-down keeps the whole film in view and never
   upscales, so a small image shows at native size, centered (review r5 #9). */
.dc-viewer{background:var(--dc-viewer);border-radius:8px;aspect-ratio:16/9;overflow:hidden;position:relative;cursor:grab;touch-action:none;width:100%}
.dc-viewer img{position:absolute;inset:0;width:100%;height:100%;object-fit:scale-down;transition:transform .12s ease-out;user-select:none}
.dc-compare{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.dc-strip{display:flex;flex-direction:column;gap:4px;background:var(--dc-soft);border-radius:8px;padding:8px;overflow-x:auto}
.dc-strip-row{display:flex;gap:2px;align-items:flex-start;min-width:min-content;font-size:12px;flex-wrap:nowrap}
.dc-general{flex-wrap:wrap;gap:6px;align-items:center;color:var(--dc-muted)}
.dc-pin-cell{width:26px;display:flex;flex-direction:column;align-items:center;gap:2px;flex:none}
.dc-strip-n{font-family:var(--dc-mono);font-size:10px;color:var(--dc-muted)}
.dc-pin-cell.on .dc-strip-n{color:var(--dc-text);font-weight:700}
.dc-pin{width:22px;height:22px;border-radius:50%;border:2px dashed var(--dc-muted);background:var(--dc-surface);color:var(--dc-text);font-size:11px;font-weight:700;cursor:pointer;padding:0}
.dc-pin-accepted{border:2px solid var(--dc-healthy)}.dc-pin-rejected{border:2px solid var(--dc-treat);opacity:.6}
.dc-pin.hi,.dc-frow.hi{box-shadow:0 0 0 2px var(--dc-accent)}
.dc-findings{max-height:none}
.dc-frow{border:1px solid var(--dc-border);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:4px}
.dc-frow-draft{border-style:dashed}
.dc-frow-rejected{opacity:.7}
.dc-fnum{width:22px;height:22px;border-radius:50%;background:var(--dc-text);color:var(--dc-surface);font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}
.dc-conf{font-size:11px;border-radius:10px;padding:0 8px;border:1px solid var(--dc-border)}
.dc-conf-high{font-weight:700}.dc-conf-medium{font-weight:600}
.dc-decide{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.dc-wait{font-size:12px;color:var(--dc-muted);font-style:italic}
.dc-run{border-color:var(--dc-accent)}
.dc-run-row{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
.dc-runbtn{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dc-sends{margin:0;padding-left:18px;font-size:12px;overflow-wrap:anywhere}
.dc-progress{height:4px;background:var(--dc-soft);border-radius:2px;overflow:hidden}
.dc-progress span{display:block;height:100%;width:40%;background:var(--dc-accent);animation:dc-slide 1.2s infinite ease-in-out}
@keyframes dc-slide{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}
.dc-plan-row{display:grid;grid-template-columns:110px minmax(0,1fr) auto auto auto;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--dc-border)}
.dc-plain-l{font-size:15px;font-weight:600}
.dc-est{display:flex;flex-direction:column;font-size:12px;text-align:right}
.dc-grey{opacity:.6}
.dc-note-line{font-size:12px;color:var(--dc-muted);margin:0}
.dc-master{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);gap:16px;align-items:start}
.dc-master-list{display:flex;flex-direction:column;gap:8px;min-width:0}
.dc-mrow{display:flex;flex-wrap:wrap;gap:6px;align-items:center;width:100%;text-align:left;font:inherit;color:inherit;background:var(--dc-surface);border:1px solid var(--dc-border);border-radius:8px;padding:10px 12px;cursor:pointer;min-height:44px}
.dc-mrow.on{border-color:var(--dc-accent);box-shadow:0 0 0 1px var(--dc-accent)}
.dc-detail{min-width:0}
.dc-cdt{font-size:12px;font-weight:600;color:var(--dc-muted);border:1px dashed var(--dc-border);border-radius:6px;padding:4px 8px;align-self:flex-start}
.dc-packet{border:1px solid var(--dc-border);border-radius:8px;padding:12px;max-height:420px;overflow:auto;overflow-wrap:anywhere}
.dc-plain{margin:0;padding-left:18px}
.dc-pick{display:flex;flex-wrap:wrap;gap:8px}
.dc-about p{margin:0}
.dc-demo-roles-p{font-size:13px}
.dc-pre{white-space:pre-wrap;margin:0}
.dc-hw{background:linear-gradient(160deg,#2a1650,#120a24);color:#fff3e0;border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:12px;--dc-surface:#ffffff14;--dc-border:#ff980066;--dc-text:#fff3e0;--dc-muted:#e2d4f2;--dc-accent:#ff9800}
.dc-hw-h{margin:0;font-size:20px;color:#ffb74d}
.dc-hw-card{background:#ffffff12!important;border-style:dashed!important;border-color:#ff980088!important;color:#fff3e0}
.dc-hw-list{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:8px}
.dc-hw-meta{color:#e2d4f2;font-size:12px}
.dc-hw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.dc-hw-img{width:100%;border-radius:8px;background:#0006}
.dc-hw-cap{font-style:italic;margin:0}
.dc-hw-tag{font-size:11px;border:1px solid #ff9800;border-radius:10px;padding:0 8px;color:#ffb74d}
.dc-hw-foot{border-top:1px dashed #ff980088;padding-top:8px;font-size:12px;color:#ffcc80}
.dc-panel .dc-pad{padding:12px}
.dc-panel-img img{width:100%;border-radius:6px;background:var(--dc-viewer)}
.dc-narrow-only,.dc-narrow-flex{display:none!important}
.dc-wide-flex{display:flex}
@media (max-width:1099px){
 .dc-rail{width:64px}.dc-nav-l,.dc-brand span{display:none}.dc-nav{justify-content:center}
 .dc-asst{display:none;position:fixed;right:0;top:0;bottom:0;width:min(320px,100%);z-index:20;box-shadow:-4px 0 24px #0004}
 .dc-asst.open{display:flex}.dc-asst-x{display:inline-flex}
 .dc-fab{display:block;position:fixed;right:16px;bottom:16px;z-index:10;background:var(--dc-accent);color:#fff;border:0;border-radius:24px;padding:12px 18px;font:inherit;font-weight:600;box-shadow:0 4px 16px #0003;min-height:44px}
 .dc-dark .dc-fab{color:#15171a}
 .dc-imaging{grid-template-columns:minmax(0,1fr)}
 .dc-main{padding-bottom:80px}
}
@media (max-width:1360px){.dc-viewer{max-height:520px}}
@media (max-width:960px){.dc-compare{grid-template-columns:1fr}.dc-split,.dc-master{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){
 .dc-rail{display:none}
 .dc-bottom{display:flex;position:sticky;bottom:0;z-index:9;background:var(--dc-surface);border-top:1px solid var(--dc-border);justify-content:space-around}
 .dc-bottom .dc-nav{flex-direction:column;gap:0;font-size:11px;padding:6px 2px;min-height:52px;min-width:44px;flex:1}
 .dc-sheet{display:flex;flex-direction:column;position:fixed;left:0;right:0;bottom:56px;z-index:12;background:var(--dc-surface);border-top:1px solid var(--dc-border);padding:8px;box-shadow:0 -4px 16px #0003}
 .dc-fab{display:none!important}.dc-bottom-ask{display:flex!important}.dc-main{padding-bottom:0}
 .dc-you-head,.dc-head-actions>.dc-demo-roles{display:none!important}
 .dc-header{padding:12px 12px 0}.dc-screen{padding:12px;gap:12px}.dc-foot{padding:12px;padding-bottom:24px}
 .dc-card{padding:12px}
 .dc-head-actions{justify-content:flex-start}.dc-you select{max-width:100%}
 .dc-stats{grid-template-columns:1fr 1fr}
 .dc-wide-only,.dc-wide-flex{display:none!important}
 .dc-narrow-only{display:block!important}.dc-narrow-flex{display:flex!important}
 .dc-prow-h{display:none}.dc-prow{grid-template-columns:1fr 1fr;padding:12px}.dc-prow>:first-child{grid-column:1/-1}.dc-lbl{display:inline;color:var(--dc-muted);font-size:12px}
 .dc-plan-row{grid-template-columns:1fr;gap:4px}.dc-est{text-align:left}
 .dc-master.has-detail .dc-master-list{display:none}
 .dc-t{width:28px;height:44px}
 .dc-arch{flex-wrap:wrap}
 .dc-viewer-tools .dc-slider input{width:70px}
 .dc-time{width:64px}
 button,.dc-nav,.dc-sugg{min-height:44px}
}
@media (prefers-reduced-motion:reduce){.dc-viewer img{transition:none}.dc-progress span{animation:none}}
`;
// src/panel.tsx
function PatientPanel() {
	const appApi = useAppApi();
	const nav = useNavigate();
	const dark = useTheme().mode === "dark";
	const [v, setV] = useState(null);
	const [err, setErr] = useState(null);
	const [n, setN] = useState(0);
	useEffect(() => {
		let off = false;
		(async () => {
			try {
				const api = makeClient(realTransport(appApi));
				if (flag("mock") === "1") throw new ApiError(404, "The Patient tab needs the Dental backend. Mock data stays on the Dental page.", "mock_only");
				await api.health();
				const c = await api.getContext();
				const pd = c.patient_id ? await api.patient(c.patient_id) : null;
				const img = c.image_id ? await api.image(c.image_id) : null;
				let unset = false;
				const url = c.image_id ? (await api.imageFile(c.image_id).catch((e) => {
					unset = toApiError(e).code === "test_data_root_unset";
					return null;
				}))?.data_url ?? null : null;
				const next = pd?.appointments.filter((a) => !["done", "cancelled"].includes(a.status)).sort((a, b) => a.start.localeCompare(b.start))[0] ?? null;
				if (!off) setV({
					patient: pd?.patient ?? null,
					next,
					img,
					url,
					unset
				});
			} catch (e) {
				if (!off) setErr(toApiError(e));
			}
		})();
		const h = setTimeout(() => setN(n + 1), 15e3);
		return () => {
			off = true;
			clearTimeout(h);
		};
	}, [n]);
	const p = v?.patient;
	const counts = v?.img ? [
		"draft",
		"accepted",
		"rejected"
	].map((s) => `${v.img.findings.filter((f) => f.state === s).length} ${s}`).join(" · ") : "";
	return /* @__PURE__ */ jsxs("div", {
		className: `dc-root dc-panel${dark ? " dc-dark" : ""}`,
		children: [
			/* @__PURE__ */ jsx("style", { children: CSS }),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-synth",
				role: "note",
				children: [/* @__PURE__ */ jsx("strong", { children: "SYNTHETIC DEMO" }), " — made-up patients, public test images"]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-stack dc-pad",
				children: err ? /* @__PURE__ */ jsxs("div", {
					className: "dc-inline-err",
					role: "alert",
					children: [
						err.message,
						" ",
						/* @__PURE__ */ jsx("code", {
							className: "dc-code",
							children: err.code
						}),
						" ",
						/* @__PURE__ */ jsx(Btn, {
							onClick: () => {
								setErr(null);
								setN(n + 1);
							},
							children: "Try again"
						})
					]
				}) : !v ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Skeleton, { className: "dc-sk-row" }), /* @__PURE__ */ jsx(Skeleton, { className: "dc-sk-row" })] }) : !p ? /* @__PURE__ */ jsx("p", {
					className: "dc-muted",
					children: "No patient open in Dental. Open a chart there and it shows here."
				}) : /* @__PURE__ */ jsxs(Fragment, { children: [
					/* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsxs("strong", { children: [
							p.first_name,
							" ",
							p.last_name
						] }),
						" ",
						/* @__PURE__ */ jsxs("span", {
							className: "dc-meta",
							children: [
								"· ",
								p.age,
								" · ",
								p.id,
								" (synthetic)"
							]
						})
					] }),
					p.medical_alerts.length > 0 && /* @__PURE__ */ jsx("div", {
						className: "dc-alerts",
						children: p.medical_alerts.map((a) => /* @__PURE__ */ jsxs("span", { children: ["⚠ ", a.text] }, a.text))
					}),
					/* @__PURE__ */ jsx("div", {
						className: "dc-meta",
						children: v.next ? `Next visit: ${fmtDate(v.next.start)} ${fmtTime(v.next.start)}` : "No visit booked"
					}),
					v.img && /* @__PURE__ */ jsxs("div", {
						className: "dc-panel-img",
						children: [
							v.url && /* @__PURE__ */ jsx("img", {
								src: v.url,
								alt: `${v.img.image.type} ${v.img.image.id}`
							}),
							v.url && /* @__PURE__ */ jsx(Credit, {
								d: v.img,
								small: true
							}),
							!v.url && v.unset && /* @__PURE__ */ jsx("div", {
								className: "dc-unset-note dc-unset-sm",
								role: "note",
								children: "The test-data folder is not set. Set it in Dental → About → Settings."
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "dc-meta",
								children: [
									v.img.image.id,
									" · AI findings: ",
									counts
								]
							})
						]
					}),
					/* @__PURE__ */ jsx(Btn, {
						primary: true,
						onClick: () => nav(`/apps/dental-crew#/patients/${p.id}`),
						children: "Open in Dental"
					})
				] })
			})
		]
	});
}
export { PatientPanel as default };
