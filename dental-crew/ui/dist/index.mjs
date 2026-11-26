import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { useAppApi, useAppInfo, useChatLauncher, useNavBadge, useNavigate, useNotify, useTheme } from "@kirocrew/app-sdk";
import { Btn, Card, EmptyState, InfoTip, Input, MarkdownRenderer, PageHeader, SearchInput, SegmentedControl, Skeleton, StatCard, Toggle } from "@kirocrew/app-sdk/ui";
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
	let msg = "We could not reach Dental. Try again, or check About.", code = any.status === 413 ? "too_large" : "unknown";
	let details;
	try {
		const j = JSON.parse(any.body ?? "");
		if (j.error && typeof j.error === "object") {
			msg = j.error.message ?? msg;
			code = j.error.code ?? code;
			details = {
				...j.error,
				...j
			};
		} else {
			if (typeof j.error === "string") msg = j.error;
			if (j.code) code = j.code;
			details = j.details && typeof j.details === "object" ? {
				...j,
				...j.details
			} : j;
		}
	} catch {}
	return new ApiError(any.status ?? 0, msg, code, details);
}
var runIdOf = (e) => {
	const d = e.details;
	return typeof d?.run_id === "string" ? d.run_id : null;
};
var q = (o) => {
	const s = Object.entries(o).filter(([, v]) => v !== void 0 && v !== null && v !== "").map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join("&");
	return s ? `?${s}` : "";
};
function makeClient(t, raw) {
	const g = (p) => t("GET", p);
	const blob = (p) => raw("GET", p).then((r) => r.blob());
	const w = (m, p, b) => t(m, p, b);
	return {
		health: () => g("/health"),
		practice: () => g("/practice"),
		config: () => g("/config"),
		putConfig: (b) => w("PUT", "/config", b),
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
		imageFile: (id) => blob(`/images/${id}/file`),
		analyses: (id) => g(`/images/${id}/analyses`),
		acceptFinding: (id, user_id) => w("POST", `/findings/${id}/accept`, { user_id }),
		rejectFinding: (id, user_id, reason) => w("POST", `/findings/${id}/reject`, {
			user_id,
			reason: reason || void 0
		}),
		startRun: (b) => w("POST", "/runs", b),
		runs: (limit = 50) => g(`/runs${q({ limit: String(limit) })}`),
		run: (id) => g(`/runs/${id}`),
		debugRuns: () => g("/debug/runs"),
		loadTestPractice: () => w("POST", "/debug/load-test-practice", {}),
		debugRun: (id) => g(`/debug/runs/${id}`),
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
		startPortrait: (body) => {
			const form = new FormData();
			for (const [k, v] of Object.entries(body)) if (v !== void 0) v instanceof Blob ? form.append(k, v, `${k}.jpg`) : form.append(k, String(v));
			return raw("POST", "/halloween/portraits", form).then((r) => r.json());
		},
		portraitFile: (id) => blob(`/halloween/${id}/portrait`),
		keepHalloween: (id, user_id) => w("POST", `/halloween/${id}/accept`, { user_id }),
		discardHalloween: (id, user_id) => w("POST", `/halloween/${id}/reject`, { user_id }),
		reseed: (user_id) => w("POST", "/admin/reseed", {
			user_id,
			confirm: "RESEED"
		})
	};
}
function realRaw(api) {
	return async (method, path, body) => {
		try {
			return await api.raw(BASE + path, {
				method,
				body
			});
		} catch (e) {
			throw toApiError(e);
		}
	};
}
function realTransport(api) {
	return async (method, path, body) => {
		const url = BASE + path;
		try {
			switch (method) {
				case "GET": return await api.get(url);
				case "POST": return await api.post(url, body);
				case "PUT": return await api.put(url, body);
				case "PATCH": return await api.patch(url, body);
				default: return await api.del(url);
			}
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
// src/mock-off.ts
var mockTransport = async () => {
	throw new ApiError(404, "Mock data is only in the test harness.", "not_found");
};
var mockRaw = async () => {
	throw new ApiError(404, "Mock data is only in the test harness.", "not_found");
};
// src/shared.tsx
var FACT = "Demo only. Not FDA-cleared. Not for clinical decisions.";
var NOTICE = "Images and notes you send go to the model provider your Crew agent uses. They leave this machine.";
var DEMO_ROLES = "Demo roles, not access control";
var LIVE = [
	"queued",
	"running",
	"saving"
];
var isLive = (r) => LIVE.includes(r.state);
function matchRun(r, action, b) {
	if (r.action !== action || r.patient_id !== b.patient_id) return false;
	const t = r.target ?? {};
	if (b.image_id !== void 0 && (r.image_id ?? null) !== (b.image_id ?? null)) return false;
	if (b.claim_id !== void 0 && (t.claim_id ?? null) !== (b.claim_id ?? null)) return false;
	if (b.message_id !== void 0 && (t.message_id ?? null) !== (b.message_id ?? null)) return false;
	if (b.compare_image_id !== void 0 && (t.compare_image_id ?? null) !== (b.compare_image_id ?? null)) return false;
	return true;
}
var KEEP_MS = 6e5;
function shownRun(store, action, b) {
	const r = store.list.find((x) => matchRun(x, action, b));
	if (!r || store.dismissed.has(r.id)) return null;
	if (isLive(r)) return r;
	const end = Date.parse(r.finished_at ?? r.created_at);
	return Number.isNaN(end) || Date.now() - end < KEEP_MS ? r : null;
}
var AppCtx = createContext(null);
var useApp = () => useContext(AppCtx);
function toothLabel(t) {
	if (!t.tooth) return "General";
	return t.tooth_universal ? `#${t.tooth_universal} (FDI ${t.tooth})` : `FDI ${t.tooth}`;
}
var Tooth = ({ t }) => /* @__PURE__ */ jsx("span", {
	className: "dc-tooth",
	children: toothLabel(t)
});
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
var money = (n) => `$${n.toFixed(2)}`;
var nameOf = (people, id) => people.find((p) => p.id === id)?.name.replace(" (SYNTHETIC)", "") ?? id ?? "";
var GLYPH = {
	healthy: "○",
	watch: "◐",
	treat: "◆",
	done: "●",
	existing: "●",
	draft: "◌",
	accepted: "✓",
	rejected: "✕"
};
function Status({ s, label }) {
	return /* @__PURE__ */ jsxs("span", {
		className: `dc-st dc-st-${s}`,
		children: [
			/* @__PURE__ */ jsx("span", {
				"aria-hidden": "true",
				children: GLYPH[s] ?? "•"
			}),
			" ",
			label ?? s.replace(/_/g, " ")
		]
	});
}
function healthNotes(h) {
	if (!h) return [];
	const out = [];
	const p = h.pillow ?? (typeof h.pillow_ok === "boolean" ? {
		ok: h.pillow_ok,
		error: h.pillow_error ?? void 0
	} : void 0);
	if ((typeof p === "boolean" ? p : p && typeof p === "object" && "ok" in p ? p.ok !== false : void 0) === false) {
		const why = p && typeof p === "object" && typeof p.error === "string" ? ` (${p.error})` : "";
		out.push(`Pumpkin portraits are off: this gateway has no Pillow image library${why}.`);
	}
	const b = h.backends ?? h.agent_backends;
	const list = Array.isArray(b) ? b.filter((x) => typeof x === "string") : b && typeof b === "object" && Array.isArray(b.supported) ? b.supported.filter((x) => typeof x === "string") : [];
	const now = b && typeof b === "object" && typeof b.current === "string" ? b.current : null;
	if (now && list.length && !list.includes(now)) out.push(`The agent backend is ${now}. Dental Crew supports ${list.join(" and ")}, so model pins and tool limits may not apply.`);
	return out;
}
var SUPPORTED_BACKENDS = "kas and kiro";
function LibraryButton({ label = "Open Apps > Library" }) {
	const nav = useNavigate();
	return /* @__PURE__ */ jsx("div", {
		className: "dc-row-wrap",
		children: /* @__PURE__ */ jsx(Btn, {
			onClick: () => nav("/apps/library"),
			children: label
		})
	});
}
function FactLine({ compact }) {
	return /* @__PURE__ */ jsxs("div", {
		className: `dc-fact${compact ? " dc-fact-sm" : ""}`,
		role: "note",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "dc-fact-k",
				children: "FACT LABEL"
			}),
			" ",
			/* @__PURE__ */ jsx("span", { children: FACT }),
			/* @__PURE__ */ jsx(InfoTip, { text: "AI reads are drafts for the dentist. See About for the full fact label." })
		]
	});
}
var DemoRoles = () => /* @__PURE__ */ jsx("span", {
	className: "dc-demo-roles",
	children: DEMO_ROLES
});
function Loading({ rows = 4, image }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-loading",
		"aria-busy": "true",
		"aria-label": "Loading",
		children: [image && /* @__PURE__ */ jsx(Skeleton, { className: "dc-sk-img" }), Array.from({ length: rows }, (_, i) => /* @__PURE__ */ jsx(Skeleton, { className: "dc-sk-row" }, i))]
	});
}
var ERR_TEXT = {
	bad_request: "Something in the request was not right. Try again.",
	missing_field: "A needed field is empty. Fill it in and try again.",
	notice_not_acknowledged: "Read the data notice first, then press Send.",
	too_long: "That text is too long. Make it shorter.",
	image_not_patient: "That image belongs to another patient.",
	item_not_patient: "That plan item belongs to another patient.",
	bad_type: "That kind of file is not allowed here.",
	outside_test_data: "That file is outside the test-data folder.",
	unknown_user: "Pick who you are first, in the header.",
	item_not_planned: "Only planned work can go on a claim.",
	not_in_manifest: "That file is not in the test-data list.",
	confirm_required: "Type RESEED to confirm.",
	already_attached: "That is already attached.",
	not_accepted: "The dentist must accept the packet first.",
	too_large: "That is too big to send.",
	role_not_allowed: "Your demo role cannot do this. Pick another person in the header.",
	consent_required: "Only with the patient's OK.",
	owner_only: "Only the Kiro Crew owner can do this.",
	not_found: "We could not find that. It may be gone.",
	file_missing: "The file is missing from the test-data folder.",
	portrait_expired: "This portrait was cleared after 30 days. Make a new one in the booth.",
	run_in_progress: "Kiro is already working on this. The run is shown here.",
	conflict: "This already changed. Reload to see the latest.",
	no_analysis: "Run an AI read on this image first.",
	findings_pending: "The dentist must accept or reject every finding first.",
	test_data_root_unset: "The test-data folder is not set yet. Set it in About, under Settings.",
	timeout: "Kiro took too long. Try again.",
	no_output: "Kiro gave no answer. Try again.",
	invalid_output: "Kiro's answer was not in the right shape, so nothing was saved. Try again.",
	turn_refused: "Kiro Crew did not let this app start an agent turn. Ask the owner to check Dental in Apps.",
	agent_refused: "The reader agent could not start. Ask the owner to check Dental in Apps.",
	agent_error: "Kiro hit an error. Try again.",
	gateway_restart: "Kiro Crew restarted during this run. Try again.",
	interrupted: "The run stopped when the app restarted. Try again.",
	cancelled_by_user: "This run was cancelled."
};
var errText = (code, fallback) => code && Object.hasOwn(ERR_TEXT, code) ? ERR_TEXT[code] : fallback ?? "Something went wrong. Try again.";
function ErrorCard({ e, retry }) {
	return /* @__PURE__ */ jsxs(Card, {
		className: "dc-card dc-error",
		role: "alert",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "dc-err-t",
				children: e.code === "test_data_root_unset" ? UNSET : errText(e.code, e.message)
			}),
			e.code === "test_data_root_unset" && /* @__PURE__ */ jsx("a", {
				href: "#/about",
				children: "Open About → Settings"
			}),
			/* @__PURE__ */ jsx("code", {
				className: "dc-code",
				children: e.code
			}),
			/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx(Btn, {
				onClick: retry,
				children: "Try again"
			}) })
		]
	});
}
var UNSET = "The test-data folder is not set yet. Go to About → Settings → \"Test-data folder\", paste the full path, and press Save.";
var UnsetNote = ({ small }) => /* @__PURE__ */ jsxs("div", {
	className: `dc-unset-note${small ? " dc-unset-sm" : ""}`,
	role: "note",
	children: [
		/* @__PURE__ */ jsx("span", { children: "The test-data folder is not set. Images and AI runs need it." }),
		" ",
		/* @__PURE__ */ jsx("a", {
			href: "#/about",
			children: "Set it in About → Settings"
		})
	]
});
function viewLabel(img) {
	if (img.type === "photo") return "Intraoral photo";
	if (img.path.includes("/panoramic/")) return "Panoramic X-ray";
	if (img.path.includes("/periapical/")) return "Periapical X-ray";
	return "Intraoral X-ray (view not given)";
}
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
var safeHref = (u) => u && /^https:\/\/[A-Za-z0-9.-]+(\/[^\s"'<>\\]*)?$/.test(u) ? u : null;
var base = (p) => p.split(/[\\/]/).pop() || p;
function plainPaths(md) {
	return md.replace(/`([^`\s]*[\\/][^`\s]*)`/g, (m, p) => /^[a-z][a-z0-9+.-]*:\/\//i.test(p) ? m : base(p)).replace(/(^|[\s(\[])((?:docs|test-data|dental-crew|reports|skills|backend|fixtures)\/[^\s`)\]]+)/g, (_m, pre, p) => pre + base(p));
}
function ErrText({ e }) {
	if (e.code === "test_data_root_unset") return /* @__PURE__ */ jsxs("div", {
		className: "dc-inline-err dc-unset",
		role: "alert",
		children: [
			UNSET,
			" ",
			/* @__PURE__ */ jsx("a", {
				href: "#/about",
				children: "Open About"
			}),
			" ",
			/* @__PURE__ */ jsx("code", {
				className: "dc-code",
				children: e.code
			})
		]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-inline-err",
		role: "alert",
		children: [
			errText(e.code, e.message),
			" ",
			/* @__PURE__ */ jsx("code", {
				className: "dc-code",
				children: e.code
			})
		]
	});
}
function Empty({ title, action, icon = "🦷" }) {
	return /* @__PURE__ */ jsx("div", {
		className: "dc-empty",
		children: /* @__PURE__ */ jsx(EmptyState, {
			icon: /* @__PURE__ */ jsx("span", {
				"aria-hidden": "true",
				className: "dc-empty-i",
				children: icon
			}),
			title,
			action
		})
	});
}
function useLoad(fn, deps) {
	const [state, set] = useState({ loading: true });
	const n = useRef(0);
	const reload = useCallback(() => {
		const id = ++n.current;
		set((s) => ({
			data: s.data,
			loading: true
		}));
		fn().then((data) => id === n.current && set({
			data,
			loading: false
		}), (e) => id === n.current && set({
			error: toApiError(e),
			loading: false
		}));
	}, deps);
	useEffect(reload, [reload]);
	return {
		...state,
		reload
	};
}
function useObjectUrl(blob) {
	const [url, setUrl] = useState(null);
	useEffect(() => {
		if (!blob) {
			setUrl(null);
			return;
		}
		const u = URL.createObjectURL(blob);
		setUrl(u);
		return () => URL.revokeObjectURL(u);
	}, [blob]);
	return url;
}
function Loaded({ s, rows, image, children }) {
	if (s.error) return /* @__PURE__ */ jsx(ErrorCard, {
		e: s.error,
		retry: s.reload
	});
	if (s.data === void 0) return /* @__PURE__ */ jsx(Loading, {
		rows,
		image
	});
	return /* @__PURE__ */ jsx(Fragment, { children: children(s.data) });
}
var ACTION_LABEL = {
	analyze_image: "AI read",
	draft_claim_packet: "Claim packet draft",
	draft_note: "Chart note draft",
	draft_post_op: "Message draft",
	halloween: "Halloween card",
	ask: "Answer"
};
var STATE_TEXT = {
	queued: "Waiting for a free reader (2 runs at a time)",
	running: "Kiro is working on it",
	saving: "Checking and saving the draft",
	succeeded: "Done",
	cancelled: "Cancelled",
	failed: "Did not finish"
};
var secs = (r, now) => {
	const a = Date.parse(r.created_at), b = isLive(r) ? now : Date.parse(r.finished_at ?? "") || now;
	return Number.isNaN(a) ? null : Math.max(0, Math.round((b - a) / 1e3));
};
function RunFlow({ action, body, label, sends, disabled, disabledReason, onDone, withQuestion, primaryClass }) {
	const { api, user, rootOk, runs } = useApp();
	const [confirm, setConfirm] = useState(false);
	const [question, setQuestion] = useState("");
	const [err, setErr] = useState(null);
	const [now, setNow] = useState(Date.now());
	const run = shownRun(runs, action, body);
	const prev = useRef(null);
	useEffect(() => {
		const p = prev.current;
		if (run && p && p.id === run.id && LIVE.includes(p.state) && run.state === "succeeded") onDone(run);
		prev.current = run ? {
			id: run.id,
			state: run.state
		} : null;
	}, [run, onDone]);
	const live = !!run && isLive(run);
	useEffect(() => {
		if (!live) return;
		const h = setInterval(() => setNow(Date.now()), 1e3);
		return () => clearInterval(h);
	}, [live]);
	const start = async () => {
		setErr(null);
		try {
			const r = (await api.startRun({
				user_id: user.id,
				action,
				provider_notice_ack: true,
				question: withQuestion && question ? question : null,
				...body
			})).run;
			runs.put(r);
			setConfirm(false);
			setNow(Date.now());
		} catch (e) {
			const x = toApiError(e);
			if (x.code === "run_in_progress") {
				setConfirm(false);
				runs.refresh();
				if (runIdOf(x)) return;
			}
			setErr(x);
		}
	};
	const cancel = async () => {
		if (run) try {
			runs.put((await api.cancelRun(run.id, user.id)).run);
		} catch (e) {
			setErr(toApiError(e));
			runs.refresh();
		}
	};
	const close = () => {
		if (run) runs.dismiss(run.id);
		setErr(null);
	};
	if (run) {
		const s = secs(run, now);
		return /* @__PURE__ */ jsxs(Card, {
			className: "dc-card dc-run",
			"aria-live": "polite",
			"data-run": run.id,
			"data-state": run.state,
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "dc-run-row",
					children: [/* @__PURE__ */ jsx(Status, {
						s: run.state === "succeeded" ? "accepted" : run.state === "failed" || run.state === "cancelled" ? "rejected" : "draft",
						label: STATE_TEXT[run.state]
					}), /* @__PURE__ */ jsxs("span", {
						className: "dc-meta",
						children: [s === null ? "" : `${s} s · `, run.id]
					})]
				}),
				live && /* @__PURE__ */ jsx("div", {
					className: "dc-progress",
					children: /* @__PURE__ */ jsx("span", {})
				}),
				live && /* @__PURE__ */ jsx("div", {
					className: "dc-notice dc-run-keep",
					children: "You can open other screens. The run keeps going and shows here when you come back."
				}),
				run.state === "failed" && /* @__PURE__ */ jsxs("div", {
					className: "dc-inline-err",
					role: "alert",
					children: [
						errText(run.error?.code, run.error?.message),
						" ",
						/* @__PURE__ */ jsx("code", {
							className: "dc-code",
							children: run.error?.code
						})
					]
				}),
				run.state === "cancelled" && /* @__PURE__ */ jsx("div", {
					className: "dc-meta",
					children: errText(run.error?.code ?? "cancelled_by_user")
				}),
				run.state === "succeeded" && /* @__PURE__ */ jsxs("div", {
					className: "dc-ok",
					role: "status",
					children: [ACTION_LABEL[action], " saved as a draft. The dentist decides."]
				}),
				err && /* @__PURE__ */ jsx(ErrText, { e: err }),
				live && runs.error && /* @__PURE__ */ jsxs("div", {
					className: "dc-inline-err",
					role: "alert",
					children: [errText(runs.error.code, runs.error.message), " Still checking…"]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "dc-actions",
					children: [
						live && /* @__PURE__ */ jsx(Btn, {
							onClick: cancel,
							children: "Cancel"
						}),
						run.state === "failed" && /* @__PURE__ */ jsx(Btn, {
							onClick: () => {
								close();
								setConfirm(true);
							},
							children: "Try again"
						}),
						!live && /* @__PURE__ */ jsx(Btn, {
							onClick: close,
							children: "Close"
						})
					]
				})
			]
		});
	}
	if (!confirm) return /* @__PURE__ */ jsxs("div", {
		className: "dc-runbtn",
		children: [
			/* @__PURE__ */ jsx(Btn, {
				primary: true,
				className: primaryClass,
				disabled: disabled || !rootOk,
				onClick: () => setConfirm(true),
				children: label
			}),
			!rootOk && /* @__PURE__ */ jsx(UnsetNote, { small: true }),
			rootOk && disabled && disabledReason && /* @__PURE__ */ jsx("span", {
				className: "dc-muted",
				children: disabledReason
			}),
			err && /* @__PURE__ */ jsx(ErrText, { e: err })
		]
	});
	return /* @__PURE__ */ jsxs(Card, {
		className: "dc-card dc-run",
		"aria-live": "polite",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dc-notice",
				children: [
					/* @__PURE__ */ jsx("span", {
						"aria-hidden": "true",
						children: "ⓘ"
					}),
					" ",
					NOTICE
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-meta",
				children: "What goes to Kiro:"
			}),
			/* @__PURE__ */ jsx("ul", {
				className: "dc-sends",
				children: sends.length ? sends.map((x) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("code", { children: x }) }, x)) : /* @__PURE__ */ jsx("li", { children: "none" })
			}),
			withQuestion && /* @__PURE__ */ jsxs("label", {
				className: "dc-field",
				children: [/* @__PURE__ */ jsx("span", { children: "Question for Kiro (optional)" }), /* @__PURE__ */ jsx(Input, {
					value: question,
					maxLength: 500,
					onChange: (e) => setQuestion(e.target.value),
					placeholder: "What should Kiro look at?"
				})]
			}),
			err && /* @__PURE__ */ jsx(ErrText, { e: err }),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-actions",
				children: [/* @__PURE__ */ jsx(Btn, {
					primary: true,
					className: primaryClass,
					onClick: start,
					children: "Send to Kiro"
				}), /* @__PURE__ */ jsx(Btn, {
					onClick: () => {
						setConfirm(false);
						setErr(null);
					},
					children: "Not now"
				})]
			})
		]
	});
}
var LABEL = [
	[/\/xray\//, "the X-ray on file"],
	[/\/photo\//, "the photo on file"],
	[/\/note\//, "the plan note on file"],
	[/\/result\//, "the test result on file"],
	[/reports\/batch\/SUMMARY/, "the batch summary"],
	[/reports\/batch\//, "the AI result on file"]
];
function cleanPacket(md) {
	return md.split("\n").filter((l) => !/SKILL\.md|Made by following/i.test(l)).map((l) => l.replace(/`((?:test-data|dental-crew|reports)\/[^`]+)`/g, (_, p) => LABEL.find(([re]) => re.test(p))?.[1] ?? "a file on record")).join("\n");
}
function Decide({ onAccept, onReject, who = ["dentist"], wait = "Waiting for the dentist", reason }) {
	const { user } = useApp();
	const [rej, setRej] = useState(false);
	const [why, setWhy] = useState("");
	if (!who.includes(user.role)) return /* @__PURE__ */ jsx("span", {
		className: "dc-wait",
		children: wait
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-decide",
		children: [!rej ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Btn, {
			primary: true,
			onClick: onAccept,
			children: "Accept"
		}), /* @__PURE__ */ jsx(Btn, {
			onClick: () => reason ? setRej(true) : onReject(),
			children: "Reject"
		})] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
			/* @__PURE__ */ jsx(Input, {
				"aria-label": "Reason (optional)",
				placeholder: "Reason (optional)",
				value: why,
				maxLength: 500,
				onChange: (e) => setWhy(e.target.value)
			}),
			/* @__PURE__ */ jsx(Btn, {
				danger: true,
				onClick: () => onReject(why),
				children: "Reject"
			}),
			/* @__PURE__ */ jsx(Btn, {
				onClick: () => setRej(false),
				children: "Back"
			})
		] }), /* @__PURE__ */ jsx(DemoRoles, {})]
	});
}
// src/ask.tsx
var CHART_Q = [
	"Summarize this chart in plain words",
	"What changed since the last visit?",
	"Which teeth need a closer look?"
];
var QUESTIONS = {
	chart: CHART_Q,
	imaging: [
		"Summarize this chart in plain words",
		"Which teeth need a closer look?",
		"What should the dentist look at next?"
	],
	plans: [
		"Explain this plan in plain words for the patient",
		"What should be done first, and why?",
		"What questions might the patient ask?"
	]
};
var MAX_Q = 500;
function AskKiro({ screen }) {
	const { api, user, focus, runs } = useApp();
	const pid = focus.patient_id;
	const [q, setQ] = useState("");
	const [err, setErr] = useState(null);
	const [busy, setBusy] = useState(false);
	useEffect(() => {
		setErr(null);
	}, [pid]);
	const run = pid ? runs.list.find((r) => matchRun(r, "ask", { patient_id: pid }) && !runs.dismissed.has(r.id)) ?? null : null;
	const send = async () => {
		if (!pid || !q.trim()) return;
		setErr(null);
		setBusy(true);
		try {
			runs.put((await api.startRun({
				user_id: user.id,
				action: "ask",
				patient_id: pid,
				question: q.trim(),
				provider_notice_ack: true
			})).run);
			setQ("");
		} catch (e) {
			const x = toApiError(e);
			if (x.code === "run_in_progress") runs.refresh();
			setErr(x);
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-asst-b dc-ask",
		children: [
			/* @__PURE__ */ jsx(FactLine, { compact: true }),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-meta",
				children: [pid ? `Patient ${pid} (synthetic)` : "No patient open", focus.image_id ? ` · ${focus.image_id}` : ""]
			}),
			!pid ? /* @__PURE__ */ jsx("p", {
				className: "dc-ask-none",
				children: "Open a patient chart first. Kiro answers about that patient."
			}) : /* @__PURE__ */ jsxs(Fragment, { children: [
				/* @__PURE__ */ jsx("div", {
					className: "dc-label",
					children: "Try asking"
				}),
				(QUESTIONS[screen] ?? CHART_Q).map((x) => /* @__PURE__ */ jsx("button", {
					className: "dc-sugg",
					onClick: () => setQ(x),
					children: x
				}, x)),
				/* @__PURE__ */ jsxs(Card, {
					className: "dc-card dc-notice-card",
					children: [
						/* @__PURE__ */ jsx("span", {
							"aria-hidden": "true",
							children: "ⓘ"
						}),
						" ",
						NOTICE
					]
				}),
				/* @__PURE__ */ jsx(Input, {
					"aria-label": "Your question",
					placeholder: "Ask about this patient",
					value: q,
					maxLength: MAX_Q,
					onChange: (e) => setQ(e.target.value)
				}),
				/* @__PURE__ */ jsx(Btn, {
					primary: true,
					disabled: !q.trim(),
					busy: busy || !!run && isLive(run),
					onClick: send,
					children: "Ask Kiro"
				}),
				!q.trim() && /* @__PURE__ */ jsx("div", {
					className: "dc-meta dc-ask-hint",
					children: "Type a question first."
				}),
				/* @__PURE__ */ jsx("div", {
					className: "dc-meta",
					children: "Kiro answers here. Your question and this chart's fields go to the model provider."
				}),
				err && /* @__PURE__ */ jsx(ErrText, { e: err }),
				run && /* @__PURE__ */ jsx(AskAnswer, {
					run,
					close: () => runs.dismiss(run.id)
				})
			] })
		]
	});
}
function AskAnswer({ run, close }) {
	const text = run.output && run.output.kind === "answer" && "text" in run.output ? run.output.text : null;
	return /* @__PURE__ */ jsxs(Card, {
		className: "dc-card dc-answer",
		"aria-live": "polite",
		"data-run": run.id,
		"data-state": run.state,
		children: [
			run.question && /* @__PURE__ */ jsxs("div", {
				className: "dc-ask-q",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "dc-meta",
						children: "You asked"
					}),
					" ",
					run.question
				]
			}),
			/* @__PURE__ */ jsx(Status, {
				s: run.state === "succeeded" ? "accepted" : run.state === "failed" || run.state === "cancelled" ? "rejected" : "draft",
				label: STATE_TEXT[run.state]
			}),
			isLive(run) && /* @__PURE__ */ jsx("div", {
				className: "dc-progress",
				children: /* @__PURE__ */ jsx("span", {})
			}),
			text !== null && /* @__PURE__ */ jsx("div", {
				className: "dc-ask-a",
				children: /* @__PURE__ */ jsx(MarkdownRenderer, {
					readOnlyCode: true,
					content: plainPaths(text)
				})
			}),
			text !== null && /* @__PURE__ */ jsx("div", {
				className: "dc-meta",
				children: "For dentist review only. Not a diagnosis. Not medical advice."
			}),
			run.state === "failed" && /* @__PURE__ */ jsxs("div", {
				className: "dc-inline-err",
				role: "alert",
				children: [
					errText(run.error?.code, run.error?.message),
					" ",
					/* @__PURE__ */ jsx("code", {
						className: "dc-code",
						children: run.error?.code
					})
				]
			}),
			!isLive(run) && /* @__PURE__ */ jsx(Btn, {
				onClick: close,
				children: "Clear"
			})
		]
	});
}
// src/debug.tsx
var DEBUG_AGENT = "dental-debug";
var num = (v) => typeof v === "number" && Number.isFinite(v) ? v : null;
var ms = (v) => {
	const n = num(v);
	return n === null ? "—" : n < 1e3 ? `${Math.round(n)} ms` : `${(n / 1e3).toFixed(1)} s`;
};
var chars = (v) => {
	const n = num(v);
	return n === null ? "—" : n.toLocaleString("en-US");
};
function CostStrip({ runs }) {
	const timed = runs.filter((r) => num(r.timing?.total_ms) !== null);
	const sum = (f) => runs.reduce((a, r) => a + (num(f(r)) ?? 0), 0);
	const classes = /* @__PURE__ */ new Map();
	for (const r of runs) if (r.error_class) classes.set(r.error_class, (classes.get(r.error_class) ?? 0) + 1);
	const items = [
		["Runs", String(runs.length)],
		["Timed", String(timed.length)],
		["Avg total", timed.length ? ms(sum((r) => r.timing?.total_ms) / timed.length) : "—"],
		["Avg turn", timed.length ? ms(timed.reduce((a, r) => a + (num(r.timing?.turn_ms) ?? 0), 0) / timed.length) : "—"],
		["Sent chars", chars(sum((r) => r.size?.message_chars))],
		["Reply chars", chars(sum((r) => r.size?.result_chars))],
		["Errors", classes.size ? [...classes].map(([k, n]) => `${k} ${n}`).join(", ") : "0"]
	];
	return /* @__PURE__ */ jsx("div", {
		className: "dc-row-wrap dc-cost-strip",
		role: "group",
		"aria-label": "Run cost summary",
		children: items.map(([k, v]) => /* @__PURE__ */ jsxs("span", {
			className: "dc-pill",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "dc-meta",
					children: k
				}),
				" ",
				/* @__PURE__ */ jsx("strong", { children: v })
			]
		}, k))
	});
}
var t = (s) => s ? new Date(s).toLocaleTimeString("en-US", {
	hour: "numeric",
	minute: "2-digit",
	second: "2-digit"
}) : "—";
function DebugView() {
	const { api, notify, mock, reboot, health } = useApp();
	const [busy, setBusy] = useState(false);
	const load = async () => {
		setBusy(true);
		try {
			const r = await api.loadTestPractice();
			notify(`Test practice loaded: ${r.patients} patients, ${r.images} images.`, "success");
			if (!mock) reboot();
			else s.reload();
		} catch (e) {
			const x = toApiError(e);
			notify(x.code === "conflict" ? "The app already holds patients. The test practice loads only into an empty app." : errText(x.code, x.message), "error");
		} finally {
			setBusy(false);
		}
	};
	const s = useLoad(() => api.debugRuns(), []);
	const [sel, setSel] = useState(null);
	if (s.error?.code === "owner_only" || s.error?.status === 403) return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack dc-debug",
		children: [/* @__PURE__ */ jsx(FactLine, {}), /* @__PURE__ */ jsxs(Card, {
			className: "dc-card dc-error dc-debug-denied",
			role: "alert",
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "dc-err-t",
					children: "Only the Kiro Crew owner can open the debug view."
				}),
				/* @__PURE__ */ jsx("p", {
					className: "dc-meta",
					children: "Open this page from the owner's dashboard. Nothing here changes data."
				}),
				/* @__PURE__ */ jsx("code", {
					className: "dc-code",
					children: s.error.code
				})
			]
		})]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack dc-debug",
		children: [
			/* @__PURE__ */ jsx(FactLine, {}),
			/* @__PURE__ */ jsx("p", {
				className: "dc-meta",
				children: "Read-only. Shows the last AI runs as the backend stored them, with private text removed."
			}),
			health && !health.ok && /* @__PURE__ */ jsxs("p", {
				className: "dc-inline-err",
				role: "status",
				children: ["Backend not fully ready: ", health.degraded ?? "the demo data is not loaded yet."]
			}),
			healthNotes(health).map((x) => /* @__PURE__ */ jsx("p", {
				className: "dc-inline-err",
				role: "status",
				children: x
			}, x)),
			/* @__PURE__ */ jsxs("p", {
				className: "dc-meta",
				children: [
					"Supported agent backends: ",
					SUPPORTED_BACKENDS,
					". On other backends model pins and tool limits may not apply."
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-row-wrap",
				children: [/* @__PURE__ */ jsx(Btn, {
					onClick: s.reload,
					children: "Refresh"
				}), /* @__PURE__ */ jsx(Btn, {
					busy,
					onClick: load,
					children: "Load test practice"
				})]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "dc-meta",
				children: "Load test practice: copies the fake practice from the test-data folder set in About into an empty app. Owner only. Synthetic data."
			}),
			/* @__PURE__ */ jsx(Loaded, {
				s,
				rows: 5,
				children: (d) => d.runs.length === 0 ? /* @__PURE__ */ jsx("p", {
					className: "dc-muted",
					children: "No runs yet."
				}) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(CostStrip, { runs: d.runs }), /* @__PURE__ */ jsx("div", {
					className: "dc-table-wrap",
					tabIndex: 0,
					role: "region",
					"aria-label": "AI runs",
					children: /* @__PURE__ */ jsxs("table", {
						className: "dc-table dc-debug-table",
						children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("th", { children: "Run" }),
							/* @__PURE__ */ jsx("th", { children: "Action" }),
							/* @__PURE__ */ jsx("th", { children: "State" }),
							/* @__PURE__ */ jsx("th", { children: "Runner" }),
							/* @__PURE__ */ jsx("th", { children: "Agent" }),
							/* @__PURE__ */ jsx("th", { children: "Model" }),
							/* @__PURE__ */ jsx("th", { children: "Total" }),
							/* @__PURE__ */ jsx("th", { children: "Created" }),
							/* @__PURE__ */ jsx("th", { children: "Started" }),
							/* @__PURE__ */ jsx("th", { children: "Finished" }),
							/* @__PURE__ */ jsx("th", { children: "Error" }),
							/* @__PURE__ */ jsx("th", { children: "Job" })
						] }) }), /* @__PURE__ */ jsx("tbody", { children: d.runs.map((r) => /* @__PURE__ */ jsxs("tr", {
							className: sel === r.id ? "on" : "",
							children: [
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("button", {
									className: "dc-linkbtn",
									"aria-pressed": sel === r.id,
									onClick: () => setSel(sel === r.id ? null : r.id),
									children: r.id
								}) }),
								/* @__PURE__ */ jsx("td", { children: r.action }),
								/* @__PURE__ */ jsx("td", { children: r.state }),
								/* @__PURE__ */ jsx("td", { children: r.runner ?? "—" }),
								/* @__PURE__ */ jsx("td", { children: r.agent ?? "—" }),
								/* @__PURE__ */ jsx("td", { children: r.model ?? "—" }),
								/* @__PURE__ */ jsx("td", { children: ms(r.timing?.total_ms) }),
								/* @__PURE__ */ jsx("td", { children: t(r.created_at) }),
								/* @__PURE__ */ jsx("td", { children: t(r.started_at) }),
								/* @__PURE__ */ jsx("td", { children: t(r.finished_at) }),
								/* @__PURE__ */ jsx("td", { children: r.error ? /* @__PURE__ */ jsxs("span", {
									title: errText(r.error.code, r.error.message),
									children: [r.error.code, r.error_class ? ` (${r.error_class})` : ""]
								}) : "—" }),
								/* @__PURE__ */ jsx("td", { children: r.job_status ?? "—" })
							]
						}, r.id)) })]
					})
				})] })
			}),
			sel && /* @__PURE__ */ jsx(RunDetail, { id: sel })
		]
	});
}
function RunDetail({ id }) {
	const { api } = useApp();
	const { openChat } = useChatLauncher();
	const s = useLoad(() => api.debugRun(id), [id]);
	if (s.error) return /* @__PURE__ */ jsx(ErrorCard, {
		e: s.error,
		retry: s.reload
	});
	if (!s.data) return /* @__PURE__ */ jsx(Loading, { rows: 3 });
	const { run, reply, prompt } = s.data;
	return /* @__PURE__ */ jsxs(Card, {
		className: "dc-card dc-debug-detail",
		children: [
			/* @__PURE__ */ jsxs("h3", {
				className: "dc-h3",
				children: ["Run ", run.id]
			}),
			run.error && /* @__PURE__ */ jsxs("p", {
				className: "dc-inline-err",
				children: [
					errText(run.error.code, run.error.message),
					" ",
					/* @__PURE__ */ jsx("code", {
						className: "dc-code",
						children: run.error.code
					})
				]
			}),
			/* @__PURE__ */ jsxs("p", {
				className: "dc-meta dc-run-cost",
				children: [
					"Agent ",
					run.agent ?? "—",
					" · model ",
					run.model ?? "—",
					" · queued ",
					ms(run.timing?.queued_ms),
					" · turn ",
					ms(run.timing?.turn_ms),
					" · save ",
					ms(run.timing?.save_ms),
					" · total ",
					ms(run.timing?.total_ms),
					" · sent ",
					chars(run.size?.message_chars),
					" chars · reply ",
					chars(run.size?.result_chars),
					" chars",
					run.repaired ? " · repaired" : "",
					run.error_class ? ` · error class ${run.error_class}` : ""
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-label",
				children: "Prompt"
			}),
			/* @__PURE__ */ jsx("pre", {
				className: "dc-pre",
				tabIndex: 0,
				children: prompt ?? "(none stored)"
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-label",
				children: "Reply"
			}),
			/* @__PURE__ */ jsx("pre", {
				className: "dc-pre",
				tabIndex: 0,
				children: reply ?? "(none stored)"
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-actions",
				children: /* @__PURE__ */ jsx(Btn, {
					primary: true,
					onClick: () => openChat({
						agent: DEBUG_AGENT,
						message: `Look at run ${run.id}`,
						autoSend: false
					}),
					children: "Open debug chat"
				})
			}),
			/* @__PURE__ */ jsx("p", {
				className: "dc-meta",
				children: "Opens a chat with the dental-debug agent. You press send."
			})
		]
	});
}
// ../../docs/FACT-LABEL.md?raw
var FACT_LABEL_default = "# dental-crew fact label\n\nDemo only. Not FDA-cleared. Not for clinical decisions.\n\n## Intended use\n\n- It gives findings for a dentist to review.\n- It is a demo. It is not a diagnosis tool.\n- It is not FDA-cleared. No one has asked the FDA to clear it.\n- The user is a dentist. It is not for patients to use alone.\n- Every result ends with: \"For dentist review only. Not a diagnosis. Not medical advice.\"\n\nThe FDA has a test for clinical decision support (CDS) software.\nCDS software that passes all four of its criteria is not a device.\nThe first criterion is that the software does not analyze a medical image.\nThis app analyzes X-rays and dental photos, so it fails that criterion.\nSo the CDS exclusion does not apply, and the FDA says it may be a device.\nSource: [FDA Digital Health Policy Navigator, Step 6](https://www.fda.gov/medical-devices/digital-health-center-excellence/step-6-software-function-intended-provide-clinical-decision-support).\n\n## How it works\n\n- There is no model of its own. There is no trained dental model.\n- The app's backend runs a hidden AI turn on a backend-only agent. The model gets the image by its full path.\n- The agent's own vision model looks at the image.\n- The skill `dental-image-analysis` tells the model what to write.\n- The output is one JSON result (see `docs/CONTRACT.md`) and a short summary.\n- Images go to the model provider Kiro Crew uses for that turn. They leave this machine.\n- Check which provider that is before you use any real image.\n\n## Test data\n\nFrom `test-data/manifest.json` (261 entries: 146 images, 52 annotation files, 18 synthetic files, 45 test fixtures):\n\n| kind | count | source | license |\n|---|---|---|---|\n| Panoramic X-rays (age-labeled, 187-400 px tall) | 17 | Zenodo 16745408 | CC-BY-4.0 |\n| Panoramic X-rays (adult, no labels) | 30 | Zenodo 7812323 (DENTEX validation) | CC-BY-4.0 |\n| Periapical X-rays with bone-level ground truth | 26 | Zenodo 16645076 (DenPAR) | CC-BY-4.0 |\n| Intraoral X-rays (view not given), source boxes (who drew them unknown) | 26 | Zenodo 4907880 | CC-BY-4.0 |\n| Photos, 224 px, source boxes (who drew them unknown) | 32 | Zenodo 4907880 | CC-BY-4.0 |\n| Other X-rays (9 panoramic, 2 periapical) | 11 | Wikimedia Commons | CC0 / CC-BY |\n| Photos (3 gingivitis, 1 mesiodens) | 4 | Wikimedia Commons | CC0 / CC-BY |\n| Bone-level and keypoint annotation files | 52 | Zenodo 16645076 (DenPAR) | CC-BY-4.0 |\n| Synthetic notes and results (perio charts, labs, histories, SOAP notes, biopsies, caries risk, treatment plan) | 18 | made up here | CC0 |\n\nImage licenses: CC-BY-4.0 135, CC0-1.0 7, CC-BY-3.0 2, CC-BY-2.0 2. Source boxes are not expert labels and are not used in any accuracy count.\n\n- All real images are public and de-identified at the source.\n- Photo metadata (EXIF) was stripped.\n- Data v2 images were viewed for burned-in names or dates; files with them were dropped.\n- For most images the only \"truth\" is a caption or a filename label.\n- No real lab results or real clinical notes are included.\n- The app ships no data. The made-up practice used for testing is in `test-data/practice/`.\n\n## Results\n\nFrom `test-data/practice/batch/SUMMARY.md` (one 0.3 run, 15 images; the saved reads are now test data):\n\n| check | result | how strong |\n|---|---|---|\n| JSON passes the contract schema | 15 of 15 | strong |\n| Age range holds the age label | 4 of 4 | weak: ranges are 2-3 years wide |\n| Bone-loss level agrees with DenPAR | 4 of 4 | rough: 3 levels, no tooth match |\n| Photo findings agree with caption | 4 of 4 | weak: caption is the only truth |\n| Findings at `high` confidence | 6 of about 60 | n/a |\n\n- The same model read the ground truth before the final wording was set.\n- So treat these numbers as a smoke test, not an accuracy score.\n\n## Failure modes\n\n1. Small images (under 800 px wide) give only a rough look. All findings are capped at `low`.\n2. Periapical films have no side marker, so teeth often cannot be numbered (`tooth: null`).\n3. A multi-panel figure was first read as one film. The skill now has a rule for this.\n4. A dentist's note can list things the image does not show. The skill must not copy them as findings.\n5. Calculus is hard to tell apart from a filling edge or a bone line. It stays at `low`.\n\n## Not tested\n\n- Healthy controls. Every test image had something to find, so false positives were not measured.\n- Repeatability. Each image was run once.\n- Real patients.\n- Windows.\n";
// ../../test-data/MANIFEST.md?raw
var MANIFEST_default = "# Dental test data manifest\n\nMachine-readable twin: `manifest.json` (same entries). Only CC0 or CC-BY items were copied. All real files are public and de-identified at source. Photos had EXIF/XMP/comments stripped (APP1-15 and COM JPEG segments). All JPEGs were scanned (round-1 review) and contain no metadata segments (APP1/APP2/APP13/COM). Not checked: text burned into pixels, PNG/TIFF. In `manifest.json`, `license` is an SPDX id and `author` holds the credit; in the table below the license column shows `license, author`. Paths are relative to `test-data/`.\n\n## Files\n\n| path | type | source | license | real/synthetic | labels |\n|---|---|---|---|---|---|\n| `xray/panoramic/age_9_5.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 9 y (inferred from filename prefix in source zip); low-res 400px |\n| `xray/panoramic/age_12_1.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 12 y (inferred from filename prefix in source zip); low-res 400px |\n| `xray/panoramic/age_15_1.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 15 y (inferred from filename prefix in source zip); low-res 400px |\n| `xray/panoramic/age_18_1.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 18 y (inferred from filename prefix in source zip); low-res 400px |\n| `xray/panoramic/commons_basic_panoramic_radiograph.jpg` | xray | https://commons.wikimedia.org/wiki/File:Basic_panoramic_radiograph.jpg | CC-BY-3.0, Coronation Dental Specialty Group | real | none (normal adult panoramic, 2843x1384) |\n| `xray/periapical/commons_xray_dental_calculus.jpg` | xray | https://commons.wikimedia.org/wiki/File:X-ray_of_dental_calculus.jpg | CC0-1.0, Jmarchn | real | none (caption: dental calculus) |\n| `xray/periapical/commons_periapical_hyperdense_lesions_1.jpg` | xray | https://commons.wikimedia.org/wiki/File:Periapical_radiopaque-hyperdense_jaw_lesions_1.jpg | CC-BY-4.0, Silva B.S.F. 2017 | real | none (caption: periapical radiopaque-hyperdense jaw lesion) |\n| `xray/periapical/denpar_test_1000.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1000_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1000_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1000_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1007.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1007_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1007_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1007_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1027.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1027_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1027_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1027_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1036.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1036_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1036_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1036_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `photo/commons_gingivitis.jpg` | photo | https://commons.wikimedia.org/wiki/File:Gingivitis.jpg | CC0-1.0 | real | gingivitis (by caption); EXIF stripped |\n| `photo/commons_gingivitis_before.jpg` | photo | https://commons.wikimedia.org/wiki/File:Gingivitis-before.JPG | CC0-1.0 | real | gingivitis, before treatment (by caption); EXIF stripped |\n| `photo/commons_gingivitis_after.jpg` | photo | https://commons.wikimedia.org/wiki/File:Gingivitis-after.JPG | CC0-1.0 | real | gingivitis, after treatment (by caption); EXIF stripped |\n| `photo/commons_intraoral_mesiodens.jpg` | photo | https://commons.wikimedia.org/wiki/File:Intraoral-photograph-showing-conical-mesiodens.jpg | CC-BY-4.0, Singh, Sharma, Sharma | real | conical mesiodens (by caption); EXIF stripped |\n| `result/synthetic_perio_chart_001.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | self-contained values; sites >=5mm = 6, BOP 33.3% |\n| `result/synthetic_lab_panel_001.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | HbA1c flagged H |\n| `note/synthetic_soap_note_001.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | dx: deep caries tooth 36, reversible pulpitis |\n| `note/synthetic_treatment_plan_001.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | 4 chart rows (FDI) |\n\nAttribution (CC-BY):\n- Rasnayaka, Sumudu; Bandara, Dhanushka Leuke; Jayasundara, Amali; Jayasinghe, Ruwan; Wimalasiri, Chathura; Rathnayake, Piumal; Wijerathne, Shamod; Ragel, Roshan; Thambawita, Vajira; Nawinne, Isuru. \"DenPAR: Annotated Intra-Oral Periapical Radiographs Dataset\". Zenodo, 2024. https://zenodo.org/records/16645076 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n- saher, duaa; Saadoon, Bashar. \"Panoramic Dental X-rays for Age Estimation\". Zenodo, 2025. https://zenodo.org/records/16745408 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n- Coronation Dental Specialty Group. \"Basic panoramic radiograph\", [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Basic_panoramic_radiograph.jpg). CC BY 3.0 https://creativecommons.org/licenses/by/3.0/\n- Silva B.S.F. 2017. \"Periapical radiopaque-hyperdense jaw lesions 1\", [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Periapical_radiopaque-hyperdense_jaw_lesions_1.jpg). CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n- Singh, Sharma, Sharma. \"Intraoral photograph showing conical mesiodens\", [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Intraoral-photograph-showing-conical-mesiodens.jpg). CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n\nChanges: subset only; photos metadata-stripped.\n\nVerified pixel sizes: age_* 400x187 (low res); commons_basic_panoramic 2843x1384; periapical commons 1463x980 and 1500x1803; denpar 749x1167, 885x1167, 1171x886 x2; photos 4000x3000, 4608x2016, 4608x1800, 600x322.\n\n## Test practice and fixtures (`practice/`, type `fixture`)\n\nThe app ships empty (0.4). Everything below is for tests, the UI harness and the owner's debug action \"Load test practice\"; it is listed in `manifest.json` with type `fixture`.\n\n| path | what |\n|---|---|\n| `practice/practice.json` | the fake practice: 12 patients, charts, visits, plans, claims, messages, Halloween list, image pairs (all SYNTHETIC) |\n| `practice/batch/` | saved AI reads (AnalysisResult) linked as image results; `SUMMARY.md` is the batch run summary |\n| `practice/claims/`, `practice/halloween/` | a claim packet sample and 3 Halloween sample cards (md + svg) |\n| `practice/mock-images/` | 480 px copies of test images for the UI mock (harness build only) |\n| `practice/fixtures/` | smoke-test image (CC-BY-3.0, see `ATTRIBUTION.md`) and its result |\n| `practice/tests/` | backend test fixtures: frozen 0.2.0 image records, a copy of the 16 runs of a 0.3.4 install |\n\n## Not downloaded / Linked, not copied\n\n| item | link | why |\n|---|---|---|\n| Commons CC BY-SA files (e.g. \"Orthopantomogram of moderate crowding\", \"Abscessed tooth periapical radiograph\", \"Dental Caries Cavity 1/2\", \"Gummy Smile Woman\") | https://commons.wikimedia.org/wiki/Category:Dental_radiographs | BY-SA is not CC0/CC-BY per plan rule 2 |\n| DENTEX 2023 (panoramic, caries/lesion boxes) | https://zenodo.org/records/7812323 | CC-BY-4.0, but 11 GB; only a few files wanted, no cheap subset path found. Candidate to add later |\n| STS-Tooth | https://zenodo.org/records/10597292 | CC-BY-4.0, 32 GB, too big |\n| Zenodo Dental Caries Dataset | https://zenodo.org/records/4907880 | CC-BY-4.0, 106 MB single zip, no label format checked; not needed for the size goal |\n| Zenodo \"Dataset of dental radiographs for periapical lesions\" | https://zenodo.org/records/13772918 | CC-BY-4.0, 918 MB zip |\n| Zenodo 15487430 panoramic condition detection | https://zenodo.org/records/15487430 | CC-BY-4.0, 1.4 GB |\n| BoneLoss-PAN769 | https://zenodo.org/records/21939261 | restricted access (needs request) |\n| Tufts Dental Database | https://tdd.ece.tufts.edu/ | not retrieved; terms not verified as CC0/CC-BY, site may need a form. Not checked in detail |\n| Kaggle/Mendeley/Figshare/PhysioNet dental sets | n/a | Kaggle needs login; the others were not searched in the time. Not checked |\n| Real dental lab results / clinical notes | n/a | No open de-identified set found. Synthetic samples written instead |\n\n## Synthetic data\n\n`result/*` and `note/*` are SYNTHETIC, invented here, marked inside each file. No real person. Formats: FDI tooth numbers, 6-site perio probing, LOINC-coded lab rows, SOAP note, chart/treatment-plan table.\n\n## Open Dental notes\n\n- Source: https://github.com/OpenDental/opendental (GPL-2.0, per GitHub license metadata). Not copied here: GPL fails the CC0/CC-BY rule.\n- Open Dental stores data in MySQL/MariaDB. Core tables from memory (not verified here): `patient`, `procedurelog` (tooth number, surface, status), `toothinitial` (chart state), `perioexam`/`periomeasure` (probing depths), `appointment`, `commlog` and `procnote` (free-text notes), `document` (image files).\n- It ships a demo/sample database with fake patients (documented on opendental.com). I did not download it and did not verify its contents or license. Use it, if wanted, as a local format reference, not as redistributed test data.\n- Tooth numbering: US 1-32 by default, FDI optional. Our synthetic files use FDI.\n- The synthetic note/chart/perio files above mirror those table shapes (tooth, surface, procedure, status; per-site probing depth; note text).\n\n## Data v2 additions (branch data-v2)\n\nAll v2 images were viewed by eye on contact sheets. Dropped: 7 high-res panoramics from Zenodo 16745408 (patient name and date burned into the pixels), 1 DENTEX image (scan artifact), 1 Commons panoramic (small burned-in text). Every v2 image was decoded, copied to a fresh image (no EXIF, XMP, ICC, comments or PNG text chunks) and re-encoded as JPEG quality 88; images over 2048 px were resized. No DICOM. DenPAR annotation JSON files are copied unchanged (keys: Image_id, bboxes, CEJ_Points, Apex_Points, Bone_Lines).\n\n\n### v2 files\n\n| path | type | source | license | real/synthetic | labels |\n|---|---|---|---|---|---|\n| `xray/panoramic/age_9_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 9 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_10_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 10 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_11_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 11 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_12_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 12 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_13_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 13 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_14_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 14 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_15_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 15 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_16_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 16 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_17_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 17 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_19_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 19 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_13_18.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 13 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_10_0.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 10 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_18_22.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 18 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/dentex_val_0.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_0; no labels in this zip |\n| `xray/panoramic/dentex_val_1.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_1; no labels in this zip |\n| `xray/panoramic/dentex_val_10.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_10; no labels in this zip |\n| `xray/panoramic/dentex_val_11.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_11; no labels in this zip |\n| `xray/panoramic/dentex_val_12.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_12; no labels in this zip |\n| `xray/panoramic/dentex_val_13.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_13; no labels in this zip |\n| `xray/panoramic/dentex_val_14.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_14; no labels in this zip |\n| `xray/panoramic/dentex_val_15.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_15; no labels in this zip |\n| `xray/panoramic/dentex_val_16.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_16; no labels in this zip |\n| `xray/panoramic/dentex_val_17.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_17; no labels in this zip |\n| `xray/panoramic/dentex_val_18.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_18; no labels in this zip |\n| `xray/panoramic/dentex_val_19.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_19; no labels in this zip |\n| `xray/panoramic/dentex_val_2.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_2; no labels in this zip |\n| `xray/panoramic/dentex_val_20.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_20; no labels in this zip |\n| `xray/panoramic/dentex_val_21.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_21; no labels in this zip |\n| `xray/panoramic/dentex_val_22.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_22; no labels in this zip |\n| `xray/panoramic/dentex_val_23.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_23; no labels in this zip |\n| `xray/panoramic/dentex_val_24.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_24; no labels in this zip |\n| `xray/panoramic/dentex_val_25.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_25; no labels in this zip |\n| `xray/panoramic/dentex_val_26.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_26; no labels in this zip |\n| `xray/panoramic/dentex_val_27.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_27; no labels in this zip |\n| `xray/panoramic/dentex_val_28.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_28; no labels in this zip |\n| `xray/panoramic/dentex_val_29.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_29; no labels in this zip |\n| `xray/panoramic/dentex_val_30.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_30; no labels in this zip |\n| `xray/panoramic/dentex_val_31.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_31; no labels in this zip |\n| `xray/panoramic/dentex_val_32.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_32; no labels in this zip |\n| `xray/panoramic/dentex_val_33.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_33; no labels in this zip |\n| `xray/panoramic/dentex_val_34.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_34; no labels in this zip |\n| `xray/panoramic/dentex_val_35.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_35; no labels in this zip |\n| `xray/panoramic/dentex_val_36.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_36; no labels in this zip |\n| `xray/periapical/denpar_annotations/denpar_test_301_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_301_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_301.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_301_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1242_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1242_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1242.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1242_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_458_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_458_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_458.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_458_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_851_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_851_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_851.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_851_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1079_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1079_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1079.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1079_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_109_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_109_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_109.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_109_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_641_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_641_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_641.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_641_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1140_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1140_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1140.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1140_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_394_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_394_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_394.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_394_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_716_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_716_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_716.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_716_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1082_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1082_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1082.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1082_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_583_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_583_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_583.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_583_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_152_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_152_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_152.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_152_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_107_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_107_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_107.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_107_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1121_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1121_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1121.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1121_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_5_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_5_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_5.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_5_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_474_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_474_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_474.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_474_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1088_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1088_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1088.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1088_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_178_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_178_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_178.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_178_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1137_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1137_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1137.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1137_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_666_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_666_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_666.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_666_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_483_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_483_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_483.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_483_*.json |\n| `xray/intraoral/caries_xray_133.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_927.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_652.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_199.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_301.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_718.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_715.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_669.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_136.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_663.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_672.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (693,147,738,233); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_479.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_123.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_299.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_120.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (234,55,343,190); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_643.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (269,86,362,236); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_957.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_209.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_369.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_502.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (279,225,375,330); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_220.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (132,14,219,52); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_626.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_193.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (344,102,446,209); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_657.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (351,83,425,152); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_388.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_646.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `photo/caries_photo_9.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 9 cavity box(es) xmin,ymin,xmax,ymax px: (34,147,58,163) (23,123,33,137) (68,125,82,140) (77,135,96,159) (98,124,116,142) (119,154,135,170) (144,131,153,144) (112,73,118,83) (14,134,24,144); 10 tooth box(es) |\n| `photo/caries_photo_30.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (72,113,84,143) (118,122,127,147) (170,69,177,79) (103,71,114,92); 10 tooth box(es) |\n| `photo/caries_photo_21.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (100,78,112,102) (166,80,177,98) (190,142,206,164) (184,116,189,131); 10 tooth box(es) |\n| `photo/caries_photo_77.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (122,120,135,142) (97,157,128,174) (160,119,171,146) (108,60,121,82); 0 tooth box(es) |\n| `photo/caries_photo_76.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 5 cavity box(es) xmin,ymin,xmax,ymax px: (80,113,94,145) (120,113,129,135) (39,123,53,145) (164,113,173,139) (156,50,173,77); 0 tooth box(es) |\n| `photo/caries_photo_83.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (71,135,82,156); 0 tooth box(es) |\n| `photo/caries_photo_31.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 7 cavity box(es) xmin,ymin,xmax,ymax px: (1,71,11,98) (42,122,51,144) (82,122,92,139) (122,113,131,135) (166,113,172,138) (159,61,169,79) (94,69,106,97); 10 tooth box(es) |\n| `photo/caries_photo_52.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 3 cavity box(es) xmin,ymin,xmax,ymax px: (167,78,177,98) (117,133,124,156) (73,131,86,152); 0 tooth box(es) |\n| `photo/caries_photo_20.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (48,64,55,90) (37,116,41,135) (76,119,83,138) (112,114,119,141) (147,121,152,141) (184,128,194,148); 10 tooth box(es) |\n| `photo/caries_photo_73.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (119,118,130,148); 0 tooth box(es) |\n| `photo/caries_photo_17.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (109,62,116,71) (168,71,176,89) (22,122,33,137) (32,147,52,164) (69,121,99,157) (112,149,133,171); 10 tooth box(es) |\n| `photo/caries_photo_75.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (115,122,131,145) (101,69,113,90) (168,67,182,82) (72,117,83,133); 0 tooth box(es) |\n| `photo/caries_photo_16.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 5 cavity box(es) xmin,ymin,xmax,ymax px: (34,125,44,138) (78,123,84,141) (105,124,112,141) (145,131,155,143) (185,133,195,148); 10 tooth box(es) |\n| `photo/caries_photo_33.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (173,131,187,149) (130,128,140,143) (84,134,98,145) (39,135,50,144); 9 tooth box(es) |\n| `photo/caries_photo_67.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 2 cavity box(es) xmin,ymin,xmax,ymax px: (84,117,93,144) (69,40,96,53); 0 tooth box(es) |\n| `photo/caries_photo_71.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 5 cavity box(es) xmin,ymin,xmax,ymax px: (63,128,74,146) (101,122,110,141) (102,75,114,100) (170,72,179,93) (120,55,162,73); 0 tooth box(es) |\n| `photo/caries_photo_59.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 8 cavity box(es) xmin,ymin,xmax,ymax px: (42,70,60,106) (54,121,62,155) (125,71,150,84) (80,135,94,162) (191,71,207,88) (120,142,130,167) (152,143,160,166) (188,144,196,168); 0 tooth box(es) |\n| `photo/caries_photo_46.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (108,83,117,106) (127,57,160,76) (171,79,184,100) (61,120,75,138); 0 tooth box(es) |\n| `photo/caries_photo_63.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (51,124,67,147); 0 tooth box(es) |\n| `photo/caries_photo_62.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (14,124,33,143) (31,138,52,164) (63,118,104,155) (111,147,132,172) (107,60,118,82) (46,62,56,82); 0 tooth box(es) |\n| `photo/caries_photo_51.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 3 cavity box(es) xmin,ymin,xmax,ymax px: (127,129,138,154) (161,72,171,89) (169,137,177,160); 0 tooth box(es) |\n| `photo/caries_photo_44.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (43,51,51,74) (105,61,111,89) (165,55,173,66) (46,111,51,135) (83,111,92,134) (118,121,128,142); 9 tooth box(es) |\n| `photo/caries_photo_38.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (30,132,43,155) (71,133,83,156) (107,130,117,157) (181,147,193,166); 10 tooth box(es) |\n| `photo/caries_photo_90.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 3 cavity box(es) xmin,ymin,xmax,ymax px: (93,127,103,143) (129,127,143,147) (165,136,176,158); 0 tooth box(es) |\n| `photo/caries_photo_7.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (72,126,85,148) (116,129,128,157) (167,78,178,97) (105,79,113,101) (162,125,168,148) (46,67,58,85); 10 tooth box(es) |\n| `photo/caries_photo_19.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (38,60,46,89) (56,124,65,147) (136,120,142,148) (95,128,102,142); 10 tooth box(es) |\n| `photo/caries_photo_42.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (75,128,87,148) (105,88,112,103) (117,130,127,147) (162,133,170,151); 10 tooth box(es) |\n| `photo/caries_photo_27.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (47,79,56,95) (110,87,119,107) (49,122,56,140) (84,124,93,148) (123,130,130,156) (164,131,172,152); 9 tooth box(es) |\n| `photo/caries_photo_4.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 7 cavity box(es) xmin,ymin,xmax,ymax px: (44,69,53,95) (108,78,117,96) (171,71,183,94) (78,126,84,149) (40,133,47,150) (114,136,122,155) (191,145,201,157); 10 tooth box(es) |\n| `photo/caries_photo_68.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 7 cavity box(es) xmin,ymin,xmax,ymax px: (14,131,25,151) (42,130,59,157) (76,131,97,158) (122,127,139,151) (157,125,173,149) (106,83,118,105) (35,84,54,107); 0 tooth box(es) |\n| `photo/caries_photo_60.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 11 cavity box(es) xmin,ymin,xmax,ymax px: (27,139,61,176) (61,126,78,157) (79,164,113,195) (101,128,119,157) (119,163,147,185) (144,132,154,158) (24,20,107,45) (7,177,63,213) (171,185,198,205) (118,203,160,219) (127,17,177,32); 0 tooth box(es) |\n| `photo/caries_photo_29.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 8 cavity box(es) xmin,ymin,xmax,ymax px: (32,126,43,145) (70,132,80,147) (179,137,185,152) (108,127,118,152) (144,135,153,157) (6,153,18,168) (45,161,62,170) (87,163,104,171); 10 tooth box(es) |\n| `xray/panoramic/commons_cleidocranial_dysplasia_teeth.jpg` | xray | https://commons.wikimedia.org/wiki/File:Cleidocranial_dysplasia_teeth.jpg | CC-BY-2.0 | real | view: panoramic; caption: Panoramic view of the jaws showing multiple unerupted supernumerary teeth mimicking premolar, missing gonial angles and underdeveloped maxillary sinuses. |\n| `xray/panoramic/commons_dental_panorama_x_ray.jpg` | xray | https://commons.wikimedia.org/wiki/File:Dental_Panorama_X-ray.jpg | CC-BY-4.0 | real | view: panoramic; caption: Dental panoramic x-ray of an adult man (21 years of age). All four (4) third molars (also known as wisdom teeth) have been removed |\n| `xray/panoramic/commons_idealpano.jpg` | xray | https://commons.wikimedia.org/wiki/File:Idealpano.png | CC0-1.0 | real | view: panoramic; caption: Panoramic x-ray of the full permanent dentition, in very good condition. 19-year-old European male. He wears orthodontic retainers. |\n| `xray/panoramic/commons_opg_bild.jpg` | xray | https://commons.wikimedia.org/wiki/File:OPG-Bild.jpg | CC0-1.0 | real | view: panoramic; caption: OPG-Bild (Orthopantomogramm; siehe Orthopantomographie) |\n| `xray/panoramic/commons_opg_2015_02_04.jpg` | xray | https://commons.wikimedia.org/wiki/File:Opg-2015-02-04.jpg | CC0-1.0 | real | view: panoramic; caption: An Orthopantomogram of an 24-year old patient. |\n| `xray/panoramic/commons_panoramic_radiograph_depicting_transmigrant_maxill.jpg` | xray | https://commons.wikimedia.org/wiki/File:Panoramic-radiograph-depicting-transmigrant-maxillary-right-canine-case-20-with-overretained-deciduous-right-maxillary-c.jpg | CC-BY-4.0 | real | view: panoramic; caption: Panoramic radiograph depicting transmigrant maxillary right canine (case 20) with overretained deciduous right maxillary canine. |\n| `xray/panoramic/commons_panoramicrxhoriz.jpg` | xray | https://commons.wikimedia.org/wiki/File:PanoramicRXhoriz.jpg | CC-BY-3.0 | real | view: panoramic; caption: Radiografía Panorámica, observe la pieza 48 (abajo la última de la izquierda) invertida retenida. Se realizó la cirugía y se extrajo exitosamente. |\n| `xray/panoramic/commons_panorex_radiograph_from_a_patient_with_dentinogene.jpg` | xray | https://commons.wikimedia.org/wiki/File:Panorex_radiograph_from_a_patient_with_dentinogenesis_imperfecta.jpg | CC-BY-2.0 | real | view: panoramic; caption: Panorex radiograph from a patient with dentinogenesis imperfecta |\n| `note/synthetic_medical_history_002.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | diabetes type 2, HbA1c 8.1, penicillin allergy; pairs with synthetic_perio_chart_002 and synthetic_hba1c_002 |\n| `note/synthetic_medication_list_003.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | anticoagulated (warfarin), INR 2.6; pairs with synthetic_inr_003 |\n| `note/synthetic_medical_history_004.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | oral bisphosphonate 6 y (MRONJ risk) |\n| `note/synthetic_medical_history_005.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | child 9 y, mild asthma; mixed dentition age; pairs with synthetic_caries_risk_005 |\n| `note/synthetic_soap_note_006.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | perio re-eval: stage III grade B periodontitis, improving |\n| `result/synthetic_hba1c_002.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | HbA1c 8.1 % flagged H, fasting glucose 162 H |\n| `result/synthetic_inr_003.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | INR 2.6 on warfarin (in target range), PT 29.8 H |\n| `result/synthetic_cbc_007.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | CBC all within range (pre-implant) |\n| `result/synthetic_inr_008.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | INR 1.0 normal, not anticoagulated |\n| `result/synthetic_biopsy_009.md` | result | none (generated in this folder) | CC0-1.0 | synthetic | biopsy: leukoplakia lateral tongue, mild epithelial dysplasia, no carcinoma |\n| `result/synthetic_biopsy_010.md` | result | none (generated in this folder) | CC0-1.0 | synthetic | biopsy: irritation fibroma buccal mucosa, benign |\n| `result/synthetic_perio_chart_002.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | periodontitis pattern; sites >=5mm = 67, BOP 47.6% |\n| `result/synthetic_caries_risk_005.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | caries risk moderate (child 9 y) |\n| `result/synthetic_caries_risk_011.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | caries risk high (teen 16 y, braces) |\n\n### v2 credits (CC-BY and CC0)\n\nChanges for every image below: resized to at most 2048 px long side where larger, metadata removed, re-encoded as JPEG. Annotation JSON: unchanged copy.\n\n| files | author / credit | license | changes |\n|---|---|---|---|\n| 13 files, e.g. `xray/panoramic/age_9_2.jpg` | saher, duaa; Saadoon, Bashar. \"Panoramic Dental X-rays for Age Estimation\". Zenodo, 2025. https://zenodo.org/records/16745408 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |\n| 30 files, e.g. `xray/panoramic/dentex_val_0.jpg` | Er, Sezgin et al. \"DENTEX CHALLENGE 2023\". Zenodo, 2023. https://zenodo.org/records/7812323 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |\n| 66 files, e.g. `xray/periapical/denpar_annotations/denpar_test_301_bone_level.json` | Rasnayaka, Sumudu; Bandara, Dhanushka Leuke; Jayasundara, Amali; Jayasinghe, Ruwan; Wimalasiri, Chathura; Rathnayake, Piumal; Wijerathne, Shamod; Ragel, Roshan; Thambawita, Vajira; Nawinne, Isuru. \"DenPAR: Annotated Intra-Oral Periapical Radiographs Dataset\". Zenodo, 2024. https://zenodo.org/records/16645076 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |\n| 58 files, e.g. `xray/intraoral/caries_xray_133.jpg` | Rashid, Umer. \"Dental Caries Dataset\". Zenodo, 2021. https://zenodo.org/records/4907880 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_cleidocranial_dysplasia_teeth.jpg` | Garg RK, Agrawal P. Clinical spectrum of cleidocranial dysplasia: a case report. Cases Journal 2008;1:377. doi:10.1186/1757-1626-1-377. \"Cleidocranial dysplasia teeth.jpg\" (Wikimedia Commons). License: CC BY 2.0 https://creativecommons.org/licenses/by/2.0/ | CC-BY-2.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_dental_panorama_x_ray.jpg` | Farhang Amini. \"Dental Panorama X-ray.jpg\" (Wikimedia Commons). License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_idealpano.jpg` | Roquex. \"Idealpano.png\" (Wikimedia Commons). License: CC0 | CC0-1.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_opg_bild.jpg` | Vater von Benutzer:Sloyment. \"OPG-Bild.jpg\" (Wikimedia Commons). License: CC0 | CC0-1.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_opg_2015_02_04.jpg` | MartinThoma. \"Opg-2015-02-04.jpg\" (Wikimedia Commons). License: CC0 | CC0-1.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_panoramic_radiograph_depicting_transmigrant_maxill.jpg` | Gaurav Sharma, Archna Nagpal. \"Panoramic-radiograph-depicting-transmigrant-maxillary-right-canine-case-20-with-overretained-deciduous-right-maxillary-c.jpg\" (Wikimedia Commons). License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_panoramicrxhoriz.jpg` | DrShay. \"PanoramicRXhoriz.jpg\" (Wikimedia Commons). License: CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ | CC-BY-3.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_panorex_radiograph_from_a_patient_with_dentinogene.jpg` | Zhang X, Chen L, Liu J, Zhao Z, Qu E, Wang X, Chang W, Xu C, Wang QK, Liu M. \"A novel DSPP mutation is associated with type II dentinogenesis imperfecta in a Chinese family.\" BMC Medical Genetics 2007, 8:52 (https://doi.org/10.1186/1471-2350-8-52). \"Panorex radiograph from a patient with dentinogenesis imperfecta.jpg\" (Wikimedia Commons). License: CC BY 2.0 https://creativecommons.org/licenses/by/2.0/ | CC-BY-2.0 | resized, metadata removed, re-encoded JPEG |\n\n### Linked only in v2 (nothing copied)\n\n| set | link | why |\n|---|---|---|\n| Commons BY-SA dental files (67 found in search) | https://commons.wikimedia.org/wiki/Category:Dental_radiographs | CC BY-SA: share-alike, fails the CC0/CC-BY rule |\n| Commons \"Public domain\" tagged dental files (127 found) | https://commons.wikimedia.org/wiki/Category:Dental_radiographs | PD tags are not CC0; rule allows only CC0 or CC-BY |\n| Commons \"Ortopantomografía.jpg\" | https://commons.wikimedia.org/wiki/File:Ortopantomograf%C3%ADa.jpg | CC BY 2.5 es (ported licence), skipped for a clean SPDX id |\n| Zenodo 15487430 panoramic YOLO set | https://zenodo.org/records/15487430 | CC-BY-4.0 but one 1.4 GB zip; not needed |\n| Zenodo 13772918 periapical lesions | https://zenodo.org/records/13772918 | CC-BY-4.0 but one 918 MB zip; not needed |\n| DENTEX training data (labeled) | https://zenodo.org/records/7812323 | CC-BY-4.0 but 10.9 GB; only the 150 MB unlabeled validation zip was used |\n| Tufts Dental Database | https://tdd.ece.tufts.edu/ | custom use terms and a request form, not CC |\n| Kaggle dental sets | https://www.kaggle.com/ | need a login |\n| Mendeley / Figshare dental sets | n/a | not checked in the time box |\n\nBitewing: no CC0/CC-BY file that is clearly a bitewing was found. `xray/intraoral/caries_xray_*` are intraoral crops; the source does not say bitewing or periapical.\n\n### v2 synthetic files\n\nEach file's first line says SYNTHETIC. Names follow `practice/practice.json` (made-up, marked SYNTHETIC). IDs are SYN-01xx. No date of birth, MRN, SSN, CDT or billing codes. Values are in normal ranges except where the case needs them (HbA1c 8.1, INR 2.6 on warfarin, dysplasia biopsy, high caries risk).\n\n";
// src/screens-front.tsx
var addDays = (d, n) => {
	const x = /* @__PURE__ */ new Date(`${d}T12:00:00`);
	x.setDate(x.getDate() + n);
	return x.toISOString().slice(0, 10);
};
var FLAG = {
	unconfirmed: "Not confirmed",
	new_image: "New X-ray",
	ai_draft: "To review",
	plan_today: "Plan",
	recall_due: "Recall due"
};
function Today() {
	const { api, practice, go } = useApp();
	const [date, setDate] = useState(practice.today);
	const s = useLoad(() => api.huddle(date), [date]);
	return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("div", {
		className: "dc-toolbar",
		children: [/* @__PURE__ */ jsx("h2", {
			className: "dc-h2",
			children: fmtDate(date)
		}), /* @__PURE__ */ jsxs("div", {
			className: "dc-actions",
			children: [
				/* @__PURE__ */ jsx(Btn, {
					"aria-label": "Day before",
					onClick: () => setDate(addDays(date, -1)),
					children: "◀"
				}),
				/* @__PURE__ */ jsx(Btn, {
					onClick: () => setDate(practice.today),
					children: "Today"
				}),
				/* @__PURE__ */ jsx(Btn, {
					"aria-label": "Next day",
					onClick: () => setDate(addDays(date, 1)),
					children: "▶"
				})
			]
		})]
	}), /* @__PURE__ */ jsx(Loaded, {
		s,
		rows: 6,
		children: (h) => h.closed ? /* @__PURE__ */ jsx(Empty, {
			icon: "🌙",
			title: "The office is closed today.",
			action: /* @__PURE__ */ jsx(Btn, {
				onClick: () => setDate(practice.today),
				children: "Back to Monday"
			})
		}) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("div", {
			className: "dc-stats",
			children: [
				/* @__PURE__ */ jsx(StatCard, {
					label: "Visits",
					value: h.stats.appointments
				}),
				/* @__PURE__ */ jsx(StatCard, {
					label: "Not confirmed",
					value: h.stats.unconfirmed,
					onClick: () => go("#/schedule")
				}),
				/* @__PURE__ */ jsx(StatCard, {
					label: "Medical alerts",
					value: h.stats.alerts
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "dc-stat-tip dc-stat-review",
					children: [/* @__PURE__ */ jsx(StatCard, {
						label: "Findings to review",
						value: h.stats.ai_drafts,
						accent: true
					}), /* @__PURE__ */ jsx(InfoTip, { text: "AI findings the dentist has not accepted or rejected yet, for patients seen today." })]
				}),
				/* @__PURE__ */ jsx(StatCard, {
					label: "Claims to review",
					value: h.stats.claims_to_review,
					onClick: () => go("#/claims")
				})
			]
		}), h.appointments.length === 0 ? /* @__PURE__ */ jsx(Empty, { title: "No visits today. Enjoy the quiet." }) : /* @__PURE__ */ jsxs("div", {
			className: "dc-split",
			children: [/* @__PURE__ */ jsxs(Card, {
				className: "dc-card",
				children: [/* @__PURE__ */ jsx("h3", {
					className: "dc-h3",
					children: "Visits"
				}), /* @__PURE__ */ jsx("ul", {
					className: "dc-visits",
					children: h.appointments.map((r) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("button", {
						className: "dc-visit",
						onClick: () => go(`#/patients/${r.patient.id}`),
						children: [/* @__PURE__ */ jsx("span", {
							className: "dc-time",
							children: fmtTime(r.appointment.start)
						}), /* @__PURE__ */ jsxs("span", {
							className: "dc-visit-main",
							children: [
								/* @__PURE__ */ jsx("strong", { children: r.patient.name }),
								" ",
								/* @__PURE__ */ jsxs("span", {
									className: "dc-meta",
									children: [
										"· ",
										r.patient.age,
										" · ",
										r.appointment.kind.replace("_", " "),
										" · ",
										practice.chairs.find((c) => c.id === r.appointment.chair_id)?.name
									]
								}),
								/* @__PURE__ */ jsxs("span", {
									className: "dc-chips",
									children: [r.alerts.map((a) => /* @__PURE__ */ jsxs("span", {
										className: "dc-alert-chip",
										children: ["⚠ ", a.text]
									}, a.text)), r.flags.map((f) => /* @__PURE__ */ jsx("span", {
										className: `dc-flag dc-flag-${f}`,
										children: FLAG[f] ?? f
									}, f))]
								})
							]
						})]
					}) }, r.appointment.id))
				})]
			}), /* @__PURE__ */ jsxs(Card, {
				className: "dc-card",
				children: [/* @__PURE__ */ jsx("h3", {
					className: "dc-h3",
					children: "Needs you"
				}), h.needs_you.length === 0 ? /* @__PURE__ */ jsx("p", {
					className: "dc-muted",
					children: "Nothing waiting. Nice work."
				}) : /* @__PURE__ */ jsx("ul", {
					className: "dc-needs",
					children: h.needs_you.map((n, i) => /* @__PURE__ */ jsxs("li", { children: [
						n.kind === "ai_draft" && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("span", {
							className: "dc-need-main",
							children: [/* @__PURE__ */ jsxs("span", { children: [
								/* @__PURE__ */ jsx("strong", { children: n.patient_name ?? n.patient_id }),
								" · ",
								n.count,
								" ",
								n.count === 1 ? "finding" : "findings",
								" to review on the ",
								n.image_type === "photo" ? "photo" : "X-ray",
								n.taken_on ? ` from ${fmtDate(n.taken_on)}` : ""
							] }), /* @__PURE__ */ jsxs("span", {
								className: "dc-meta dc-need-ids",
								children: [
									n.patient_id,
									" · ",
									n.image_id
								]
							})]
						}), /* @__PURE__ */ jsx(Btn, {
							onClick: () => go(`#/imaging/${n.image_id}`),
							children: "Review"
						})] }),
						n.kind === "claim_draft" && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("span", { children: [
							"Claim ",
							n.claim_id,
							" packet draft"
						] }), /* @__PURE__ */ jsx(Btn, {
							onClick: () => go(`#/claims/${n.claim_id}`),
							children: "Open"
						})] }),
						n.kind === "message_draft" && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("span", { children: ["Post-op text ", n.message_id] }), /* @__PURE__ */ jsx(Btn, {
							onClick: () => go(`#/messages/${n.message_id}`),
							children: "Draft"
						})] })
					] }, i))
				})]
			})]
		})] })
	})] });
}
var ST_NEXT = {
	scheduled: [["confirmed", "Confirm"]],
	unconfirmed: [["confirmed", "Confirm"]],
	confirmed: [["checked_in", "Check in"]],
	checked_in: [["in_chair", "Seat"]],
	in_chair: [["done", "Done"]]
};
function Schedule() {
	const { api, practice, user, notify, go } = useApp();
	const [view, setView] = useState("day");
	const [day, setDay] = useState(practice.today);
	const [chair, setChair] = useState(practice.chairs[0]?.id ?? "");
	const [open, setOpen] = useState(null);
	const s = useLoad(() => api.appointments(practice.week.start, practice.week.end), []);
	const days = Array.from({ length: 5 }, (_, i) => addDays(practice.week.start, i));
	const color = (pid) => practice.providers.find((p) => p.id === pid)?.color ?? "grey";
	const move = async (a, status) => {
		try {
			await api.patchAppointment(a.id, {
				user_id: user.id,
				status
			});
			notify(`${a.patient_name}: ${status.replace("_", " ")}`, "success");
			s.reload();
		} catch (e) {
			notify(toApiError(e).message, "error");
		}
	};
	const Block = ({ a }) => /* @__PURE__ */ jsxs("div", {
		className: `dc-block dc-prov-${color(a.provider_id)}${a.status === "cancelled" ? " dc-cancel" : ""}`,
		children: [/* @__PURE__ */ jsxs("button", {
			className: "dc-block-h",
			"aria-expanded": open === a.id,
			onClick: () => setOpen(open === a.id ? null : a.id),
			children: [
				/* @__PURE__ */ jsxs("strong", { children: [
					fmtTime(a.start),
					" ",
					a.patient_name
				] }),
				/* @__PURE__ */ jsxs("span", {
					className: "dc-meta",
					children: [
						a.minutes,
						"m · ",
						a.kind.replace("_", " "),
						" ",
						a.alerts ? "· ⚠" : "",
						" ",
						["unconfirmed", "scheduled"].includes(a.status) ? "· ?" : ""
					]
				}),
				/* @__PURE__ */ jsx(Status, {
					s: a.status === "done" ? "done" : a.status === "unconfirmed" ? "watch" : "healthy",
					label: a.status.replace("_", " ")
				})
			]
		}), open === a.id && /* @__PURE__ */ jsxs("div", {
			className: "dc-block-d",
			children: [a.note && /* @__PURE__ */ jsx("div", {
				className: "dc-meta",
				children: a.note
			}), /* @__PURE__ */ jsxs("div", {
				className: "dc-actions",
				children: [(ST_NEXT[a.status] ?? []).map(([st, l]) => /* @__PURE__ */ jsx(Btn, {
					primary: true,
					onClick: () => move(a, st),
					children: l
				}, st)), /* @__PURE__ */ jsx(Btn, {
					onClick: () => go(`#/patients/${a.patient_id}`),
					children: "Open chart"
				})]
			})]
		})]
	});
	return /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "dc-toolbar",
			children: [/* @__PURE__ */ jsxs("h2", {
				className: "dc-h2",
				children: ["Week of ", fmtDate(practice.week.start)]
			}), /* @__PURE__ */ jsx("div", {
				className: "dc-wide-only",
				children: /* @__PURE__ */ jsx(SegmentedControl, {
					ariaLabel: "View",
					segments: [{
						key: "day",
						label: "Day"
					}, {
						key: "week",
						label: "Week"
					}],
					value: view,
					onChange: (v) => setView(v)
				})
			})]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "dc-legend",
			children: [practice.providers.map((p) => /* @__PURE__ */ jsx("span", {
				className: `dc-leg dc-prov-${p.color}`,
				children: p.name.replace(" (SYNTHETIC)", "")
			}, p.id)), /* @__PURE__ */ jsx("span", {
				className: "dc-meta",
				children: "? not confirmed · ⚠ medical alert"
			})]
		}),
		/* @__PURE__ */ jsx(Loaded, {
			s,
			rows: 8,
			children: (d) => {
				const list = d.appointments;
				if (list.length === 0) return /* @__PURE__ */ jsx(Empty, { title: "No visits this week." });
				if (view === "week") return /* @__PURE__ */ jsx("div", {
					className: "dc-scroll-x",
					tabIndex: 0,
					"aria-label": "Week grid, scrolls sideways",
					children: /* @__PURE__ */ jsx("div", {
						className: "dc-week",
						children: days.map((dd) => /* @__PURE__ */ jsxs("div", {
							className: "dc-week-col",
							children: [/* @__PURE__ */ jsx("div", {
								className: "dc-week-h",
								children: fmtDate(dd)
							}), practice.practice.closed_dates.includes(dd) ? /* @__PURE__ */ jsx("div", {
								className: "dc-closed",
								children: "Closed"
							}) : list.filter((a) => a.start.startsWith(dd)).map((a) => /* @__PURE__ */ jsx(Block, { a }, a.id))]
						}, dd))
					})
				});
				return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("div", {
					className: "dc-row-wrap",
					children: [/* @__PURE__ */ jsx(SegmentedControl, {
						ariaLabel: "Day",
						segments: days.map((dd) => ({
							key: dd,
							label: fmtDate(dd).split(",")[0]
						})),
						value: day,
						onChange: (v) => setDay(v)
					}), /* @__PURE__ */ jsx("div", {
						className: "dc-narrow-only",
						children: /* @__PURE__ */ jsx(SegmentedControl, {
							ariaLabel: "Chair",
							segments: practice.chairs.map((c) => ({
								key: c.id,
								label: c.name
							})),
							value: chair,
							onChange: (v) => setChair(v)
						})
					})]
				}), practice.practice.closed_dates.includes(day) ? /* @__PURE__ */ jsx(Empty, {
					icon: "🦃",
					title: "Closed for the holiday."
				}) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("div", {
					className: "dc-chairs dc-wide-only",
					children: practice.chairs.map((c) => /* @__PURE__ */ jsxs("div", {
						className: "dc-chair-col",
						children: [/* @__PURE__ */ jsx("div", {
							className: "dc-week-h",
							children: c.name
						}), list.filter((a) => a.start.startsWith(day) && a.chair_id === c.id).map((a) => /* @__PURE__ */ jsx(Block, { a }, a.id))]
					}, c.id))
				}), /* @__PURE__ */ jsx("div", {
					className: "dc-narrow-only dc-stack",
					children: list.filter((a) => a.start.startsWith(day) && a.chair_id === chair).map((a) => /* @__PURE__ */ jsx(Block, { a }, a.id))
				})] })] });
			}
		})
	] });
}
function Patients() {
	const { api, practice, go } = useApp();
	const [q, setQ] = useState("");
	const [prov, setProv] = useState("all");
	const [alerts, setAlerts] = useState(false);
	const s = useLoad(() => api.patients({
		q,
		provider_id: prov === "all" ? void 0 : prov,
		has_alert: alerts
	}), [
		q,
		prov,
		alerts
	]);
	return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("div", {
		className: "dc-filters",
		children: [
			/* @__PURE__ */ jsx(SearchInput, {
				"aria-label": "Find a patient",
				placeholder: "Find a patient by name or ID",
				value: q,
				onChange: (e) => setQ(e.target.value)
			}),
			/* @__PURE__ */ jsx(SegmentedControl, {
				ariaLabel: "Provider",
				wrap: true,
				segments: [{
					key: "all",
					label: "All"
				}, ...practice.providers.map((p) => ({
					key: p.id,
					label: p.name.replace(" (SYNTHETIC)", "").split(",")[0]
				}))],
				value: prov,
				onChange: (v) => setProv(v)
			}),
			/* @__PURE__ */ jsx(Toggle, {
				checked: alerts,
				onChange: setAlerts,
				label: "Only with alerts"
			})
		]
	}), /* @__PURE__ */ jsx(Loaded, {
		s,
		rows: 8,
		children: (d) => d.patients.length === 0 ? /* @__PURE__ */ jsx(Empty, {
			icon: "🔎",
			title: q ? `No patient matches “${q}”.` : "No patients yet.",
			action: q ? /* @__PURE__ */ jsx(Btn, {
				onClick: () => setQ(""),
				children: "Clear search"
			}) : void 0
		}) : /* @__PURE__ */ jsxs("div", {
			className: "dc-ptable",
			role: "table",
			"aria-label": "Patients",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "dc-prow dc-prow-h",
				role: "row",
				children: [
					/* @__PURE__ */ jsx("span", {
						role: "columnheader",
						children: "Name"
					}),
					/* @__PURE__ */ jsx("span", {
						role: "columnheader",
						children: "Age"
					}),
					/* @__PURE__ */ jsx("span", {
						role: "columnheader",
						children: "Next visit"
					}),
					/* @__PURE__ */ jsx("span", {
						role: "columnheader",
						children: "Alerts"
					}),
					/* @__PURE__ */ jsx("span", {
						role: "columnheader",
						children: "AI drafts"
					}),
					/* @__PURE__ */ jsx("span", {
						role: "columnheader",
						children: "Recall due"
					})
				]
			}), d.patients.map((p) => /* @__PURE__ */ jsxs("button", {
				className: "dc-prow",
				role: "row",
				onClick: () => go(`#/patients/${p.id}`),
				children: [
					/* @__PURE__ */ jsxs("span", {
						role: "cell",
						children: [
							/* @__PURE__ */ jsx("strong", { children: p.name }),
							" ",
							/* @__PURE__ */ jsx("span", {
								className: "dc-meta",
								children: p.id
							})
						]
					}),
					/* @__PURE__ */ jsxs("span", {
						role: "cell",
						children: [/* @__PURE__ */ jsx("span", {
							className: "dc-lbl",
							children: "Age "
						}), p.age]
					}),
					/* @__PURE__ */ jsxs("span", {
						role: "cell",
						children: [/* @__PURE__ */ jsx("span", {
							className: "dc-lbl",
							children: "Next "
						}), p.next_appointment ? `${fmtDate(p.next_appointment.start)} ${fmtTime(p.next_appointment.start)}` : "—"]
					}),
					/* @__PURE__ */ jsx("span", {
						role: "cell",
						children: p.alerts ? /* @__PURE__ */ jsxs("span", {
							className: "dc-alert-chip",
							children: ["⚠ ", p.alerts]
						}) : /* @__PURE__ */ jsx("span", {
							className: "dc-meta",
							children: "none"
						})
					}),
					/* @__PURE__ */ jsx("span", {
						role: "cell",
						children: p.findings_draft ? /* @__PURE__ */ jsx(Status, {
							s: "draft",
							label: `${p.findings_draft} drafts`
						}) : /* @__PURE__ */ jsx("span", {
							className: "dc-meta",
							children: "0"
						})
					}),
					/* @__PURE__ */ jsxs("span", {
						role: "cell",
						children: [/* @__PURE__ */ jsx("span", {
							className: "dc-lbl",
							children: "Recall "
						}), p.recall_due ? fmtDate(p.recall_due) : "—"]
					})
				]
			}, p.id))]
		})
	})] });
}
function Plan({ pid }) {
	const { api, go, user, notify } = useApp();
	const s = useLoad(() => api.plans(pid), [pid]);
	const startClaim = async (it) => {
		try {
			const c = (await api.createClaim({
				user_id: user.id,
				patient_id: pid,
				plan_item_ids: [it.id]
			})).claim;
			notify(`Claim ${c.id} started`, "success");
			go(`#/claims/${c.id}`);
		} catch (e) {
			notify(toApiError(e).message, "error");
		}
	};
	return /* @__PURE__ */ jsx(Loaded, {
		s,
		rows: 6,
		children: (d) => d.treatment_plans.length === 0 ? /* @__PURE__ */ jsx(Empty, {
			icon: "📋",
			title: "No treatment plan on file."
		}) : /* @__PURE__ */ jsx(Fragment, { children: d.treatment_plans.map((tp) => {
			const items = tp.phases.flatMap((p) => p.items).filter((i) => i.status !== "existing" && i.estimate);
			const tot = (k) => items.reduce((n, i) => n + (i.estimate?.[k] ?? 0), 0);
			return /* @__PURE__ */ jsxs("div", {
				className: "dc-stack",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "dc-meta",
						children: [
							tp.id,
							" · ",
							tp.status,
							" · made ",
							fmtDate(tp.created_on)
						]
					}),
					tp.phases.map((ph) => /* @__PURE__ */ jsxs(Card, {
						className: "dc-card",
						children: [/* @__PURE__ */ jsxs("h3", {
							className: "dc-h3",
							children: [
								ph.n,
								" · ",
								ph.name
							]
						}), ph.items.map((it) => /* @__PURE__ */ jsxs("div", {
							className: `dc-plan-row${it.status === "existing" ? " dc-grey" : ""}`,
							children: [
								/* @__PURE__ */ jsx(Tooth, { t: it }),
								/* @__PURE__ */ jsxs("div", {
									className: "dc-plan-main",
									children: [/* @__PURE__ */ jsx("div", {
										className: "dc-plain-l",
										children: it.plain_language
									}), /* @__PURE__ */ jsxs("div", {
										className: "dc-meta",
										children: [
											"[plan] ",
											it.plan_wording,
											it.surface ? `, ${it.surface}` : ""
										]
									})]
								}),
								/* @__PURE__ */ jsx(Status, {
									s: it.status === "existing" ? "done" : it.status === "done" ? "done" : "treat",
									label: it.status
								}),
								it.estimate ? /* @__PURE__ */ jsxs("div", {
									className: "dc-est",
									children: [
										/* @__PURE__ */ jsxs("span", { children: ["Fee ", money(it.estimate.fee)] }),
										/* @__PURE__ */ jsxs("span", { children: ["Insurance est. ", money(it.estimate.insurance)] }),
										/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsxs("strong", { children: ["You pay est. ", money(it.estimate.patient)] }) })
									]
								}) : /* @__PURE__ */ jsx("div", {
									className: "dc-est dc-meta",
									children: "no estimate"
								}),
								["planned", "scheduled"].includes(it.status) && /* @__PURE__ */ jsx(Btn, {
									"aria-label": `Start a claim for ${toothLabel(it)}`,
									onClick: () => startClaim(it),
									children: "Start a claim"
								})
							]
						}, it.id))]
					}, ph.n)),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-stats",
						children: [
							/* @__PURE__ */ jsx(StatCard, {
								label: "Fee total",
								value: money(tot("fee"))
							}),
							/* @__PURE__ */ jsx(StatCard, {
								label: "Insurance est.",
								value: money(tot("insurance"))
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "dc-stat-tip",
								children: [/* @__PURE__ */ jsx(StatCard, {
									label: "You pay est.",
									value: money(tot("patient")),
									accent: true
								}), /* @__PURE__ */ jsx(InfoTip, { text: "Estimate: the office's own numbers, synthetic here" })]
							})
						]
					}),
					/* @__PURE__ */ jsx("p", {
						className: "dc-note-line",
						children: d.estimate_note
					})
				]
			}, tp.id);
		}) })
	});
}
var credits = MANIFEST_default.slice(MANIFEST_default.indexOf("Attribution (CC-BY):"), MANIFEST_default.indexOf("## Not downloaded"));
function About() {
	const { api, user, notify, mock, rootOk, recheckRoot, health } = useApp();
	const info = useAppInfo();
	const notes = healthNotes(health);
	const s = useLoad(() => api.config(), []);
	const cr = useLoad(() => rootOk ? api.credits() : Promise.resolve(null), [rootOk]);
	const [root, setRoot] = useState(null);
	const [msg, setMsg] = useState(null);
	const [confirm, setConfirm] = useState("");
	const save = async (value) => {
		const v = value.trim();
		if (!v) return setMsg({
			ok: false,
			t: "Paste the full path of the test-data folder first."
		});
		if (!v.startsWith("/")) return setMsg({
			ok: false,
			t: "Use a full path that starts with /."
		});
		try {
			await api.putConfig({ test_data_root: v });
			s.reload();
			setRoot(null);
			const h = await recheckRoot();
			setMsg(h?.test_data_root_ok ? {
				ok: true,
				t: "Saved. The folder passed the check."
			} : {
				ok: false,
				t: "Saved, but this folder did not pass the check. Pick the folder named test-data from this repo."
			});
		} catch (e) {
			const x = toApiError(e);
			setMsg({
				ok: false,
				t: x.code === "owner_only" || x.status === 403 ? "Only the Kiro Crew owner can change settings." : `${errText(x.code, x.message)} (${x.code})`
			});
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack dc-about",
		children: [
			/* @__PURE__ */ jsxs(Card, {
				className: "dc-card",
				children: [
					/* @__PURE__ */ jsx("h3", {
						className: "dc-h3",
						children: "What this is"
					}),
					/* @__PURE__ */ jsx("p", { children: "A front office demo that holds your practice's data. It starts empty; any test data is synthetic. Kiro reads images and drafts notes. People decide. The app only shows, asks and records who accepted what." }),
					/* @__PURE__ */ jsx(FactLine, {}),
					/* @__PURE__ */ jsxs("p", {
						className: "dc-demo-roles-p",
						children: [/* @__PURE__ */ jsxs("strong", { children: [DEMO_ROLES, "."] }), " “You are” in the header is a picker for the demo. Anyone can pick any person. There is no login."]
					})
				]
			}),
			/* @__PURE__ */ jsxs(Card, {
				className: "dc-card dc-version",
				children: [
					/* @__PURE__ */ jsx("h3", {
						className: "dc-h3",
						children: "Version"
					}),
					/* @__PURE__ */ jsxs("p", { children: [
						"Dental Crew ",
						info?.version ?? "—",
						info?.update?.available ? ` · version ${info.update.latestVersion} is ready in Apps > Library` : ""
					] }),
					health && !health.ok && /* @__PURE__ */ jsxs("p", {
						className: "dc-inline-err",
						role: "status",
						children: ["Backend not fully ready: ", health.degraded ?? "the demo data is not loaded yet."]
					}),
					notes.map((t) => /* @__PURE__ */ jsx("p", {
						className: "dc-inline-err",
						role: "status",
						children: t
					}, t)),
					/* @__PURE__ */ jsxs("p", {
						className: "dc-meta",
						children: [
							"AI runs are built for the ",
							SUPPORTED_BACKENDS,
							" agent backends."
						]
					}),
					/* @__PURE__ */ jsx(LibraryButton, {})
				]
			}),
			/* @__PURE__ */ jsxs(Card, {
				className: "dc-card",
				children: [/* @__PURE__ */ jsx("h3", {
					className: "dc-h3",
					children: "Fact label"
				}), /* @__PURE__ */ jsx(MarkdownRenderer, {
					readOnlyCode: true,
					content: plainPaths(FACT_LABEL_default)
				})]
			}),
			/* @__PURE__ */ jsxs(Card, {
				className: "dc-card",
				children: [
					/* @__PURE__ */ jsx("h3", {
						className: "dc-h3",
						children: "Data notice"
					}),
					/* @__PURE__ */ jsx("p", { children: NOTICE }),
					/* @__PURE__ */ jsx("p", { children: "Every patient here is SYNTHETIC. Test images are public test images. A face photo you add in the Halloween corner is your own. No message is ever really sent." })
				]
			}),
			/* @__PURE__ */ jsxs(Card, {
				className: "dc-card",
				children: [
					/* @__PURE__ */ jsx("h3", {
						className: "dc-h3",
						children: "Settings"
					}),
					mock && /* @__PURE__ */ jsx("p", {
						className: "dc-meta",
						children: "Mock data: changes stay in this browser tab."
					}),
					/* @__PURE__ */ jsx(Loaded, {
						s,
						rows: 3,
						children: (st) => {
							const saved = typeof st.test_data_root === "string" ? st.test_data_root : "";
							return /* @__PURE__ */ jsxs(Fragment, { children: [
								/* @__PURE__ */ jsxs("label", {
									className: "dc-field",
									children: [/* @__PURE__ */ jsx("span", { children: "Test-data folder (full path)" }), /* @__PURE__ */ jsxs("div", {
										className: "dc-row-wrap",
										children: [/* @__PURE__ */ jsx(Input, {
											className: "dc-root-input",
											value: root ?? saved,
											placeholder: "/Users/you/Developer/kiroween2026/test-data",
											onChange: (e) => setRoot(e.target.value)
										}), /* @__PURE__ */ jsx(Btn, {
											onClick: () => save(root ?? saved),
											children: "Save"
										})]
									})]
								}),
								msg && /* @__PURE__ */ jsx("div", {
									className: msg.ok ? "dc-ok" : "dc-inline-err",
									role: "status",
									children: msg.t
								}),
								!saved ? /* @__PURE__ */ jsx("div", {
									className: "dc-unset-note dc-root-unset",
									role: "note",
									children: "Not set yet. Images and AI runs wait for this folder."
								}) : !rootOk && /* @__PURE__ */ jsx("div", {
									className: "dc-unset-note dc-root-bad",
									role: "note",
									children: "This folder did not pass the check. Images and AI runs wait for a good folder."
								}),
								/* @__PURE__ */ jsx("p", {
									className: "dc-meta dc-root-rule",
									children: "Only a folder named test-data with this app's manifest.json is accepted. The app reads, attaches and sends only files inside it. Only the Kiro Crew owner can save this."
								}),
								/* @__PURE__ */ jsxs("label", {
									className: "dc-field",
									children: [/* @__PURE__ */ jsx("span", { children: "Reset demo data: type RESEED" }), /* @__PURE__ */ jsxs("div", {
										className: "dc-row-wrap",
										children: [/* @__PURE__ */ jsx(Input, {
											value: confirm,
											onChange: (e) => setConfirm(e.target.value),
											"aria-label": "Type RESEED"
										}), /* @__PURE__ */ jsx(Btn, {
											danger: true,
											disabled: confirm !== "RESEED",
											onClick: async () => {
												try {
													await api.reseed(user.id);
													notify("Demo data reset", "success");
													setConfirm("");
												} catch (e) {
													notify(errText(toApiError(e).code, toApiError(e).message), "error");
												}
											},
											children: "Reset demo data"
										})]
									})]
								})
							] });
						}
					})
				]
			}),
			cr.data && /* @__PURE__ */ jsxs(Card, {
				className: "dc-card dc-credits",
				children: [
					/* @__PURE__ */ jsx("h3", {
						className: "dc-h3",
						children: "Credits"
					}),
					/* @__PURE__ */ jsxs("p", {
						className: "dc-meta",
						children: ["From manifest.json in your test-data folder. ", cr.data.note]
					}),
					/* @__PURE__ */ jsx("ul", {
						className: "dc-plain",
						children: cr.data.credits.map((c) => /* @__PURE__ */ jsxs("li", { children: [
							authorOf(c.author) || "Author not given",
							" · ",
							c.license_url ? /* @__PURE__ */ jsx("a", {
								href: c.license_url,
								target: "_blank",
								rel: "noreferrer",
								children: c.license
							}) : c.license,
							" · ",
							c.images,
							" ",
							c.images === 1 ? "image" : "images"
						] }, `${c.author}|${c.license}`))
					})
				]
			}),
			/* @__PURE__ */ jsxs(Card, {
				className: "dc-card",
				children: [
					/* @__PURE__ */ jsx("h3", {
						className: "dc-h3",
						children: "Test image credits"
					}),
					/* @__PURE__ */ jsx(MarkdownRenderer, {
						readOnlyCode: true,
						content: plainPaths(credits)
					}),
					/* @__PURE__ */ jsx("p", {
						className: "dc-meta",
						children: "Mock mode shows 480 px copies of these images."
					})
				]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "dc-debug-link",
				children: /* @__PURE__ */ jsx("a", {
					href: "#/debug",
					children: "Debug view (owner only)"
				})
			})
		]
	});
}
function Picker({ title, onPick }) {
	const { api } = useApp();
	const [q, setQ] = useState("");
	const s = useLoad(() => api.patients({ q }), [q]);
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack",
		children: [
			/* @__PURE__ */ jsx(Empty, {
				icon: "🧑‍⚕️",
				title
			}),
			/* @__PURE__ */ jsx(SearchInput, {
				"aria-label": "Find a patient",
				placeholder: "Find a patient",
				value: q,
				onChange: (e) => setQ(e.target.value)
			}),
			/* @__PURE__ */ jsx(Loaded, {
				s,
				rows: 4,
				children: (d) => /* @__PURE__ */ jsx("div", {
					className: "dc-pick",
					children: d.patients.map((p) => /* @__PURE__ */ jsxs(Btn, {
						onClick: () => onPick(p.id),
						children: [
							p.name,
							" · ",
							p.id
						]
					}, p.id))
				})
			})
		]
	});
}
// src/screens-clinical.tsx
var UPPER = Array.from({ length: 16 }, (_, i) => i + 1);
var LOWER = Array.from({ length: 16 }, (_, i) => 32 - i);
var U2F = {};
UPPER.forEach((u, i) => {
	U2F[u] = i < 8 ? `1${8 - i}` : `2${i - 7}`;
});
LOWER.forEach((u, i) => {
	U2F[u] = i < 8 ? `4${8 - i}` : `3${i - 7}`;
});
function ToothChart({ conditions, drafts, selected, onSelect }) {
	const ref = useRef(null);
	const [quad, setQuad] = useState(0);
	const status = (u) => conditions.find((c) => c.tooth_universal === String(u));
	const key = (e, u) => {
		const row = u <= 16 ? UPPER : LOWER, i = row.indexOf(u);
		const next = e.key === "ArrowRight" ? row[i + 1] : e.key === "ArrowLeft" ? row[i - 1] : e.key === "ArrowDown" && u <= 16 ? LOWER[i] : e.key === "ArrowUp" && u > 16 ? UPPER[i] : void 0;
		if (next) {
			e.preventDefault();
			ref.current?.querySelector(`[data-u="${next}"]`)?.focus();
		}
	};
	const cell = (u) => {
		const c = status(u), st = c?.status ?? "healthy";
		return /* @__PURE__ */ jsxs("button", {
			role: "gridcell",
			"data-u": u,
			tabIndex: selected === u || selected === null && u === 1 ? 0 : -1,
			className: `dc-t dc-t-${st}${drafts.has(String(u)) ? " dc-t-draft" : ""}${selected === u ? " dc-t-sel" : ""}`,
			"aria-label": `Tooth ${u}, FDI ${U2F[u]}, ${st}${c ? `: ${c.label}` : ""}${drafts.has(String(u)) ? ", AI draft finding" : ""}`,
			onKeyDown: (e) => key(e, u),
			onClick: () => onSelect(u),
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "dc-t-u",
					children: u
				}),
				/* @__PURE__ */ jsx("span", {
					className: "dc-t-f",
					children: U2F[u]
				}),
				/* @__PURE__ */ jsx("span", {
					className: "dc-t-g",
					"aria-hidden": "true",
					children: {
						healthy: "○",
						watch: "◐",
						treat: "◆",
						done: "●"
					}[st]
				})
			]
		}, u);
	};
	const halves = [
		UPPER.slice(0, 8),
		UPPER.slice(8),
		LOWER.slice(8),
		LOWER.slice(0, 8)
	];
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-chart",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "dc-narrow-only dc-row-scroll",
				children: /* @__PURE__ */ jsx(SegmentedControl, {
					ariaLabel: "Arch quarter",
					segments: [
						"Upper right",
						"Upper left",
						"Lower left",
						"Lower right"
					].map((l, i) => ({
						key: String(i),
						label: l
					})),
					value: String(quad),
					onChange: (v) => setQuad(Number(v))
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-rl",
				"aria-hidden": "true",
				children: [/* @__PURE__ */ jsx("span", { children: "R" }), /* @__PURE__ */ jsx("span", { children: "L" })]
			}),
			/* @__PURE__ */ jsxs("div", {
				ref,
				role: "grid",
				"aria-label": "Tooth chart, Universal numbers with FDI below",
				className: "dc-grid",
				children: [
					/* @__PURE__ */ jsxs("div", {
						role: "row",
						className: "dc-arch dc-wide-flex",
						children: [
							UPPER.slice(0, 8).map(cell),
							/* @__PURE__ */ jsx("span", { className: "dc-mid" }),
							UPPER.slice(8).map(cell)
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						role: "row",
						className: "dc-arch dc-wide-flex",
						children: [
							LOWER.slice(0, 8).map(cell),
							/* @__PURE__ */ jsx("span", { className: "dc-mid" }),
							LOWER.slice(8).map(cell)
						]
					}),
					/* @__PURE__ */ jsx("div", {
						role: "row",
						className: "dc-arch dc-narrow-flex",
						children: halves[quad].map(cell)
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-legend",
				children: [
					/* @__PURE__ */ jsx(Status, { s: "healthy" }),
					/* @__PURE__ */ jsx(Status, { s: "watch" }),
					/* @__PURE__ */ jsx(Status, { s: "treat" }),
					/* @__PURE__ */ jsx(Status, { s: "done" }),
					/* @__PURE__ */ jsx("span", {
						className: "dc-leg-draft",
						children: "dashed ring = AI draft"
					})
				]
			})
		]
	});
}
function Chart({ pid, tab = "chart" }) {
	const { api, go, user, notify, setFocus, people } = useApp();
	const s = useLoad(() => api.patient(pid), [pid]);
	const [sel, setSel] = useState(null);
	const [showRej, setShowRej] = useState(false);
	const [nt, setNt] = useState({
		title: "",
		text: ""
	});
	const [drafts, setDrafts] = useState(/* @__PURE__ */ new Set());
	useEffect(() => {
		setFocus({
			patient_id: pid,
			image_id: null
		});
	}, [pid, setFocus]);
	useEffect(() => {
		if (!s.data) return;
		Promise.all(s.data.images.map((i) => api.image(i.image.id))).then((ds) => setDrafts(new Set(ds.flatMap((d) => d.findings.filter((f) => f.state === "draft" && f.tooth_universal).map((f) => f.tooth_universal)))), () => void 0);
	}, [s.data, api]);
	const p = s.data?.patient;
	return /* @__PURE__ */ jsxs(Fragment, { children: [p && p.medical_alerts.length > 0 && /* @__PURE__ */ jsx("div", {
		className: "dc-alerts",
		role: "alert",
		children: p.medical_alerts.map((a) => /* @__PURE__ */ jsxs("span", { children: ["⚠ ", a.text] }, a.text))
	}), /* @__PURE__ */ jsx(Loaded, {
		s,
		rows: 8,
		children: (d) => {
			const pt = d.patient;
			const next = d.appointments.filter((a) => a.start >= "2026-11-23" && !["done", "cancelled"].includes(a.status)).sort((a, b) => a.start.localeCompare(b.start))[0];
			return /* @__PURE__ */ jsxs(Fragment, { children: [
				/* @__PURE__ */ jsx("div", {
					className: "dc-toolbar",
					children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("h2", {
						className: "dc-h2",
						children: [
							pt.first_name,
							" ",
							pt.last_name,
							" ",
							/* @__PURE__ */ jsxs("span", {
								className: "dc-meta",
								children: [
									"· ",
									pt.age,
									" · ",
									pt.id,
									" (synthetic)"
								]
							})
						]
					}), /* @__PURE__ */ jsxs("div", {
						className: "dc-meta",
						children: [
							next ? `Next: ${fmtDate(next.start)} ${fmtTime(next.start)} · ${next.kind}` : "No visit booked",
							" · ",
							pt.insurance?.carrier
						]
					})] })
				}),
				/* @__PURE__ */ jsx("div", {
					className: "dc-tabs-scroll dc-row-scroll",
					children: /* @__PURE__ */ jsx(SegmentedControl, {
						ariaLabel: "Chart sections",
						segments: [
							{
								key: "chart",
								label: "Chart"
							},
							{
								key: "perio",
								label: "Perio"
							},
							{
								key: "notes",
								label: "Notes",
								count: pt.notes.filter((n) => n.state !== "rejected").length
							},
							{
								key: "images",
								label: "Images",
								count: d.images.length
							},
							{
								key: "plan",
								label: "Plan"
							}
						],
						value: tab,
						onChange: (v) => go(`#/patients/${pid}/${v}`)
					})
				}),
				tab === "chart" && /* @__PURE__ */ jsxs("div", {
					className: "dc-split",
					children: [/* @__PURE__ */ jsx(Card, {
						className: "dc-card dc-chart-card",
						children: /* @__PURE__ */ jsx(ToothChart, {
							conditions: pt.conditions,
							drafts,
							selected: sel,
							onSelect: setSel
						})
					}), /* @__PURE__ */ jsxs(Card, {
						className: "dc-card",
						children: [
							/* @__PURE__ */ jsx("h3", {
								className: "dc-h3",
								children: sel ? `Selected: #${sel} (FDI ${U2F[sel]})` : "Conditions"
							}),
							sel && (() => {
								const c = pt.conditions.find((x) => x.tooth_universal === String(sel));
								return c ? /* @__PURE__ */ jsxs("p", { children: [
									/* @__PURE__ */ jsx(Status, { s: c.status }),
									" ",
									c.label,
									" ",
									/* @__PURE__ */ jsxs("span", {
										className: "dc-meta",
										children: [
											"[",
											c.source.replace("_", " "),
											"]"
										]
									})
								] }) : /* @__PURE__ */ jsx("p", {
									className: "dc-muted",
									children: "Nothing charted on this tooth."
								});
							})(),
							/* @__PURE__ */ jsx("ul", {
								className: "dc-conds",
								children: pt.conditions.map((c, i) => /* @__PURE__ */ jsxs("li", { children: [
									/* @__PURE__ */ jsx(Tooth, { t: c }),
									" ",
									/* @__PURE__ */ jsx(Status, { s: c.status }),
									" ",
									c.label,
									" ",
									/* @__PURE__ */ jsx("span", {
										className: "dc-meta",
										children: c.source === "ai_accepted" ? "AI ✓ dentist" : c.source === "ai_draft" ? "AI draft" : c.source
									})
								] }, i))
							}),
							pt.conditions.length === 0 && /* @__PURE__ */ jsx("p", {
								className: "dc-muted",
								children: "No conditions charted."
							})
						]
					})]
				}),
				tab === "perio" && (pt.perio_chart ? /* @__PURE__ */ jsx(Perio, {
					pc: pt.perio_chart,
					people
				}) : /* @__PURE__ */ jsx(Empty, {
					icon: "📏",
					title: "No perio chart yet."
				})),
				tab === "notes" && /* @__PURE__ */ jsxs("div", {
					className: "dc-stack",
					children: [
						/* @__PURE__ */ jsxs(Card, {
							className: "dc-card",
							children: [
								/* @__PURE__ */ jsx("h3", {
									className: "dc-h3",
									children: "Add a note"
								}),
								/* @__PURE__ */ jsx(Input, {
									"aria-label": "Note title",
									placeholder: "Title",
									value: nt.title,
									onChange: (e) => setNt({
										...nt,
										title: e.target.value
									})
								}),
								/* @__PURE__ */ jsx(Input, {
									"aria-label": "Note text",
									placeholder: "What happened?",
									value: nt.text,
									onChange: (e) => setNt({
										...nt,
										text: e.target.value
									})
								}),
								/* @__PURE__ */ jsx("div", {
									className: "dc-actions",
									children: /* @__PURE__ */ jsx(Btn, {
										primary: true,
										disabled: !nt.title || !nt.text,
										onClick: async () => {
											try {
												await api.addNote(pid, {
													user_id: user.id,
													kind: ["front_desk", "office_manager"].includes(user.role) ? "admin" : "clinical",
													...nt
												});
												setNt({
													title: "",
													text: ""
												});
												notify("Note saved", "success");
												s.reload();
											} catch (e) {
												notify(toApiError(e).message, "error");
											}
										},
										children: "Save note"
									})
								})
							]
						}),
						d.images[0]?.current_analysis_id && /* @__PURE__ */ jsx(RunFlow, {
							action: "draft_note",
							label: "Draft a chart note from the AI read",
							body: {
								patient_id: pid,
								image_id: d.images[0].image.id
							},
							sends: [`AI read of ${d.images[0].image.id} (result JSON)`],
							onDone: () => s.reload()
						}),
						/* @__PURE__ */ jsx(Toggle, {
							checked: showRej,
							onChange: setShowRej,
							label: "Show rejected"
						}),
						pt.notes.filter((n) => showRej || n.state !== "rejected").map((n) => /* @__PURE__ */ jsxs(Card, {
							className: `dc-card${n.state === "draft" ? " dc-draft" : ""}`,
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "dc-row-wrap",
									children: [
										/* @__PURE__ */ jsx("strong", { children: n.title }),
										/* @__PURE__ */ jsx("span", {
											className: "dc-chip",
											children: n.kind
										}),
										n.state === "draft" && /* @__PURE__ */ jsx(Status, {
											s: "draft",
											label: "Draft · AI"
										}),
										n.state === "rejected" && /* @__PURE__ */ jsx(Status, { s: "rejected" }),
										/* @__PURE__ */ jsxs("span", {
											className: "dc-meta",
											children: [
												fmtDate(n.date),
												" · ",
												nameOf(people, n.author_id) || "Kiro"
											]
										})
									]
								}),
								n.state === "draft" && /* @__PURE__ */ jsx(FactLine, { compact: true }),
								n.text ? /* @__PURE__ */ jsx(MarkdownRenderer, {
									readOnlyCode: true,
									content: plainPaths(n.text)
								}) : /* @__PURE__ */ jsxs("div", {
									className: "dc-meta",
									children: ["File: ", /* @__PURE__ */ jsx("code", { children: n.path })]
								}),
								n.state === "draft" && /* @__PURE__ */ jsx(Decide, {
									who: ["dentist", "hygienist"],
									wait: "Waiting for the dentist or hygienist",
									onAccept: async () => {
										try {
											await api.acceptNote(n.id, user.id);
											notify("Note accepted", "success");
											s.reload();
										} catch (e) {
											notify(toApiError(e).message, "error");
										}
									},
									onReject: async () => {
										try {
											await api.rejectNote(n.id, user.id);
											s.reload();
										} catch (e) {
											notify(toApiError(e).message, "error");
										}
									}
								})
							]
						}, n.id)),
						pt.notes.length === 0 && /* @__PURE__ */ jsx(Empty, {
							icon: "📝",
							title: "No notes yet."
						}),
						(d.files ?? []).length > 0 && /* @__PURE__ */ jsxs(Card, {
							className: "dc-card",
							children: [/* @__PURE__ */ jsx("h3", {
								className: "dc-h3",
								children: "Synthetic files on record"
							}), /* @__PURE__ */ jsx("ul", {
								className: "dc-plain",
								children: d.files.map((f) => /* @__PURE__ */ jsxs("li", { children: [
									/* @__PURE__ */ jsx("code", { children: f.path.split("/").pop() }),
									" ",
									/* @__PURE__ */ jsxs("span", {
										className: "dc-meta",
										children: [
											f.type,
											" · ",
											f.labels.replace(/; patient: P-\d{3}$/, "")
										]
									})
								] }, f.path))
							})]
						})
					]
				}),
				tab === "images" && (d.images.length === 0 ? /* @__PURE__ */ jsx(Empty, {
					icon: "🩻",
					title: "No images for this patient yet."
				}) : /* @__PURE__ */ jsx("div", {
					className: "dc-thumbs",
					children: d.images.map((i) => /* @__PURE__ */ jsx(Thumb, {
						img: i.image,
						drafts: i.findings_draft,
						onOpen: () => go(`#/imaging/${i.image.id}`)
					}, i.image.id))
				})),
				tab === "plan" && /* @__PURE__ */ jsx(Plan, { pid })
			] });
		}
	})] });
}
function Perio({ pc, people }) {
	const sites = [
		"MB",
		"B",
		"DB",
		"ML",
		"L",
		"DL"
	];
	const all = pc.rows.flatMap((r) => sites.map((x) => r.probing_depth_mm[x]));
	const bop = pc.rows.reduce((n, r) => n + r.bleeding_on_probing.length, 0);
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dc-stats",
				children: [
					/* @__PURE__ */ jsx(StatCard, {
						label: "Sites 5 mm or more",
						value: all.filter((v) => v >= 5).length
					}),
					/* @__PURE__ */ jsx(StatCard, {
						label: "Bleeding",
						value: `${Math.round(100 * bop / all.length)}%`
					}),
					/* @__PURE__ */ jsx(StatCard, {
						label: "Exam",
						value: fmtDate(pc.exam_date)
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-meta",
				children: ["Charted by ", nameOf(people, pc.examiner_id)]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-scroll-x",
				tabIndex: 0,
				"aria-label": "Perio table, scrolls sideways",
				children: /* @__PURE__ */ jsxs("table", {
					className: "dc-perio",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "Tooth" }),
						sites.map((x) => /* @__PURE__ */ jsx("th", { children: x }, x)),
						/* @__PURE__ */ jsx("th", { children: "Recession" }),
						/* @__PURE__ */ jsx("th", { children: "Mobility" })
					] }) }), /* @__PURE__ */ jsx("tbody", { children: pc.rows.map((r) => /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: /* @__PURE__ */ jsx(Tooth, { t: r }) }),
						sites.map((x) => {
							const v = r.probing_depth_mm[x];
							return /* @__PURE__ */ jsxs("td", {
								className: v >= 5 ? "dc-pd-treat" : v === 4 ? "dc-pd-watch" : "",
								children: [v, r.bleeding_on_probing.includes(x) && /* @__PURE__ */ jsx("span", {
									className: "dc-bop",
									"aria-label": "bleeding",
									children: " •"
								})]
							}, x);
						}),
						/* @__PURE__ */ jsx("td", { children: r.recession_mm }),
						/* @__PURE__ */ jsx("td", { children: r.mobility })
					] }, r.tooth)) })]
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-legend",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "dc-pd-treat",
						children: "5+ mm"
					}),
					/* @__PURE__ */ jsx("span", {
						className: "dc-pd-watch",
						children: "4 mm"
					}),
					/* @__PURE__ */ jsx("span", { children: "• bleeding" })
				]
			})
		]
	});
}
function useImageUrl(id) {
	const { api } = useApp();
	const s = useLoad(() => id ? api.imageFile(id) : Promise.resolve(null), [id]);
	const url = useObjectUrl(s.data);
	return {
		...s,
		data: url ? { url } : null
	};
}
var altOf = (img, pid) => `${viewLabel(img)}, ${fmtDate(img.taken_on)}, ${pid ?? "unassigned"}`;
function Thumb({ img, drafts, onOpen }) {
	const { api } = useApp();
	const f = useImageUrl(img.id);
	const info = useLoad(() => api.image(img.id), [img.id]);
	return /* @__PURE__ */ jsxs("button", {
		className: "dc-thumb",
		onClick: onOpen,
		children: [
			f.data ? /* @__PURE__ */ jsx("img", {
				src: f.data.url,
				alt: altOf(img, null)
			}) : /* @__PURE__ */ jsx("span", {
				className: "dc-thumb-ph",
				children: f.error?.code === "test_data_root_unset" && /* @__PURE__ */ jsx(UnsetNote, { small: true })
			}),
			/* @__PURE__ */ jsxs("span", { children: [
				/* @__PURE__ */ jsx("strong", { children: img.id }),
				" · ",
				viewLabel(img),
				" · ",
				fmtDate(img.taken_on)
			] }),
			f.data && info.data && /* @__PURE__ */ jsx(Credit, {
				d: info.data,
				small: true
			}),
			drafts > 0 ? /* @__PURE__ */ jsx(Status, {
				s: "draft",
				label: `${drafts} drafts`
			}) : /* @__PURE__ */ jsx(Status, {
				s: "accepted",
				label: "reviewed"
			})
		]
	});
}
var FIT = {
	z: 1,
	x: 0,
	y: 0,
	b: 100,
	c: 100,
	inv: false
};
function Viewer({ url, alt, view, setView, onKey }) {
	const drag = useRef(null);
	return /* @__PURE__ */ jsx("div", {
		className: "dc-viewer",
		tabIndex: 0,
		"aria-label": `${alt}. Keys: plus, minus, arrows, 0, i, c`,
		onKeyDown: onKey,
		onPointerDown: (e) => {
			drag.current = {
				x: e.clientX - view.x,
				y: e.clientY - view.y
			};
			e.target.setPointerCapture?.(e.pointerId);
		},
		onPointerMove: (e) => {
			if (drag.current) setView({
				...view,
				x: e.clientX - drag.current.x,
				y: e.clientY - drag.current.y
			});
		},
		onPointerUp: () => {
			drag.current = null;
		},
		children: url ? /* @__PURE__ */ jsx("img", {
			draggable: false,
			src: url,
			alt,
			style: {
				transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`,
				filter: `brightness(${view.b}%) contrast(${view.c}%)${view.inv ? " invert(1)" : ""}`
			}
		}) : /* @__PURE__ */ jsx(Loading, {
			rows: 0,
			image: true
		})
	});
}
function Imaging({ imageId }) {
	const { api, user, notify, go, setFocus, people } = useApp();
	const s = useLoad(() => api.image(imageId), [imageId]);
	const hist = useLoad(() => api.analyses(imageId), [imageId]);
	const file = useImageUrl(imageId);
	const [view, setView] = useState(FIT);
	const [compare, setCompare] = useState(null);
	const [hi, setHi] = useState(null);
	const [histIdx, setHistIdx] = useState("0");
	const pat = useLoad(() => s.data?.patient_id ? api.patient(s.data.patient_id) : Promise.resolve(null), [s.data?.patient_id]);
	const cmpFile = useImageUrl(compare);
	const cmpInfo = useLoad(() => compare ? api.image(compare) : Promise.resolve(null), [compare]);
	const reloadAll = useCallback(() => {
		s.reload();
		hist.reload();
		setHistIdx("0");
	}, [s, hist]);
	const shown = hist.data?.analyses[Number(histIdx)];
	const findings = shown?.findings ?? s.data?.findings ?? [];
	const fkey = findings.map((f) => f.id + f.state).join();
	useEffect(() => {
		if (s.data) setFocus({
			patient_id: s.data.patient_id,
			image_id: imageId,
			findings
		});
	}, [
		s.data,
		imageId,
		fkey,
		setFocus
	]);
	const onKey = (e) => {
		const k = e.key, st = 40;
		const m = {
			"+": () => ({
				...view,
				z: Math.min(8, view.z * 1.25)
			}),
			"=": () => ({
				...view,
				z: Math.min(8, view.z * 1.25)
			}),
			"-": () => ({
				...view,
				z: Math.max(.5, view.z / 1.25)
			}),
			"0": () => FIT,
			i: () => ({
				...view,
				inv: !view.inv
			}),
			ArrowLeft: () => ({
				...view,
				x: view.x + st
			}),
			ArrowRight: () => ({
				...view,
				x: view.x - st
			}),
			ArrowUp: () => ({
				...view,
				y: view.y + st
			}),
			ArrowDown: () => ({
				...view,
				y: view.y - st
			})
		};
		if (k === "c") {
			e.preventDefault();
			toggleCompare();
			return;
		}
		if (m[k]) {
			e.preventDefault();
			setView(m[k]());
		}
	};
	const others = pat.data?.images.filter((i) => i.image.id !== imageId) ?? [];
	const toggleCompare = () => setCompare(compare ? null : others[0]?.image.id ?? null);
	const decide = async (f, ok, reason) => {
		try {
			if (ok) await api.acceptFinding(f.id, user.id);
			else await api.rejectFinding(f.id, user.id, reason);
			notify(ok ? `${toothLabel(f)} accepted` : `${toothLabel(f)} rejected`, "success");
			reloadAll();
		} catch (e) {
			notify(toApiError(e).message, "error");
		}
	};
	return /* @__PURE__ */ jsx(Loaded, {
		s,
		image: true,
		rows: 4,
		children: (d) => {
			const img = d.image;
			const drafts = findings.filter((f) => f.state === "draft").length;
			const num = (f) => findings.indexOf(f) + 1;
			const byU = /* @__PURE__ */ new Map();
			findings.forEach((f) => {
				if (f.tooth_universal) {
					const u = Number(f.tooth_universal);
					byU.set(u, [...byU.get(u) ?? [], f]);
				}
			});
			return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("div", {
				className: "dc-img-head",
				children: [
					/* @__PURE__ */ jsxs("h2", {
						className: "dc-h2",
						children: [
							img.id,
							" · ",
							viewLabel(img),
							" · ",
							fmtDate(img.taken_on)
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-meta",
						children: [
							d.patient_id ? /* @__PURE__ */ jsxs("a", {
								href: `#/patients/${d.patient_id}`,
								children: [d.patient_id, " (synthetic)"]
							}) : "Not linked to a patient",
							" · ",
							d.license ?? "license unknown",
							safeHref(d.source_url) && /* @__PURE__ */ jsxs(Fragment, { children: [" · ", /* @__PURE__ */ jsx("a", {
								href: safeHref(d.source_url),
								target: "_blank",
								rel: "noreferrer",
								children: "source"
							})] })
						]
					}),
					/* @__PURE__ */ jsx(FactLine, {})
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "dc-imaging",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dc-img-main",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "dc-viewer-tools",
							role: "toolbar",
							"aria-label": "Viewer tools",
							children: [
								/* @__PURE__ */ jsx(Btn, {
									"aria-label": "Zoom out",
									onClick: () => setView({
										...view,
										z: Math.max(.5, view.z / 1.25)
									}),
									children: "−"
								}),
								/* @__PURE__ */ jsx(Btn, {
									"aria-label": "Zoom in",
									onClick: () => setView({
										...view,
										z: Math.min(8, view.z * 1.25)
									}),
									children: "+"
								}),
								/* @__PURE__ */ jsx(Btn, {
									onClick: () => setView(FIT),
									children: "Reset view"
								}),
								/* @__PURE__ */ jsxs("label", {
									className: "dc-slider",
									children: ["☀ ", /* @__PURE__ */ jsx("input", {
										type: "range",
										min: 40,
										max: 200,
										value: view.b,
										"aria-label": "Brightness",
										onChange: (e) => setView({
											...view,
											b: Number(e.target.value)
										})
									})]
								}),
								/* @__PURE__ */ jsxs("label", {
									className: "dc-slider",
									children: ["◐ ", /* @__PURE__ */ jsx("input", {
										type: "range",
										min: 40,
										max: 250,
										value: view.c,
										"aria-label": "Contrast",
										onChange: (e) => setView({
											...view,
											c: Number(e.target.value)
										})
									})]
								}),
								/* @__PURE__ */ jsx(Toggle, {
									checked: view.inv,
									onChange: (v) => setView({
										...view,
										inv: v
									}),
									label: "Invert"
								}),
								/* @__PURE__ */ jsx(Btn, {
									disabled: others.length === 0,
									"aria-pressed": !!compare,
									onClick: toggleCompare,
									title: others.length === 0 ? "This patient has one image." : void 0,
									children: "Compare"
								}),
								pat.data && others.length === 0 && /* @__PURE__ */ jsx("span", {
									className: "dc-meta dc-why",
									children: "This patient has one image."
								}),
								/* @__PURE__ */ jsx(InfoTip, { text: "Keys: + and - zoom, arrows pan, 0 fit, i invert, c compare" })
							]
						}),
						compare && others.length > 1 && /* @__PURE__ */ jsx(SegmentedControl, {
							ariaLabel: "Compare with",
							segments: others.map((o) => ({
								key: o.image.id,
								label: o.image.id
							})),
							value: compare,
							onChange: (v) => setCompare(v)
						}),
						/* @__PURE__ */ jsxs("div", {
							className: compare ? "dc-compare" : "",
							children: [
								file.error?.code === "test_data_root_unset" ? /* @__PURE__ */ jsx(Card, {
									className: "dc-card dc-viewer-unset",
									children: /* @__PURE__ */ jsx(UnsetNote, {})
								}) : file.error ? /* @__PURE__ */ jsxs(Card, {
									className: "dc-card dc-error",
									children: [
										/* @__PURE__ */ jsx("div", { children: "We could not load this X-ray. Check the test-data folder in About." }),
										/* @__PURE__ */ jsx("code", {
											className: "dc-code",
											children: file.error.code
										}),
										/* @__PURE__ */ jsx(Btn, {
											onClick: file.reload,
											children: "Try again"
										})
									]
								}) : /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx(Viewer, {
									url: file.data?.url ?? null,
									alt: altOf(img, d.patient_id),
									view,
									setView,
									onKey
								}), file.data && /* @__PURE__ */ jsx(Credit, { d })] }),
								compare && cmpFile.error && /* @__PURE__ */ jsx(Card, {
									className: "dc-card dc-viewer-unset",
									children: cmpFile.error.code === "test_data_root_unset" ? /* @__PURE__ */ jsx(UnsetNote, {}) : /* @__PURE__ */ jsxs("div", { children: [
										"We could not load ",
										compare,
										". ",
										/* @__PURE__ */ jsx("code", {
											className: "dc-code",
											children: cmpFile.error.code
										})
									] })
								}),
								compare && !cmpFile.error && /* @__PURE__ */ jsxs("div", { children: [
									/* @__PURE__ */ jsx(Viewer, {
										url: cmpFile.data?.url ?? null,
										alt: `Compare: ${compare}`,
										view,
										setView,
										onKey
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "dc-meta",
										children: [compare, " · linked zoom and pan"]
									}),
									cmpFile.data && cmpInfo.data && /* @__PURE__ */ jsx(Credit, { d: cmpInfo.data })
								] })
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "dc-strip",
							"aria-label": "Tooth strip, Universal order",
							children: [[UPPER, [...LOWER].reverse()].map((row, ri) => /* @__PURE__ */ jsx("div", {
								className: "dc-strip-row",
								children: row.map((u) => /* @__PURE__ */ jsxs("span", {
									className: `dc-pin-cell${byU.has(u) ? " on" : ""}`,
									children: [/* @__PURE__ */ jsx("span", {
										className: "dc-strip-n",
										children: u
									}), (byU.get(u) ?? []).map((f) => /* @__PURE__ */ jsx("button", {
										className: `dc-pin dc-pin-${f.state}${hi === f.id ? " hi" : ""}`,
										"aria-label": `Finding ${num(f)} on tooth ${u}`,
										onMouseEnter: () => setHi(f.id),
										onFocus: () => setHi(f.id),
										onClick: () => document.getElementById(`f-${f.id}`)?.focus(),
										children: num(f)
									}, f.id))]
								}, u))
							}, ri)), /* @__PURE__ */ jsxs("div", {
								className: "dc-strip-row dc-general",
								children: ["General: ", findings.filter((f) => !f.tooth).map((f) => /* @__PURE__ */ jsx("button", {
									className: `dc-pin dc-pin-${f.state}${hi === f.id ? " hi" : ""}`,
									"aria-label": `Finding ${num(f)}, general`,
									onMouseEnter: () => setHi(f.id),
									onFocus: () => setHi(f.id),
									onClick: () => document.getElementById(`f-${f.id}`)?.focus(),
									children: num(f)
								}, f.id))]
							})]
						}),
						d.pair_note_paths.length > 0 && /* @__PURE__ */ jsxs("div", {
							className: "dc-meta",
							children: [
								"Notes sent with this image: ",
								d.pair_note_paths.map((p) => /* @__PURE__ */ jsx("code", { children: p.split("/").pop() }, p)),
								" (pair)"
							]
						})
					]
				}), /* @__PURE__ */ jsxs(Card, {
					className: "dc-card dc-findings",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "dc-row-wrap",
							children: [/* @__PURE__ */ jsxs("h3", {
								className: "dc-h3",
								children: [
									"AI findings (",
									findings.length,
									")"
								]
							}), drafts > 0 && /* @__PURE__ */ jsx(Status, {
								s: "draft",
								label: `${drafts} drafts`
							})]
						}),
						/* @__PURE__ */ jsx(FactLine, { compact: true }),
						d.patient_id ? /* @__PURE__ */ jsx(RunFlow, {
							action: "analyze_image",
							withQuestion: true,
							label: "Run AI read",
							body: {
								patient_id: d.patient_id,
								image_id: imageId
							},
							sends: [img.path, ...d.pair_note_paths],
							onDone: reloadAll,
							disabled: !["dentist", "hygienist"].includes(user.role),
							disabledReason: "Only the dentist or hygienist can start a read."
						}) : /* @__PURE__ */ jsx("p", {
							className: "dc-muted",
							children: "Link this image to a patient to run a read."
						}),
						(hist.data?.analyses.length ?? 0) > 1 && /* @__PURE__ */ jsx(SegmentedControl, {
							ariaLabel: "History",
							wrap: true,
							segments: hist.data.analyses.map((a, i) => ({
								key: String(i),
								label: i === 0 ? "Current" : fmtDate(a.analysis.created_at)
							})),
							value: histIdx,
							onChange: (v) => setHistIdx(v)
						}),
						findings.length === 0 ? /* @__PURE__ */ jsx(Empty, {
							icon: "🩻",
							title: "No AI read yet."
						}) : /* @__PURE__ */ jsx("ol", {
							className: "dc-flist",
							children: findings.map((f) => /* @__PURE__ */ jsxs("li", {
								id: `f-${f.id}`,
								tabIndex: -1,
								className: `dc-frow dc-frow-${f.state}${hi === f.id ? " hi" : ""}`,
								onMouseEnter: () => setHi(f.id),
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "dc-row-wrap",
										children: [
											/* @__PURE__ */ jsx("span", {
												className: "dc-fnum",
												children: num(f)
											}),
											/* @__PURE__ */ jsx(Tooth, { t: f }),
											/* @__PURE__ */ jsx("span", {
												className: `dc-conf dc-conf-${f.confidence}`,
												children: f.confidence
											}),
											f.state === "draft" ? /* @__PURE__ */ jsx(Status, {
												s: "draft",
												label: "Draft · AI"
											}) : /* @__PURE__ */ jsx(Status, {
												s: f.state,
												label: `${f.state === "accepted" ? "Accepted" : "Rejected"} by ${nameOf(people, f.decided_by)}${f.decided_at ? ` ${fmtDate(f.decided_at)} ${fmtTime(f.decided_at)}` : ""} · demo identity`
											}),
											f.seeded && /* @__PURE__ */ jsx("span", {
												className: "dc-chip dc-seed",
												title: "Set by the demo seed, not by a person in this session",
												children: "demo seed"
											})
										]
									}),
									/* @__PURE__ */ jsx("div", { children: f.finding }),
									f.location_note && /* @__PURE__ */ jsx("div", {
										className: "dc-meta",
										children: f.location_note
									}),
									f.reject_reason && /* @__PURE__ */ jsxs("div", {
										className: "dc-meta",
										children: ["Reason: ", f.reject_reason]
									}),
									f.state === "draft" && /* @__PURE__ */ jsx(Decide, {
										reason: true,
										onAccept: () => decide(f, true),
										onReject: (r) => decide(f, false, r)
									})
								]
							}, f.id))
						}),
						shown && shown.analysis.result.follow_ups.length > 0 && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("div", {
							className: "dc-label",
							children: "Follow-ups"
						}), /* @__PURE__ */ jsx(MarkdownRenderer, {
							readOnlyCode: true,
							content: plainPaths(shown.analysis.result.follow_ups.map((x) => `- ${x}`).join("\n"))
						})] }),
						findings.length > 0 && /* @__PURE__ */ jsx("p", {
							className: "dc-disclaimer",
							children: "For dentist review only. Not a diagnosis. Not medical advice."
						}),
						drafts === 0 && findings.length > 0 && d.patient_id && /* @__PURE__ */ jsx(Btn, {
							onClick: () => go(`#/patients/${d.patient_id}/notes`),
							children: "Open chart notes"
						})
					]
				})]
			})] });
		}
	});
}
function ImagingPick({ pid }) {
	const { api, go } = useApp();
	const s = useLoad(() => api.patient(pid), [pid]);
	return /* @__PURE__ */ jsx(Loaded, {
		s,
		rows: 3,
		children: (d) => d.images.length === 0 ? /* @__PURE__ */ jsx(Empty, {
			icon: "🩻",
			title: "No images for this patient yet."
		}) : /* @__PURE__ */ jsx("div", {
			className: "dc-thumbs",
			children: d.images.map((i) => /* @__PURE__ */ jsx(Thumb, {
				img: i.image,
				drafts: i.findings_draft,
				onOpen: () => go(`#/imaging/${i.image.id}`)
			}, i.image.id))
		})
	});
}
var CLAIM_ST = [
	"draft",
	"ready",
	"sent",
	"needs_info",
	"paid"
];
function Claims({ cid }) {
	const { api, go } = useApp();
	const [st, setSt] = useState("all");
	const s = useLoad(() => api.claims(), []);
	return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("div", {
		className: "dc-img-head",
		children: /* @__PURE__ */ jsx(FactLine, {})
	}), /* @__PURE__ */ jsxs("div", {
		className: `dc-master${cid ? " has-detail" : ""}`,
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dc-master-list",
			children: [/* @__PURE__ */ jsx(SegmentedControl, {
				ariaLabel: "Claim status",
				wrap: true,
				segments: [{
					key: "all",
					label: "All"
				}, ...CLAIM_ST.map((x) => ({
					key: x,
					label: x === "needs_info" ? "Needs info" : x[0].toUpperCase() + x.slice(1)
				}))],
				value: st,
				onChange: (v) => setSt(v)
			}), /* @__PURE__ */ jsx(Loaded, {
				s,
				rows: 4,
				children: (d) => {
					const list = d.claims.filter((c) => st === "all" || c.status === st);
					return list.length === 0 ? /* @__PURE__ */ jsx(Empty, {
						icon: "📄",
						title: "Nothing here."
					}) : /* @__PURE__ */ jsx("ul", {
						className: "dc-mlist",
						children: list.map((c) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("button", {
							className: `dc-mrow${cid === c.id ? " on" : ""}`,
							onClick: () => go(`#/claims/${c.id}`),
							children: [
								/* @__PURE__ */ jsx("strong", { children: c.id }),
								" ",
								/* @__PURE__ */ jsx("span", { children: c.patient_name }),
								" ",
								/* @__PURE__ */ jsx(Status, {
									s: c.status === "paid" ? "done" : c.status === "needs_info" ? "watch" : c.status === "draft" ? "draft" : "healthy",
									label: c.status.replace("_", " ")
								}),
								c.packet_state && /* @__PURE__ */ jsxs("span", {
									className: "dc-meta",
									children: ["packet ", c.packet_state]
								})
							]
						}) }, c.id))
					});
				}
			})]
		}), cid ? /* @__PURE__ */ jsx(ClaimDetail, {
			cid,
			onChange: s.reload
		}) : /* @__PURE__ */ jsx("div", {
			className: "dc-wide-only",
			children: /* @__PURE__ */ jsx(Empty, {
				icon: "📄",
				title: "Pick a claim to see its packet."
			})
		})]
	})] });
}
function ClaimDetail({ cid, onChange }) {
	const { api, user, notify, go } = useApp();
	const s = useLoad(() => api.claim(cid), [cid]);
	const reload = () => {
		s.reload();
		onChange();
	};
	const act = async (f, ok) => {
		try {
			await f();
			notify(ok, "success");
			reload();
		} catch (e) {
			notify(toApiError(e).message, "error");
		}
	};
	return /* @__PURE__ */ jsxs(Card, {
		className: "dc-card dc-detail",
		children: [/* @__PURE__ */ jsx(Btn, {
			className: "dc-narrow-only",
			onClick: () => go("#/claims"),
			children: "← All claims"
		}), /* @__PURE__ */ jsx(Loaded, {
			s,
			rows: 6,
			children: (d) => {
				const pending = d.drafts_pending ?? 0;
				return /* @__PURE__ */ jsxs(Fragment, { children: [
					/* @__PURE__ */ jsxs("div", {
						className: "dc-row-wrap",
						children: [/* @__PURE__ */ jsxs("h3", {
							className: "dc-h3",
							children: [
								d.claim.id,
								" · ",
								d.claim.carrier
							]
						}), /* @__PURE__ */ jsx(Status, {
							s: d.claim.status === "draft" ? "draft" : "healthy",
							label: d.claim.status.replace("_", " ")
						})]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "dc-cdt",
						children: "CDT code: from the office, not this tool"
					}),
					d.claim.payer_note && /* @__PURE__ */ jsx("div", {
						className: "dc-alerts",
						children: d.claim.payer_note
					}),
					/* @__PURE__ */ jsx("div", {
						className: "dc-label",
						children: "Items"
					}),
					d.plan_items.length === 0 ? /* @__PURE__ */ jsx("p", {
						className: "dc-muted",
						children: "No plan items on this claim."
					}) : /* @__PURE__ */ jsx("ul", {
						className: "dc-plain",
						children: d.plan_items.map((i) => /* @__PURE__ */ jsxs("li", { children: [
							/* @__PURE__ */ jsx(Tooth, { t: i }),
							" ",
							i.plain_language,
							" ",
							/* @__PURE__ */ jsxs("span", {
								className: "dc-meta",
								children: ["[plan] ", i.plan_wording]
							})
						] }, i.id))
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-meta",
						children: [
							"Accepted findings used: ",
							d.accepted_findings.length,
							" · Drafts left: ",
							pending,
							" ",
							pending === 0 ? "✓" : ""
						]
					}),
					d.claim.status === "draft" && (!d.packet || d.packet.state === "rejected") && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(RunFlow, {
						action: "draft_claim_packet",
						label: "Draft packet with Kiro",
						disabled: pending > 0,
						disabledReason: pending > 0 ? `The dentist must accept or reject ${pending} findings first.` : void 0,
						body: {
							patient_id: d.claim.patient_id,
							claim_id: cid
						},
						sends: ["Accepted findings only", "The treatment plan rows for these items"],
						onDone: reload
					}), pending > 0 && /* @__PURE__ */ jsx(Btn, {
						onClick: () => go(`#/patients/${d.claim.patient_id}/images`),
						children: "Go to Imaging"
					})] }),
					d.packet && /* @__PURE__ */ jsxs("div", {
						className: `dc-packet${d.packet.state === "draft" ? " dc-draft" : ""}`,
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "dc-row-wrap",
								children: [/* @__PURE__ */ jsx("strong", { children: "Packet" }), /* @__PURE__ */ jsx(Status, {
									s: d.packet.state,
									label: d.packet.state === "draft" ? "Draft · AI" : d.packet.state
								})]
							}),
							/* @__PURE__ */ jsx(FactLine, { compact: true }),
							/* @__PURE__ */ jsx(MarkdownRenderer, {
								readOnlyCode: true,
								content: plainPaths(cleanPacket(d.packet.markdown))
							})
						]
					}),
					d.packet?.state === "draft" && pending > 0 && /* @__PURE__ */ jsxs("div", {
						className: "dc-row-wrap",
						children: [/* @__PURE__ */ jsxs("span", {
							className: "dc-wait dc-pending-reason",
							children: [
								"The dentist must accept or reject ",
								pending,
								" findings first."
							]
						}), /* @__PURE__ */ jsx(Btn, {
							onClick: () => go(`#/patients/${d.claim.patient_id}/images`),
							children: "Go to Imaging"
						})]
					}),
					d.packet?.state === "draft" && pending === 0 && /* @__PURE__ */ jsx(Decide, {
						onAccept: () => act(() => api.acceptClaim(cid, user.id), "Packet accepted"),
						onReject: (r) => act(() => api.rejectClaim(cid, user.id, r), "Packet rejected"),
						reason: true
					}),
					d.claim.status === "ready" && /* @__PURE__ */ jsx(Btn, {
						primary: true,
						onClick: () => act(() => api.patchClaim(cid, {
							user_id: user.id,
							status: "sent"
						}), "Marked sent (label only)"),
						children: "Mark sent (label only)"
					}),
					d.claim.status === "needs_info" && /* @__PURE__ */ jsx(Btn, {
						onClick: () => act(() => api.patchClaim(cid, {
							user_id: user.id,
							status: "sent"
						}), "Marked sent again"),
						children: "Mark sent again (label only)"
					})
				] });
			}
		})]
	});
}
var MSG_KIND = {
	recall: "Recalls",
	confirm: "Confirmations",
	post_op: "Post-op"
};
function Messages({ mid, kind, setKind }) {
	const { api, go } = useApp();
	const s = useLoad(() => api.messages(), []);
	const midKind = s.data?.messages.find((m) => m.id === mid)?.kind;
	useEffect(() => {
		if (midKind && midKind !== kind) setKind(midKind);
	}, [
		midKind,
		kind,
		setKind
	]);
	return /* @__PURE__ */ jsxs("div", {
		className: `dc-master${mid ? " has-detail" : ""}`,
		children: [/* @__PURE__ */ jsx("div", {
			className: "dc-master-list",
			children: /* @__PURE__ */ jsx(Loaded, {
				s,
				rows: 4,
				children: (d) => {
					const list = d.messages.filter((m) => m.kind === kind);
					return list.length === 0 ? /* @__PURE__ */ jsx(Empty, {
						icon: "✉️",
						title: "No messages here."
					}) : /* @__PURE__ */ jsx("ul", {
						className: "dc-mlist",
						children: list.map((m) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("button", {
							className: `dc-mrow${mid === m.id ? " on" : ""}`,
							onClick: () => {
								setKind(m.kind);
								go(`#/messages/${m.id}`);
							},
							children: [
								/* @__PURE__ */ jsx("strong", { children: m.patient_name }),
								" ",
								/* @__PURE__ */ jsxs("span", {
									className: "dc-meta",
									children: ["due ", fmtDate(m.due)]
								}),
								" ",
								/* @__PURE__ */ jsx("span", {
									className: "dc-chip",
									children: m.channel
								}),
								" ",
								/* @__PURE__ */ jsx(Status, {
									s: m.status === "draft" ? "draft" : m.status === "sent" || m.status === "replied" ? "done" : "watch",
									label: m.status.replace("_", " ")
								})
							]
						}) }, m.id))
					});
				}
			})
		}), mid ? /* @__PURE__ */ jsx(MessageDetail, {
			mid,
			onChange: s.reload
		}) : /* @__PURE__ */ jsx("div", {
			className: "dc-wide-only",
			children: /* @__PURE__ */ jsx(Empty, {
				icon: "✉️",
				title: `Pick a message. ${MSG_KIND[kind] ?? ""}`
			})
		})]
	});
}
function MessageDetail({ mid, onChange }) {
	const { api, user, notify, go } = useApp();
	const s = useLoad(() => api.messages().then((r) => r.messages.find((m) => m.id === mid) ?? Promise.reject(Object.assign(/* @__PURE__ */ new Error("x"), {
		status: 404,
		body: JSON.stringify({
			error: "We could not find that message.",
			code: "not_found"
		})
	}))), [mid]);
	const [body, setBody] = useState(null);
	const reload = () => {
		setBody(null);
		s.reload();
		onChange();
	};
	const act = async (f, ok) => {
		try {
			await f();
			notify(ok, "success");
			reload();
		} catch (e) {
			notify(toApiError(e).message, "error");
		}
	};
	return /* @__PURE__ */ jsxs(Card, {
		className: "dc-card dc-detail",
		children: [/* @__PURE__ */ jsx(Btn, {
			className: "dc-narrow-only",
			onClick: () => go("#/messages"),
			children: "← All messages"
		}), /* @__PURE__ */ jsx(Loaded, {
			s,
			rows: 4,
			children: (m) => {
				const aiDraft = m.status === "draft" && m.draft_from === "agent" && !!m.body;
				return /* @__PURE__ */ jsxs(Fragment, { children: [
					/* @__PURE__ */ jsxs("div", {
						className: "dc-row-wrap",
						children: [
							/* @__PURE__ */ jsx("h3", {
								className: "dc-h3",
								children: m.patient_name
							}),
							/* @__PURE__ */ jsx("span", {
								className: "dc-chip",
								children: m.channel
							}),
							/* @__PURE__ */ jsx(Status, {
								s: m.status === "draft" ? "draft" : "healthy",
								label: aiDraft ? "Draft · AI" : m.status.replace("_", " ")
							})
						]
					}),
					/* @__PURE__ */ jsx("p", {
						className: "dc-meta",
						children: "Nothing really leaves this machine. “Mark sent” is a label."
					}),
					aiDraft && /* @__PURE__ */ jsx(FactLine, { compact: true }),
					/* @__PURE__ */ jsxs("label", {
						className: "dc-field",
						children: [/* @__PURE__ */ jsx("span", { children: "Message" }), /* @__PURE__ */ jsx("textarea", {
							className: `dc-textarea${aiDraft ? " dc-draft" : ""}`,
							maxLength: 1e3,
							value: body ?? m.body,
							onChange: (e) => setBody(e.target.value),
							placeholder: m.kind === "post_op" ? "No text yet. Ask Kiro for a draft." : ""
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-actions",
						children: [body !== null && body !== m.body && /* @__PURE__ */ jsx(Btn, {
							onClick: () => act(() => api.patchMessage(mid, {
								user_id: user.id,
								body
							}), "Saved"),
							children: "Save text"
						}), m.status === "to_send" && /* @__PURE__ */ jsx(Btn, {
							primary: true,
							onClick: () => act(() => api.patchMessage(mid, {
								user_id: user.id,
								status: "sent"
							}), "Marked sent (label only)"),
							children: "Mark sent"
						})]
					}),
					m.kind === "post_op" && m.status === "draft" && !m.body && /* @__PURE__ */ jsx(RunFlow, {
						action: "draft_post_op",
						label: "Draft with Kiro",
						body: {
							patient_id: m.patient_id,
							message_id: mid
						},
						sends: ["Visit kind and the plan wording", "Practice name"],
						onDone: reload
					}),
					aiDraft && /* @__PURE__ */ jsx(Decide, {
						who: ["dentist", "hygienist"],
						wait: "Waiting for the dentist or hygienist",
						onAccept: () => act(() => api.acceptMessage(mid, user.id, body ?? void 0), "Message accepted"),
						onReject: () => act(() => api.rejectMessage(mid, user.id), "Draft cleared")
					})
				] });
			}
		})]
	});
}
// src/booth-camera.tsx
function jpeg(frame, width, height) {
	if (!width || !height) throw new Error("The camera is still getting ready.");
	const ratio = Math.min(1, 1280 / Math.max(width, height));
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.round(width * ratio));
	canvas.height = Math.max(1, Math.round(height * ratio));
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("Could not open this image.");
	ctx.fillStyle = "#18121c";
	ctx.fillRect(0, 0, canvas.width, canvas.height);
	ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
	const data = canvas.toDataURL("image/jpeg", .86);
	if (data.length > 2e6) throw new Error("Choose a smaller image.");
	return data;
}
async function readPhoto(file) {
	if (file.size > 25165824) throw new Error("Choose a photo smaller than 24 MB.");
	const src = URL.createObjectURL(file);
	try {
		const img = new Image();
		img.src = src;
		await img.decode();
		return jpeg(img, img.naturalWidth, img.naturalHeight);
	} finally {
		URL.revokeObjectURL(src);
	}
}
var NO_CAMERA = "The camera is not available here. Choose a photo file instead.";
async function cameraBlocked() {
	if (!navigator.mediaDevices?.getUserMedia) return NO_CAMERA;
	try {
		if ((await navigator.permissions?.query({ name: "camera" }))?.state === "denied") return NO_CAMERA;
	} catch {}
	return null;
}
function BoothCamera({ take, close, refused }) {
	const video = useRef(null);
	const dialog = useRef(null);
	const [ready, setReady] = useState(false);
	const [error, setError] = useState("");
	useEffect(() => {
		const modal = dialog.current;
		modal?.showModal();
		let closed = false;
		let stream;
		async function open() {
			try {
				if (!navigator.mediaDevices?.getUserMedia) throw new Error();
				stream = await navigator.mediaDevices.getUserMedia({
					video: { facingMode: "user" },
					audio: false
				});
				if (closed) {
					stream.getTracks().forEach((t) => t.stop());
					return;
				}
				if (video.current) {
					video.current.srcObject = stream;
					await video.current.play();
				}
			} catch {
				if (!closed) refused(NO_CAMERA);
			}
		}
		open();
		return () => {
			closed = true;
			stream?.getTracks().forEach((t) => t.stop());
			modal?.close();
		};
	}, []);
	return /* @__PURE__ */ jsxs("dialog", {
		ref: dialog,
		className: "dc-booth-camera",
		"aria-label": "Take a face photo",
		onCancel: close,
		children: [
			/* @__PURE__ */ jsx("h3", { children: "Face the camera" }),
			/* @__PURE__ */ jsx("video", {
				ref: video,
				playsInline: true,
				muted: true,
				onLoadedData: () => setReady(true)
			}),
			error && /* @__PURE__ */ jsx("p", {
				role: "alert",
				children: error
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-booth-actions",
				children: [/* @__PURE__ */ jsx("button", {
					disabled: !ready || !!error,
					onClick: () => {
						const v = video.current;
						try {
							if (v) take(jpeg(v, v.videoWidth, v.videoHeight));
						} catch {
							setError("Try taking the photo again.");
						}
					},
					children: "Take photo"
				}), /* @__PURE__ */ jsx("button", {
					onClick: close,
					children: "Close camera"
				})]
			})
		]
	});
}
// src/art/pumpkin-parlour.jpg
var pumpkin_parlour_default = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAQDAwQDAwQEAwQFBAQFBgoHBgYGBg0JCggKDw0QEA8NDw4RExgUERIXEg4PFRwVFxkZGxsbEBQdHx0aHxgaGxr/2wBDAQQFBQYFBgwHBwwaEQ8RGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhr/wAARCAIwA0gDASIAAhEBAxEB/8QAHQAAAQUBAQEBAAAAAAAAAAAABQECAwQGBwAICf/EAEkQAAIBAwMCBAMFBgQEBQMCBwECAwAEEQUSIQYxE0FRYQcicRQygZGhFSNCscHRUmLh8AgWJDNDcoKS8SVjojRTc7IXJjWDk//EABwBAAEFAQEBAAAAAAAAAAAAAAQAAQIDBQYHCP/EADsRAAEDAwIDBQgBAwQCAwEBAAEAAgMEESESMQVBURMiYXGxFDKBkaHB0fDhBiPxFTNCUiRyYoLCshb/2gAMAwEAAhEDEQA/APg6lzXq9U0UvGvZpMetLSSS9/OlAry8ilzjinSSilFIP50tJOlr1JXicUkktepAc16kklJpK9XqSS8K9XqXFJJKKX8aTFe8+KdOvGvV7FeFJMlpRSDBpaSdKaTPpXuK9ikkvV4+1LivGkkkFKOaWvYpJJK9617FLinTpRSYpwFSQ28tw22CN5G9FXNJPZRCvEVobbovWrpA6WZAP+Ngp/WrDdBa4o+e1Cf+ZhVnZSdFZ2Mh/wCJWUxXsVqR0HrBUkxRLjsDKATVROkNakLCOwkkKgkhCCcfSn7N43CbspByKB4pallgkgcpMjRuO4ZcGm44qtV2TQ3NPpuOa9TpJ/pTh70wE0uKcKYUgOa8PrSCnVJOnZ4714cmk8qcBg06SVVxUw96auMU7vUwFML2eaXPavADzpcCpKSb55pVbmkIzShSOc0yZOHNOzTcGlxTpkuaaa9k17vTpivAU4D1rwApacJl7FOAzXgKeBUlJeVeealApuKkRM+1OknqKcIt3IpudvAp6P8AL2q4FOlK5GK8E5GacrAnnFPcDGanhLdRsmQccVXkt5D/ANttpqyDuFPUZ7insClZUEury0OZF8RAeaI298l85EAO4jkU5UBGDVLT1FnrgHZJBxVDy6GzgbhWsyQ07FEew96kReO/FJLGY5mU5BBpVPYepo4JWsVOuB5VZtxk/NUAQg471dhTgcVc0K0BVdV0tNQtWAGJF5U1R6Yv50uG0+6OWX7ua0aLjFZPqOJ9P1GC8tjsZu9UTt7MiUct0ndwhy2V1cx2ttI8x2/KQAfWq/TtoI7Yz7vnuG3YPpQ3StMudZVbnVXIiPKJ6ithDpiOqLESoUcCpxudUPDwO6PqiGtIyfgpI4NuCTUhiaXAWnQQywS+HINynsfSi8FqE5PI+lGk2SIVazsAFBbv51YMSJwq5YngVb+4qrEpLHgAV1D4e/Dr7UyajqyHAOUQigZp2wt1OUmRlxsEP6D+EF51MyXOrM1pZd9o+8w/pX0L070LofTMCpp2nxlh3cryT9aMaHpsdvbIzYRFHC1W1HqDZK0NuowOM1x1VWTVLrA4RTWgGwRaK9mQERQqqimtdXkwJWPAHvWZj1G7kUgORmtRoMkvggTndnsTWc5undO5oYL2QeaTUEk3eWaI2vg6hH4d7EpPoRR2WCIn58c0PvtlrG0scW9kBIC+dQLrqAkD8BYbq/4Q6N1FA8ixLBKgJDAV8YfFf4QXeiwS6xpls0liWYM6LwcHkivrPqb4wWEvRnUId5NH1a2jeMQXA2uTg4K+oPtWAk+K/TcvwctNLV5NS1iSx8P7MsReTxNvJIxxz51qU88rW6H5HooPYHNs/dfEthN4cxDAgZxRfUwZ7XarFcDINev9HuLBv+ut5LWdzuKOhU8+1QtJstWV+f8ALWg4dxZ8ZsbFG/h5BFNrVul0+x0BwT5112ePaeODXDdKu0gure9gbHhONwzXSurOsrK30hJrOYNNKmNoPINavC5WxB4d5rTZIwQ55IB8Qp47q4sLeFhLMZBlAc+dHtN0KKxVZCpaQqMg+XFZrpDTJ5LeTV76IvIxyhcZIHtWxsNYt9QeSGMnxY/vAitSAdpIZ3C19lGOxFzuVDcLj29qx/WeltqOnq1uu6WI5A9RW1uBlsYxQ6WPB9qKljEjC080pGagQVw+S5uIpEjk3Lt4wa03Te06rCzAMmPPyNWOttIOUu7ZBgf9zFZ7T7x49rK20qeSK5CeM08tnZWfHeKSx5LqUpzk+dVGX3pbWUTWcMu8MWXmpGXIrp2SCVgcOaNcMqq4yPOoJGKqx7Yq4wwTVDUvltJipwdh5qD8BVnCDWHiXd7JOSQqnFepenpy1k6t/C3PvXqAgY10YceagLWC5nmlpB+VLnmsJYi95V6vA17NJJKK8fekBpTTpJQa9mkr3ekkvZNer3nXqSSWlpozThmknXqXFKKXFJJIK9mvdqWknXqUHH0rxpBTpL3nzS4pcU36UySUd8GnZpoHnXs06S8KWkFLSSS0optKKSdOFePevDNSwwvPIscS7mb0pblOowpJwByaO2HTkkqCW9bwYsZwPvVesNLjtACi/abvyGMhavTwy2lqZb+Tlj8sYP8AOjGQ2y5EsjG7l6003SLblrfxTjgu279KKL1Elqog0+xjgGMb0XBP4Vmft0twQkICJ6CtDp9g0KCWSTxM898/rV7D/wBcIllzhuEXtpbmYDxZXVj2Vv60ViOyNo5Lx43I778j8qxuo61eRkqsIfHAcHBAoQNWHiKlxK8ch+6SeCfemdO1psiA4N3Wsl1JrGeIag/ixNwroeasDUIo3aS2nVlK8MRtaspJeC5jZSoLegPb3qCC4lsZjIwWREGdrc7h6VWaktTjB8FuotT0/Vk8DWrWK7gf5S7gB09w3egXU3w0ECy3HTMj3kUa7nt3/wC4q+o/xCslcasEuN1oTHC2CFzwK6DD1i0cGmX2nOEvbWMK/o+D5/hVLp2yWuFY1sM4c1+4/cLkrKVJBGDSD35rr3VnQ9p1HaW/UXTDJC18CZ7RuAsw+8qn9a5XdWM9jcPBdxNDKhwyMMEVXY2usqenfA6x26quPalxnvXsU4Ugh0uPSk96U+VKMmpJ14HinCkxS9hinTp2fenA1GSc0opwUrqYMRSjOKjBqRe3NSBUwU49qdikFP8AL3qamm9s803PFKeaTI86SgUtepM0mSaSin5pwpoFOHepJJ1SDtTABTgaknUoxwO5qQHioV7VIOKcJLxHak3EHink8cCmlCakmsnISeRVgPn71VlXHNSg+RFWBOpwAeRTwylto7moV7UpjLkbTgjtUje2FMKxtK96HapbyNsntz88fPFT3E11DGFRPEAqP7ZcLFuaA/SoOc17S12E5srlnrNtqMarc/uLpBgnyNOkvIYSCXBAPOKBR6VPfTNLjwc1aXpqd1O+eq43zBtgLpy9z82yj9ld297I4tnyF8iaKwjjkc1gJtNu9HYSqxZc9xW60jUbe+0qElgLpOGHrRMFQdWiQWKujdruDgq6eQMVjNXaTU9ZW1Q5JYKoNbXaTisBrIksNbMoJVtwZanXE9lhKXAF9l1iO2EEdvbtjMMYU4orbQkkbe3tQbR7gX1nb3CnO9Rk+9anT4AOX5PlR0AaIW6drLQtd11JBp7E7jzntRBbUIv7wdqv22CANv0q5a6XLql7BaxKS0rAfhVcj7bqJGUf+G/RX7dv/tl0n/TRH5QR3r6J03QgI1EShI0HAoH0/pEWh6ZDbQqFIUFsetaXT7qRj4aHArjK2odM4kbIgN0twvTMwVog+MDFAjakyEY860cNkZLhi1SSWDByVTt7VmB2lS1AYQi1sXbBC557VpoIdiKh+VvaqUVvPGQVwMnzo3vjhgDS43gVW4lyplfsAs/rV28LIiOQwqlBqsyKRJ84zVjUbOW6ufFRSyngVVuoWtQqMuM04tayuaG6QFcv+jND6stQ+oWEEzkfeZBn86k0/oDQ9G2tZ6bboVGAfDFX9Ou4rWzTYwHrVm8vzHD4mMrjvVZJ2QhMuqwOF81/8WnSOny9LWesW0UcN3b3CoSqgFlPGP5V8ayWiXUoGduB5edfb/8AxCW8+u/DzUmhUv8AZnWYADyBr4Ye7MVxvONp7Vv0eYLOVNQ3RILqnDZywXc8X3VIzRzpfRode12ytroDapy2ezYoZfXyLcRupO1hhmq3o+o/YbyC8tj/ANtxkg+VTNg4HkFKEsDwHZC7tc6dFBCscCBI1GFX2rCi2bSeoZJ13eFONoVRxmugQXkepWEVxC6kOgJx5GhF5ApbLDkdq7gaZGtc1aEjLlDZcv8AeGPOqVwM4xV+Vh28h50Pn5H6VYVB2yDanAtxaTxsOGQ1ym3iEdw6EZXcQa61qG6O1lkA4VTXMpEMUhk4O5iSK5/iYGCVmTjvCyI6JdTvfpDAd0SHBBPlWzL7c1iOmopjfGWNMpn5seVbVh396bhr3yMcTtfCvjbpYFHIxIzQDV7+Jomt1cmVjjAq31BqAsLT5SPFfgCheiWHir9qnG4sfOrp5S5/ZN3Krcbu0hWdOtGtYBvxk84r1Xnx+HpXqsYxsTQ1oUCVx2lxXgOK9nH0rmljrwpaSlpJLwpaTvXqdJeOBXq93pAKSSdXq93r1JJOr1JSikknD3p1NU0ppKSX60leFe7c0kl6nAUnlS+XrTp14nim0p7UlJMlzSd6SlpkyX6UuPWkxTgM0k68B504ClAxRTT9Cur85VCkXmxqbWl5sFMNJwFVs7Ca+fZbJvatfpOgR2sQNw+W/j29/pVyys7bTIWCkqiLmUqMsfrQjUuoWkDpYxyCBeCyrjP1o1jGQ5dui2sbGLu3Ra/n+zypb6THjd/ERg0KuYp5CUkjZnGcljxUek6qGuEZo2kdT93dyfqa0a6lDeokEsJgDEgB1zz7EVZcP5q4ASZuhWm2ljdWoVAfGPcI3Y/Wq08l1aXISKTavqD8pp8+kDS7iUxzbI5eVI8vxqld2pmVWVmyOW5/WqXEgWtlTtYWtYqxcNNLAfmJZjx6g1krmaSW8VZDyo8/KtTbxt4aCSQ8HA9SKzGtwGLVGVezAGgH5yo1F9Aci1ndOVwAMjgnHepL64MVpLnIYDjPlmhdlujbCuQKfrMxeOKIkBmPNUuJ2UmyWiJVK1zJgMScCtTpCK0TqSFbvzWZt1KnBBz7UctJgyjawVlHGeDRDAAFRAe9lbnQNYn06KS1lLPZyMGaMn+L1HvW2j0vRuvbR7TUtkN+seLa828qfJW9RXIYtQugw8QpJGOO9GINakhAktZPCbHzAHvRkbmFpBWsyW2HC46FZbqDp+86b1S407Uoyk8LYz5MPIj1BoXtNd8RdI+JGm2lhrLi2v0UrBdg/Mp/wn1WuQdS9M3vS+qzadqabZYzlWH3XXyYH0qDmaVnVNKYu+zLfTwKB+WTSqM08r6V4CooKyZ2PFKaXbSHzFJMl2jFKFpo8qkAyKcJJAKeua9t7U4VIKQCepxSk4FMBp4ORzU1JJ60wmlPtTGplApfOlUU0c08cGkoqQY7YpwXPaowakU1JJSKvBpAOaUHPFKq1JOnKMYqVV9aaFqVFqQThKE47V7Ge9GNG6c1PXpBHpNnLctnBKrwPxraRfA7q+SLxPsUa8ZCmXmpghWBjjsFzQLSgHNazW+gNf6cQvq2mTwx/wD7gXcv5is6YcVYMpaSN1AFI71KhIPFeK14cc1MJlOpOMcc0o9CKjU8c1IpJqwBOpo/KrcePrVSM881dgQE9quaFa0L08CT27xyAEMPOsM/2rS7p1RW2A5BArfkAjBxVuOzhmQCSNWz6iq5qftrWNiFJ0evZYmPqqYR7S20gedCbnUPtlyJblvENdEl6U0+6Ys8O3PpVe46BspoGFoSkuOKEkpaktsTdQdDIVJ0b1JYWtsLWTIy3ykntXU9OKXCK8Lh19Qa+cpdNvdImIniZQp744NHtM6rvILeRLWdlJG3GaemqTC3s5Fc2pIFnBfR1ioB7gj2rrnwl6eXUdUluGTIgUAceZr59+HN4brp2JpJvEulc+KGPNfWPwHQNp15Kw+YyY/Sq66a9MXt5oy9hq8LrUXFsVmZRxg0T0a2jd9xIGKqa07RXrKo4PeqcF40L4Q49a5M3c1Xm724WkiiC3zEtx5Cick0CRFmwKz9rKZWMoPlVot9tgdRwR3ocoZ8dyCSq2qXhcolswDMeKlk0y4ubUFpSXx5UyLR2uWWRgVK9qNabDNGSsxyPKmONk73iNvd5KhpNrcrhbocL2qj1bPZaRaS6jqc6W1tEuWdzgAVsZAkUTO+AoGSa+G/jt8Ybz4g6nddO6HCiaJZ3BVpS3/6hlOM/wDlz29aJp6d1RJpHxQYqTqL10K3/wCIno25v5LRJ7hY0bAmMZ2N9DW10n48dC3kL2tzqqxHHDyKQp/GvhDUfs+mY8WZWf8AiRKGftpzlbfMadxuNar6OlGCTdS7eZ42C+/4OtuhtXS4t5NdsJLWVSjh5AAQfrXwD8SLfSbLq/VbTp6dJ9MjuWEEitkbfY+YFXYb6xuYSLg75cfhQe8s7KTxQwKPjKmrY4I4xdrrpppZJQAWqrZR22ww3pyncNiq76RcWrvLYP4tueQtetLqNcCVQ6KcHNHIbhYgWtWRIiP4vKq3EOUmMDm5RToPqptLvRbakWW2lO1ieye9dL1u/wBIilCWmoRToQCGBricqxMSwlBDefvVZlMhxBcgsP4Sa0aWrdDgG46K8VD2M0Ft/Fdel2uu6NgynzBqhcjisLo2t3ukTg3QaWEd1zkVa17rffn9mWhiDcAse1azeIRkd4WT9szRqJz0VbqXVmaQW0b/ALtfvAedZOaVtx2LwfWpTMWZpLk7pGGas9P2Emqz4X5grZb6Vz1ZM6Z+OaFjBlf5rSdNac9lZGST78vOPairZX3q74aogQADauBVaVMLx3rp4IBBGGBFuHJYzqyMvJAw5I8qm0vUYLaxVZzhh2FDeoJpP2o6DlR29qbZ6RLqkoOdsK9zWK+QipuwXKBBOpxard51Eg3Lbpv98V6jMOh2tqgVYw3qx5r1FGCodkvsp6HHmuQ/hSYpaWsNY6Skp1IRSSXgaXNJjFepJLxr2a8RmlFJJe+tLXqXFJJeA4p3lXhS0k6TtzS+dLXu1JOkApaUU0mkkvUuabmvCkldOz+VIa95V6kmSUorwFLikkvDvUqrkgKMk9qfa2U104S3Qux9PKtjpHTSWuJrsqzAdvSro4nSHCtYwuUOg9OlgJriHxZPJG4C+5oxcXMVtcLCkiPJtIIU8VS1fXFH/S2UgSIACQg8mhcV9FFMrxxjBGB60bqZGNLUW0tbgI5NKRbAqX3nOVC4JFMsrVLgAM6qG7r5/jVOC+lv5dyLtjUfmaKxSzGEAQgpnJZVBI/CnBubq5tnFMt9BaG6EtsQ4OQw4zj61LNbuuxotu+NjznmoE1lLGYrdpIyOcErwa9e6pFczeJp5KxlcNuPJPrUCWjZXtDAMKnLdSTyeHKc5P3TyB9KaILjTYWmkZZg52hh2GaSRY3I/eFT3U+tEIXhvLN4mbxI9pPy+dDuyrGC58UICFVx94DnIrN6+3/WRZHz7OTWssLaS5zbIMNHncWOOPesz1NF4WqFBg7EUcVnOfd2lVVDD2F1Vt5vDXDntzQ+e6+0XRdslRwKdOsiR7cHLdzVdEK0gM3WXI8kBqKW77TktkVYeVFG5WIodD93LU2SQscdh5VMu5BTa7SFdF9IWADYSrkF60XzZyhPPrQFrjacKK8kksrALxUQSkJ7LcWGsC3dJYZTHIDkGu7yaXa/FHpK2jTYL6O1BhmYfMJl7rnzDV816fYM2TLKMd8ZrpXS3U8uhWa2sU2wJcJNHgkZIPbPpV7u20ghblDO06mSjukLAX1nLY3U1tdxtFPC5R0buCODVeum/GzSVt+podXt1AttYt0uBt7CTGHH5j9a5jnBq9jtTQVl1MXYTOZ0TqYeafnPAr2M1JDWTFqdRgUwLUoHHNOEgF40mKWlA4qSkk25pQKdSHg06ZIcYph7dqkHJpCtJRKj86Ue1O25pQtJMlA49qkX600LTxThJKDzUq1GFz2qRF7VJJTIuQc1uug+hm6jnFxfExafGeT5v7Cs10/pEmt6nBaQgkM2XPovnX0RpVnFZQQ21sojiiAAAHeovfpCKhi1m5Ws6e0630y1S30+FLaEAYCjBP1NauB8BVYnNZaK4FvatKzfJEpdj6ACuLP8bdZvOqYY7BUXTvHEapjlxnGaznzOvhapDIwNS+pYmEsZhuUSeFhhkkXcCK4/8XvgbarpU/VHRUW2OIF76yQfdHm6j28xXR49Xit7L7TfSLBCiB3djgKMVqegeodN13K2dxFeWVyDG2DkEHiq/a3R5HJWvpw5uV+f00Ow1BjFb/4qdLr0h11rmjxrtht7gmEf/bb5l/Q4/CsIw5966Jjg9ocNisV7dJsmA4qQHtTAMnmpFwCPrVwVdlLH3zg4ojCwWPtkmqUYz5VdhU8Z5q9qtapo4yxOaJ20XHPpxVeKM5+vaiEYwoB70S0WRbQFK42xqO5NXLKElgfKqccqSylAwLL3FGbSMrg9qsFirQASpZtLt7+Ix3MKupGORzXGupenpOm9bZVBEDnchrvFumcYrn/xfWRbawZIsrn79AVsbXRF3MKqpYDHq5hQ/Dm+c9UWaCVkhuFIdR5mvuH4FzuthexJyVmJ59K/P7oq/fTtVsbyYYEMgJPt2NfcfwV1yOHWpYwwMd5GJI/Q1zsjjJTvafNThAMOF2bW7NpGWRQST3oadMkVPEC8YrU3JLgHHy1U1G8jsbQllzu4Fc+HHYKTJDYBC4J41siqD956CrulyHw2R12nHeqmkrDJ++BG4HkVcvZSh3xDGaZ1r2VrsnSiGm3mS0TfwnvRMSAHn86zGiJJNdOT2FB/i58QbX4e9MT3G5X1KdTHaQk8s5Hf6DuaZrXPdpbugJ2tD1xD49fHS+u9VvOl+mLtrGwtsxXlzGcPI3minyA8z3r5T1XUzADFbMdme47k1d1bUHur6eW4kaW5lkaSVyO7E5Nbn4N/By7+K+uyxmRrXT7ZQ1zcbckZ7Kvua3nuZSxaGfEodjNZ1HZYroL4U9S/E+8lTQbJ5kjOJJ5G2xoT6t6+wrq83/Br1Ra2DSzatZicDKxAMR9M/wClfYnRfRemfDDRLbSNHQ+Ch+Z2+87HuSfWtHfvDdbYi6iUjIUnn8qxHTuJuEWHNBGLjqvzc6j/AOHTrPpq1a6Nqt5Agy5t2yR+FcyurKeEcvnyIPcV+sEekKxaOfDK3G085Fc4+I/wg6GfQ727u9DtEuXBYyxxhWLfWiIp9Tg0jdTcIybNK/Mu4SWKQuv4gUxpnIGGIU9xX0/qvwj6cktpEtYWhlYfI+exriHUPw21fSrp0jtzcRZ+WSPzFa8lI8C4yh3RvZlZNJ1hGEO5D3B8qRp7fcJIGIde9V7uzntJWjmUpIvdWHNQxCPcRMCM+YoItLSqtZOEfF/FdxrtuCrjvnzp8toZrY7WLEcjFZyW2iikVo2JjJ5xRq2d7WIbXLQP/F6VeJrDKcd45CkggWSAMCMjgg0Q6KSeDW5LePJRlJP0ocYDHiSLMgJzxV/Trx7S6S9tm8ORDhwfMUmOPaNfbZERgNcL4W7kUjdiqk7rDGZJWwq1ckuo30/7ev8A2MZJ9/Ssdd64t47lF/d+QrrJKmNrA6+6smdoNuaAapua4luGyFc5FafplN2nhgO5rK3TyX86xRgsWOAAO1dF0rT1sbCGI8FVyfrWTRDtpzINgqYGG5Uci7fy7V6nT4B4NerbJVxC4TilpQM14iuQXPpuc17FePBpQaSS9SEZpwr1JJNxSjtXqUUkkuK9jNe8sUopJJQMUtJXs0lJKe/tXs00ntikyTSSunE80h5r2a9STFJSivUmR5Ukyd9K92pAaUUk6UZ8qKaXo0uoAyMfCt1OGc+Z9BUWl6a2oT7eVjXl29BWyzDbfZ4HIijQj5B3xRUMWrvO2VzGXyVYs0s9OtQIU2rnAYnkn3ofcXlxqd0Y4HCwr7gfjmqGoXX225YiPbGCdieQFIWFrbtuOGc4IUUSXchsiL8uSkGmxKWaRjI7nnavepTpcZT5AEIJB3d81Y0reY3uZIyI4+DzzT7m6hvCWglXxG++MEHH9ar7trqbWAqvayW9pxPMN2OwGR+dFbTVbU5hRXGfmJb5f1rGX0U1vLIjAMo5BHao7e6dCGLNgelVdsRhTbJoNrLbahaQ6hC+0oCeVJPP4EUDuNLubeEOgJQY5Byakh1FpF+Vhyv8K9qvW8/jjw/FCl+PlHb3xTOIdlFd16zk8FwieIjsUUncp7iptJuzFBJJnCowBUHBOaMbQQ6sDkglqsSaEkdhYS26ho7y7VXAP3CPI/WgpXdnlOyB19TTsEYsbd7m5ubtEKLchFCkdyBzzWC12Ifti5llYOwfAUe3rXV9B+e4ulkYtEspYOwxlFHJH0rkOpSi41C5mT7skrMPpmsukJlmcTysjOJWjgZbmT+/VVWy+d3Oaj8CMnlalx60uM9q27Arms3UYhRTwv514W8ec7alApKQAHJK6pz2Kt80ff0qvtaFsgfjRYqy43AgH1pksamNsj8qWgFRso7W5nK4Ckn+dG9OgnkDNcP5dvSgNjdMr4X7ucc1sLaKVogy4MbDkjkVJgB3RtP3jddA+IRjv/hx060blzpziNifMSLn+YIrjTE5rvWoaP8AYvhPqjXy70KQGLPdX3cH8jXB3GDj0qimeHh1uRK0+LxlkrCebR+PslTJNPCjtmmJ3qTuaLCxQngDFP8ALAqMHGKevvTqSXbk0vApRXvQVJOvYz25pNhPepc8V4d6klZRqlKVzT8elKB60lGyj2804R9s07tTqSVkzGe1KFz3ojp2j3+rSeHptpNdP6RoTRmT4f8AUsKhpdFu1z/kpJaSdlmQvrU8EMk8ixQozyOcKoHetdo/wu6n1iYJHp0ltGTzJN8oFdj6R+GFj0qPHmIvdQxzIw+VPpUS4AZVkcL3lAuiOkv+W9P8e7QG+uBlsj7g9K2NoQki72B9qdqLkOASM55plsoaQbeaCkfda8bAwWC0P7PGr6XeWaSeC08LRq3oSK5R0d8FNU0vXUutdeFYLZt0YRs+IfI11vTd0eATyRXH/i38T9SsNY/ZPT9x4HgD99IOSW9KC1nVYK6ZsYaHv5LcfGi4ez+HlwqMd08yRNt8lzUv/DNHcW+nxnDCOSb5M+lL0SY+uehki6ujFzHcffGcEkdiPeuqfD3SbSwvrSx0mARWsAAA86Fke1kTtW6IYwvkEo2suIf8VcKRfFGd0ADS2MLP9eR/SuBu3Nde/wCJDWBq/wAVNZaNtyWwS3XH+Vef1NccJrp6K4po79AsGc98hTKKeqZYAVGgJxVqJfPzrSblUgKaMYIB7Vfh7VTVckHHNWEbAq9qsar4m8NQx7CpYNUtZl5mCkeRqGGQBSpAIbg5p6aVZycvCMn0qzU++FeCeSW1mt5NdhEMoZpF24zWzgVl+VwQQeayE3T8UirJY/ubiM5RwfOli6j1TR5Nus25kjH/AIoqAe6Nx17FWteGDvLotuuMGvdQ6DB1DostpKQrMMox8jWQPxD0yO0MiN+8xwtY696i6g12Rn00TeDnjZ2ppZ47W3v0SkmZa26z0ckmj6jNZzsHWNypPr712n4XfEmXpi8svt5MttDINkoOSqHuDXFJtA1l5naSzmZ25YkZNe0/U5tMuPDnVhjhlYdqwPdPebhBRyOjPRfrL011Jp3UelwXWn3UVzHIgPyMDV7UbGPULfaPKvzV6F+IGtdI6ql107ekI3LW7v8AI3tj+tfR+j/8XkUNhJFq2iyrqKDACMCpP1rJkoZL3jyFfqaDqBsV9F6fpQs/EJ5Jq8sUCWzNfSJGq8kscYr4T6o+P/VOs6p9oj1eTS485SKDG0D3yOayXUfxQ6p1eNlv9anu7Rh8yLJsU/UDvUv9PcTdzwnfPcc19fdYf8QHT/Rs01noQXVb8cHY3yKfdq+S/iP8RtT6611b7XLr5kyEReERfQCuff8AMD/PI5Lf4QPKhv25764zICxJ4olrYqdtmC56qgkyG7luNFsJuq9YsdL0xFNxdzrDGWHmT3Pt51+iXwm+G1p8Mumo9NtXM9zKfEuZyMGRyP0AxgCuFf8ACL8LIE0ybrHWrdZLiSQx2G4Z2KOGYe5OR9BX1eZQvbk1kTSF7spTvxoaq19bLOyl+ccisb1h8Px1Rc2N9Z6nd6TqNmT4U9u3ke4ZTwR9a2xbd3PNSLhRVA3uq2yOjAsuSdQ9OdRdKCz6ittdv9XNgc3dk6rtnjxzgAcMO4oH8QPiHpnU+jWa6LcpKJsPIgblceRHlzXYtc1W30+ymluiPDCnIPnXwJ8ZNRj6c6ri1jQ42tPtsx8SMHCEeuPWtOhjDn63DDUax5LdbxlbbUr3Gfasvd3kmThuDUiX7z2MU05BkkUNwaEXUxbvxXZxtsrSVluoulrDW5PGlBjn82XzrlnVHTraJcKqMZYW7PjtXZpSd2M5BoZfWUF9EYbpBIh9fKqp6VkoNhYqh8YeuGAlDg8qaJafe+FG9vKA0bjg+lWepdKTS9SeGHPhYypNB2iYIGHFczLGY3FpQguxyOadcjTpRHI/iwue5/hq9cLDODNaNnH3hWft7kTRmKTAKnvVu2Z9Ol+Y5gl86qY8tKIa4FtuSsvfXclhLZRTMsWd2zyNUbeU+Fj+LtVmf91IksRypNMZDbXkcoXMMx7ehoh8l24Vek6hfktn0xoQtYRdXC/vX5GfIUelBwcUto5+yQ7hzsGK9KcDB5OK62CNsUTWtWjYNFghsikeea9T5cA48/OvU5VRXDcDFewMUwGlzXJrn7ppFeFePNLjNJMvHyr3evYpMUkktKBXhxXsUkl7+tKBSAU7HnSTheApp70/FIRSTpD25pF968RXqSilx716kpSO2KSSaTXqXFKBxSSSCnoeabV7S7P7XdopHyKcv9KdoLjYJwLlajSrT7FZWxkJjWQ+NM2OwHYVF4v225kuNpCdgx86takZZylvDny3AHsKjvZI4LeOCPOMZY1qlukWGwRluSGXDMXJhGTnvVN927LEsfMk1faNxEJn+UEkKPWrMBtJbaRZsK7DKvnsfQ0MRdRtdGun5U8MxYLMyYx3yKr6jpsnhCQqtsAdwYNn8x3z9KD2KXEcsb2bq2GwMtgD60Y0xdQlneTUolMhPP7wMD9PQVIEOGmyKYbtFwhZi8e3kifZ4w+468g+3tQaaGWAoSgGe3lmuiyWsDkFAqsU+cAUDvtNjlRlZmXPKgjIB+tRdCbYTvbqHiszFM+QSxGfPOMVcjvHZiISA/r6mm3OiXtvhoovtCkZPhnOKoOXtZDHcxvEynDLIpDD8DQhBbgqpr3M3WwglF/aIWBW6QlHA7kY4NFdJspHtWDvuiSZQCe3PY/UGsbDqQtYR8/iOeVI4x9a2vQmoxMNTNwm7/pwYwQW+fcOw8zQ1RIGxnC2qV7JZQCc/wAK/wBS6gNP0W6kQ4aWIW6EjHJ74+nnXJj3rv8Ar3S8OvdGu1tCDNmS4idM4ZgN3HoCMjFcCZSD2xig+HGMscGdVHjTJGysLtiMfdIOa9ikArw71rrnV7vT8iIBiOScDNNA5pLrLWynP3TzUhjKS1GoTPddNojohaGUbWCgEKRzz6VlmIVGyfKjOkapFcQLDOgcgbTk+VEV6fsrjLCQEH7wB7UmMvcjmi5LzWLeix9naLIygg5Y8Eedai2je02xKeCRgetV1kghieBYtzwvw/Y0S0SCXV9Vto4VPiFhlu4HqfwFQkc2JhKtpYu8ANyuj9eaxLpfww0bRJGV5b1/Gb/EqKeBXE2GT61rOvOoRr2uFom3W1rGtvERwCF4z+NZM5zmhqKIxQjVucn4ojic4nqTpNw2wHw/lN7U9TgUwe9L5+1HLKTx71KpBqEdsmninCcFS04c8mo896eoz2qQU0/t5UoPGTXjwOOa9jgVJJKP514E0oGFBNMJbPApJJ496KaFo0+u6jDaWoyWPzH0FClHHJrWdEdQQdP6hI9yMLKm3eB92mJsLp2AFwBXY9Jvo+h4YbbS0UBMeIwHLH6113RupU1fT45y/wA2ORXzZqXXGkuQFlaVj3IFbDo7X18DCTbY3GUNZsheRqIstmMx30Arrl7q6DcB82O1ZjUdczuVMKBWe1HqIKhG/J9qBx3c984IB2Gqw5zla7S1G/Ga5l3tk80Ysl2YJ5odY2rLjPYD0q80wiO1DlqZ7tOE8YvlaO1kztIPauR9QfBjUtX6sur3x4TptzL4pk3fMB5jFdL013c89h70TeYCM/NjFCdoWOuES+FszQHKDR9Ng0aygs7U4jiUAe9dC6Yv4OndJ1LXLshYbSB5Cx9hXPrfM021clnwFoJ8eesk0Xpuz6SsJcXNyBLe7T2TyU/U/wBaELH1UzYhzOfLmiHObDCXHYL566i1ebXNXvtRuTmW7neZv/Uc0Gxz+NPkfcxNMBzXctAaLBce52p1yp4zirUfBGarIMc1YXgcVe0pAqdWqZGFV15HPepIx8wzzVwcpAq/ApJHeicLgABuKFwybTVtX3irmuV7XInLqMdiqsys4P8AhobqWpS9QhNOsImEbH947DsKu2gHAkw496NwLEseYo1U+wxTlrn4vhW5eLXQa3+Gult4ZfcxXv7mtlp2nQ6fEsNrEEReO1VoZmDAelFoXViQx5qbY2M90WV7GtbsEUtEU4JVSfpQDqn4bab1BE0tuq212RwwHBNHbZwo4qy1yGUjfgn0oeRodgp3AOFivmnXdB1DpLURBcSKWBypU1621u5uW8IRmaVvlXaMkmuwXvw2s9ZvZbjUbqVw5yoz2rU9JdFaL0tcQ3NpbJNcRMGDyDPNZElK650mwQTYnB2+Fy/Rvgn8QNft/tcHT94YSMgy4jyPYMc0X0v/AIe+vtRulto9EngJOC0zhVH45r7W6S+J9hdwxW18q2swGO2Aa6NZ31vcAPbyIwPmDXOyvmhdZ7bK9zQ3YX/fJfLvw2/4OLO2kjuviDdfayDn7JASqfQnuf0rinxw6U0Xpb4n6hpvSlqLayhWPMa8gMRk49PKvvvrPrLTOjdAu9U1a6jhjhjJALcsfIAeZNfE3w16Z1H40/E651WWNjp63Yub2ZhkBc5WIe+AB9KaF7u89xwq297fC+x/g5Yvo3wx6dtJ4fAmWzQuh7gkZP8AOtk0oFZLqXXZekp9PlkjJ0cnwrh1XPhejH2o3Y63pmpxeJZ3sM6EZyjg0EbnKg6O51jN0SWdFGe5qpfanHZwPNcuI41GSSaz/UPW2ldPws0kyvIOyKckmuHdW/EC86jd0ZzBaeSA9/rRtPRyznoFJsQGXI71z1z+25zDauRZxnvn75rjfXenRdS6NcW5jWSdRmInuCKlvNTJyASFXvXIeqPijdxzy2unDw41JUv5muoZFFTRgHZSe8AZU3T/AFTLaMmla2hjkg+UPnjFGrrXtOjKD7QHLnAArj9xcapqTtJFBNJJL/ERjNUZZNS0qQi7iZWHmwyKYVbo2WAuqWzEb7Lt+5ZU8SPDIexFUZ+5J4rmGkdU3ds6t4rOgPzLXQ7e+jv7ZJ4jlWFaEFS2bHNXteHi4QjqPTYb2xmZ0BlRchsVzELk7T2PFdgnjWdHic/K4wT7VyrV4UtL2WKD5kjbjNAcQjGHKiYWIKECF/HOzJPY4rQGAS6bGmCX3eflQp8pIksXG7vVo3EsEsanJLGudeCSAlFZt7p7L4SvE5xt5BNFNIvIRDFJcxiaON/mU9x7ioNZs1Nsssbjfj5hVHRmyGif+McfWpO2xyV7CWSgLq6yI4VoeIioKj2qvIe+ag026+1abbv4exlXYw9x505mySDXYU0vbQtf1CKkw5VZdxbC8kmvUP1rVDpaoY13NIcV6ovnjY6xKDdI1psVx3NOptez6VzixE760tJXjmkkl8qT6V7Ne7ikklpRSUtJJeAp9Nr2aSSdSH2pK9ST3SYpR24r2K9STJaTFeB5r1JJLXjSivedJOkxWp0SwNvCJJFO6Qbm9l8hQvQ9LN/cB5B+4jI3e59K3cqR2TAsFxjIXPP/AMUfTRX75V8beaHSbbJXln4kYdz3+n5UEuLlZXaRvlDc7fT0qG51GW+eWeViVLnb9KoTzbyBz2ycU8koO2ykX9FcnuBMwOSQBgA81TZX3fKTyeBXgQByQo+vaoprxYmUsC4I+mKHcb7qBdfJUqu4cEEjnkZ4zR7T9VaB43ZywU8oT3FZ0zi4wYUCEjnJwBUbFlGD8x88HiohxbkJ2v07Lo5vQ919osXV7d9pZGI4P+lWY70XdyodEkQoMAHv7Y8zWAsNQki2/NkgjjPl5ij0MR3mSzuN2cHHbmiWSEotsmpaa7tzAN8cUkBBwD3H5VVlI1Jdmox292DhGaQHdj2buKvWGszXWIbrEnoAPP14p9zC/iMPCYODwQO3pnFEENcERfmELl+G8N7CJun7tWbHzWs5+YH/ACkdx74pLT9odJWepQanbPAVgDW7DsXzgEMO/wB41bklMcULRsY5Is5dHPr+YrWaH1zGgWx6lthqelSgRSF1UuB67j6fyrGqacyDAwj6d0LXXB0m2+4yOiK/DK+nk6WtPFj8eATGN1yQUVuPxFcN6j079ma5qNkO0Fw6D6BjivoE6TBoF3bSaWZf2Mjl1UfMFHfnHbPH4VwbqSzvxrN3cahbvG1zO8inHytkk8Hsay6KCSKeRx2P5RPFDqpomHJbj6D15IFtwPevEcVKy7c571CSc1tLlSLJMYrzKHUq3IIrxpe3HekmQpkltZCyA4z3qzHqcwTALKfVTVwhSOakt5Bbb/DjQl1xkrnFVlrh7qkwWO9gl0tLrVrlIFHLHJY8ADz5rVz9QW+iTXUXTibWlj8J5j3Axhtv19aysMjRklGKnGOOKQHmodjrdqeb+CMZUmNlmb9efw6J/cc8+dNYUpakycACikIkC8GvKOKcO9KvfgedOnsmkUoHlUgHNO25p09k1RzUsY5rypzUoGDipBOAm44pwAHFLjB570nJ71JOU489himMfLNKTTSBmkoEpvf6U9TxSAU4D2pKCUJv49a7Ba6Y1hotiICc+EGJrkK/SumdIdRXGuS2mkNCN6rgyf5aplBcLBFUzmtcbozZafPcOrTZ2+Va+ws1h2rtwfKry2kFlEFyp2jGaoPfP42FAC+RFCP0xhabGlxRSeYQxYzg4oXFdGSUgHnNDr7UGnk2R8+povolj8ytJye5NA2LsowEA2CP2BKRljnJFLcXAEirnvyas7UEbuW2xxrk0MsFN3cKFBZnbCihveJ8EVYtaPFGbfVbfpzTLzX9TO2C1U+Eh/jfyAr5d6h1y76k1i71PUHLTXMhY5/hHkB9BXUfjl1D/wBZa9N2bfuLFQ9xj+KQ/wBq42eWrb4dThjTM7d3osbiE+pwiGzfX+E3FSIhGDilUYqdADjNbIWSEiqT5d6mRCKci9q3PSvw21bqVFmRRa2x/wDEk8/oKtGFNrS7ZYpF554qdEwa67N8DLhI82+pRvJ6MvFYTX+k9S6an8PUoCqk4WReVapgg7KZYW7oCOKsRnBpBHnPFe2lc4qwYTbIlbyjPNGbWQKRz3rNwucjnmilu7Nt86Ia5XNdZaaF1OCDmiVvtJGScigVs21aIW04X5m9OKsuiA9FRMUBC9qjWVgQSc1U8fIJznPlT0kJ44xVRymLrovDcYNEIbgEjnFZ5LgJ3GasJdDHytg+9VFt1HUtDLqcVlC80zhY4xknNYpfjJ1dqF9JYdFSyxxK2DJnOPpmhHxFv5oenysLEGRgpIov0JYRaLo0BQDxZV3M3nQUkXaO0clWXuLrA2QPXdO676u1CNOobu4usnl5JCyqPYdhX0t8LertL+GnS1tpFnYkzDLTSqAN7HuSfM1zNb8kjNPF6oySeapdQRPFiFId2/iu36x8a7aaxmSaw8SIqQyuRyK+bb/9q3uu3GpdEmbQYpSSw3nB/DtR+a+Ru/P1qtJqRUbRwMdqnHQwx7BIlZ3TeqtV0bV57TrG7adJRmOdu1H5tZtJk3RXcRB7HdQjWoLLWbZo9QQFFGd3mK5JDot3qWq3FpokzfZo2xvJOBVpBisALqouLVverer4dLspVtJVedhjAPaufdKaQ/UOofa7xM26HJJ/iNGovhzJJIr6hdmQA/Mo862Vna2+nWwtrRAiL7d6QifK8OeLAckwu43KY6RW6gQRoir2AFCr+3hvVZbqJXBGCSOaKzhSp570Jmf9POjiBaysK5frukrod8fDx4MnK0Z6c16K1iNvMcRnlW9Ks9XaTLqMKyw/M0fdawySvbMYyNpB5BrEl/8AGm1AWCoBMbsLrEN1b3KhoZVb8awXVtolvqPiRsCJeSAc4NUEvwOEdozjyNVJ5C865kMh9zmlPVNmZayT3lwtZevkKxRMgO3zpLmV90D4zgAbsVajmWeBoG4I7VJpYjLPb3K5B4BPlWO8ZuptFzYc1XvC6GM/MyMPmqaK1eFknQDYDkj0q2ArGSzkIZcYU+YqC2guLZSrHeoNRYQcK0tN7rZdM3nivJaF1MM3Ksf4W9KvSwukxjY4I7nyxWKt5pbC4E1sOD3U+VLN1BqGJ4mk5fzrRoZjTucx3u8vNEyTtMYv7w9FP1BOl1dhEYMsXHFeoLBMCjfNl/4s9zXqUs4LrlZwBflYz6V4CvYrwqhZqdil8uabml8qdJexXhXqUUySTFKK9ThTpJMYr1L65pKSS9TgB5030pwPvSSSn2pKTPNLmkkk5zXv516vUkkteBpDV/R7H7ffRxMCIx8zn2FO0FxsE4FzZarpzFvYxeKOFy+Pc9s1TvtTN1HPczkfM/hRgfxDPNXrk7JZILf5UVOwHbPH51UuIYbG1iXZ4sqcKMZwfX61rOu1ukbBFm9rITPDI7LFbqqRoMZNRx2EkDE3T5UjIIGavxPLLkmMICf4jzS3MgQYJdwPJeBQhA3UdI3QqSzdyfDPA8/apI7GPaNzfMfXFP8AFmlIihiOwcYHOat21mc75IHIXzLedQDQSogAlU49LLn76r9BnNEU023ieMMSQwIbI86iuJsOqwruYn+HmnTWs8ybHBjL8nyqVgOSkAByVw2ltAhIiVmGMkDNW7fDxABVUAnAIwcetVdPtnjiEZ8QSHzfzqX9nX8W6WKVJowuRERgn19amMclaDbYKW3t1in8SLfHuBHyORjNFbbUXgPhwlz4pHjKTndgdz6VRsWXZklkIOXTGCD7g/0qxdxxzwCQSfNn/wArfQ4qwYFwrm3AuFan1COXAZAiL3O3v65qnvk+YRxMc4JVeSKDTTNauwjYxof4D3qOPVXiZmgO1uzY/rVZk6p+0B3XQLPrS5sblLiDJAjSOW3c5R1UYx+VbWK003XNH/aNqsq2U7mK7tGUMbduxwfI88GuQWWvW0kqpcwhAy7GZuV+uPX3rT9O6/PpJ1OyhmWWK6hkZADgM6glT+mMeeaAlwLhaVPUZs43B+h/lDOpPh1NaRzXehu93Zp8zRyACVB5ZA7/AIVgXiZeSCK7/oOuWGuIFDm2nDK0lrK3Bx3KY5JHJAod1d0GnUCGXSl+yXluCEhcBROpy2QOwNRbJfBVU9G2Qa4vkuGMNtIScYFWr+zlsrmSC4UpLGcMp8j6VX9KvWKQRhNAOacRSgedLxn1pJrJAOaeoz35pMc0o4NSUxhPxwfWkB459KU58qUL6cnzp068q9sU8KRx5V5TkingHOByKdSASDjy5NS45HtXlXmpVQgetSUk3bjJx3pQcc088ccUmfSpJJue3fApp4PBzTmJ48qbjmkolIcUgGadg55r2PrT2Va8B+Qp4HGTTRz9aeB+NJMvDn6Ub6Z1p9A1NLpBuGNp+lBhT1/KnIuLJwSDcLqw6ys7r55b0qP8JHNRw9X2l3dLaWu7c3AY+dcv49K0/QtvDcdR2S3JAQEnnzNBupWm5JR7KqQkNAC6pY2bDb4gyTzWn09CMKg+Y8ACh89xFv2xDJH6VmupevIen7aS30x1n1CUEbgciMf3oF4Lu5HkrUa4RjW82C2etatbRMumwzIzj5pirZOfSinTNza2EsuoXbBbeziaUsfUDivmnTdfuLHUDek+M7HL7z96i2udeX+sWX2JALW1b76ofvfWrP8AT3BugHfcqscRYTrI22CFdQau+uazf6jMSXuZ2k58gTwPyxQv6U0tk+1LkDFbjQGgALDc4uJJUqnirEa5xVZeTVy2GWq0JXWs6E0BNb16GKfmCM7nz519IW9xb2sS29uUQRjART2Fcc+E8Sie9fHzADmn6Y+p23xMuY5jKbV1zk52gUPM8g2C0oQGtBI3K6DJ15p37dOkGUrdD17Ubv7O112xlsNSVZEkXCse6muZa/0QdX6ntdW0a6iwjgzANkjFdC3BFUKSSo71UyUtIyiAwuuCFwfXdEk0LU7izuM5jb5WPmvkaEMwxhRXbOu+mj1HYJfWChry3GHUd3WuOvAUYo67GU4Kkcg1sNcHi6znt0myporBhxRa0cIMHuarLGOM1OFxjBxUwbJhhEUnOfYirUc3y/MaDrLsbbnNTibHNT1J9SLifHnUyzUGWcZz3NSi4OO+PxpXS1I2k2cAH86ivb77DaSXEwyqelC/GJxzSXyNeWjwMxw4waiTYJr3Qe7ub3rILbwxGCxByXbzozpusvpc8Wl3ykY4iceYqSxItbeOGPGF44p83gTzJJKgLxnKmqww+9fKYdVqYZ125ZuPKm3FzwNh486CLeFjweKe9zu8/wBatspakUe6+U7e9U3nkkPyc4758qgE2QcHvUM5EkZiDlVbvilZK90F6n1wQWTWcDb7qf5FCHOKv9OaYuiaSkbf/qHG6Q+eTUEGi2dvdi52l5F7FjnHvRF5twJJ/Kq2tOrU5RG905LvAO7k+VNkl+XPtzUT7GwRxiq8soY47irbKV0+WUEfLzVGXkc8U5pMdgBVeWU7gAMmkVJRNgDjzoLfaJZXrFpIgHP8S0cMLkFiMVBJCy49are1rxZwup6bhY+86QWKF5LR2ZwPu1l3tLi2kDSxOgB5JFdVGVNQzW6XEbxyKrBhjkVny0THZZhQMQOy5a82ybcpwfapjcnckqj64qXU9Mks7lw6lRng0PkDwgEDvWFI0tJBVFy3dF78v4cN5bDH+LFQNqE9pIkxB8NhzntSw6mTZSQlMlhxTLaX7TZm2ukOM8NjtQowUQSD7p3RlLlb2EMmPwqG9iBjEijLr396B29zJpkzKfmjzwaLQ34mmxKMKw4ohslt1HUHix3UQgikcEfu5COPevUSl04TW2+A/OvIr1VvaXG4KmO5gtXOK8P5V6vDvRixV6n447V5R60pNJJeAzSnilFLj8adOm44rwpSM16kkkNexxSZr2aSZepKdjikpJLwpaaOK9mkknCvU0mlB4pJJa13S0Hg2kk5UZkbAJ9BWRAre6fmLSrWGIld6gnjzoulF336K6IZulhRXgabJ3M5bnzx2qvdyiHEqkFyMKMetSamzwWLLCx+ZgoPnknvQ+4j5hRctt4+vvRbziyvvY2TAdoH8QP3gOKYtwC22MADPPOcVFcIzMFDYXzwa94MUIIGQ23KgevvQpuEr3RS22S4EK5ZeAAO9OnupV8OGNRtI+YZ7UPW7I4jGD51diMToNp+c9wRz+FS1XUgbiyswhYFIEYYtyxwM8+lPjKzICg3AH0qC2uEQkuOOy5PpU5v4422yuI1Y5JC58vr/OpApwkdJVZjIroikfMg/OphdmJgYCgbB+Zm4ofNdrfBltwhjA+Znkxn8M5qgLB3mjS2Rpmk4VIcs2fYelQL7Ji62yuXV80zDL75EGNyHuKqLcTSfKk+GHYle3+tbfpz4V9QdRkKtubJT3aYYYe+0f1rpmk/8P1tHbRT6nPdXwdwGMaYRR5E7ee4xWRUcUpYDZzrnwREdLPLkCwXAobRnf8Afs0qnOFbHf1onY9JXWpzAabpt1MrsOERm/AEDBr6vu/hVqXTGkrf9AaHpUngQeNI0lqZbl2HIVd/GCO4xn0NdI6KuIX6O07UeqI7XRdVdWb980SFx3BKAAqPIDGeOaw6j+omMZqjYD5nPyR8fDru0uPyC+MrH4LdXTlmi0dooh5zuF4+lFLH4NasZc/bdNR9xDLvY9jgg/Lxg19DdVdc6DY6nE6dXw/Yc/8AUQC3E3iLn5lXzH8q57q/xN+HQuofslvfC6uZFhmu4SFVY93LbCSSQBwMgZqiDjc8/wDx36A/W/2RD6CKHf6kLI6h8OdV6eiE+p2q3NohU/b9PnEgg74ZsfMgzjlgBxVjSNbv9RuJGlhh1KzgiSK4eJtskHz43kdiDnBx9a08d7rGn6jJf6ZdSHS5FElvOrrmaM+bLzgY4KnjuDVW/wBO0bQ9Useq9EtAmg6tL9i1a0UELYzP248o2PzL6FWXyFaBqXSNJO/K3p5qcJax4acC/wC/BZL4jdCxaxoM2vaOoa7sZClyoxukQH72PMjzrhrJtPavpGxvb7QdX1G/tyL3SLu4aK6thhZBjg5H15yO45rnvxN6Gi08trnTybtGkbbIg5Nu58j7Hyo6klf7r+ex+yGr6YPvIwWI3H3XMAMinYGKeqZXilK4rUWHZMC04qOMingDvXjinT2TAPLyp2Mjil486cPbtTp0irx71Io5xxXuOfKkUhRz3p0+ykA5GKXxMEkVF4lM5NPdPdT+IGPFPT1NQgBR71IrFR7mnSTzyaZ90mkbNJk+fapXUClJFIWrxGRx2ryjnmnVacvNPBpoUg8U/ae/nTpJynB471IKjXjyp/NJOlHepoJ3t5FkhcpIpyGB7VCe/FJSSR6bqvVp4jDJePtIxxwTQhmLkknLHuSc5qID2qRfOk1rW7BSc9ztzde+le5qRU4NOCZHFTAUVGBTwhqZI/WrCw+vnUwE4ChhXzNXrdAD6UscQ24A7VIF2GrgpALefDbUhZ6q8Ehwsy4/Gur3JSe2nVFVZnjKK+Oe3rXzvZXclpcxzRnBjYGu3aRq0WpafHKjZYgbvrQdS0+8Fq0jwRpKwfw+g1jS+q7y2vFmNsxJLNnHfyrrz4C5U96EtdsvkCe2cc0+K7DEBjgUAXXN0XGzs26b3V221A2suQceXPnUWq9MaFrrGeeL7PcHu0fGaiuYd6bl/OhAv5rZyshPBoyOdzFB8TX7qSX4d6LLG0NvdSR3GPlJPc1zjV9Mm0a9ltLsfOnY+RHrWx1jqQ6ZNGxUln5zWV6j6h/5gvFuJE2EJt+taUUjn5IwgZmsYMHKCO3dqek2E+bvVeV+ceVRiTGavuhLq8Jcc0qzH8qpK2D5Uokx596e6V0Xjn3Acip/HxgqaDJLtxVjx84HnTpAlEY3WPnnk0pk3ctQ/wAXkEntThPnk9qkCnuiYlHA7VIJQfMZoWJCxzmneKQe/enumuiQn2g7T3rxlz50OD5PcinCTnmnBTq6s5PftS7t2T5VVVs4qRGGSowxPl50iU6fuLDJ4qMoT7ijOmdO3+pybVjS0j2ljNeSC3jwP8z4B79hk1prTR+jtDO/qTqLSbkogLLDeSyZY+QWOLkD/wA9ZlVxSlpDZ7rnoMn5K+OF8mQFz542BquYWL5IzXYdGu/hF1TcW+jNe3mk6lLP4SajHC4tyxJ2qyyO3l55H9Kl6r+EulaFq0unQdXWHjIePtUDxqR5fOu4fniqIuM0coy7T/7CyuED72Av5ZXHf3hxzxUMiEE+ZxW51j4d6tpthNfxvZalZQ4Ms1jdLLsBOAWXhgO3OMVjJUwxzWoyRkrdTDcJ9JG6GuCCeeajXcDkHGKsMBkk96iY7e1OlZUtRsE1G3ZJBliOD6Vz3ULKaymMNwpAzwa6cpywxQjqmxa708tEm6RDnjvWfVwCRpcNwqpGahdc7izA5IO7HlRCwvCZSgA2k85FUJYmB5BVh3Bp9uGSQHGK5xzbG6Ga4twtNNYWt6jqQEkxwaBRE2ztbXCFgp4NX7G8UyDxOStO1hcOl1EPlz8wqtrr4KJe0EawlsL77POqO37pvM16nbLeWON2HysOceVepiSDhTYSAsABTgtKBxS1pLBSE4phNPNNOKSZKp9akBqEHmnA0k4Uh47Uw0+mGnSKaeaXPNezTc0kyfnNKBTBUgpJ0hXFIRntT6TPPakko6d5Uh7mnZpkl4dxW/kG02AA4VMHHptrAxkBlJ5Gea2NxfJ4kwBwYgpGf8OBRtMQA5XMNgU+efwkAcF5FkCjz5PakvITAYwjeLnhiDznGT+GangSG7CGI7trZO4dmqOd0Mt0yn5GGM/2/LFGEYurQqUduqrGWPY5K+p9/aq02Gc+IcZ5xT57plZUIHC4JoZ43LE5AJ/Gg3uGyYkDCIosYztKjGPPg00TtG+Rw3qBQ4zrkbgRx6Uhcuu+Hdkeo4/OqdSjq6Iz4yy8M4ViTyPI1QuZBIzRhHc+YHPFNjlEyYlGH4+6PL1qxbbFG6O3IJ4Mjnn/AEFPe6Yuuo9M0ifUryKCzCq0rYJzyPU49hXeOiotO0Lp2SWytxJellUHAEjDnJJPl6/yrlvSWvQ6V1LYS6hiW2V9sqAgFlPB5+ldb6M06Wa91TRrZoJ4yTKLiR8r4QGVYD+IkEEVhcVdZoF8DJWhQgB2N1dv4YoLKXqHXtRu9OgUpEwtgWaRiCVAAIGF7kn1881YH/Ena9L6f9l0HTVgIO5p538Z5GI5Jzx+lM1Ky1fq/pHWOn1jTNnbtcWWyIqxMY5Y892ByR7V87WFutu++dTJcL/FL2U+w8qyY6NleS2Q4HIdOS0nTPgtoG/MrsF/8d+t+pCGjvX06zYfKZHIUjywvn+VANWutR1KNf2hrtxdPIAfkHH05zWZSUeGS0skxA8+fPmj+mXSOsUDEbUHfP6/Wtun4RRQ+7GLqbZ5XiznH98lmrjR5TvZtQnJPbKDP40BvdNmsQl1Hc+MY2yYyvNdHuxtViFBIO0knnNCWs0vbkWyMiu453jAFHuhijGBZCTQNIwtx8KuvRdWUWh3tyLe2nYiCcru+zSNxnHnn09cV1y3jg6dvJ7TV2E2nX0BgvYN53zxH+MYHDg4I9CK5J0X030Z0xL9o6unmcuzkLv2qjgZX5RkkE+eDithqXxk6Qtrq3GhaNcancoCsg8IMjqeD3yTkew79wa5GUgSkRg28kVCbRjtCL+awnVem33R+rS2dteyXMDqJrS4GcTwn7rj07EEHsQR5UQtr863ZWG2aOO5gTwri0bAS5G7IPPB4OOfSt3LpFv1v0Rc+DbzRXdvcT3Gixz8zhVILQsfVkIx/nQeprkcMtvDEGmZ4TnaG2Ekk9u3f9K6Gml9ojzuEZG4t32Wxl6N0C7Ecl9pcVtHKGjMtsShjc9vl+hzyOCKyPUvwa1LSIri7026i1GzihM+B8suwHk7fPHnij+la5LpyzRN4N9HKBIksLBjgeeM9/rW00fquK9KQPIbW8gI8IuMb1PcH1B86JtIBdpU3wU0+HNsfl/BXzH4NN2gV1b4pdEw6bKNa0eMQ2k74ubde0Mh/iX/ACH9DXL3TvRTXBwuFzc8DoHljlCrDNPzxTNoXkUoOamhl4k455phBODTyCacF4xTpFRdhzTlyTxUn2d2Cnw2KsSAccHHeimn9PXl5tdYzFbnvPJ8qD3ye/4VJrS42CQBOyGAEnPNWYrdpSFRSzEgAAedbHTOhxNDHJeyskZOd0SH5ge3JHt5CtDFo9vpD403S4pJIguZbhy7sSM8KflxRLad5FzhENiJ3XNItLvZ5RFbWk88hO3bHGWOfTitLa/C7qK6jDm2hgJXOyWcBh34KjJB4rYxdcfZE8C9YRTKuF54BB8scDPuKpXPxIa3VGg8PlgEljJLL659RVnZwMF3uVwp22yh1r8Jrt4fGudQiRAxV1ht5JiuMew45/nRaP4baBDB4st3qGo7G+dLbZG34ghsD3oPqHxLurnENzJKJBxjGCwPY+lD49d1S8ZLmBpWnkcoGZiGyuMk57gDv+oqp9VRwq1lM1xsBdapdC6FE0kM2n61bgtlN96u8D0/7eMH8aJxfDfoLVv/APC69q63HnaTJEZQf8vADj6c+1YfXtUju9NjdtQt7m/MhZkjX5dvK43eZOFODisnP1NJBDDH4wkn3ZY5yVHYA/z9qEFfTye4FdJTsh/3Gj9+66/J8GNMdnS06leKfOEhubMfMQMkBg2N3+U4PtQ1/g7qF5pLXnTt7bavcQSMLy2B8GWFeNpKPg98g+XagHSHXf7Rvxa6/PdTl4/CSYMS0ajkZPdgCB3zwSKOL1/L0j1Tpuo2twt3JCzqGikwtxCcjafPHJHPoPSqfbonSGO1j6q4UVO6HtRsceIWS1bo/WdEtlutVsJba3Mnh72wQG74ODx7Z70EZceVd11D4kaVNrMEtpBbWMN999ZBvhckDKSoeNu4eQ4BzU+rfDbpnqhPtWhQPoFxcRAxp45e3WfcVZGBBKgMvDA4O4VaKiM6SDuh5OGvBIjzZcDHanLWh6i6Q1Xpa/ksNY0+4trhM8MhwwHmCOCPcUBIwe1EhZDmFpsQnjHFTIRjmq68n0FSj9KkCoqyuB5cVKvOD3qAfdxmpI8/gKtBTq2h4pW78VWknxwKaJST+FSunVtXGcCtd0brDWd2tvK37qXgexrDo/PvV+zuSksb8gqwNIgOFipxvLHXC7iX2vtPY9jXpoiE3xnkUJi1KO7soZo5FICDOTVyw1SK7XEbK+3vzWS5m/gtxrgbK5ZasM+HNx9auTWcV6pCEZYcGs7rMRhhkuYQSVXOBWVtetruE8LnHvVkLHOyFCSRrMOVTqUXttqL2t8c+H9z3FBJJcDNXtV1abVbxri6Pznj6ULdd3CnNbIwFkPN3EpDLnikJJNMZdpyO9ICfOnVRUysQadknJxUaHPetBo+iWl3bvd6zqsWk2YJVGaFpXkYdwqr/Mmqpp46dmuQ2CsjY6Q2aEFU8/N2q3HBJIC8aM4HJKqTijral0RoLRzwvrGtzpggGGKCPPuDuNH7v/iWvdLsbSDp7Rha3dysokledm+TIChVACgYznjzrGl4wNQEDNXmdP2KKFO1ovI631WAZvm75/GpYvFnIjgjeRieAilj+lDeqvifrPUV4l7fQ6TazonhlorSNCQPNsdz70B/561e1dvF6oZI3wGit5G24+i4FEniYDAdOen82+yGLRq8F0gdOawluZ5rCa3gUZaSceEoH1bFUWeygR5LrWNPiSP722Yyke2EBrm+v9d2l/bJax/apIoyCWeQlnPmee2azM/UkLQrFDaY5JZ2kJL57AgcYGKHbxKoeL6QP3zTSGJhsDf98l1+bqXQYW229/c6i/kltZkA/ixH8q1mlah034inUtD6kuYmCBPmSENIRlgSV+VRzz548q+cLXqq+sH36c/2WQDG6MYIH1qtcdQareOzz3tzIzfeLSnmhZ6itmw1+kJ4qiFmXC5X0jdfFbQNKv7mPRuhNPu7VSohmvLuWQ+5O4hWBPsBQHVfj51SRImk3OjdNwHlU0y1ijdMf51Gc18/u88xzI5b/wAxzXlRv4moPsC7/ccXeZJ+hNvomdWOPui3y/F/qup3fxDOszO3UeuX+qMYvle43PhgRx38/X2FBbrrazRk8KOZ1UYGMAAVjYdPmuiRbxPJgZJAqAoO20/lSFMwG6Z1VMW5HxXVNP1DM9ldw42hkdWXDEZIPkcE+1fS9s8+owaK96n2me9tbaGKNVyzuyhQo9Se+frXyj0zC66VZupGxXPBP+Y19M6jb3s/RvTV3ooCahZW9vdQrv2lymdy58sjI/HmuX421gaxrjYF1l1nAXP1Pc0XOm488LY6BpUWj6yIXjR45YJLd1LBg6urDuDg964TdMS3fyrvWg3sN9e6QY43imdx4iuy8M2PlyCRxwM+fNcCuQyuQfLjNbf9FSSOjnD97t8eqM421oewgcvLmqT+Z86jUbzUkseOScZqNHCEZ5r0QrmbLwTaKcrDGD+te3BiQPwqNm5PFRSWL6us0huhJGMCQeVZ0SbUGa3vUGmvqFsrxD50/lWIMHDowwVNc9Vx6ZCbYKCkBD7hTJFuiMkfJ88GjEG2/wBPaEH51XtQvSgVkAk5Q96sbxYaqACfCk8qyiLFXMNhfkcL2nS+HE0UgztODXqc6rFqckfZJeVzXqkXEbJ2t5dFicV6l7ikNaSxE0nmkpfP2pCKZRTSOacKSlWknTx25rxWlHal4p06iK96QipDTDTJki1L5VGBipBSSC9XiKXtSHtTp0wivClIr1MmXl70dWMySafcM24SgI4HnjsP0oHitH09EZhFuTcsM28n0wP70RALusrGC+EekiWwiYElZDySOME0Eu5S0cioAACqkg45FFtTlEgyxIUtk5POazWoTLHblIRht2SQO1HTOthXudZV5JgGOWDfQVC84UZZQT7moF8V+VHIGWJ96QqwbHJY+1ZxcSh9Sk2NNtk2kccY/nT49sb+GxO0N27UXsNPmkUfasQIOACuWP4f3o2ltZWyhoAVcceMRlu30wKjdo2RcdI94ucITbaHeTL40UBWEch3yBj6d6vNY2kClZ5GnkwCAp2pV43ZZnWO48UyHPy4yD9KoTKGI3AhiORupXujDTxxjGfNZ7Vv+8otyFVTuXb7V134adTNA+n6pFL+9tCILlSc/uicKcduCSPxFcouLfG9mHPbv+lX+jNSgs9VW0u2K21ycMw5x7/79Kzq2ESxkFDRPMUupfX/AFHby2NrF1HbSo1qi74pYlZ2ZgSWB+ZRt257+p4r52+I3TX7K19dQ0iMyaTq48e3LD7rfxIfcHP5GuiaNb3/AFZoZ0NtWuLG9tY2gEOTtlVmBw5UkEce/fzotq3Teoar0hc9N3oin1LT1Nxa3cKqqbx3jwD94Acn3PnXNUkvsThqOxsfLr91vSN9oOBvkefRfPlxaXNoVFxH9mbdgqz4b8s0Qt0l8A+DdCGQnCNsBHfzB8qEbi07SS4e5B2uXHKkcY/CrkciErvkYYGCAe/+ldu0rOYQCtVqVmbizhnW4ctFy3hgL4hx2I96C3lq4ZJUdopkThu+QfIiitjNLcRsYwwIUKiuuOPKq+oSLGzCa5ghGMY3A4Oe3+tScGuFijHhrm3Kw+q22q3DtJJOLjHmCePwo/8ACnqGfp3W1usKZ4XBKSKGWQZ5Ug+RFOWRZfkiw+eCq8nH0qax6E13VL6OfS9NmSJjtZ3BRf1rLqYohEReyzCwtkD2ZX1xfarZpo+mXOkB7n7SnjW7K2TEPLOOxBHYDvXHfiLpsNhqEWrrA0VlqTM0ip9yK5HLpjyzkOPZsfw1f0PRNc0vRU02S7VY7ff4Py7TGzD5sMDk54/pWoh0uXqzSdY0W/t1Sd7Ca+jSNt2yS3VpFYZ8mQMvP+OsaiIpJA69wcFbJlLtxZcZNut00NxYusU8APh7FzxjsQOTn2rQaLJH1HGbOdVt9SQKEkifYpA4HHkff865dcdYLZMW0+2C5+6zsMYx6Af1qsvXmoq3iiSFZwcqyIM4xyCfTtXXh7OSFNXG12/mu/WCugudI1ELdOm5JkkXl18wfT8axOvfCpWdn6cuCGxu+yXJwR7K/b8D+dYGH4hdTXl4stlcym7C7dqRBiV8mHGcjt9K6V0n8Q+rdJdpNRe0lhbY08ElsszMQSRnGMDnvnNP7/uNUjU0840vvhcr1PTLrSrlrbULeS2nUZKSLg49fpUUFhcSsBFbyuWXcAqE5HrXX+r+p7frG6hlvtIs0EDZjEaEHHmC2e3tQeXUYljVSipB28GNjt/T/SiY4CRdxss+SNgedBuFkrDpK+uwzy+BbRqSCZZQDkf5Rk/pRO26ZsFcx3byzsrLu8LjHHbJH9qv3V9aW8CRSxovH3FXLZ9SKXS5jdCSa8kit7TIATJZiP8AE2B+Q+tXiOJptuotYL2Vy0toLFkFhp0cTgZHh5llP1JOBxx386WCeKSUyzSPHMR8luw3sPL0wvbuBTm1jSrCAvaXCsxP31XIAxyB3/KsHrHUjyzKlqT4a42MVwfyppKhkI3RFtIuVubjqfSrUDdNcTXC4OTkH8cH+dZ7U+tZWBCSlYh8oDYDEe+B3rGPNJPMzzSbY1/7jk8E+nvVS4voTK7RKX5+UNyMVly8RkdhifVYXOEcu7y61OQuAwHG55OABjzNVfHtbaVZJZPGCKSsQ7Fs8bv5n8qCT6hcXTHxJS2TnHln6VDySN2SPrWa8ySe+VHt2N9wX8/wiR1EB9+3nOcLwBjt/vilm126ljWKNtiKCNo9+9DQFYhalA24CZyfbtUDGzmFATS5sbJWuJXXDsdvfGcCmKDngCpVjIGcfMfMmnxx4Gc8eealcDZMGlxyljlniVhE2wsMHAH86SO4miuEuPEPixnKk84pjPuYqvOO9M2FiM/d86VgnJIwCcJ8l3PO4JbOPu89q6hoXxGn0zpdLW5uXWaCJoIgsvLo8iucj0BQAH/Ma5mVRBwMn1qHO7I2YWqpImzWB5G6IgqH0xJBuSLL6g6X+J8fWHR81vrsrXNzplmReQu/F3ZlgvDdxIuchh5cHNZLr/4aTdKwW2saRI+o9NX4DWt2R8yMRnw5AOzD17GuMWly9tv8IspddrEHy9K+mPh98TbXWOkNR6d6xRbyyllto8RrnCOyRgLj+NRls+opjVSUZB95pPyvb7/haLGs4hHofhwGD1/QuGbCAc0q8CtH1j01N0n1Ff6RcEObZ/3cgHEkZ5Rx7FSDWcIPtXRse17Q5uQVzj2GNxadwpEbnI8qmEpA5xVbO2vOR69quBsq1KWyTXt47etV8sRxXucZpXTK2jZ5FWY3I9aoRMcirqNgeVSBThEoL+eKMqjsqnyzVzT9Vn09t8DkZPIoQrccU9WNSwcKwOIK279cySWMkBiHiOu3caywk9+aqFu9eLduaTAGYCm+Rz/eVtnBXFRbwrZquXwcA5Ne5PJq26qUrvgUiZJ45qLfk4Papo2weKkCkpIzjuM0RvLcXFpYxq+wsjcnJAO444HaqCEjnGK0Fpa34/ZN3ZRhlDOd+eF2nnNYHHZAylBJtn7FaFAwvkIAvj7hca1DrK9Mk8UEcUIViuQMk1nLjU7y8lUyyOzDhcHGM+VG7fTG1vVPs8BXxpHYsW4CgHJJ9q00XROg2ZEl1f3tw44PhIqKG9s5NAxRtAuAqG01TV5Bx4my5m0kpcqzHPnmpUhLjJJJ+ldXi0rpW3lVodLubyVvveNc5yfoorRWGmXEwUaL0O0mOd5tJJMj1yeKJ0q9nB3E96QfC5+y4Utm7HCxO59ADROy6W1m9YCy0e8mz/hgY/0ruFvYdXK58PTrXS0Uc+I0Ntj8yDTrjTdTkVDqfUunQSHkgTSysR/6VI/WlpRrOCs3Jd8repXKD0Br99I9xJp8VjGTyHmSMD8C2aup8M3iK/b9XsIsgEhJDIR/7QR+tbZtJ0hZ83uuXc7HO77PaBQPxZv6VqtM6c6O1XQr+W0TWVvLCPxjJ46OZAPvAJtA4HP6ZpBoCMj4TCT7tz4uH2XL4ehtBttv2vU7mcnsIrfAb6Fm/pR7UPh5o0GnWl3o1zLC00hiJu41ZVbGVBK8jIB9e1EZujplgTUNClTW7Q4cGNtsijv80Z5/LNEdDkg6isdS0G5jMc1xE3gMTgpMvzIfbkY9eae1shHx0UDAWOiAJGN/Vc9udMvdBuIxqMLKufkkX5o2+hHH9az+uWUNnfbo1BtLwF4yBwj+a/n/ADrZ2eo3djZb1lL2xG2WKQBlz5gisr1VqcN9pcQgtI7UJLkBAeTjvyeM+lWG2lYtXHG2IkHxF/38KvpV9eQQrbQ3Biijl+XEYJAbk84z3rtVtrnUfSdy9hDPa3trahvCW7g3EbsMV3KVPPnXA9EdppCd2CZVxnsK7/1TF4etTeJcR3UuIlkaEghn8NAx9Mbiea5jisMUjmMc0EG528vylwiR4D3tJFrc/Naboz4gtc65areaKsDQRSXam1uzsYRqXI2sp77cd6wtxO7sWYDJ8qOdC2w/5ohRiGK2lwgVj/8AacYzWec7sEelbf8ATlPFT9qGc9PMnr1RdbPJLpLykz4mQe9OMCqMjJNRqGD5/Snu+RjPP1rsLrM3UZAxzSDB8qZKdq5PemrOMjPnUSQmVlQAcHtXPdethbalMqdic1uxKGPBwKx/URie8fw23HHPsazqyxYqZgC1C7Q7VB9aWfN1ewnIG04xTbVGEPvnIpLWVftu1l5J4zXPPFnXVbfdARy8tkmVJU+Vk4B9a9VV7l7WRo5QGGcivVQ0uIwiXab5WBDcV4H1phNKDWwudunY44pMUoIpR3pJ0mKULSinY4pJJp4FNzinkUwjvSSSUhpc17FMmXqUHypOeaXFJOnDtxXs14Up/SnSTe9ex6UuK9TJJQM1ttCiWy0l3YbWdNzE9z6fpWKUZP1rdXQCxWNumdip83uTjbRtMMlytZjKFaxNI9rwwVgRs/y+v8jWbnmMsO5iUywAHrR6+WS4uGSBDJJyoCjz9aSDS4rB4jcqs7kszA8qmB+pz+FNKSSptidK7Cp6bp7TiMs/2eKRuHcZLe4Hn/Ki8QgtCfssewgczMAzt/QfhVVblizSyfNJ2G7y+lRMr3DgBzj0Wg3OJwFoxxsiF2i5RAtuQEMCSOWPlVRrl4m4kkDZ7KPL6dsU7w0h2hfmZxzjPFT28SfLjDuw5LdhUALK8kvwrUEkPho8jL4uMAkenbOO9MuVmaMtEpcgcKrY/KpY40VFKYL55xztx+Ne8TPG7dkEEDyqwJFuLFAriG6m+/Esaeu7J/L/AFoZdQNFIJIxtdMYIHmK1EsZJ/dsMZ4BzQ65tzIGzwfQ1FzQVnyxro3RXU8qx2WpW0oSa2YRSqGwxU9mx54PH5V1zStWTS9VW8u7a7me6QvGY4xtkUkAAFuBj29a+ZOmNVbQ9QMbZ8KbKkeoPDL+IrvPR2s2N7G2k6nOkhgk2W0owrlCc98/p9RXL10PZv12xz8lpUcuoaScrGfE/p220jqP7bpf/U6dqS/aI5IRuUEnk5HBGQefUGsva6JrGon/AOkabc3TH/tkoQPzPlXarrozVdP0+JrDp9tZlEiRB/FxkHOCckhF+uAM+VXNH0uPStON1qGr23T9/JEzy2sFyJGHfjGSC3sexq9nEuygDWEG2P0KToHOkN8XyuVab8K+pNQ3vrd8tlEM74YO/A7fX8KJaj0Lo3S89it3pT3cMwRXur+RmCuwzjap4A+la22656f6SWdlvbrWJHG6JpFEbICBuzktz+B9fOs5qXx1dYPB0zT7NX2BGuLuETSt/iPzfKM+gH51U2oqZnXsSPkoPbDG3Jz45Xauk+lun7npi31bTbGwhRlIPzBEVlbByT+f44oL1B1Jb6TG1tLrUFjD4hZVRzJs4zkL5jkgD69q+Z9W+ImqXkccLXr+EihI4YjtVAOwCjgfhQ63XVdZOFt5NnnJO21R/WlHw6aR1yfumdXMtpYLld71D4rdOW1ws+nx3N1dIuGeWQKjAZx8oHuay8HxfvU1O/mt8xCexkth4eFAVvLJ55/3xXOj0hIFDvq9vGxxvjSNnYHHl2zR7SOmUiUiGzuL0HB8aclFJP8AlH9a1Y+DB5s/ZUirnJwLIVpug6R4bPqJzFjEgeX05z2P6Yq3LadNFR9h00SBO5GTnj04yM+dFNS6Wv7xgkYiQkn5YjjYPQk+tFdL0FtEszDC/wBoklI3lVwocc4DYJ/Dsa6dsdsaUKGG9rIRpU9vGQItLYwxp9xGEYzntgA1YiiZpTKEdA5Od5wq8cDn0GP0rQ3ly9vZBru7+xrgs6LgZUjjyyPTvQCLUjeENZRtMF48WRslR+J7D6VZhvNXWthX4lsbGAS3hluGwSFDY3ein/ePeqkkzyxIjfZ7OKfLRxrgEr3+950R1TUdNs7CWCRI5S5yRvHDd+/n+NYPWOqJbtcl8LGflXbgnyyD5VXJO2MZVpFlq9RvbO2hEXhRSqv3I5X27vxHbNYfUdSf5ltisIXJAh4Ufqc/Umhk988kZaaUAcDLHgChNxqcagx2ygjOWdh97/SsyWqdJhoUHva3dE4blljaWeTw0ZyR/oKozahuOIF7dmI5oc920zZclj70zxT5ZFAlpcbuVBqMWarUk8kuBISQO1IdvlVbxPXJ+tKMHt3p7WVOu6tA7R8q59/Sn54+Y/hVVd3YHj608rxwSKaymHFTg7SNnf3p6jPLNUEQ3HkjIqQoAAQe/kKaysBKkZgCCrZ/Gp0y64Oar2ucsMDd6mrQ7kFvyqJCtYbi6VQQcjhqaTtwByfQV4Y4yc0uVU8qeKZWnZewCGzlcetNO0AMWpGcHgfhmkEIC5PBz2qSrvnCTfIykQoQSe5o509rM2janZ3hyEtp1mEYbALL2J+lCApyORxT42Qy7SeceVM9oe0tIwrI3OjcHA5X0/8AEqew63+H+n9VWS+LcWEyWjThMF4HUlQ2P8LggH0auEM2DkCuw/B/VLS/6Mu+kLweK+smZVBBHhhU3K/0DKBx61x+cYkZV/hJFR4I8tifTH/gcX6Hb7rQ4vGC5k4t3xfHXF/VN37hzTJGAAr23AqInnmuhuufKdu/OpUbPvUIGakUkGldRVhOwqzGue1VkwcelWoW2tzVgUwrKqQMVIFPpnNHOlOmLjqu/FpaXFnZ4Xc815MI40H15JPsATWnbovpbSi6631fvkSQIY7HTXbcfUNIUyPfFBT8Qpad+h7+903P0RLKeSQamtwuf7D3FeMZ2+dbi+/5CT7XBpx125aC4eGOfxIgH2tjcRt4z3wO2R3ocus9PxWkpstA+0SDcoe9vnfaR5lU2D3oV3GKdvIn4flWCleeiywjAOT+tWYbG6vWCWVtPct5LFEzn9BRm06u1G2V2s9L0qyIX92YLBGbt3BcMffNObq7qDUkjW51m+jjIyUNyUHHYEKQM0NJxwNF2s+Z/wAqbKMnc/RMg6B6gnUO2ly2yEgb7plt157cyEd6nuOjxpIkbWNb0e1aMAmGO68eRuM4AjDDP1IFA73UNOj3tqGpW8coOCXm3EY+hyeKzuo9X6Vu22zS3AAAzHEefx+tDs4vVzus1th5H12Vj6eGEd52fMLaP1R0hZIGg0bUtT54NzeiIH1+VFBH51p/h/190TqOqCy6z6Ls5LYbUjjSWZg25wCMl8ggMWzyOMedcq0qwtdR1EHVpJodNi2+M8G0OA2eRkH09PyqvpMCWevMLW5aeOG4Kxzfd3KHGGx5Zx2pSu7dtnuJIzv+hVNc5jhbAOP3mvoiXpLoSw1G7ksuhbaJPF8PFvfTxs6nJXgueDig3VEFjZPZSdHdHWccUqN4sVzGk5icEYO98cHPY9sHmtwZVXqOSy1FiA0DSRspCh2D8gkjnAI4GMbs+VY34oyaRaRaadUsPtZzIkIW4aJVxjk7e/GPSuS4XxWplro4HuuHX9D+F6A+hgggL48W+XLz9FmZ7vq2Nsx6hpOkptziO6t4io9MJzn2qjLdXbbjqvXMIbHIgE1wxHpkhR+tBm6msLbEdnoOnBs5DyCSYj8HYitZ0VqSdRveaVqFlpkrzW7i23WMZAfBIGQuRzjsa9BtdZzX63aWvN/M/wALMSHQPDYXWo6vfMPJBHCrE/XcfxrQ9KaXoGuw31gdEne7aMvaSfb33gqCdp8jnt24oBY2Oia6HGnSjRdUQ7HtLnc0Jb/I/LLn0OfrVyw+29I6nC+pW8lttYFJAS0bc9w68H86iLEYSjsHAvAt8/VJZ6Lp+rxeN0xdmeXbk2F5tilDegb7r/8A4/SrXS95L0/1BFDqkb2ZJ2SwzRFflPGMdz9aB9caZ+wusriawbZY6lGL2DC4wJOWA+jZx7EVYj6/u1s4LK6gg1mFDhY7xd20eqv95fwNVghO2Rsb84LfkfuoLuO56A6k1DTrWaS3EMuYgCcNE3zJ+hH5VoYutrbUr+3OpafbXl/vXw7tV8J1PbJK4LAeh71lOvJ5brXbe5kmVxJaIFJB+4Cdg8ycAgEk1UsLdIZ1kB38gkk/7xVTXam6gkJHQSmJvugrPaqsq6tfwSFQouWJA8yTn8qEa8VNgSMfe4ov1BIw6i1DyK3LA47UH1lC2mO7eb/0q1hvGCubrLAygcroPpDkB8Z+8PPvX0d1BbpHdxERiIyWVtIF9f3S/wBq+cNJIUOfcV9F9QxCC9ttjtLGbCzkDSDlt0Cf3/SsXiJ78fx+yq4P7knw+6JfD2eGLrK2JwFaCdQe+Mxtj+dZMyDaM98VqehJjZ9aadHJmRUZo0C+RcEZH44NY55CQAe2K1uBOOqX/wCv/wCkfVW0t+KnkkO3I8qqNK3iZzTy/wAuD2qCTLfd7CuoLlnXUniBjg1HIMHKnFRAMG5p31qvUm3Tl3d+5rKa5Ebe8dmGFk5BrWpwaH63Zi8s2+XLpyDQtQ3WzHJVvbcLNRzxiAEDlaqCJpZmng7LTvBZYWxwccirWiRlgVI+WsB4JVbckAplkz3t4FlHPoa9U0o+yaijDtnyr1CuJHuoyLTY691g6XtSUorZXMpw5py00A+dOApJ05acc0gGK9TqS9nIph706mmkmTTSikIpQKZMlxS4rwzThmnTrwHNLXh+VepJ0lLivUtMkn2+PHiDdi4z+dbK8ikvL1vDHJTKjOACD3rFxqzuoQEsSAoHma6P4f2VVMnyfuSZT6EjgZ/OjICA0oqniMp8FSsnj0+2viir4xztlPHOecDyHeg8j7oRKMneMAdv9+tT6gC1upUhVY7cZ8s8/wA6gm+WLwosAebEZIGe/wCWKreScLT2GkbBRmJBEplO0YzjP5UhlRDttjxjnjOKayGUAkM3n83OafHE0ZzIBjvgjvVFk2eSSMMWb7zDscjipgFWMlhnI9MfjUQdjJ3OB28qmWZAd0rLx74AFMU7SCnQzI0bNyVHOV5A5x3q1DHDIp+fDMecHAH40JutUgjz4MkUjf4c8UDuNVmbKrKyIf4Yzj8KjdUPmbHvlay5khs2DXE6bfMK+W7elBLzX4mZvAtsn/8Ackb9cCg8drcz8qhUHzaikPTjSIWmkYqvJxwBTgOdsEE+oc/DQhM2pTTSK7N8ynICDGDWqtde8RFntpPDmA+ZTzz9KHjRVGAkZAPYngU+LpV5mBaXYM9wKrkpu13VTHSNNwjX/P8ArEPC3bfd28vxj6ULuepLu/Y+JPJJIfJec1cj6ZsrXa1yzzHz3twTWg06xgTaLezXHAww2r+feoR8OY03sAidc0mC5Za20vVdSIEcZhU9i5JJ/AVobP4dTLsn1O6G04IEmVUn0IH9a0iWd+GC2zQxgnI2rkKp/nU0W6W5KzOZkHIdWGF47YNaUdNGzkpiJv8Ayymaf0+EhMttFarCSAZkh2L9NxAFXZdDto4kEV3DcTNkGPczKi+R4Ayc/wDzQueZLxgyGZ9oCrv7DHoBRKxs7xQJpre3RTjO9yg/POfyFGtA2AVoA2AVy0ikicpa2UM8UTcymDBIP4gCr13czxKUaYbVTmNWCZX0wPPPrVNfFSFk/aHi5bDKi4Qcc4J5/I1WRY4h47W0MET5dZPD2k58yxGfL+1TvZWWtsr6+LcSXF/OkenwMuAAxbGOAe+P1NQyXBm3GOZo42G1mO7a3+IgngVmtfvQ0n2i0v1eRwMxSguqkdiD3Gaz8vVGoo6JHcNbOCWlVZCV+uPf0oWSqbFhSb4rUXWqaM8csF2JFnRsMW54/Hj8qB6he2wUNEkc0f8AgB2lRjkg+h86zes3rXnhTTOokUYymBkZoTc30mz92GfA9e1ZclY6TDUjpYTqRG8vTJIRETHFkkqOABQu5uC//ZTPpk8VRWWSVuWJ/lVyJeN0hwPehHuO5VIPabIdLBdysWdS/wBOwqv4cgOGRvyrSwzJkKqAn6Zq4sAlbY8W7Ht2qo1JbuEvYGyZa5Y/JX7wIpVfNbN9EzzEN3HKMKozaNEx2yQmJvUHFJtXG5M7hszdis1knipVwAMflROfp6ZQXtnEg9DwaHNA8TFJlZGHkwxRDZGP90oN8MsJ74slVifLJqccLkkj1qBMLnJxTvEIx5/WpFM11lIMucqcD1qzGuFw/PvVZG3EHuPOp1cEHGAKiVe0jdTjAI2jkUocn7wqMMrEHODTwSwIzioK8OTlk3cjC4pc5OG5pqxgd8ninbtvYdvWnwpgnmnMAMjaa82UX5sAYqMeK/zHgV5kY4BOaeyYu6BIBuAyx+tSK/htlRlsdzSlsADHFKrEk5xTpAWXYPgjfR2PUOkXWquRFc3y2cQY8BSDn8MkUA6n006Lr+p6fIAGtrmSPjzAY4/Sh/QUF7q/VGiWsDlFiuEIcnAiXcCTRfrmVpusNdll4d72Ukf+o1TQt0VkmdwCfnhatW7XRMPQ2+lys87ccc1CTk+lSMaiPeugXPFPBI7U9TnApijPenY5wKSZWVIzwe1XIipHNUosjFWUODVoUgt50VN9mt9QcKGWMxu2SM4+bj6cU3quW1mms2jnBuppGiktTHgxkYYMrZ+YHJHkQQPXir0gyyR6gsrQoBGrFppAoA5B7/WsZ1Tq1np13PfR3v7Qv5FKworhhFnv24z+teeVkIfxaWwzj0C6Zkxj4ey5xn1KHSa/Jpuq6lbwWv2o/aHbeZdoGT6YqWfqTVHUrax2NgoOcIm85P1rP6PBNMXluADJI2SD50UESpjaMNjnPODWz7LCTdwuVz4qZrd02Cu6Vb631Fei3l1OcBVMjuigbVHfAHJPOMe9Qal05HFfXCQ3cmo28WCZnJTOQDggk4I7YBPbipLGx1S5ctpFpcXGFIPgxswwRzk+VWY+lOo4Q0w0a+lXu7RR+KR7kLnFMGtjkwQBbbCckvjGoEnrlAPssCZAg8NhypCgg/WkbLyfcygxkDirjybmZJN6NnkOCMH3FXktktNLbUkkgdkl8HwiTvyRkPjGCPxopz9IQ7WazhWoL7Tp9PIurhLaVI9rBjjdjjv+VA7LUYory2itXaQ7goSNCxbJ8vWhd20kiyOTuyDkY4z51sulLdB1ZowATDTxbflyMnGfwoZ47BpPmiWPM72t22C7YnxQ6S17wG1Nns5IG8REltpCY5MYxkAjHf8AOhPXXXEU1hDP0vqa3LLHI0oCkhhgdwQARnPFBur9JtNL8OODPivJI+SMZUMdp/HBrHDXktUi0u8thLBeCQZK/MpB7qfI81z/AAnh8PtDKlpI3sDbnfwXaz8QlYHU8lsgZF98W5q/b6x0/rMO/VrV9LvWA3XFgo8Jj6mE8D/0laLaHpt9Z6hb3/TdzbarDbyqwa1mxJ3842w35AiudwTWOns+2QXZRyFBQgt748vpSxXdy95HL4hRlYbEXgL9MV3OqwwsaOptYuGfD9stL1nFDp/WepJBIFhnbx4ysgYDPJGRwfqKrw9Y6vaRtHpd4yxDhlkAdXHoVPB/GhvVhZ9bKTOQyIFGBx2FU4tq8K3y7cjg8e1CxXcwFETzOjnkaw2yVpurdba+/YlxIqLuthtREG2PgZVQBgDIPFDIR4y+M5yQcEdgB6V7Xl3adojE/wDhkDB8stVC3cou0k8nB4qMWW/E+qnO89v3ujfQIx1XcuLjRt2SPsSrkjnjvn6VLpUniOivyNy59wap9SLmLR/EYZktTjB7c5H071Rsr1oxGJFK4PLD0qMX+3bz9VKV+mpJPh6BN6mj8DqbU/l+TxhwB2yBQPVyW0xjggFxk49q0fVXy9TahIxOGKHDeYKis/qozpTjGAJADz7Gpwm8TfJZleLSTAdXepQLS1z4nB7jzr6W1V1urDR5MyO37KtPndtxZlQAj6DB/LFfNOlE5k3eo/rX0zfRxW+ldPqoW4EmkQSF4xtwArFiB2B4z+HvWBxd2l0XmfRV8DFxJ5D1UHTVys3XenzMnhK08R2onbDAfdFZSQ4NH+kpHXq/R2GOLmHzxwZF4zWeuDh2B45xWxwLuukHg37oqrNwD4n7KJ5e5FRpPzivBgc5FNI9BiunJWaVJuDEc08BSM5quODUink4zUSU4UwOBTLmYRW0rYz8tezgVFdMogcyDK4qtzsFSOyzEcRuEkYnB70y0nFvIIlGGqfcoVihwDwBUem232i6Mjn7vasGQ5sqG3uLKSeNp5lLAhq9VzVC0bxmMDI7mvUMHgCwVzgAcrmNKK9Xux9K1VzieDzTu9MHepAKdSC8KcTSUmadJLSYrwpc5NJJMIyTS14j86Q0yZOUU7A86Ypp3eknCcKQ17t2r2adOvUtJ2r1MkjvTVqGvEuJlBjRtozwNxHf8K2eolJbGURoFXeOT3OOwz+FBtAgV9BRiAHSbeGx357H8BRC4drmBVgcKiSDcNvBXBFHxt0s81vQMDIvNCLiJpPs6DDlpNxbyXAGT+uBTJ1zI6KAO24j88n9KvzEj92mCVAGQR2oexwwRASWGW55wKqdhSNgvNsHKjEaD04qrI0rMwdfDA77jUN9qkNkFT/uOGB2A8DHkazt7qlxeSEyN3PCr2oZzgEJLO1mEYudWhg3LD+8ftnHAoNd6hNdkCVs44VVFLZ6dNe8k7I84zjvR2y0qKJ0SCLxZifvEcD8aYMc9Z7pZJPAINbaTc3JXI8NW7etHLPRIoQHZScdyR3NG4LFgfvIjH7xJ86tLBuXLFyo4HynH5UU2INTtj6oekcUKqfBZn8uarg3MveNkiAxsWjMUc7IwmKb2IG8j7o+vlU1lYrG5kuS07jnAf5B+H/zVmklWaboVbWt1KQiqI1AyMvhfxq19hu2kBh3y54O0cA/zozMJrh/ChjCL2DkDGfQU2SyKQ77y5kRIzjYh4PrnHBqWiwUg1DYIESUG4xcS8ELjIzRcSHBZGEcnbJ9Ce2B3qta200kWbWMQxbfmlYZY/TNPOlyzN4s1xi3HALoAD7D1PvipgEDCm0EK/FfhJWaBDKqLjL4AJz5V6e+hYiKO0Ze5cg4Gc8n/wCMVVjZbVpFt4zPKoGw+p/oKjjtNSuraW4aeOM4JeA/IAOxwRk05Nlbc7IiuqMzmHTljj3AZ2De/vkntQ3Ub7V4L4wyRtsyB4xORn0JP3aAQdVzaW/hJBHuQ7T2wSPM1686hk1UGSXxN5+UssmAf6mhJKuNrd1JgL8XyjzdUi0XwHhEeMEMw7ev1NUJ+ppNQDRPcMMghhjiszcXiQoDPMHI/ib7woTPq+5QlsvAOdx9ay31UsuG7K4vbF7x+CPXNysLNiQMF7HtmhM96ZnGPmIXaCOBVBHeU5lcsx7A1dEfhsqqDuIySaEIse8blIPMg7osEwI8rASE8flVqOADgc+nFSW9q0jYz+NE0sSkY8PBOcEdz9aHklAwiooCc2QptLWY5QbG75A71Vmge3lAlXAH3fMNWvt9MmK5ALD1xnFTS6N9oiKSpu4yOMEUMKsNNibhFmgLm3aLFZGzVpptwGOa0lnYyuQCAvrzVWGyewcxuuDk7Wx3ojpi/aZpA27crYwO/wCdNM8vF27KVMzsyA7dEF0tiAzyYcDtipZdMAjKupYHyI7UbsbHCgyFtx4BLAjNGxZtAiDwvHzyD6e2awZZ3sK6eKma9t1hI+nptu+2AmQjO09x9PWqt3ptvMjQ3MGR2+ZcYP8AMV1O10pgWCR+GHOCGXt7ipp+lI7mRFk2td87gB3APH1/pQ3+phju8VeeFamd0fhfP+odITRI0tgfGjAyUP3h9PWs6sZEhVwVIOCDwRX0ZfdMrbP4U8bWsvkTwpHrWc1v4c/bofFRB4v8MkfP5+orcpeORmwlODzXM1n9OvJLoBkcv3ZccAEYIzkV7ccYC4otq2hXWkyFLyIqAcBscGhpXAx25rpmPbI3U03C5SSJ8TixwsQkjbk7hUgi3gFnwKibKHjmvBm7DtUrKINsFWg6qBtPNP3lhwO/mahiORkrlvWpuWbkYx6VDZEtu4KyECIMnJqFgp5JwM00nxPvZA9aQ7FOANx8iacBScU4Lv5Py05Sq4OC3NeGQuRkmpYIC+COcU90mgk4XTvhNZzy3lzdpIsUcEbSmILkyeGN4HsMisxqF3Lf3txeXLbpriRpHPuTmtx0lbHReidX6gmcLcGEWlsoOMb+CT74rnxIAwO1V8MGuWWXxA+Qz6rU4kezghi8Cfnt6FNP1pKXcD27V7z4rdXOkLy1KveoQealXvUklZQZxU0ZA71DGeOalUZqYUlO8KXMbRSAMjDBB7UzSekJ9Y0mIWsMUYS9XxLiZgqBQpyB5scnsoPlRTRIFkuTPPKILW1HizSk4wBzj6msd1X8QLrUXa00ctY6XGdsUcfylh747fSuf4g9z5hHFuBnoEVGI44+0l2O3Urox6N0SNVju+oJ0l2HAtdPDbT5jmQE/lWl6Y+DFjrcM02ha7a63exjcLOe3eCVFxyTESd34EgeYr5lMwyDdO27yVTzW56M69utAu7YtJeyW8Uiujq+ZICD95G7gj07fzrKliqmMJDtXha3yV0M1NI8Att5m/zXaH0jq/p9LuHSLu30t5QI/HE4jBAOcAnAH08/MGgn/LWs6BCp1GwnhCKNk6HdgeTbl/nXbtP6ltviB0zNqcccJ1W3RXvhCo2XMLHC3Kr5ZPyuPJscckDKxXK9MkyQ7rnp8ybr7T8bmtlOSZrf07EtH2O1sYOCAREHsuzmtBzi13eWNnXTOskGn9WeGZnjza6sinxoj5eLgfvE9zlgOcnseTdS9LXvS2oTafqgwyPhWHIYdwQexBGCCOCDkV9J6h01a6BqMOsWYhl0uZgcqQ6bHwRIvltIIOfQ570C+LXSYuNDMC7muNMjeaJn5b7IZM+HnAz4RYEf5WbyFXUlUY5BG7YoWqptbDIN181Tx7FcHhdvYjuK1HT94rdT6NJHtf57dSSMgthQeKzUoOyYORvUkEf78q0HTFtFDd6NdyOEcMjBc9iMYP51s1ABYb9CsqmLu0AHUeq1PUs9x+3NSSefxnW7lUsB3O85+lY/VwTe6NIWIBmlTbjBH3PP3rXdVeJD1BqwkwJftcrFlGOSxOf1rJ6xKZZdJjPYXjsxI5yVX9MAUHSizWW/cLbmuZXX6/8A6CzoUJczbT/FgmrdvLtZeM84PpVSVwl5KP8APVi1fLkSFsD9T5Vtg4QjcOsjXVoZtX3kbuOxPP3RQ21kCPtLFWGSMjOaL9YxqmqRlhjcFxg5x8oNB4wkcpWRgcZI4zmqID/bC0qwWq3+aP8AUKMOn9CmGMN4gAHpuag8ExwRj73Iz5Yovrj56W0XnKiaTBz5Z/1oLH3JPkoz+dRh90+Z9VdUn+8Lf9W//wAhGNfTxLPQGHZoZBn0IYVWscNGGyM4zzRDqNiumdOsQf8Atv8AqT/ah1sQOCPcf2qMJuw+Z9SpT4qPg3/+Qn9XknqWcnAQwwgDGOAoArP6jgabL6F1/kaNdYTn/mS5UZZPAiTJ8/lHNAb9g1hIMYO5T9Rg1ZCP7LfJZ9e4dvN5uQfSlJaXHfjj86+g7m4jHT2hBjkJo8CICnLYkbLD0+7+RrivR/S2sdQXog0myeUzAlHYhEwudzbjxgc5PYYrt+r9O6xo2k6LBq0MfhQW/wBkM0UgdCdzNjOMg4PoM4OKwuKPjL42Fw1Xva+djyUODskDZH6Ta1r2xun9JQbertHCSRkC6g3OWBU/vF/vWYvmxczDg4kYcdu5o10/C0HVWlKzCKRbiPDE5A+dec9qz+o5ivbqM91mcfkxrR4Kf7kmeTf/ANIurwxvmfsoiR517PGe+aj3KcDgU8nNdSSs0KRfpSj2qJWp3idjUCVYFYK7uAar30Blt3CkA4p6yfnUF9ceFGC3c1Q890pG1kBMATYJG245NWrELGvy85bvQ28SSe5ABwD5UYW3CW0ZiYbh5etYrzhVRjveSju3Elzt7jFeqDxGWRtw+Y16s+5CJwcrnNe+te7UnnXQLlk8U8GoxzSinTqXFJXhS0k6QUtepcUk6aaTGcUteBzSTL3nTsZFIBzTxjFOnTMelLnAxT+KTAPeknsm07FLj2r30pklr+ni8ujyLGceG7DOO2Rx/OiiwmK1jibILcEDzx6D+lB+k4y8DqSwWSYYGOBgd6s6/qdvYSSyNIsspQLHGucAgnd/StBhAjDitqJ4bEHFR3dzFbQyyTPtjUbRg8lvQepA/nWQvtcmkd/CPgoV24U8ke5pkkl9rdwNiFyewAwqj+QopZ9Loi/9W3iyMBkL2Xn1oYh8p7ows6Wd8pszZZ+1tLi9b90p2/4jR200MRLkqXJ7lq0cNtHAu2OMDgqBj+lELLTJ7mQYUtjuSOKtZTgeKpbEhdrYBY0AARQOQKtx+HE6xQKZnbAG3+VaFNMCbEO2TYDkE48uxpjm1t2kaParAEZxjAPbnz/32onRZFCOypvYxBRNfGGNEGFy4558/P8AlU4t1mRyR4ceCBztHb3PbFMhiWZS0r/aDnIRFG1PQn1NMhgWUMWmCjf3I3Ej6dqaynboohHbxx7V8SWUMMqFPyj1zUH/AFFzMxAEaDheO+PajU6RhV2QDbGMiR+B78VGlxHvURxmUv24wM+hNS0p9F1LZ2ojHiPlmx2LYC/Uef1ptxcReIHurmPYqnABGAe3nVK6vLiRzBO/2VVbHfj86FXLaRDAy33j3Lbsh4jgZ9s/zqLntaE/kj0+uWkKxhMFNuQ7Nkj8PKm/tawaSSZ2eVwB4QZiVHHA58/rWIbVxu2WaMUUnaJlV8D64qSRjdBWdAuR3JwBWfNXNYpxtMhwimp9QXLz7raNIlAAGGyPp9aqC+1GUCRpfDycAluR/YVQN/aWXEZNw45YAcZ9zQye+nunJz4an+Fay31M0p7uArg1keXG56BFblbPxnkuZjO5H3UGAfqfOqc98X+W3jWKMcAYqvBbuxGATnyq6tjsGXU5HlQZsD3jcq9oc8d0WQt7RpwWcksfXmqKQlXKEcg1q0tQV5XIX0oVqVqY5VdVwD3OKtjmudKHnpdID16wtlMqtIM54xV/7NuuSB82DjAp+l2ZlmjB43dh61o9K0wSyM5zuySdw7jyoOabSSVo09PraBZJY6PLMEWOMj2A5oxbdOgRPlHaTsAD/KtBpelugRU5DDLY5/CtDbWLbXO35VG3B/nisN87r7rp4aNthhZe00Zkj2wvJG4GMZ4zVqz0OaaY+IrfifvVr7e3i2xSMrbWYKQFA2r65omtvAh3hhkHzHb8aBfO4XsteKjYQCeSwGodJiaJvEiOMZGO/wDsVl9P037JcywyqonU5Qnsw8q7vFCs4KtycZA/pmst1Z0oJYvtFmvhyAbsr5H1/vUqauLXdnJsVCr4YHDtY9x9UJtIIFtoJYNsbMuXUj5ic44H9aPWlhGDHJaLtjxwec++DWa0+dZdPeEEePG+MsuWGeCPy8vetp03HFDHEssoaMnDqRjD/wCveralh0kpUpDiMJIp2WfE5Ei54J5P0rTrA7BZLZQTtB2kccjj+VV73S0BWe32Od/fOcH/AOOKuaJfweOVkIwx2hs/dPuK5eqh1DU0bLoIpNIIKbKLbU5J9P6giXxUyQ68n6j074oc3Ti2zrFGVMZ4jkj+6R6H+1bhtOjuYzJbhfFcdyvPfOPzAqxYwRqFs5oRIJELOp9M+vqKyGSuhw0d3mPuFRLY94bhcp1vpC11Ozlg1G3WQN8pwOR75rg3WHw1vunJzJaRyXdk5wpC5ZD6MP619ZarpT6dIU3s9tNnwZDySP8AC3vQe60v7SJXmUgAYdMAD2NdFQcQqKA64jqYeX7ssyroqXijLSCzxsea+LJYSrEMMEHBHnURj5wOK7d8QvhnNK8mpaRbFpyT40Uf/iD/ABgevqPOuQTWjROyyqUZTggjBFek0VfFWx62HPMdF5xX8MmoZSx4xyPIqmgZVx5jmnRSuD8y/lUkgIwOw9akKABcc8UcgACDhM8UuTwAo9alhhJ5cg+lexuXGz5qmSF1TnIJ7VElWtaSc5SFeVXgZPlRPTrV7q4SFAE3dyfIUJghZ23sxJB7V0LoDTP3lxrV8oNhpiGZ1IzuYfdB+poeof2bCRv9+SPoou2lAIsPtzRbqyZdK6d07QY2Piti6uge4OMKv5c1gifKrupX8uqXtxd3DbpJ3LMT/KqYA7mtekg9nhDOfPzO6Brqj2qcvG2w8hsm7ueKcMnmvMKcuMcUYs5J509a8PenqPLyqSVlKiZqdVK4OaiTg8ZqwibvlB5PapqVlV6x1CTTenrTT4XKtfE3EwB/hHCiubbsbpG8uF+tbf4jRuuvzRkqVgiijAU5A+UH+ZrDSKSsaevNc1THtGdp/wBs/P8AjCatJEpZ/wBcfL+VYsrYzN4knzZPFbjpbT0llLSKsnICoe31rM28fh2p8uQMf7+laDRdQFlPDOxDIjjK52557Vow6NWp2U8DQxwuvqHReh9U+FNh051TfbING1OY2t5aqxytvOuGOOw8mx5MAfOgvUU0ml6tdQK4draVonI7PhuD9MgH6Z9aynVXxZk6p0+30SO6uXsA+IIpJAdmeQDjvzWuvNIuNcsdG1MNukv9PiMmMfNIuVPbgfdBriKqqfRvElRZuonA2/d110VO2pcWRd637+Fc6J1WL/lvV9BmcyQ6a+23DnObKcGSIY/yMXX2GBWNPVkkNzDbXszS/ZJ2tZgzZEluy7Tx5kxtihNpcyWPUojQM4utLljdckYMUmVP4YrHahMkutXYuJzApjVmbbuJbsDjI/GrYw2Z5N98/b8oGUOhaBbnb7/hZnX7d9M126tJDnwnaMnHcqcZ/lW46OtJtRXQ7lljWJHWNckbnwcdu/GKznW1vb3Ejar9rVbqV0ZrcRnBDIpzuz3JJPbyoz0fqFqmiWCxxZnjnPiyGQKEG7I/MZ71pzymSla5u+30WZTxiOrc122/1Wg6+yeq9SdIhCsk2UUcgjaDkex7/jWF1JmEtiG5Vbsbsjz28DP0rofXBik1CGSBJflsbfcz4+aQqCdo8htwPzrnerb2MG5sBbyMnn/IfL8Kjw9+qGPyC1Kpumodbr91nLpXF3N5/N5dhwKkt5PnYFsHt9afqAC31wFP8X6fSobZWdsg8gVvjZZTriQjxWo6vBa4t5GILNHGSfXKDtQq0+ZgCF+YgZxRjrMEx6c+MN9nhJx6bMf3oFbH5vLIFUQf7YWrWG1W5abWYz/ydphAAVLyRRny+7x+tAbfLMqD7xBwMjmtHrW1uhrFwwIN6/H8QPyd6ySYLYY4GcDyqEBuHeZV1WQJWf8Aq30Wk6kYnQNBcknhhjH+ZqGQFsAA5bAIAot1Dn/lXRScEbm3ED/M1AoDuG3PY8GlDlp8z6pqo2mH/q30CZ1HITrsqn59sUa+/C0IvJh9nRT2ZwPpVnWpN+sTGPgBVGPoKLdGdON1N1TpdjtZoTMHmwM7UHJP0ABP4VaXCKG7tgFjTudNO8N5k+q6FadS3fTmna7BBCIWFhZ21uyKN0Vsx3DHpn92T55PPeu4arLp2q9H3MOn2YisP2f4kEmMuuwAqzN3JJxknz7cVzHVNBeDqu81V7FLvR9QX7PeW3iBWCEBV2/5hhce60XvurNI0/pCTQum9Tu9SWUGINKm0RRgkFScAsRggdwOT6V5lW1Dq6SP2ccwSR5c+ljc53vhdtS03sMb+26EAfHcdcWHhZZHRFB6j005+bxUOG8/mU5oFrUbRatqEbghkuZVIPcEOaL9PxI3UOmxhWLyyoIznb8xZOcHv3NCNbVk1jUgxYkXUoJbv989673g5/vP8h6lc/VZjb5n7Iepz3qVckYzUQ75HnT1OfwrpyVmhSjIB9q8PbvXscYFKMkgiqy5WAKRBxz3obqkjFgNvAq/LOYIWcDJHahLzPcjc3JoWV+LKLziyoLI0twc8BBRG0lU8bSSO1RxxBYyxXueaK20UUtvvQAHyrKkJDUo2klC7qJlnDYxu9K9Vibau4sPmB7V6gEQQLrlgHNepfakIro1ya8ODTs17ypP5Uk6cDTwePSoxUgp0gnV4mkzXqSdNpaUDNeApJ14ccUor1eFJJOpcUlKKdOkr1OCkn+9GNK6butQUTSj7NantI45b/yjzqTWuebAKQBOyLW9+uj9OWzbC01xkwqO7NnuR3wOKDw9PX+rytJqG+JSQcnliP6Vu7Swht44AyFjHGETauXKipDZTCZmkcW8QHIzknzwSe1aRhBtq2CMcC+w5BAINLh0tPCiBIHIUcZ455q7pujXmqktEhgtlUnf939f6Yo1b2P2kJIsWTkYllHyjPtxVtoWtIxt8a4V5CMqAWyT6cYH4VZpHwTtiznZDY7K009A0hE02cZYcBu2KtSCZUIDvuxkoo28fX1ojHoimPMds1mGO1nkb5j789qhkitLZmWWbesR3bQd2/8AvUhgIkRkBBBvedozaSCRlxGd2Rn3GfSrKaQk2Glc+CDlscqD78fzqxJrjLuNlYO8UnyqzcnI47D3qpL1HLBsm1W4j2ZA8GLllHue3fyqkvY3cqIa1X1ntLdhG8hEY7BF/LnzqC4v5HfGnWm4/d3ELwfWs9qvU1rNM09mokZsAhxgjHp6UCutWup3EsFwQp+9GvAUUPJVNbzSJOwWnj1OG2Zn1acmUH5oWBJHt6flUlx1jZIgjtbcHa28eIgLH0+lYtZZpMvdSiPPYkeVQS3tjaszoGncnOO+Kz38QOzBdTAIFybDxRm+vm1SR5FjIVuSXPY0OmjWFAZ5QM4xk8UHfXruZiIQsQ8sDOKiRJJnLSsZGPmeTQD3TPN3myiJIj7guURe/ghB8GPxWPdjwKrPLcXrZmY48lHApfAw4U/hV+O2WNNzkZI4Uc/jVBLW55q0NfJg4CqrbBAd3f0q3b2OSpf5R37VdtbJpmAjiLDzOKOW3T09wWWNckDyoOWpazcrQhpi7IF0FhA8TEa8dge1X7fTJZJASh2k4zWz0fpKOKMtcoAB3ycY/GtJDodusQSEu75zu27QBWNLxBtyGLbhoHEAvK562kOpTg7QfIcVBe6SJ4HjZMMy5BA866o+miCWCAozCQck9uPWqOtdPeHbyS28e5VO5wncD1H9qqjqiXC6Lko26TZcqsIgv2Z5TiRHClfMjOP61trO2WBXYwlsqTj1A4OKCfs9bW/OQHBPiAfX/UVqLiV5bcQ20e3dEEZieQOf79qNmfqIsg6WMsBvyWk0222mKSJgI2XOW43Z8+3ajiWxOxIUZy4xwCe57mh1mRFZ2ykZmCDAZskdsHP0rSWlybe9gtxEJE2lnc8cnGeP9+dZTyumibhVmtJ4vDEcKmM8Pz29P1qaa3m2ZeIvEfJR3opCWWZm2oFYnaidxg+ft/eiUlsypldyoRx/f3oRzhdHtbhZuF1hYM+5VJAI980YkWO6hGMMM/lx51UvIEeMuqDcCB8x2/Wo7GJ0uU3gqpODt8/9aGlaHN1DcIqM2NisP1FoT6ferKiMttOQSU4I9GH0otpMjSwFbiNJpUfIlROGKnuR5MPT8q1N/pAn0+7tHma6eM70Lfe21iba7ltzcBW2OjB9ucbiox+eB+laNNN20egnIWTPAIJdbditjpzoyzQ24cSMQ53En28/XHlT47Ex3vjjKqwG5Q2B7n38qXQwwmxKgUEbl+bdu54IP0xmtHfSWtlYve30qQwxjDOeAfYep9qAqniK5KNjN25RjRyzPBJu3R7PmAAP0IP51oRpazNHNblWU5TeFBKhj2+hwK+d9S+J1488kWkAW1mrkpuGW5GD9PX8as6F8WtUsGEaziSLPzjtx6CsOWjqSNTG/C+UNK5rz3XZX0G2jR3ANvNCZLfJDDzXjIIrG6npdxpF1LDc/vYXz4MrdnHoR6ijfS3xL0/XljWV0huCBvBPB9j/AHrRajZW1+gtZyPs10Tsf/A3kwP+/Sq6SbsXWcPMFAapYn9//K5FqNoEhiuo1aSOJhHc7RkopBw30z3rlPxH6A/a9rJqtjbkahbrmZI0wJ09R6kevmK7DLHf6LqF1YXaqxRuSOBKnkw9anstPiu7ZgjiG4iY+EGztPnj3HOPbNdJGXU0gnhOfUdCj5Gx1cBilyD+3XxLPZPG5SVCjDHDD1r3g7GVQMrjvXfvi70Ut3BFremWngyWy+FewRRngZ4f6CuJyW4Ukr+FdzR1rauIPGDzHQrgqzhzqSUsORyPUIYYe7AkH1PlTfmZcMw+tTFC0zqwO0Dg0q26jaFGW8qO1LP0dApdNsXlI2I0hLBQB3JPYVrrvVpdJ0efRYQInuSpu8ei8had0kI+no7zV79B48MWLVGP/iNwCB7Vl57h7iV5JWLSOxZmPmaelZ7RKXOGG2t5/wAevkrp3exwBrTZzr38Bt9fTzXt2TXsimL3p+OPat1YKevPFOK+gpFHkKlABHqacJJqjaM0/wA8g17GODSceVSSUkbYbmraMAwPpVFe/I4qyhyOalukCmfErTHHUMkoA2XMEUq4BH8OPx5U1gJrJkS3kPCnI/Ec13zUtKPVHRthqcIDTaX/ANPcYHzeGSAp+gbH/wD1Fc8l0FSLnT2UfaifGtQf4yOSv8//AHe1c5RNIhDDu27flhT4hH/5DnDZ2R8cpdL6PudT0+W4tVL+Gm8qFzwDgn9RQi70l4EMZyHBzz5mu6/BLr3QtCsL2y13T4rgzxG3H2gEeCTwxI+nf0PNc+6vsFGpz+GuIQxKc9x5c1jQVU7K18ErbDcHqFtvpaeSlbLGbm2fNYnQYmOs2rZ5Ri7cdsAmuz6j1DcWOl6PZ28rxrFYpuCnGSSW5/AiudaJpyQRXGoTkDxP3MeePdj+QA/Ol1PqB7maRs4VvlA9BjH8qH4nEKydotcN9f0lWUEnsUTjexP79kb03VlbXY5bkl1t9OmHJwA0rdv1NYvWJY7nWpTCvyoAMHnnk/1qVNRCwz3bNhpz8oz2ReB/WhOlkvM9xJnbkyN9BVsFP2bnSdBb7+t0LUVBla1nU3+3pZR9TXRuNV2Yxtwv/tUD+lQWUgjZAwwA/OPrVOab7TfSSN5efvT4yct5cntW/EzREGrn5H65S5dh6o6jtr2S1ESurR2cERVhjLqgBP07UOuOkNf1TS49Rs9HvntPtEUglW3YqVAYFs45xx2pfh+2nXfUdnda4S0CTQxuB/gAG7H1AAz7mu9dN9RN1Uuv6nPd5ntr0WtvYw4jSBFAO4nHY/dUDgBTXP1lSOGRf2wO7k3P8HJXV0MbuITapDubCw/nYBfJepR41C6L5xvHPkKigJR2AGOwzXQfi/ocGmdV3FxbxmKLUIY7hoyMbXyyuMfUZrBbgG2NhW458q6GkqG1VOyZuzhdA1cBp6hzDyJR3qhjLa6c7Aj/AKeIKD7A5oJB8jLkkcjJor1LKTp9gzdxFGDznnJoHDIpPcc/zqyL3FZVu/8AIJ8B6LW6g+/oqBG/huWI/NazIYNtzjg/pWgnbxOjAhbAW6JH47azi5EgBUjK/nVcONXmVfVnvMP/AMQtLq8u/pbSgT2kcEehDHv+BoCrYb5hgHjtRfVJwemNPTzaRwePPdWcWQxuCe2c8U8IsD5n1VdZIO0b/wCrfRRajKH1OZkyBgAZrufwT6day0a81y4ISS7b7Nblhzt4ZyPw2j/1NXF7TSZtU1eztYEZ5LrG1VHJ+YjA9/KvqiS0t+ndLs9OibbHp8axFoyMPJklz9CxbHsBXOf1FWdlSdkw5fj8/hG8CpDNXGR4w3P4Wc+JPU0fTvTNzdWbAXMi/Z4OP/FYn5vqACfwrmXSrFtBsMDaDE6Zx3+dvz8qGfFjqFNS6hTS7UBLSxBLKowDM2CxPuBgfnRjpWTbolmNv3BIoIbzz39sEj64rOoKP2Sga47uN/hY2/fFFV1Z7VxJzQe6wW+Nxf8AHwRiwG2+tcoW2uDu9ACvl6eVUeqAB1JrAB4F9P5//caiFtuW+s3hJBDgggHggZ/Qj9KH9WHb1PrQ4H/Xz9v/AOI1dHwg/wB93l90BV/7YHj9ghigY5p4CjvUaPnjtTwMkV1BKzQpMkfSnjtSKMjkc09SBxVZKmFRvL1oMRgAhx3NUl4iZs4zwKs6lD4s0YU9u9QTKpkjiTkLyazJXkOKrNyVYV1WDBxjHNErCASWZeFgAvOKFJAbpnRVOMeVT6axs/FtzuDntWfK/CIiHeF9lBdB2Ds3cnyr1WbyIRoSzcnyr1CalY5ucrk9eFe759a8BxXTrkF70r2PSveZ9KdSTpBTscUnrSjikknDmnfWminZ4pJ0vtXqSlp06SlApceVXtN0e+1ZymnW0lwVIDbF4H1PYdqcAk2CkATgKkO1WrPT7i+nWG1iZ3Pc4wAPUnyFbCw+HkmVfV7uO1A7xD5nP9v1rV29npGmiOJEZ1Uj5c4yfXzzRkdK52X4CIbA4+9hZvQ+kFh2PdJHdSg5A5KD6/4sfgPrWtgspPFzCrTzjnOM7R27Dtx71KdTjWEtH9mtrYEq24FiT5gAn6UK1PqjfH9nFyykjLPnaSD5AdqNvHCLBGMja1F5NOVGP2mdEcnBG8Dv2yRmvQrYw8K4mIxwkZKqfUsTzWHn1S2kyVupA+PNMKfYe9Uf+ap7MKsUqvj/AC+dDmqYrCWNXS5L2xt3Ec9tIxTBDudwz5efPHnQxusDJcyskyW9sPlUDABH4DFYN+rJp4wlzbpOifd5KkfiKF3d48sjSRhlDj5hQ7q1vJM6Q/8AFdJuutdPdRHIslwUIwUOBx78D8azupdR2s2/7CzRLIMNHId3H/m8+axTSxgFpZAvsKryalGg+RCx8s8Cg31b3nCiZcd6y0TanfQsfDuPlJ7n/fahlxNPNIzSv83+ItxQk6jPNkKqovljk0whpDlyWPuaEc6Q+8VV2jHDu3Vl50jkySHPntOc0/7bIcCJQg9+arx25Zs1djtgOwJql5bzU42vO2FA5klOZGZz7mqlwpAwPyoq8ZVMDiqTL4kyjuB3pmOTyx4zumWtv23dqLw2/CKgG5jnt2FOstPe5cKg8ucVrdP6f8GZWkGQo5GeTQVRVNZuVo0lG52wQWy0WSeYgAgYyTijVj06J5iOCF4OTWps9IFwwLALHkZGP50etNISJXZlOyRiMDuBjk58qwJa5xwCuhjoWNGQh+m6DGrKqxhio8x+XFHrHQjbzlpFBAb5QF78c/U1qentIWQJHbxZKhcAZ59KPTWtpoqvPqk8ULqCQpbnvzXPS1el1id1txQ3AKy0OgeORkCNgm4rwDn0PmePOiUNiIQFS3HB+Zh5kVdj666TjjVkLyEjJG317g4ojp/XnSU5MQZ4UYd2Tbz9aEfPIN2G3kUQA0bELNxwQagXMXytuwD5g+gzSSad9iEsLszgjchbuAeMf79a3EkGg3MazWN3CPGYBWYgc+lDtXto0Jh4YkfKyOCOasiqmye6rmstkrg+vQrZ38VxtGN2CPIen61agLTwwyQnAVyCSOc457f75or1lpu7x/FjYCMEptGcY559qEaaLhbJfCClV/erhsE9sn3+ldO1wfE1yxyNEzhyOVr7KNr21ByUMYCFxwVB7N60WtoSbpIrmYuytlWPy847nFB7V/tVm4jfw2eI7SBkE+n9aKxWvMMNzuMiAbmJ+YkefHag3E2WuyxstLHKtvOYt0aXDAkjG5WGB596vQyQagrQsJYXC4+U4A+o7edUbSC3mVYpI1nWH5g2MkfU1F40WkX8oLBVmQKG28N58+h/nQZF0eCBhEIkDM0LvHLECSBs5NDLqNonIf75YkKuRgev8qs2lyt0xeEbWYk7hmppv368EqwIYt648voaqcbHKtA6KraXywSK1x86sCpIHK+36A0C6o0AKseqWW4Ix3sqjlM8/jRdo8RukzDcTkKvORVlUW9tTZxSfLIjEKR5jy/0+lDCQwyB7VY+MSsIKq6DqCS20DsiK+ADz5+fb1Fcu+KHxBju9YbTbZ5ZbXT2MYCABGl/jb354+grZAt0540s6lbaK3mnRuMBkBJX+RH1r50l8R3Z5mLu5LOT5knJNbdLBHVTdo7Ibt5n8fdczxGd9OwMbud/gtBDrdpekiV5Ldyf4uB+Yoms8tsAYmVojzuXkH8axQi3jgUU0ew1aSbbpNtc3O/vFHC0it+AH61qS07AMG3msiOqecOHxC22k6xPb3SS2z+G4P8AD2r6F6E65OpQDT9QZQGPHPIP9jXzjNpOpafALi40y+sh2cTWzKFP1Ixir+ga5LaXUMyEhkYEHyrmq6jE7dbNwtmCcDuSZBX1jrejprmngxJ4d/boWhbP3uTuQ/lmufwai9pcRI+GiY5cKuHUjg8efHce1afo/qsa9bQywkC6iTLKBncB3H4d/p9Kh6u0oWAXVdPi8S1uJMXEbf8Ahv5OD5Z5z70BRzkjsnoxn9l+l2x2TLawj1OeWGYq7mMttkXcsqEf2r54+KfQI6S1NZLGNjplz80RI/7bdyh/pXeNLvD9stVjkMZAzGzAEgjPHuCa0GraTa9ZaRd6ZqkAzMnzOoGUcdnUnk+XH4VqQVJopg4bHdRrIe2jsfh4fwvhaaMpNjjLeVFtHtEbdcTJttICGmc+noPej+v9A3mgdQ3el6mwjNuC5uCPlaPycH3rParqKSwx2llGIbaMYbB/7jf4jXeQD2ywYccyuLl/8MF79+Q6/wAKpq+pNql68wXZEPljQeSjtVAg/SvEcjypQcV0jGNjaGt2C5mWR8ry95uSkHfipByOeaYfmx604c1NUqZT2qYSAD5RVdfvDjFSkYxg1IKQTiwJ5pF586bjdzUkYPfvUglZSKAeKeDzUeOTk14Ak5qYTLY9DdVf8t37LcgSafdKY7iNhuUgjHI8xgkHHODxyBRrrHoeZ0TU9I33VlxLDLGd0sPoWx3H+cfKR3wcgc8QYrRdP9X6pozSW8DCayVC6wyk7Vb/ABKQQVP0Nc5xNklI72mn5+807HxHQ8vFacBjqYxBNi2xG48D1Hosdql0wmy8bR3HYywchvqP9n3q3puk6rqUYN1LNb2g5LyLtyP8oP8AOtrafEKLVbUXS6Osc8gDMxutxBHcZK55+tB9QnvOq5ZIJdRt9L3kFIljIEue43k9/YmsSXiMrsOj0W3JsbfAXV8VBG3LZdV9gMX8ybLPdQaxbGRLTTCVtIFCpnz9fzNZWa8NwzBWKxDh2zjPsK0+r9LJpMUn2iWWSRD5oADx6UEg0pLncWBzGxVucr+HlVsD4dGppuOqoqI59elwseiFyyPdSKsfyRLjGP0qzqmoeBB4Py+NIAGCjGF8h+PevX1zaWbAWreNcKMbVOVU+p9aELDJNK0kx3OTkk1oRtD7EjAWXK8x3aDclS2qcDPJznNXYkBL+QJNNhj2EHGee3rTwATJtBGGOMn2FG3whALLVdH6fJqPWcWlAkLcqpDLxglQAf1rqPw9vrnTNa1Jrdbdxdupu7Ge48B0lB/7iEjDKTk8eRwazPwVsnn+IkFzJHujt7YO/mBiMt/QV2dOno5NWbUncBc4SNF7EHvj1/vXnvH6tscphdsWj53/AI8Nl6HwCkMkfajk4/Ky4j8Zry71frFjPgD7MnhY4U5JJwT/AJsj8K53Eh2gkBtvcY5ArvfxO0A6v06upJFi806Vt21cb4GbB8z2IB+hNcVFg8szEKUlbkYPnXT8Anjm4exrMae6fMfndZ/F6dzKxxOdWR8fxsn9Q4Omabg4BhXy7/MaCImVOeeO9aLX2U6Tp6ghmRSjY5GQ2ePwIoRbxOVZo1yAuSo7j6VuRbfNZlWLzfAeiO5//sqRCMkXWQT5fdrOo+1sMcgDij0lwj9ISxqSxW5B78YwOKzysC6gMygjv2qMQsXeatqnD+3b/qPur+pybtGtQGPyyN/PNC0cEDJ/Krd4pGmRAEk+Ic88VWtbaS5niiUEs7BVqYs0FBSkvePILtPwl0WG51KLWmVtmmWYjViP/HYsUx9OW/8AQPWtd1JqkGmaNeXlyquluviMGGd5Gdq/mR+dENJ0BdC6XsdOG6GWSLx7o5wQzKMfkoUfXNc3+MGsRxaeulRAiaULcznOcqPlQfnk/gK8ynceKcUEbfdBt8Buf3wXoMVuH8OdKcOcL/TH5+a4hJNLeajLPO26aZmd2PmxOSa6z0lEydPWPihSVnnAGBzjYec9+TXJYWAuATzwa690TbSTdPWfyvhruUZ8uyefbFdlxGzYW9L/AGK4PhfendzJH3CMW00Ky27MZBHvG5R3I8xn8KHdcXP2rrDXZtu3xL+dsegLmr6RiFIy7bchsL33cj8uQaH9dBU6x15YwFRb+YDByPvGlwgj2h3l9wtWs/2wgcZ4qdH2sMc1WXmpRXVErKCuF8ipYImmPy9h3JqG2JKMNoI9agmmfPhwEj1IoYyAXVpwLqW5eFHbdyB3NU18OYPJEuN3A9arXbkssK8se9XrCUKdpUELWZJJqJJUB3jZE9KtvAgLudpbsTVaZQbx5FYFlHlVpi91HtAKk9qFRo0U0gJyQcZrMkcS7COFmgBeMTzAySHCDtXqdLKSoj7Ac/WvVTdPYLk4pRXhXv5V1q4tLS17z9KXFJOvAZpcV7FLSTrw4pRTea0HTnTFzrshk5gsYj++uGHH/lX1b2/OpNaXmwTgFxsEDRWlcJEpZz2AFaLSeitT1OdFdVs42P35jg/gvc/pW1sbTTtFt2e3iFlajJeSQgzzee3PcDtwMd+aibWIbd1MpWSdhjw1b5EbuceoHbPng0c2nYz/AHCimwge8Un7J03R7JIXt11OTPEtyMKrDP3EHl65znvRR7+SxtczXENtGvCxxjYM47Ko7/WsJf8AU0smoSyhFcrI2zcTtUeQA7ehoWb+a4uDLLI288ZqD6yOPDAiWkDAWyvepYrfcIizzZG8nON2PXzoLqfUkl3EqsfBBO0tH3x54PrigYnjUYedhg9u9QTX9oBjwWmP120E6te7ACTtsuARmTUFnZWs0MKxghVZixA9fc1TJnZi26QknOfWgr6nIh/6cCIe3J/M1SnvZpc+JK7Z7/NxQznSSHOFUZ42DqjUtylux8SYD1XOaqSanbkfIrsR7YoOqmRgB+NWVh8h2piwDcqgTvf7osFaXUZif3aqgPtmlMks3DyMQfLOKSOE8cVaWDAyaqJaNkSxr3blU2Tb5VAVLsBVub5cnyFeht2fnHJ/lTh1hdQczUdITYoM4CirqQCMDfwT2qYILdQF7+dOigeV84Jah3SXyjmRBuOa9FGFXCjn+dXktWRRvzzVm00mbwmlKkbe31q/b2TPlpuGI86BfMORWpFAbC4QOePCk7cCqem2T3Fx8q5LNgUa1K2KqVGMgd6O9MaK0UcTBcu5GCP0H50z6gRRF3VQbTGacN5BXuldC8S8KkZCLyAM5bt/v6VtDp+ZRaQqvhjBl2872Hr7e1WtGskso08IhRtPikEZLe38hRaBGsopJgvz4JQYyD5Z/D9a5aaV0khcfguxhgbFEGqlJAtrbGOAf9SZNqAjO3zOR9K1vTPS0t1896SsCDEkj8hV7nntVDpPQxq93CzSEQISzOTkj1/E1D1z1XNMZNE0mUrYxsVMijaZfYn/AHmsueR7n9hF73M9B+8kRGwEa3bJ3VHW1hoW+z6UkZ2UkPOxyv0Uf1rmOpa3e6tcNJcu07t+VVtYvtO0OULqDNdXG3P2eM9vQsfL/fFZC86j1G/LJbuLOHsI4eOPdu5rYoeHADU0X/8Akef78lm1daG91x+A+/Jag21yRkoFHc5PakIuIRwTjudprAOJZD+8Z3J7lmJJpBG0fMbFT6qTW37H1d9P5WQawcm/X+F0iHXJlTw5ZJNgPftj8q33SvxH8G1XTtSQT2wOY3I+ZT/auD22q31qRuk8ZP8ADJz+vejNprME5CxZgn/wE+fsfOs+p4a2RtiPiEZT1+l1wfgV9AavDaazpTXNjINoB8ZCQCPPBrnNlJ+z9vgr4iW7N+7Y8MCcEflQ3QOopbW4xMzPC67W2nGR70etIob1J5LJTEHbJVj/ABeh/LyqiFhhaWPWk6UTkPZuielXSTWkkWnqod8qM+Wex4861ZlWYRSTMsUgKhjnzxgn+feudI72RiaJSjscHH+/1rZWV9JLLG0arvyCwHAJ7lsE4z/OoSAjIR1O64sUcihvrC6JWeM2+RnDYx6ceeaM/tKOSJkk3zNjKhR3PpxQieGW4jbaZFV+UjdwMe2RVPTo5tPlKSiQKQf3ocnAPZcE/rQZytICys6al1BqTsYxBbyAttDED0z6D3ordSXKqDZBJC+SNxOM45zxVebUYY7UmZwVUBssMnj+RrOaD19Z6tfyQRsVZJCkbMwOTnGQf6VU5hLSQNlYHta4NJ32RdZcvtuSRvUDn+E/1q3LNHC1tJakpLCxDbffnipJrYTSpI2JGAOM8D8cVWEHiqFeMo6YGH8j6g/1oA2KPHRVutZkHQesb0y8lszgA8KchW7+xzXzppWm3Wtaglnp0XiyP3JOFVfMsfICvojV7V9S0bUdKYFjdW0ix84+YqcH8/6VgOgtIFjbpbQkePKd9zKO+AO30Hatfh8nYwSBvvX+y5nikBlqmX2I+62/RXws0XTYo7u8EeoTA8zTLlSw8kTt+Jya6SZEFjJBYtFCV5ARMEe/v/rWZt9dtSY7OKSMRooVFjAbkd8596tTRgfvoYwJUIyTxuHn2/GsioZI515CSep/cLXpoYmNs0WRbS9XuYRJDqEirnBViMhu4IP55/ChHUfQeh9SiR7aGPRdTI/78C/umJPBeMeRPGRg/WvRXSa3HMkZ8OeByu3HB4Bx2HPNFrN3ktlKER3arjb2BcenswHb1FB6nRHU02Ksmp45NwuY6SdV+Huvra6xH4ErDMcitmOQDsynzH6+td4068i6l08JOrfZr2MqVzgBiOR9cgEVn720tNbWC01yFZYHcFHHDDPZlPkc/wA6O6Xpdnp0L2lsxEMTIcN95c9m479/ypnyNlOsYcs97Cxmh2bbFc9ljk0O9bS7/LSQynw2b+JTgqwPuO/0rY6Rqgg1FIpZD4d24dJBz4M2MEfRu+PrUfXYM1jZ6ksSmazXErleZIiefxU8/TNZiO2E6I+mSeHIfmTDfKWxnmjw8Txh18oqICaOzt1e+LfRn/N3T9w0ChdTsVM0IQ58ZBy0efPzI9xivka6gCkgDFfdekajNrOjWl0iIl3EcvC4HdSN4U++dw+pr5y+Ofw/fpzXH1TTov8A6NqB8SMrjEUhJ3R/nkiuu/pjiOhxo5D4j7hcVxqkLh2g3GD8FxF1I703H6VYljKnmosYNeiLiyE0CnrxSYyBinIvI/pTqFkqZ3ZNSsPSotvPBp4c8A1IKQClVPM09e3FLGMipEBB+lWAKQCcsYIBxxSgBTzUiggfWmMRnHnU05CcSrYFNW7itLshmQb0Iw3GMgjNKqHuK1ukWs17KqAxquyPMzIGEYxwPU/T2rB4zK2OABw3KMpI3SP7vJc+6dubezsGMkqgB2A55PPB/Wr9xIk+7w5FYAkcCq3U2j2r2Muo6cn2ee2uHiu41YlHYMcOvHAPHB5zj14oWWoWzW4ZpVLMuAuQKxTG2T+41REjov7TktzLdQgiO6lVOxUOcflQS+ju/sySXTyeA5yqliMr2zjt3ord3KOPkG/n+EE5pb+9utXs4LOOznxGACUhc5wMDywOAKmy7CDbzVTyHgguPgECjsUXbtBANW4VSJ1LoJADkqScH2ohDoequAU0u6KggbmjIGfxqSTQNWhUs9ksYAGS8qD+ZooSsJsXD5oXsXgXDT8lRWI3Umy3QoWPA8gKKfsiyiH/AFDXcjn72wqo7fQmvaPYzi5d7l0XAAAjcNjPftWr1fWomtI9Cit7WcRTCVLlEXxEGCGG8clTxwc8gYxzVUtQWPDGq+KnDoy9y6h8F7HSEtdVl062uYpXtYo5Jri5DkM33wAFGBhRj0GfWq/X3VbWXTc97pEjxmyvIgr5GJCkw3e+PKrfwp06FPh9rl1NM1uolU+IPLAOB+dcp+IusSajodxBDJuhVwxOMbnLgsfxrhOxNfxhxdkNc0eFt12zZ20XCbNwXAn4rulnqljrOkwXNuFktrpN2084V+GXjzByK+WeuYb7SOoL3TJCyLA/yOON8Z5VvyI/WugfCnq/7D07cW1wSTZSeIhL7QVPBB9uQfxqt8S9L1bqm10zXLPRrtjIxiV1jz4sZ5Ujz4Of/dWnwmmm4ZWyRH/bPMn4j6ITilXHxGhZI02fvYfI/Vc9tJN2jrHuzIs+RnnOef6UUUJa2sctxIIipLYHes99qbS/Ft5oGjuY3IZHG0o3Ygg9jQ2e5nvHzMxI9PKu6Y6zcLlPaAwDmbWWsGtQahZXllFGBGWV/FK7STnH9f0qOKxJG12XaP4j6etB7Dw4ldpGCKAOTTLrWWnHg2w2jsX8zUmGwJUnTgtBk3t90Uu5gLXwVcSPE4BK4/pXQfgz0xH1D1VFNdpus7JTNPkcEDHH4khf/VXN9F0K+1CGZtOtZ7rBG7w0JC/U9hX1H8L+nZOmumYLd7adb3UFE8lx4R8MLg7VyfPktj0ZawuM13stG9zPeOAtPhcBq6lgfgfhaXVEW8SW4lJhdmzLIcjaq5JYjyA5P0r5W6p1ZtevtZv3BCy/9oHusYICD/2gV3v4sa9Ho3SrW8M+281IfZwAcYjGDIceXGF/9Zr5sm1BJY54UAKFCGfH8q53+laUthdUv/5YHkN/r6Lof6hqWa2wA4HqR9h6oJBxcISMjHau19B/vOmbRrhmjgS8mwVIOBtQnA+o/UVxiGFmuEEas5C8hRnFdn6Gt9QuOmltLPTb242TtLM8Vo7+GSAADgcZ2/pXScTaXQi3X8rkeFuDJzfp+ERktnZIj/21ZHCA/wAI3Ke/4mhvxCjjh6219ICGjW+lClexG41pxpOqXlykL6NqggQqmPscnA4yO3tWa+ItvLB1tryXELwv9tkO1wQQN3Hfyx2PpQ/BifaSD/1PqFt1wboGk8/ss0h9eKnHlVZc4wfWrsaqyg5z7V1xKxwFSnmeKVQpIBqZ2MCjI5YZzXr5IxGp/wDEzQ6eeR8KMnyFZMz9LiE/uqW0RpJJJSMnsK0On24jti7ICc0P0yxfaC42oO+aMTSAxqiHCgd6z5XWGETCzmVHczzNJtjUIqjjFURb7JA5O8nlhRK0jDQMVUyPnvQi8kImO1iM8EUCXElFOAAuU9x4zBiAPSvVNax71XzIr1MnDb5XHq95UmcV7zrsVwqd3p1NFOzSUktPhheeWOKFTJJIwVFA5JPYCprCym1G4S3tE8SZzhR/c+Q966JpWl2vTawxSNG97IczXBG3w4zklUJ8zjGe/P4VfFCZTfYKxjC8rO2vSjQyxR6gQ13I2EtlYYT3du34D861nU2vWuiJaaTpoCC2DxyNkFQccAAe5J+tZrV+ofFvrqSxDRbnxGc8gBsgA+Q+lAb2RZ5GlmcEk5Pqak+pZCC2Pfqi2t0juqa51m8nkOSc4IBC9s9/pVUSMPnkZlcjse5qH7V4YKxM2D61CXLHJ5J7k1mue95yU2oBWXugnyx/MO5LioZbyd12ltq+i8VAxz3OaY7gHnmo6Qould1SMfXvUTZH3iAK80hc+1RSOSeKmAhnOCSR88DtUJ5NePNW7C38Ry7D5V/nUiQ0XVABldpCfDAUQZHzNVpYtvlVhIuC3fPap4It2HkHA7D1oJ0nNbMUAFgoYIN3LcAVLOBt28KKnfkf4V+mM1VuQNg5qkHUUYWhjcKokfiybW7Dk/Si1vaMRuGR6e9JpVgZcFhjccmtVBpm+SNAPlGM1TUVAYbK2lpXSDUUFt9NLfM6nNGbTTFij5UmT2o6ulmOeWNVH7r5SSP5elELPS+EDfLubz7YrJfUF4W9FR6DsqEdiWWNRjCrjH+/ao7vTwUwy5IAPArRpZmzuG+2AtnhMD1zj6U2VVJkEgAYj1qDDnCOdD3crCXdlvu4Yl4yclfOt9ocK20O6TAIGEHba3astDCZNYzjdhcKR/OtvoNt4QxON2efqT51GudcAdFXw+Ozybboj9nkeGMW37vjJ4zlR3/+aNW4RogshJIH8I55HFQeD+62gBZHJXIOc+9GumreGe/t7eY8FhnyGPKsOV4bGXHktnSdduq0uqND0j0nHFYgte6gp5Xglcef4+dcE6t1w6DCIrch9VuFyGIB8FT/ABY9T5fnXWOudbhXVbt5/lstOtyz49AM4Hv/AFNfOAN91ZrbPHDJcXt5L8kMS7m9lA9hgfhQvBoO2Lp5dtz9h5AZKpr5uwjEUfvH6fzyCClJJJWaVmkkc7mZjkk+5ozovTOpa5KIdJsZ72XPKwxlsfU9h+Ndt6T+DWnaNGl71y63NyAGXT4X+Vf/AOIw7/Qce5roFvr4s4/A0aCC0tkb5YoYwoUemBWnUcc1HTSt1eJwPhzP0Hisyn4U496U29VxjTPgD1RqAQ3UNpp2/gC5uQCT6YXNFZP+GzXI1zHqOkscZI8ZvL3211G9upr1PEWQowO8BlIIx5D1zU+n3lxOgNrKiK3JeVvP2Hc/SsZ/EuJHIeB5D83WmOGwLhOp/ALrK0RntdNh1CMDO61uFf8AQ4Nc81jpjUtFnMerWFzYTA9poinPsT/SvtawluLZT40yrkk5jY8Gn6he2+pQi2uYob+2kXDrcRBgfwNXQ8eq4jaRgd5Y/Kok4RG/3TZfEun3rh9kzYlH3Sf4h/etvpGpgvFKGIfaASOa23Xvwf0jUJTN0rL+yr9hvFs/zQn6Hkp+o9q5UlhqPTmpGy1m2e2mYD5G7NnzUjgjPmK3m1EFezXGbO6Hf98kB2c9C8NeLjryXSGMUq7mUr4nI9FPYj+oqXT7l7JtgDu6HaAAHBU8jJ9qXSS7WiCaPJj4ByMY96muj9jHiwW7BXARl7gE0KX2Fit5rb94ItPO11A7xn7PJIp2E84b1x6U+3kuGUpdLIm3AVnwVcY8vSh1kR4JaJSkhOdrHJyPIE+tG45vFiHiMSc9tuMetDE2R7ci90B6vv49L6fu2jmZ52TajE5yTwK4lo1zLp1wDGSMc1qfitqLSXdpYwSFPCzK+3jnsv8AWs5pW3UEKNhbpF5H+IDzH9a16WMMpy92zvRc9WzGSrDG4LfXmu+dI9TwatYxw3bgTjAUk53eo+taW4lUry2PIg8EmuB6VfSaVIhR8jIB59+K7L05rkGt2wS5A+1xJycD5h2yK5uqhMBuPdXVUNUJ26Xe8jEM32WF4pQHUEsm7yPng/75ArEX9sNNvWfToyEmcs0YGck8jA9B6Vr5bXexKMWJPAY+g7fSgWuWJmhfwnUOo5ODwf8ASq6WXRJc7FE1MIew2GQq8cjeAZmgK3EJBXsCFznHvnmtVZ6oJ4AV5SQc5TBHl+dBNF1Fb2KO3vD/ANQF2l24z6giidtoa6cr3FzdzTRkgBEGxkHfHHI8smiqizhY4QkGCLZV57R7OUyYzGe7Dg4onpt0sUrIwVkuFPdsZPce4PbnyNBzqkr4jG5v4hu4wM0u5dy7QMtznPasCUrW0ahY81tz4sQWF5DJGVBi3ABiM42nyyGAP4miMwSaeynjCmNx4UyAfwgEjnPdSMevA9KzNpdvqGmeFLiS5tpAynGDInmB7jg4+tEtJnGp2d1CjvE8k5eNz/A/H9RmhNSypYi0XPLf480ckVLlri0mj3QSAjaSM8jn8CDXHktbrpjVZdLSR/Ejk3QhuRJGeVI8+1dH6l1xOn9EuNZuIleO2j2yRjB+YHAXvxySM+hFYPqq8tOpLDR+p9NLFYn8CYA4ZFPK5/8AK2R9GFaFI597Ed04+KpgOh10b6Y1x9UnvbO0kFtO5M1srDGyZT933DAkVofiD0snXvRlzYBfBv4wLiyR+MSgZ2/RhuX61zGwuLiTVFurL95cFi5XHLHuePzrtem3yX9ktxATL4L+HKPMAkEn8CVb6E1cZH0c7ZY8EZVVfCJGZ2P79V8H39s1vcNFIpV0OGU+RHcGqTx4zgcV2j479GtoXVTajCiiz1TdKu0cJKPvr+fP41yCVNte30NSyspmTs2I/wAryypgMMpaVTGSeOKdypzXjwaTOT64o0IOycoHnTlTLc8CmjhcgVJHKM4IqYSsrCjbipQRmqzSYI9DTt2TnNTCkre/JwO1NI3dqiVyDnGfaurado3SFpp9ml1pOqatqkkYLMl3sRnIzhUVc4/Enz9qBrK+GiDTLz2RENNJUX0DZc0hXkZ4rfW2lTtYQGyYqbq0TBCZzj28yCP0p/UE/S2n6DqN7pfTStc21rvWSe8ldEl3KMMoYZ43cetZifr6SbTooNGvbnTCFGBFGqxc8khRz+tczxWb/Vadvs2CDz8vC/gtKjcyhmIn5jl+hRa5oMll0hqCRpI42+LI55z82SzenIoxocEVhpNpKjRxzFflcbVPI4zjyFc/v9W1i9SRbzW7qZZOGUgYYfSga6JZk77hrmZe52yBR/Ks5tBLLFokfzvgX5eNlGStijl1xsvi2SB6XXYpNXO9BPqKMkf3iZlXj0xn1obe3+nNexTtrkEUChmkQzAlj5D6VgAbDcgls55Qo5DXbAkfgBU4OkohZOn7JpdxJM0srjHGABu+v503+lNjOCfgB9ypf6oXjYfEu+wWmu+sdEVlWXULeRVHOCWNZ676u0iacl7oSReQCHIqFLiykA26PpkR5yVgz/Mn/ZqZ3QR/Ilsm7A+SFV2+3atKDh0ceRe/w/Cz5a+WTpbyP5Umh6ppNx9rJvEhJbcPFQjdn04q3dX2iRt8uoqQcZIiP+zWfuvtEzOC52/kBVM2LTtudiW+vlRDqFzn6tR+n4Q4rtLNOgfX8rd6P8T5NMsJ9B0a2+02dw6ucr8zMMjJ8h3qpqWlzdQaayy3+m6SHYbo3ZmcYOckKCMn61nF0YrZJcQHdvYrlOduPX07/pRvTbGNLoG4TxYo0D+GR97GMj3qAoqalJkYMnJPUhSFXPUjs37cgp9A6IsrZTFP1TZ7ZHCsEiYZzj1I44713XXvhFqWgabocV913p94JIf3MFvbtMyJ5BmUntxXA+ob7TLzWbh+n7U2NrhP3O/cEfaN4BPOM5IB7ZxX0B8OPGPw9FzCPtN8rziMSebYBA/OsfjVW6jphMACSRv4rW4RTMqKgxE2AB28FyzXPgZJrWs3F23UdusspXcPscnfGM5z7UJuvgHdWf8A3uotJs0b/tteCSIyH/KArZx/WvpPps2+t9L2VzZ20SXAtla4l24czZwys3md2RjyrC9d2ctxfw2erWq21pDFLJaTKxbe2B3OfXjGDjj6jn6b+oKqSp9mBADcHGcDkL/oW1PwWjERmAJcfHr1XJY/+HvUZVZ/+aOnyigHPjSY/Vap3XwMktE3zdVaCRjcFjldmYe2F7/WtoloqMUV3TBB24J75pZIEaM7lLSufUZ49q3xW1Qddz8eSyf9PpSMMPzWatdZTp65s9M+1W8+nKDm3tlZc45wWIHJ55rs/TXVOndS9cdVJqlnHNcW8SRWCTfMltECoARewJHn+VcD6j6dvJJkvLEI6Id20OMkefHpiuqdHy9O3N5YdRXt/c2et2lqsd5b28XiC4VQACwIwOAAc4Gcc1ncVe10F473IIxkgm2/nYi/ii+Hte2azxgEHOLjO3xsbeCGfGr4b691D1MlxZzwQ2cFmgEV1ciIoSzE9++eDmuWS/CrqOzgaSdtPSHG7d9tQ5A9hz9PWuvdT62/Uury6leZjklkOxS24qoBABP8z60EebeYwRviQ7QjHPAHb8yKu4fU1NLTRxG2B0/lKqo6epmdI69z4/xsuap0dqGmeLNLNaNkAfJPnjv6d67f8D5PH07qKFZ3hWRrWUlDn5lLZ9vb8TXOtbVBE/jlwpBxs7k+QPoK3P8Aw/QF7fWVkz4TxxA54828/pT8blMnDJHnw9QqeGQsi4ixjds+i7BaMdasRqFjLGtmHO3awJdVYqWC5zgnIB9s9ua4z8bhu6wi4I/+m2mQf/4YrrfSelSdL6FcabfYk2MyWs3icNGWyCR5HBxj1rlPxwieLrNN4A3abaMMHPBiFYf9J9mOLPEfuhpt45at/jJkdSM7Te/2XMlGBzV2zkSNzvUMccZqoFJNW4oVZSS2Gr1iR4Dcrimg3VS6jMk5Y8j0pbWzH2hS/IHOKsTOkKAL8x8ya9ZRyO7FOS1Yr3ZurA0XVwyMYyvkTgYq/JakWamYhT5D1qnZ22ZmJbLL5Vf1W4LQRrjDDtQMrro6MYJKngKQwBwNpA7VmrkGW8YIM5NWY71/FWObODxVuC1SF2dzlj2qhoIN1J51gAJLfCqFx83pXqmtpVhmLsAwP6V6mcSCrGWtkrhhr2eaU0ldouAThxS586aK0fRulR6prKfakLWtshnl9OOwPsTj8M1JjC9waOak0XNlpOmLFNBgWe8T/qpYVnc9tiMG2Ic9idu78vSgWua49xqbXMMm6TCqCRwNvAwPTFT9U6o1zqM0sbmSNyY25wMqfb2I/Os082BgBQfM96tqJtA7JmwRuALLzToRnYd3mSahaQvnHemPljgGvY2n1FZ1lAvJTgpJGaQqV5J4pQzd/Ko3nyCP5U+VEkWTDITwAM1Ex3HvmnFsDnioiSTUgqHFIzYqMn2p7dqjPNSCqclRS7hV5JOBR+G3EUSJj6mqWj2viO0zDIXtR6GEuckcnntQU8ljbotWigOnWeaiWDgA+fcVYSIkhVHAxVhYs8gd+BVuOHGARis10i3GRKi0ICZxkg85oc0DXN0kQ7E8/SjN3GQrbTgVP03pv2q4eVxhQe/sKdsmhheUnRdrIIwjOj6aEUErwv8AOjmnRbZW8MDchwCR2PrVm3tsrGI1+UDAFEYLZoz8o+mB+tYUkmokldNDBpAASW+ns7sBjJbknzrQ2unxIi7DkocjPJUeuPfFOtLNvswyDlvUd6vwwYDtG5R0G6Pnz9DWc6UkrajgA5LP6kfEMUhb5A4II5oXqMYjMjxk/MQWccjt2NanU7pIpB4aIqPlg3rjvWN1+eUiQp8qnHGRjP8AvvWlTEusg6oBgN8qt01aiSR5JQN7sRHnz9a2cRiMDxuSDkElTyORQbpiLfEWC5ZI8K2OOaP21vGoL4LSHGdw9O2Ppn9aHqnh0hKalYWxgBWzI6lPs2WZeQCO9bTpIb45724hIaJGJJHJ4zg+VZKSHw4zIr4VV53DG045zR7prX0sBNb3EfiWtyu11YZBBHtWFVh0kBaxaTbNdcrluvJq/W9yNJ0aIvcajcM8rM2FSJD3Y+S5x+VdI6Y6X0T4dWRt9OnS71iRMXV6V5yf4V/wr7efnU7T6bosMtvocSQpJwZNxZmHkCTzjvWbuLd55tyu6Fwc/NUTqnjEXuxjl18/x+gRsQZJ2r+8708lqbiaW9cCY+IGHBHv/Whl1EunqshnZl7BCBlh/eorSZkUBWJ+XIycCpry2iv4MXUZLA7kcNyGFJrAw25IwnULjdErJ7rw45VDFTwdx5Q/2qxb3VvYs0UESiNskgdkOecDyoYTeRQpMk/ir/EMAbT7nzqeC92yJ9ohhbcfvbME1B2ysa0XRqDW452khTD88lTj9fWq2tah+zrBr2RHMUY3SBTllGeTj0HpVZpbe3jf7LHsbGTg+vpUoaS5t9l6N8fYA8Eg+1DWAd1RGg2VYtBKxuBiRT8ytyd3HBFZrqKcC7s5JYUniWTKh1yQcHkZFHdZkW3hENipQhAF9uMVjeqXnMEVwiNJyn8Wdo/lmi6Uf3BZQqO7EcKybXxs3FqwjAbBTPc+Xf60Qltke2e3v0ZlHPfuP70K0qSSeFJAw2g4IPccUYmucQ4PzME271rQkfpIBKGiaHAm26rQ3EEDISxA53A8HIq41w8Du8aL9mK7gSc7W8/71REMdxEwZSWXBU5wPxoX1jcHS+mpj4qeNP8Auoihyct3/TNR94ho3OFdfQ0uOwF1x7Xb79raxeXYyY5JCEz/AIRwP0FDgkkRSWFykiHKkeRq+ls3kO1OaHauGFdW1zWNDW7DC4h7HSuL3bnKJC6bU7VZ4VWO4hGJlU4+hHsaOdOdTSaXKkqv+8jGOfMelY9GltJBNDye20fxD0ojHpWo3kgl0+xuZd2CBHCzfyFCSwRvaWu2RkdRJE4Ob737lfSWl6pFr2mrcQR4Dgb03Y5qzNZCRDyR8n8Q5/H8awfwy0jW4Xmk1CxutPt40G5riMpuP+XI5roQmJUFMB+PmA7H39a4epZ7PKWXXoFJKaiEP5rE4aw1JjLGGt2G7P8AEpHcgeY7Vo7K4IZIUG+GQfKRnA44BoNrcMkkqSx4JVhvHkV86J6d40ihYoyygDCrxn0x6UZ2rZIQTuh+zdHKRy3V82aKQVba/wB4ZGKnkgKx5chjuycjOKSXKsGZGyQN+fM+XHrUtqGkM6SnxAPmXggjz/HisKR43WmL2uifTkckiXCyYx4gZXH8JAyDn3GRRGwZ7We5yACk5Zx6+4+vP5igultLbvcyQFSVVRtfPzc9uPpj8RVDqXrO16X0qS9mG95cxW0BbmR8fd+nGT6Dmhw10r9LBclAT93U52yzfx16zUW8PTdof3146zXRU5/dKcoD9Tz9B703oLTll0aTTlc/Z9UtyFVzwsoAKt7cj9K4ot9ea3rM19qTGe5kYsxPY+gHoAOAPavoz4eQxXPTcO0iK4hZvBcnAyD9w+xDEfXFdZU04o6MRA5GSfFYFFL20j3WwcBZjTneJI5CfDngfDY7qyn+9di6W1ATZmtxmR1V5ISflkQjnHuAxH/prmPWNmmn9T3KLH/096q3Cc47j5h+YP51d6NuTY60skErOI1XZGTnCnO5fqCeP9axqsiRgePNbWjt4LLUfFzQT1L0TqCRBWuNPYXMJC8naPmH4oc/hXyHcRc5zX3nZeHcWrTSKWEy7ZM8g47H6EE/pXxf1vpsml9RapZyxxxtBO6YjTaCM8ED6YrvP6MrS+OSlPLI+O68/wCNQAESDyWLm4OCfwqMNipJR8xIFRha9HXIndeaQjgedKhO3IHNMPekDFDjyp7qN1MkxPDU4SE8iq5PzZqWM548qkCkCrMbk488117TJ3sbSG4t/EhvGtQ8JiOx+FU5z7jPORXJYkCgZq+2uagFjj+2TbIkCIN3ZR2H0rB41w2XiLGCMgWPNbHD6uOkLjIL36I1rUmoXmjdQXetPuu79pZ5QDwC3PfzPv6msdp9jO1nb7Y9zHAGB3P+yKIXGoz3UZS4leRCMEFiRihqwQRjCxYXGMbiRQtLw2qiaQ8jJuh6qaGVwLb2AsjFt05qd7GfCh2xFsbpZEjB57fMR6eVWrjpG8thKZPsOE/w38LZ/wDL83NZ3wocAbAD9TTDZQOcmMZ+pog8Pq74kbbyP5VIlgt7hv5j8I3p3TP25z9p1LT7GEbjvknDEY/yrkmob3Q9PtCBJ1BpzoWK7oRJIceuNtCzawBceGPzNR/YbfIJjH5mn/0+p1XMgt0t/lQMsOmwZnrf/CKx2mkKoE+uwBFIyyW0jH8AQKFXMtpHK4t78TIpG1jEy7vU+1Oaxtm48IEfU1XutOtlg+WFc7hVpp5oWl7n3t5fhUktkIa1tvn+U+DUbFrkLe3QihLYZlXJx64JH5U79q6WEJF0A4PygAYI/Pig82nRkkLEme2MVTudNMa7gnA88VQ2o1c0z4HRj3bo3ca/apE6QXLbWJJGQM+maJw69pt9FH496kZVcbTkY4rFJFjuP0onZWImHCZP0qEzrtyVGDVqsB6rRRT6YNv2a7gzzwXC8/jXZPh98UNH6X0Madrd7DcRM5khFswLwk8ENkYIOM965Dpegxy28r+BJIw+6AM/7/0o7YW6fabfdG+1WCglDj/WuW4m2GuiMMtyB5LqqCOWmcJGgAnzXdLD4v8AQUUksmnx3qyyj954aJ8zf4iB5+9Aesvib0zry2cNrZ6lIIWkZidicnAAH6n8aXW+lzo3wr1m9ewe2kIiQu8JAB8VPlBI4PP61wtbl14BxWRwbgVLXaqmEkaXacm/IZwPFaXEOIyUjhDJY3F8D6brq2n9adIWE3/WaRqU5BBAF0qc45zwT+RFOl606Jdiw0bVs8hR9ujHHudvrXJ7mf7RI0mSScd+9V/EOcCusb/TjXd50rr+Z/KwncXcCQGCy6xb9UdByWhS/wBK1YOuMJFfoAeecfuu31q1Y9W9B2i3CrpGshJzl9t5HkrkFVz4fPYVx3dTlkPbNSd/TcJ3kd8z+VEcWkGdAXa7XrL4fCWKS40fV1MW04+1IwcjvkbOPSqd31V8O57iZodI6iRC4IWO4i/HuorkmSaTJ/Gpf/52AbSP+af/AFWQ/wDALp15ddOdQWk1toOk62l0qMVee4twijPGckccgE1qfhING6Psb2Pq6/RIrpUQR2s0bHIJ5bngckVw4N2zyKejFWoeb+nhLCYDMdJ+J+ZJ9FfHxFrXiTs+8PH8BfWtz118N49pm1XUG+UcKEk5H0J/WuF/FHqu06w6rudQ02KSCwSOO3tVlxv8KNAqlscZOMnHrWIjZj51KY943GrOF8BpuEvMkZJcRbKlU181WAHbBRjgE8YxXor1NjLtyxqQxIIzuPPlVSFBCSXGSe1ak8h2CzhcFTLC90wH3YxRGM+BGywj5yO9RwDCn0xU7MEt2Kj5jWc5yva0DKk0krbmSWY7ye9NvLlJnZiQMdhUEEhtoSHHLVFJp11I3iqhdfIChn25q5pOmwCfaxCWbe/8JotpiQ3Oq28d4SIXcA4oj06ul2qg38LTyt5eQrRx9Q6LbXMaSafGYkb7wHIoGWp7O7dJWnTUYkAe5wCXqnoS2s4I7vSHJiYfMhr1bSCXTOorfdZzlkA+4D2r1ZUPEhE3TIblbs/CWyv1xCwK+HqQU7+VNr1ErxdKK2mkK+ndLyT7Cr3cxZSB95UH8sg1jEwWAJwPM1vNTmgHS+ioM+H4O9lA+6CxGc+vFEwY1O6BEQjJKydzIks0joSsbtuUA5wPLmqbjOdvYe9LI4A44HYmmLIpBGcVn5JupucNkqgkZNPyoB86i7AV4nIPpTKN013LcLzUbfLwcZ9Kl4UHBAxUON3epKspjc8dqaVI86mIA74zUbmnUCFEe9IFZ2CqMknAFObJOaI6Fafabwu33IhuP18qi94Y0uKUcZleGDmjllaCCBIh6c+/rReC1OzcR34AptpbGWUegowLU/Jt4QcYx3rnpHlxXZQxADAVGOH0B47CrDQbVJHpROG1CP8Adyzeopt3AVgYD5ccniqA4FwWgIiGkrL3jHJA8+1bTp/SxDZop4JXJwPOspbwi4v4o8fKGyffHb+ldX0+xWJFR++3sRU6x+hgAUaCHtJS4pbSKKHc8w2pGv5UUt7FS4ZkCgjJ96jit1EvKcHCsf1xRRZAXIX7oPfGciudkJ3XVxtA35J4RUGSdoHA5/Sr9msbBt+G9cHB/D3qkkZkYCQqT5g45quisJAS4KZwcN2J7UJa/NHA25KvqaQeObeEozRneiE8kH+2DWQ6jdYikYTG9gAAAMD3rS3DpaNIN2HOWJLAnnyz+grE6hILm/QKoClgoHnxzWzSA2WNWusLdVrNIjNpbPuK7H5APkaLRTK0q4k2sRwAM0KQgQRoPk2KDx6/SpVnt9Lge7u3CogyTjOKCeNVyUQ06QANgtOjboCs6Bw6EMCOD6013jljV4VTCjaAvIPHagFhraa+AbScrAAOAcE5ozHCbeBynGGwCMcY7UG5uk2O6u1axjZVLi0NxMrRglVIzvf7vvtotamMBUYx5I2nf5CgAe5iu7oyO08UjBkCj7gx93355/GpJbVJ9jAEGNs8gnuMGk9t7C6rY7Tm2UZltlW6hn8QEZ+dd2QVPoPXtVyaYFCobdgZyD92s8wY2wWJWYjj3JqCK8mjkV0VQFHIJ5qktJ5q8OA5I9Fd3NkY2Uq0fYjzohJIt/H4kC7Hz83A/QUFi1RcrGzYOMgEcCrUEiRB/EBQ9xs7An1qh+QiGYKbcQXOnvFcRyyyHdghj5+n196txXis7TuB4pUA5z5ds+tNOoyyKwYRSELggvmqiM5V8Juzg5Ax34ofViyJtbKvyXYVkkmXKsMbj5E/0rN9WyGa3+QHagBC474PkK0UUcjqFYM4X7vGBn0oD1UjtbTgAxoiHuO571ZA4ds3zUai/Yu8kP0f5osxgxSjBwTnP4Vqvs25gAEBPG3BxnFZjRoGms4pS5Vxww/xL/CRW6tLeC6hjRnWSZFGxiTyP6kVfVSBrkLS95qCNZyWzHsAe2PKqWvdEN1vbadHZanFaPBI3irIvLZAwRjjyP51tkWG4tmbO5o+Cwz+orH3V8kGpz2qyZliAkZP8Kt2PP0NDRVMmrUzcf4RcsMTmaH7H/Ks6R8CtGt1R9S1aa6yOVUhR+mDj8a0SdKdOdPxMljpdvcOeMyRq2ffJyT+dCLTUJVUBx+6IDKx5B9xV0LM7fKDhgct6VGWunk94qyCggjyAiMN3Y26J4WlWnikcusQP6eVWf24yZSLw4y3ZY1C8flQ+1shGFRiGJ/zZ4qVrND3+XHkD5UA+aS2StBsMQ2ClutVluUKyXBKOQD8vbFQwW5bPh4MZPc5zU/2SBly5Xdjv2qONSn/AG23qTkMgyG9DQzpSclWjSBYIZqVpuZiMorKQMef1qTTrKeNLe4spSQw/eISCAfPFHLqwN3DsYtuHI5x25qHR7QQSy25cYzuC+x5/nTx1H9pzboWZwLgQpPBJwSgDY8j2qJJGtXDMDx5EjNF7m3jjj3M6qo865t1f8QNM0AiOHF7fjlYEOAPdj5D9aogjlqn6Ixcp3Txxxl8hwj3UXUdh0tbNe6hMoikH7qNcF5jjgAfXGT5V859UdV33VGuR318+1VkxDAp+WJSew9z5nzqHW9avdcvGutTmMrgbVXssa+SqPIUKjgaa7t1UE7pFwB9a9D4ZwuOiGt+X236eX5XEcR4g+rOhmG+vmtbotswl8QLuxyQBX0F8Kgr6a8U3ClnRsDlsgH+mfwrjGmWbRKCM5c4wK7d8OYzFpU+fOb5CO4+UkVlcRk7RhWrRx6GlS/EqxlNtpd7MA0ltOIpCB3Vuxx9VH51mbZ44b2N7c+Eyyh0Kryp9PpnyrpvVsf7U6bueA0ix7k2+TLhhx74rldui3KKkpKFsYYeRz/asKE9pFbotmjf3SCF2/S5WWw3YAG4q2VxgEkD8s189/8AEHoy2fUNpfrG26+tQHYjALx/KT9cba7jokr26b55n+zXrRRNH28KTaVyPYlRWI/4gLE3PR8M55a0uVySMkK4I/nitH+mqj2bicecO7p+P82XL8Vh1xSD4/JfKE2OahJwKsTqATVVzzgV7uvNnYKQnBGKRjnvTHOO1IrAge9JV3TvrVqFQQKqg/nVqJjnHpUgpNVnaSwC+VSMmVz60iN2I4FSsc47VYrbKmVIzTWwuKnYqO/fzqGTB/CmVZFkyQjy70oPHJqM8E0m6oqCkB9TXiabmnKaSilGRz50rR+KCr5xSZp4Lc7ULY7nIAqqSSNg/uHBU2Me49wKtPBiN28SRW2kg7qzNzd3Tbk+2SlfMFq10lpe3UJFrEg3qRl3B7+lR6Z8Mdb1mCSeG80yFY87xPcFWGAT2CnjjvWJPLSBw0kBEGKpLfdKxXjXOf8A9VJ/7qu2Tz5BF3Kp9nxiiU/R99ACXvLLIJG1ZGJ/lVnSelNRuJdsVzZIBzukkYD6cA0NLPCGk3Coigm1gWKns1njdXF/dqy9mjlbIH1FdctLeG0+FeqatBdGTUY7u3SKZpmLpl/mxzgnArH2fw46jlYOl3pkQL+Ep+1Eb2IzgfLzxWlj0DX7fQr7RtSnsri1ufCdGS7VVR0b5TymSeSMe9cvUVFNLLH/AHBYOaSOovldZT09THG8CMgkGx8Vj9S6y6h1Wzax1LWb27s2IZoZJiUJHbI88UDzjvXZOlfgHfdQ2k91Pq9hp8UTBW8Ri7fgBjNc16p6dm6X12/0m6kjmms5miaSI5VsdmGfIjBrruH8Q4dUOdDSEXGSALeF9lhVVLVR96e9/E3QUGk8+a9xSD/ZrZugbJ2f1pw70ij0qQAA+tRJUgE5cmnhcfWkXOakDY4NVlytDV7bzipUTnmoxyanAHrVZcrmtU0anbmnhjkjNRhsD3r2/niqXOV4sopjJ8o7ZPep4YxIV3ckVWZjLPyeFHlR7StME6b2bw1HnWVK4C5Kkxuop9ja/apPDDhD5Zo0mieFCRclTu7Y5NRx2kMAzCN7f4jTluyDnAwONxNZsj3O2OEczS0ZGVLJo9msSjazPnjNEVt9Nh09iplFyOD5rim2lwLtSkeXkQZ4qGGOeV32guM/dxWe468E7Ixl2ZA3Qqe5iQN4EZVfXFCZpXmyIo2PnWxt9Bur+cRqgGeyEVoLXoyaLwxdwGEN3KjPFVyzxR+8cqbIqibbAXN+neoLvQb7xELeG3DKK9XTrnpSBolhsbLxH3ZMpHevVlyyUk7tT7A+a1YJK2mbojNx5XXyAaacU403HrXrS8gSCtM1zJqOgQQwqo+yOY2UcZU8g/z/ACrNcZotpF9FbLdQXK/u7mMLv5+Rgcg4/MfjU2HcdVbEbOseaHTQsX2spUj14qLBU7TRPUIJYZWNwct/i7g0MfJb5RxQpBBsVN4sUmRu45NewfrSqAc5rxO0eQNOq0xgTS7cA570ikbu+fWldgcgZxSUVE70wc0/bn2FeIAHFJR3UbVrOnrXwtP8XsZWLflwP61lxGXI9TXRLCxKxW8AHAAH4Ac0DWOOkNHNanDo7yF/T7onptofCQ45xntRpbYRqAB85xwadAiIkcRALuM7d3IGO9X3hAjUlsHv+VY0mF2UMeFQW2cvucqu30549KpX00YBHJGCc0WclPunLEd8fnQO/mHzMgAOT2/nVcLdTsq+Y6G4UXTFmtxfzzKu4IV258vM/wBK6bAAgjbGN5wp9ay3Rek/9B4rnHilpfTI8v0FbaB0jeFhhiDjB/PP6VCtIedI5K/h7CyMHqvPay71CPvz/C2MAnH+/wAaWOT7IhTBlbBOSfM89uwqSW4dmwictk7gPP8A2arAM0YEXzOSd2B2zWRJ0K12jmN0030kkyMVCr2wG5OaIm3ggVpG3kuAqsFIIXv9ODmstfafcxTLO7gxqeCOMfhRqzvRPDsctkoQCx/P/wCaolaAAWlXwOJJDhlDteiUOsqj5RwWX1HpWIuCH1mNXcluSV8hW11S7ihjMToHDHDM5wMY7n+XvWHusS6soUqp5wB/etKjvpseiyuIFuoW6ha8SDYrZ4OBnPl6U/XbBdT6fvoLSYyXAjMgQDGAOefw7UNhLiMJMDHtALEDdkHyHrWh0oxxyhV5Xdklmxx9P6VRI0tsRyyroSJLtPPC4fpWqXGkzAxzONp59q6jofXouYljuQJwAAQpwfyrI/EDpwaLqjz2q/8ASXB3IfTPlWQQOrK8ZKsOxB5rVfDDXMEnNYbJpuHyGI5AX0Lb6xpU6ErMYJD/AAvx+RryXVu8qLFKSZM7SDgEjy5rjVj1NdWQCXaJdp6Pw351qNO6n0m5Tw5XksXPk2SufqP9KxpaOWLNiR4ZW3FVQzW7wB6HH8LoF1uJZfmjdxjK9s1Q+yXETgiNXA8s4J9/Sq9tb3l7Ax0zUIZk/wASkNj2yKsD9qwAGey8UDu8Tfris7WBi4WgYX+8Wm3gr8UHiyx7RhSMNgUUghXmMbgSMHJxmgkV8bTY8qSKg+8rRnkUSjv4dQ8Kazu0RoiNyN3ZfT8KCmJ3GyuZjfdSOiGbwjthkA+XIOSPQVbCtsQhpCx5yOFFWWRL2KNtxLqwYFSO/Y4/rUMjNauyIA0QXKgnv6is/tNWOaJPdGdlftJwIT9tZpSi8eGP4fpQXXt7W1wtujL8hbxCARjHlR+wZQonbKkfKBkc/XipNQ0yO1tz9kRpLeYFdrEnw/8AQ+lVRzCOUdVa/vxkLD9N2rtFEocqrjI+TBH9DWvgtPBkiE2I5o2HzoO4P86HaBp8rRwRgbFjYAc8D6+YrcR6D4qJJORuAIOTnA9atrZbSG5QFMLMCgjljt3O8MX2kFguM+5FVbu0srmUPcWUM3ylAZIxnHoSO49jRGSK2gun2hTIYcM+4ksF57fj3qmCZzkEA9uPP6dqz4nf8gUfqvghRCGPw1ihKWyr8oURggemO3HtTxYzyBRIVZiMMy/L+I7/AJVdjswyKHC4PfyAPrUwbw3LfKR2IB7jtUX1KJabIaLBkYAysD6sP7VYEL4UlS20cZ7Vae9tYmUhwhH+IVE+rwMuVLTDggoueaH7Rzs2Vupx5KEWv77ABO45b+9XEttq/Mw74H1oTf64trG08qLbqvIeZwM/1rJ6j1/LJE0VhE12zDhlXaB9CatZSzz+4FF8gaO8bLosToM/vFC+u6gOsdaaX07HLPPJ4gVeVj+Zs5wOPxrm3h6/qfhRb2tImBISMnO33J5/lRxOjD+wr+KSMtNNbPyRklwMj9QKNbQwwOBmkvfkOiDc98jXaG/NY7qz4n6l1AzR2GdOtScYU5kI+vl/vmueXKNuG4ksx5J7mrI8iRznivXQBiViBu967+mgipQGRNsFx80sk+Xm6FSBo3II4q9oVmbrWrKNfOTccegGf6Ukv7yMYUcedG+iLR5taMicpBCzfnwP50VNLohc7wKHhi1ztb4hb21tgxBX+EgDHnxXVekWNjoMcoDMhuWZsfwhV/lWAsoRGBj727DD/f4V0/pzZY6XYxPiRCWMgyPk3naP5EH2NcPM/Uwrs2s0C9lpniW5heIICOGHlnPf+VcaSNop7q3Z8PbzMqr5gA4rq1jdM0sltsAjhH7ti2W2nI59OQa5xrNsYOotQ3HZmYOD5AsAe/41m0p0lwKnAC2TStvpF288lxYM48FoBPazAfeZXDYI8iDkVN8SLM6x0bq9uyByLVpFA5J2/MD+lZjpHUJLLV2tr4b4prnwo3POMgng+4rfrskjmt5FZUlhMeCMAHkH696qa801Qx45EH5Iesh1EjqPXBXwtdKFJxyM8GqJFFdXg8C6mh7mORkz9DihRBzX0i0hzQV47ICHEKKZuCBUa8YqRgST6U0Jg96SpsnJyeBVqPJaq4G3tUsbHNTCkFdjapcgpnPIqqpPHtT3bGMZxVl1ZfCSVuai3HHNReLuY8fSlLcVG6rJuvFs8n6U0t6Gk55ANKiEkE9qjdR3Tge3lT1O7NN249qelOlZPEbFCVIBHmarpYT3Ds0NwzFs/KhGAfSujaH0vaXNjavfuqwSxmSZ37KM/n2oFps2m6b1F1Nq2jpJJomnFmtGlwNz/djz75w2P8pFcxJxCOd72tN9P+FrOpJIAzVjV+LrO2DS2PUsmkyyGUxYDtngSDhgPYEkfhXRtNs44op0UGWN0OcYHIPH5VxvS9Qit9cF3esVV/mYseTk11ex6t0GaAbtXWDdHtYLEWcYI58hz24NY1bHJ2zbA252CMoZozA8Odm+LnksreQiS5Zs72UnGBgDPFGOmhAL2FJQWViN4xjtQq/1nTnuibe7h8EliTuwR6Vb0vXtHguFe9vok2/ddSGwfXFQqWPdEQAVXTvYyW5I3XQ+v+oxoWjbLGPbIEGxinqO+SOCPI5/KsB8P9BuetYdQub3UZ47i1CSbFf70bNtOB7EjP1Fe+JPVmj6zZQR6RqX2qRUKuDGUBx2I9yPLyqp8JNck0HqjTmuWWKyulNtcb+QEcbSfwyG+q0HQ0bouHusNLzfcZx5oytrGy8QaL3YLbbfRd76Juv+UFa2i1SO8MjbRDeSDvjywQc84xmuafF3SZo9c/a7ZZNVLytgYVJAfmQewBXGeeaJdCxWlt8R+o7TqbP7XzIlksjZAcODwf8AybsV0b4laWuvdAahLJ+9vtPdLiKYf+IgB3Z/zBS2T54HpQVFp4VxSN5eCZAA7Ft9vrZaM5FfRPsy2gm2b7L5cIwa9yRUki4Jz3zTQM16he64myZntip1PnzUYX1qRewGaiSpAJ68/hUiqaYoxyfOpl+lVEq5oSgEH1FTKTjOOKjA5p+PeqS5XAJ3H0p3BGKYByKkQEkADkmqSVNO02xNxdMf4R3Jo/JK+Uhtx29Kp7Wh2JCmMj5j60y6upIE3ZCkccVjyG5V7e6Fee6aMETvtHoKr+IbshEYqvtQkyPNsjY7nY5zmtJopgsnTcviufvE+VBlt8q1rrmyKaDp0li7TyzldwwAPStBBqUaSIIAqqp+Zsd6BXuoJHKr7d0eewqNrhJJcRARxtzjNByNudkexxaLAroC6/psVqXUsLxDneBVa06g1TUCZYATAT827nj1rEvfrI/gJgBeWz5ilttXvEudti2xMbcetZElM2xtk+K0WVTiRfA8F1JzOVM2i3PjSAcxn9a9QnpHSppczXt5JFIo48Fc/iRXq5yW8Ty0gO8wVtx3kaHAkeRXxsO1ITS00172vDl7tThSClA5pJItJqKXunRQXOWniO0N6qBwPwoTJ8mVVCD707aKux3Mb26QXMQcK3Eg+8B6e9J3fNyrtWrBQoNIQf7UmQeGODRW5to45CLZvEiblT54qjKFQkFcke1Um4NlEttuohgdufSkZ++CAKaIiSTjv5UoGBzxTqC9u44FeAycmlVNzeVK7iMgYyPakkrumwme/t0AyN4P4Dmum6ZbmW7QDgRR5b6msB0svi6mGUcIhJrqfSdn4sV5PMxA3AAevOe/41nVR38F0fCmah5lGks1W5iZhtIjySD64OPyGKjnZlOMDIXjjjvmrwVfAZYwd5Od3v8A7xVK6UIBH3YLk8Z/3gVkPyMrr2DTsqJYyZbG4EYyR3rM6qfkfYSf4T7E+VaG4bEcixsAqn0oCIvtN/Y2qLgSXC5XPlu/sKemy66Fqz3bLoWmRGzsoYR2UKmfoP8ASibN9mfJbsMHHmf95qWziie0tZZxj5gxxzg4P6c1Vg3XEvjMN4ZS5bPGMnt7cYqqUYK04u6AFchnV3VRlQ38QGOaV44kZXAKKBt3E1RCSTRxmcNGGJyF9z3zSts3FWLuD/CfL0xWJMLHC04zcZUgK3IKq3ykYZcHmhqQyWjk+PuBf7rDB9jzUzTNbrutCytH820d/wD5qWcJPG0oiQvIM7gcHPtxVQNjY7KeDkbhU72d7qJknt49mMMzk4P0A7msPLF/9WRhtKEHjOT386292fDhKTl+FGR6H61ioZgdbl34MbocnOPOtGjOHWWRxADU262khEgiPODxgeVTGQCaIQrg57j6c8VDa2zNbhgofK5wT90YFSw2zBA8jGMs5IAPJHkf9KqeQFewFEdY0iHqrQLq3OPtUa74jnJ48vr51wKWGWC4eGVSkkbFWB8iK+g9HuooSXZDJgZ7kE+9Y/4ldJ/aD+3NHizA4/6hFH3D6/78vpSo6jsJDG/Y+v8AKjxCm9oiErN27+X8LlRBDAvzUqMCRt8/emyRFTj86njgULlq6AkWXMAG6khkkjbdE7pzztYitNp/WWuWCqsGoSsoGMS4k/nk1n4YSzgDmr624xkLtx5igJmxSYe0FaVO6aM3jcR5FaqHr/U5SftkEEinuybkJ/Uj9KsPr1pdKf3dzbyHuVZHH8hWWVA6gDnAzVmGBlxngis11LAMtbZarayocLOdfzWi0PUNRm1u0ijuGNszjuu388V3T9ifaIGDqFdV44/OuS9GWqO1vMRyshUnHavo+wslECEqCSo3GuH49UiKRoYLWWrSkxx3cb3WBj029gndtomt8qyMeST7/jWiFh49sA0ZDKOCDnb61pBYqr7dvY5qzBZqGLYwSOBXKy1xdY22RDp2tGFh4NDktYY3tyiHaCzMOMdz+VDv25YuDGdZhw/YiZP78VvtXttunaiV4ZbSYg//AOtq+VZIREzAEEjyrc4az/U9bpHWIsqhU9mO6MLtpGmbvGn1WCI/4/tKZ9PWrtvbdMWNo0tzrsbQuSWVbuPJ/mf0rgsEMrsfkwM+VWpbSQK+0HtzWs7hVsdqfooOq5Hi4Fl1+66g6Pt2JXWJJIz91QzOQPfC96F3PXHSkAP2YX14fLK4Gf8A1EVyJkkZvu9hVd97HgAAeVFR8GhG73H4j7BUGvmA3XUJ/iJaKWNjo25jwGmkH8gP60IPXGsXd/bozQWtoZArrDEBgHjuc9s/pWMgu3jA34YVfgu45GLIpAxzRI4fBFezL+efVO2skkIu5aPXdCmlmM9zNJO/Y+I2cemK1nRWgrdafG9wp3RuVxt7+lPs4/2zpVrcopkaWMBvPkcH9RWp0G2/Y9viXiOUnDY4yK56srH9h2d+8Ct0xtZ/cZzUy6JHBIZcHIGO2eKcVi4KsCAR50ur9Y6Po8bG8ulVscJ5t9B3Ncp6m+Jl3qDGPRYxbQ//ALr8sffH96zqWjq6w+7YdTsh3VOj3/5XNeodP/Z+s39rHgrBcyICDxgMcUEmyY2z97uK0cY+0GVpvnk3EsWOSSfP3oXcQgEljkZ44r1GF5ADTuFyckV+8NihcOWWRSOMce9dA6BsPB0y7u2xumlEafRR/c/pWKaDjEa/N5AeZrsehaGbGysLOTjwlG/3Y8t+pNBcUnDYdPU+n6EbwyEmbUeQ9f0oxpGli5dAcguwP04xXRHEKXN1ZtEvgx2qEPjzVhuGfX5gfwoPoNjELlJERcRfvCoOO1Ns7uSfX2DAsl4kqbTyASCPp6fpXKSOIiPiulLdV/AIyrA6vMfCxc+CCAOzKDyR+OawvXG+36jeVGZBLbxkj1IyOfyrYxIx1bQbmFisq2kiu2CB/DyffOeKyfxFngi16BZUYGS2wQGxnDHND0/+6B1Crb3ZB++Co6ddyNeWjykmN4d2TyEdDwfxBrqsd2t1slfIDDPbgE98D6iuX6T4EkAnRN0QBcRnuIzhGUn9c1rrASJGsbybnXgHtuweD+VVVFtQRM0YeAV8qdWxhOoNVTvtu5R/+RrO48hxWi6uUL1Jq+1g4+2S4YefzGs4eGr6MpTeBh8B6LxGqFp3jxPqkYA4pojJ5NSAZPFe7CigELZJsGakjXmmqCcGp0GCakE9k/AAxVaRzuwKnYHHNVZD+dJydyjHJxmnA4FRYOakUGobqoJc5OKVX25Br20E0oA4p1KyUtn2qa2KmVPEPy55NMA44qaCAyFiO4HH1quVwbGSSrI2lzwAr2pXdzc2EVt+2o4bJBgxhhuxnOM96HahrllNo8Gi6KrCGNjLeSn/AMRhkDHtjy9Sxq5+x45XRZ4lf5eCR6/7/UVX1i3ihEdhZLHHj5nIx+p9hXKtYzVcDx+PXxW1KyRw1E+HMnyHRZi8sd0YkIzuJ/Kq9rYAxXMrg7UQhcHGTRCWZZLcDGJFAXZntjzqyIzFZFD3CEn3OK0qUOeSXclj1DWAjSsxEGcbSBz7UksBLgHAzVy1tsgeWaWSDNzGg7lgOTTX5hB9mSMqZbFoJE8Zdu9Qyk85HkaM2zy/di++uGTHmw5H58iiGraWDpUV5HlmtfDhm5zhWUYP/uyP/UKDpd7NhgOHHBceX+tZrJe2bcLbdAKd2k811qK/6T6/ttLudZ1uTp7qW0jWKWcjAl2cIc+TYAHPpnPNdcs9X0+w6fEeoa9DrawW0rFUZHknQxkuu1BjlQRk/nXDbHp+06gs7e8lgRpGAV8Dn0z9e361sOndIh0RIUtogrwv4mCOHPmD9VH6e9crX0Mb3jvmzTcDGPI2uAuuohKGG7R3hvnPmNlyKQ7jnnNNC4o51Ro66Jrl1aRA+BkSW5PnE43J+hwfcGg2POvSI5GyMD27EXXDPY5ji124Tc+3FPUepxXv1pVXypEpgFIOe1PzjvSLUirxVRKtASqMj0qTkd/KmYwOacGqkq0JR3zRPTwyHxPDDKvmaHBsAVcWeWTbEjAIBzjzoWV1mqbcFSNeyXd8wwFVfSqt3GZmO9sDPrVcymISsvBPGaWPe6qz59qzTlS1X3Vyws0eYuudqjvRW0iIk2jg981FYqILX5QMv3qw5FxAAh2OD5VU44sr2N5pjzkMVkOeeAK816iJhDzmq7wtBnPJbsTXobPcdzDk+VAvN0S26mjSSUmVSQScD3rUaTiKIAICzDGT60LgtTGqcA47iitqGUhcZxyKBldYI2FpvcrSWGs3emSxyWz7HXhl7hh716q1pGsqFy2GHbNerBljie67mglbTHPa2zThfJuKaRXWn6a6ZtlM1vbSXDt/2xLKTGMd+BzUR6T0C9AmhRi7thYo32L+Oa9uLPFeQ9k5crxTgK3GtdI2oY/s9ls5EwGjkk3Bs+YPes9qHTl7ptmbu58IRCQRjbIGLEjOQB5VWSAomJ45ITnFKtMJpQcUlWpVcqwKnBB71ZkmW4k8SaIFz94jjNVVIxTwadWNJClntY8brZ9wP8J4IqpJA6HlM+/erAPNWYpSmNhxUdIKnhyDeG+/LZGO1SeDuGTRU7WzuUH8KQoh/gFR0FR0BGuh7Uf9bMB90Kg/U11DpW3aPTJRgYaRicnJUAn+1ZToGxUaPfT4ABnwMn0UGt/oEa/YSR8owcZ9yc1mVIsT4rsOFxWY395qewhWC0u5m5l3gKG5x2GAPqDz70BvbkbpArEO7/Me/HpRq4Pg2M0shwk14EHGMAAHn8c1nZDsZZiCreh4J8vwrKlwFut2sFTuDtttpLHdk8CqfT4X/mXStwDYZ3OfMhSB/Opb2RmhALbR5nPYU/pHwrjW5SXGYrZiCfdl7YqVJuSg6nvOa0LoquG0sxxqQSF27fNm9PaobSNGt1DRKkO0KFHpgAj86SzElnDbxXEglmhhGXx/3Me31qnp92TZEqGVhIRkjPv/AFoeYEklakbhi6sS3TJIflAPYZPbjv8ArVdrtd23cA5H3uwFRPOWYFdpxyy+hPv+VU2CSxOgYndyzeY/EVmSNB3RQeeRVxkmlcSW+91Xgny9wPWrVo/hS7HLIxB4I4IqjE/2GNY4mKhOwHbNSyeLLIk33mT7wI7g+dAOAOCjGG2eak1gLJB4Z/dBTuDsTyD2586w8Fus2tTKqhW24GD2raXLrcWcwlJAUk9uVx65rEWhe319zxgLknPbmj6O4Y4LM4hYvYfFbOCZrS0VpPvAemR+VWbiT7TDGluVV3UlScjBx2P9qqW48eSZ5lygAAGeB9PzqZf3E29xvVc5z6ex9agQL35q0ONrclbt4XNwhMuwP94AY/KtXpJtpg1jekmK5XY+/BXHrWYYhcNGzBT2OPL6/wBKIWjtvjlFwkLqec89+Pu4P50DMNTco+B2grl/W3RkvSusNCMyWco320mMgr6Z9R/LFZox88jmvpu80qy6r0WTSr51DY/6eXzDeRH+/UV8+6vo9xoepXFhqEeyeJsH0YeTD2NH0NaZQYpPeH1HX8rJrqIQu1s90/Q9PwhqEqQSMGrkOHxvJNMWAtzjvT4omT73GDR7iCgWggq5DASwwoIA5xRGPwlTGPnz3PlVGGdVON2498VcjUFRyPegpL80fHbkuhdAW6XNnKIBvnglL+GO5yBjj6g127TOo0mt1W/gms5goBBjJX8MV8r297NYyB7SV4pB2ZCVI/Kjdt1t1KjKYNWvGA/xSFh+RzXKcR4O6teXah8VqNqY9AY5uR0X1MNVtGiytyoOOMqf5U830UkYMUiEjnv3r52tviD1GpBm1EsR/C0MZH/8tG7T4ldRxDiS1bHY/ZE7flXMSf0/OzYg/H+E/cOwXY9Xlc9P63LjKrZSBn8lDDb/AFxXzg+nLLc8jGT+FbPVOs9b16zFrf3KpblgXjiiWMNjsSAOfxoGtt45yhP41q8Mpn0LHBxyeikIzzCqR6e8BIUA48++af8AZ2kB8RQQPTgmjVpbHgOCVXiuh/Dzpuz1PUbhb2BLiFbZ/lYcAkgZ+vJq6prhTsL3ZsrHhscZedguITWvhuwRduc/e5oVcWJGc5rrPVnRraNqU9tjeg5jb/Eh7GsbeaYUU8fhWjS1zJWhzTgod8AcNQ2Kw00Dcgd6sW8xijCsPfNGZLIKSVGT65qm1mcZIyK1u2DxYoIQuYbhE9I6y1PRYjBps8YikbdskjDgN5kZ7VPrHxG6iuLbwJL4woOD4Eaxk/iBms1PYNbfvB8wbkn0qC4cuu0jdx9c1T7JTPeH6AT1sFMyPaLEpXSWVfFkYu7AkuxJJPuaksom2NE35/WrdvJmLZ/DtwBXoYljnXc2Ax496vL8EKbYxcEKAWRWUFvTy86rTQKyyDbhsZ+laeSABe23IwOKFy2TJMuRg7fmHrVUc91bJDpwoujdGfUOoIi674LUeM5I4OPuj88flXYrSz+1A5ypJ4PmP/nmqfR/T40vSId8f/UXeJZSw7f4VP0H8zWvsbIh1AILscdu5rn6urNVUd3YYC0qWEQQ2PPJT4RHpWkXE24RPMMM+3JwPb/fagVlqCNqMDKysoIXB74PZvbyq11FqkUsi2sLskKLzjv+XvQyysnXWbOXYVhaIrIARhyvK8/itUTWtp6BaUTdLCTuVtLrxPtkE0TDbAzhux3I3PH0IrnPxNWN9Y0lnRvBkVsgdwMjPP41ubJmNoPFIaWWPxAxHy+QP18qwfxHulXVNCXbvTwnJVvQsKqo79uLdD6FBluiyodKaibDXJLG5cyQOGgQleMHJBGa6CsmI4HVMF0Vx74xXNNJK3uvWiIrpJA7qoJzuwvGf1rf6WJYrG2F1lXjwhyc9jj8sVKuA1g88fdGR5BXzD1arx9S6wjjkXkv/wDMazsn3uK0nW+5Oq9aV2DMLyQ5Hb7xrOAHP1r6EpDenjPgPReH1f8AvvHifVSRjAyaXA5IpUXA+lOGB50Yhkq/dwBT19+KryPt+vlSxyEjmnBSupmII4xVV0OeKmHfgVESSTTFIqLGPOnelebGRjvXuADUdlBeOeSOKRT5GkP1rw9aSSnUe+KP2dr4SRo6ksRufjnJ7D8sfnQzSrI3lyN3/ajG+Q+WB/rWpWCSTezbkLnIIHck/wBP7Vh8SqA0CMfFbvDacuvIR5KGSVIFlurjBjiG8Db3x2H8hWEmkeeWaQ/MXOD9Sa1fVM4RUs4PvnBcE9gP95rJS4jiQRk7skt9ew/r+dAwM7gPVX1rxr09PVV4Ic3Rcdo8/nV2UZikH+U/yqTwFt1EYOSB8xH+Lz/tSMAUcZ7qf5VuxDTCuef79kLtlXw1XzHHFQ3FqVuYwpJJYDI9c1etIdxAIIwK8yMt5CCA5DrjPIzmsoGzCiHMuRdasWpuNH1e3cYJtYWUHyK7Tj8gaxNuNmUIwf5V0aEq0t5DGdySWsSqT3wYmA/kKwM0eLrev3W5/Gs2iOqN/gQfmB+FqVzbPjPgR8ifyuofDm7VH8KU5iddpUjIB5K/1H4iuhLA+5GJKSK2VfHDYxz/ACyPrXH+kZ2S7ESMEMo2qT2DZGCfxArtdnI1zarLCm0gglD82D5j/wDmGaxKu4eSuu4adUICyHxK0b7TotnqqR7ZrN/s02D/AOG2Sn5NuGf84rlqg4xX0WbFNY065sL8iOO6RrdyzAiNj9x/oGCtmuAXlnLp91Na3UZinhkaORD3VgcEfmK3eC1PaQmE7tP0K57jVN2VQJG7Oz8eapmM8U9VIp4PHFL5Gt0lYAC8q5qQgqBSLxUiRSXMscUf3mOAKqJVjRfZMDep7V4kA+5ohL07qkX3rSRh/iUZBqsum3TFv+nlyn3vlPFU9ow7FXmGVuC0/JRorSZC9xVu0s3jSSWYnPkK9FGIwozhjWzfpSS60uGS2JWYrllPnWfUzsjtqNlZBA+a+kXssU0AdckYWnx4LhUXJFX73T57ZcSQuoTuccUtmY8r4cZZ/XFDagRcKOgh1jhWraE7F8VcDHaiEb26x5jj3MKoxTm4lIKFNvmfOpxeRRI5RQX86EkKOjshOoXZkvPkGETyonbR/uTKzbWPIoefCfDckk5NErf5htRjt96Ek2wpx+9cotYxh1LNtA45NG7CFpZQ6qGB+XIrO2syFihPArRaZOIHQEEDNZUwcAVqwkEgIlPpjW6sYjz516iKqZIclw245HNerKEpG60TGDssCNPju7QyT2EFvxtzIwG3I9TjNZ26i0/Spo3vobaWEHa5ViCxxxz2/KiuoXLFFnZzeyIpOXi+VuewHYEVkOqo/wBqagZvEMQlg3ohfIBHYfXFe4SPDV5a4YuE7WtOtr2NLzSJLhAq9pcMOfIc9qAK0MtvJDcqV+UqQ/n/AOn1ov03JPOPs8qMRE3yu3CjzxQ3X7OXTbs3YKvHI3zq2fveZ58qFks7vKINhcIPJ01bmX91e7Y/eMmg2pWR0+5MQcSpjKuAQCKPxXIlcEjIx5H0qeW1XUrdkm5UHcrryyk/77VX2+k97ZR7Bsje4MrHqealzxUl7ZtY3Ulux3lSMMPMEZBqKGN3kChSeaJDgRcIEgtNirMEDzoxjGcVPY2Mt3N4aDHqT5UUtZEtdoVOSMGpbvxIYy0OIy45xVPam9kS1rbXKH31gLID98shJ5ANUicdqRipY+KxLe9RmUFsKKuaTbKi5wvhdW6Hj8TpUbgAv2p9xBwSOK1lo7J9mWMnGNzhfPjgfrWS6Fkz05HGGI8SSZT9eOPyNbHSzstI5JMNvhBAB88cCsqrOoiy7Xh+Im+QSXkv2iOdCGC28o4X/EcFj+AP5ms7qCLDKELK7HCgDJ2jvRnb84imABlm3sMkcfLgHy7is3eymW6ZIzwMAseew5/Wsic4AWoOpTbsp4Q3t8zHIX0+tN6NxLql2gBBWMBfLz8/yqleNiIjaN2/GR/h8qt9FYOo3qBirbEwcduTx+NEUwCBlJMrVsbuZ0hlcfMrKFDd/wAqG2d2USUOvLzAA48sf6UU1GJWihaKTBEoGMY4xz+poYlsYTKxfJONvqDzz+tDTANcQtFpJXry5UTZIL+XC9vSkigkaMyI205yuQB+BqozNHIRh2dmySF4zjsPar9tPL4H76HZngDvkepHlWVMSBcIiI6nZVlLR7ld28Ix478Vbt7aRER8jfjDx8EfUVXtbhWYBQSPQj+dXnmCkoF+TuQcZ/CsuQuvZakQba6GauxkQoCEc8Fsd8c1jkQDXwgIPAGe1bLUJEKSGIZbOOecY9Kw07NFrkKnCuTluf0rTorkEeCy+IEAtPitrYsyRTK5zknBB8vL9KuWczCfGz5COTQO0eTxX+RmGBtYngmiVtJIjq5K4YcgnvSeN07HbIrPCEQvASHJzg9mPn9MjzpRbSSxuYdouAMrx3wc4/TFVlvg0RVgqMh4AbPFWLaXxE3FgpQ8jPcfWhHAgIoEFaTS82xSXftC5ORn+R5qx1R0zZ9b6fHLauBq9smEkIwJB32n/fH50KhSW8jHgXEO77vzsAAw8jn+dGOn9QvrQRC8tRAGbBy2TuHpzxWRNqYdbDZwWmzTI3Q8YK4bdW81hdy211C0M8TbHRhyDTUjdpAjYBbgY9a731V0dYdawre6eUh1eIY4+7KB/Cf7+VcavbJ7C7eK6iaGeBiHRhyDWvS1zKlttnDcfvJZM1G6I52VFreOLMahdxHLVYhgb1JH86qSynDED5jzRXTGkbaHXaWHB9BRUhLW3VEYa51gkNqSeFOc8Zo3p+nSIheYYU+Q86ikgMNxHJsDoVz+P0o9ZbZ0/eAgHjOOKyp5jpwtKGIajdV7PT/EkEigOMcZoxDZhcCXHfnA7+1WbfSVR5GVgkJUN37fSjVtZRSEYcO4AIVuMVizVHitRkPgh0VkXTAiLHHHGM1ZtrULcKChwfXitJDbR4VFVQvbHlRKHS0kYFlB58qyJKwDdXmNrRcoZaaarsOBn0rsHw56bFvp010VIa6YImf8K9z+f8qx9jpyD+HH1r6M6Y0GO2tLSEqAsMCA/UjJ/WhqSmk4vP2DNuf78FyP9QcRFNBoHP7fzZcS+J3Tm61tboL80UjQuceRGR/I1xfVdLYAjZ7Cvr74g6LE+h6jgAlCkg49GA/rXzxqlgGdvT2qT4n8Jn9ndy/JCI4DVispbHkbff7rk11pBVOwXPfihUli0R2p84J8q6LqOmpCoJ5FZ2XT2KkKMEnvWzDV6m7rbfTgZCy76cJbVy4+R+Mk0HksI4kRVzweeO1dS07ofU9T8NbW2McJOS8vyoPofP8ACtfpnwi0yIh9Xka+bv4ajYmffzP6U7+M09Lhzr+AWdMI2+a+fbS3ZzgcYPJxVu0t3OoR7o94Jzj0r6bHw36dlTL6RbxqR95cp/I1neqPhxoen6dLe6HDLFcW43sviFldB97g57d/wqhn9QQTO06SL4zb8qmKRmoN8Vx2/hjWEE5BVwFPvRvpbp46rfxzTrutbfDyEj7zeS/39qbHpT6zcC0sU8SVzwMcDB5Y+gFdU07SrfRrCKyg/eMg+dv8TeZpqys7KMRs94/QdVqOA15VYxktuGD6k0RjMWm6dJPcAPLOGWIEeXmasWmmrIzSXZxBGN0mD+n41nOodfjumiFsqoqkqoA+6M9vyqinBhYHc+X5VoJnfpGw3/CDX87yr+7b5iMhWGOfc03TLlo9Mmd+Zo1Zz2OGAJBH6iopHE6iR+BjHtj/AGal0TayXIcnZFIDz5g8EEU7jdpJWq4WCL2V20lvpzeGBHImB5YDLkfWsL8R3U6zpqbi2y3Ygn3b/St1EotYLaFMlYGUdsccr+Fc365mafqFx95YIEGM9s5P9atoReouOQP4Qc3u3UfT87DqexVlClmf5sZzlTiugs5UgBs5CryexHesbptk0U9tcg+ILceIc8c7eP8AftRee6aKwuZyxYCN3B/w4Ump1QE0jdPl9URE0sBc5fOGtsG1a+bfv3XEh3evzHmqAx5U+TL5J5J5NNVMfeNfREbdDA3ovB3u1vLuqcSQvFMDf4jXmbb71GxFWqBXpMGvRnIHlTSecUoOMUk3NT5A71GxGMjj3phbnPlSs3A9KSe6iJOe9KTmmsMnivDioqCd51Io3cVGCBV7S7Q6heRW6nCucuw/hUcsfyBqt72saXO2Cmxpe4NbuVpNH0+W1sIpHKj7WvicHkIMgce/J/EUTRnW2aSaMxll7A524HP5fzp0GHlLIBsGAq4ztUDAH5Y/KhvUF29vZsyPiJh4aDP5fr/I1xLnuqp7nmu3YxtLDvsP398VkNTumvL2WXGMnb3zSWCKZJJpQrJbruwedzHhR+fP0BqLOyAptBDOMtjkfj+NWJR4FvFCCMv+9k+p+6PwHP8A6q2mN7RwZ+2XNvcW3kP6VXySa93BHqKQj0ORTlycVrye4VktF3BSxRfuwfPOPwqCaNvGjIyCHDD25q8qExADABPPnTJEG8Kp43g7u2feueDv7ZW49neWks3B1dlyBvsrd++edzDOKxlxGRuHmjVp7eXwupkRuBJpi8+4YmguqIItQukxjErcH61Twxt3PZ1AV3EDeNjujiPnlO0iUgjn5gc8V3fo+9ae2ikVixKneo7tz8w+ufmH1r5/tGMNwp/hPf3rqXQ+o+BdxhnCqufpjz/TB/CsfiEZBW5webl+/tl1LeHDbSM42bxyDkBlP6j865x8XNC8LUbPXbdALbVYQXI7LOgCuPqRtb/1GugLbtHeMchY5RhVzjDckfrkfiBUfVGnNrXQ+o6fEoaSBze2h28h41JdB/5oyx+qrWVw+o9mq2u5HB+P4NlscVpzPSOPNuf34ZXzv2JzS7vamnknFIWI7V6MV5sTYp4fGCRipEl5BBIx2xUUMMlwSsSlj6Crdvptw/GwqAcEniqyQNyptDnYAXT/AIbdQhlez1S4Qp/4fiHmumJplsGZ0hikSQfMQoORXBbLR7CCSB9QuyoPLBDyK6bF8RtE0WzggtHkuAgwSTmuD4vTl0munub7i2F6HwmsLYNFQQNOxJyoNa+HNne3iXNhJ4BDbmSi8mnSQWmYhu8IAH6UO0bri26o1Rra3gaFgMhvWtI6XcCzKUDxMv3vSseWeoGlkxyOqNjpqc6pIBg8ws7cW41W3mtTEuZEPz486xGi6PPHeSxRxktESpZhwa20uuRQW6xRL++BOWA7UHn1CUJJLGpwoy2BWjTySxh2LArMqKeKZzSTkKnN0rc3EZkDKoBy3lQPqLS002O3lgkUrMMFA2SKLL1tFHay2s8ZYP2ZTyKE3Fvpeqxma1uHgmU/Mkhq5ksxeDJgeSDngp9BbCQXHxVHR7KS/uFgtQSWOCcdq3vUfSH7H0Oy1CxG5GGy45+63rV3o7SLKwjgm5bd2lxxWi1fVY7aG7sLhFmt5cMg9DQFTVOfM1sWw+q3KfgrY6Q9oe8efILmul9Pz3oaSN1iwM/OcZrR6ToctzdQJcXCruYAhBk486om92/KMKD2HpWj6PWE3clzcziBYo2w7difSmqnyMjc6/kngoaVpAySN0y9e2truaHT5mmt4mwrt3OO/wCteoXEQ8jk8jcTkederODcZQJNzhcYuuo9VWNLeFJJrRTguc7mA8j/AKUlvYXt1M9zPBLHMQrFiQxYfh2+lHtNks7eBg80bIuD8wy3pg+59KLRX3iySww20LK0ZJle42BR2yvkBXtTmXyV5Yxt9ys7Bpwj2ZD5xmRGbG4d8e+KGdSrNLpZcq5hzkrt+7nz9u1am9u4IraS4e5WVIgYzgFSGB4YntgjzzzWZ1fqAarBNFHELSMuGYMc44AXt3yc1U9wAsploAWMEm0IwLdsMcedFrC+VGjV13pKCnHGPQ/nUMunMibQ+VZMn0FCgJbeVkBKqvAzQzmh7bKlj3ROBWjl0l9UmHhqpnSLOe28KO31xQSSWK25GN1GbXU/FiBDYlZQFZT2YcciqEuiiWTfGfFjbkY8qqgedRY4+SJnh7QB0fPdC21M79y+tExf/a4R4i4A86ZNo5iiKhMZ88VFpybZDDIuU7GiyByQ7YntOg802K0F7KUhXJ9au6f0tc3M7CT93t/WiUMEdof3A59at/tOSI/Ly2Ki57wO6ihRsaAXbrXdLWS6bojW0z97pskeQZQKJzXUivYxRKpiVjkeQIBwPz/lWR0HUHuYL6Jy3iJtlj58+RWisxcC1glmGGEjDIOQCckZ/A1lzF3NdLROBjaBtb0KlvdS8S+jQHAUBSfPsCTWenwLqdRwwc8Z4HNGrtV+1whQd33pGJ+7wPyHH60HuIn+2zI3yhmzk89/U/nWfJlt0fc3VOUsQwxkfxYqx0rIYNWkaIDc0eTk9+ff61FdsEjlJycA7dvmapdNTynW4wDy6NgeZxg/0oqnOEFM7TI1brUbtJGW3tmLfvQxxwcdyf51LdtHFKw2HYhO0HjkeVUPEjkuEafaGAy588Zzj8xVa4unlu5MhkBG8E+eaGnJcDZaLHad1cOC27IwwyQf51ELsQzKkeNq87sfrU0bh8YHBGPr71BfabcM4kaTcpHAH8iKyDYu0uRdyBqargdpDHNGAFJyQPeishFwFG4KzDBYeRrNWF6Y4yqtgKSpyPSi1tqA8MFVQBj90nkGg5WOBt0RcMjSPNTXEOIsyfO6jHA8/pWBu4D+1YpCCW35P9q3ReUxyLLk4PzY7AHgGsXrBNp4cjncRLjPljOKMoiQ4gIPiAa5gceS1NhtdU5/eYOBnGaiu5LjcFLoY888efpQ2yujIEdeQOGx5H1q3LIwZvECybjkEDtVzm2OVS1+puFetnDrtdWDY5OMk4ojBP8AZtiOd6H7xPp+NDY2R0Xaux143J3NKHdcqSCBwDnP60K4XRbTpsjazxyuSjNkjBw/bHpRyymdVWSIg7dviAr28sn2rNaXdCRTCUjZgd2xhgkfXvRiG1eRJTbqIimGBHIUep8yKzJ28ij4ncwtvpWrlXO+GNCrcMrH9PSp+oOk9O65td25bPVkBEcu3G/Hkw86AwzAwxSzsWJUI+0knjs30q9HKluyywSlNx3BDnBPnzXPHVFJrZgrTNpWaXLkutdK32gXptNWtzE4OVP8Lj1U+dWLEJCTgZKLuwexI7V3uNbPqTThaa7HFPCxwGbh0PqD3BrB9QfDS76eujc2zfbtJZT+8UZZAf8AEB/P+VacfExK3RNg/Q/goIQCKSw5oFZwLfxCSUBGzzkcE+lE7eyiBxG3/p96qQW6pH4ULFsnjIznijVnG1r4JucOGOH47HHFDzSW2K1I48DUFNZWqEEDLtn5zny9KMCIrsfac52ggdhUS/vGWWLAOQCB6UYijJ4c5JHY1izSm90UAGhXbFFcDdgnyFHbVEwMihWl2PjXUUMbbN7Y3HsPU12DSOlOnvsvhu8k1xjO95Soz9BwP1rEls9+nUAfHCweJVsdIBqub9FirdVyPWu63+uw6XpdvOsioksSyM57AYFZGLpjTgv7mxjcjgtvLH9DQ3r+wvLjpMWOlW89xJ4ixokKMSEyWIPtx+taHC55qISBu77WPSxz9CVw1bJBxKaNpwAc3tzWp6n1dZukryRyC8oWJffLA/yBrheoqUBIHeuxnSft9hZ29yolWOJT4eCCG2jJNVP+SNPYk3dsEQckySN/LNU1k09bM15aTYAX+vlzRHC6yn4a1zTfJuvnjUJSNy7CSfM0U6AsLWfV5nvoVn8GIyIjjK7sgZx7Zrdda9H6VFazXGjsytD8xQtkMPPHpWK6TJt9aKKOJInU/ln+lVOnElNIGHIXa+1MrKRz47j6Fbue7hDgFcHODg8D3pftiBN1om4Zwxbk8UImfAZsZbPFLpcoV7mNzyJMj8RWKGaW3CzDANF+iJtcuQWkOc1UuHBUiQBkYEMvqD3ptzJHnl+PSgl/qKRhd7bQexNTiiLzhWxQ6tggum6VZ9LQvHDL4lzKcySkYLDPCgeQFGtMt5tSmwg8KNeWc/74oVDDZatO1090qJH8r4bOSOPz8qg1fq9bGyuLewdooVyBIe7H19xXYU8LSO1kOpxR2h57rR8Vf6lvU09ZIrOeS4hcbSuRw3qP7f3rC+P4gZVChxxIPQj3qqb8SXYcPLvKZZS4ILeX48+VXI1dkzJ95lz8p8h6miHb3cteniETbAqk1z4aEyklDkAH25olozbIJZMurSylGjbAI7AZH41n5I1+1ASljGQzMc/dOCM/ieKt2eoGUahIhWNEdWTcvBBGMe+cCpvjuzCtLs2K1V7O0XhRqSSikZ7g8g4rknU+oNNreqSIFbMvhDB5G3A/pXTzIDIZpVOxY2dvTgA/0rj4yYHvHQsZnLk9/mJzV/DGDU5x8B8/8IOsNmho8St3oU7y2NxM8ZjYoirjkEBf7mhnVmoPY9N6nJnBaARqPQucfyNFOnxM6vtGIUSMLu8/lyT+Z/SsV8Ubt4tOisU73E+5sf4UH9zR/DYBUcTjjti4PwGfQKviM3YcOkk8D8zj1K5QzYPFSvC6wrMR8rcCpLXTnuG+Y7R50cht7e2txDP+8XOa9qknbGcLxUNxlZcBpDhASR6U+S0liRZHRgrdiRWwgS1Vf+liQZ9ankzcRiN4leMeg7VSa4XwE2kLAN3pQMk1s5dOsACrw7GPnig2p6OtvEZLZt3PIoiOpZIbJiwjKBEkHFOwWANTW1lNOwyu1T5miV5paWtosiShz5j0q4yNBtdRaxxF0HVTzmmE4OBU5Ybciqzd8irDZQOE/uK2PSVjJDYXN6Yx+/IgiYjsM5Yj8v0rIwQSXM0cMI3SSMFUepNdHtrc20cFuXzDaxlF9MnG4/jiuf4xUaIhGDk+g/n7re4PBrmMhGB6n+LqG4mNuCdpP8MajzHvWU1W6a8lIOFVRjaOQD/8VqLxfF8RowCqD8/98CsldQtDGxkO6Q/eb0PcjH6VjUmkDxWxWkkeCqpEJXjVhiJQXcj0Hf8At+VRSSGaV5GABZicDsParLOYbZlKgNPjPqFB7fif5VTPykV0VIywLzzXL1TtmD9/fulC57UpG3OaQN3q/bWdvfIYVuXjvn4jjaMBG+r54/KiZpWRtOs2Q0bHPcNIuU1pFe3K/dOAc+lQsxVhyCxkHbgHnyo1a/DvX5LcS3Fxo9vExIBuNTiizjGeGPuKnuPh1rlpa/tBbjR5bWJ1DvHqcT4P0Bz+lYHaQtj98fNapdI5+Wm/kh05aDqzT1YYLWQXkeob8qqdQArrFznnJVs/VQa2um/DbUNemXXLPVdIEOnwhZInuvmcrk7VABPIPGRjjvWT6q2HU0ePkNBHn6gY/pVHDZWGq0tNyG2PndFVjHGlc4i3fBHlZCVBwCO45Fa/QrrwpI2BJBAYD27Y/pWPRyKOaLMAwVjkDPI8s/7FT4rDm45p+EzaXALvujTrqWnLGXUSoNqOTwfQn/8AE1atLw2s8ci8FJFk2Oc8r3B/Dj3rI9FXQlPgOT4bjaCD2YdvzGR+ArSSSvEzFCd75YLngOnJGPfBz9PeuJkjubL0JjwW3K5B8QOmh0x1PqFlb/NaFxNaMOzQONyEfgQPqDWbs7Vru4WLIQE8sfKu4fEfQ49S6bs9Zt1MkulSfZZR5+A5LRk/RiR/6xXE7ufOQq7Gz5V2tDWmopmk+9sfMft15tXUwpp3N5BH3sI9GUPBcRu+PLzoRf67MQQzbeewoa91IANxPy+VWtM00atch7tjHbr94/2q9wt3n5QzJHE6Y8Kq15PJyoZifSnx2t0/MmIvZjitRtis2ENlGskKsGUsOTT5NB1DqO5DPB4TMfl2dsUG6oPIWHVF+zt5u1O6D8pOldds+l7yO6VzLMRiRT2xRzXPi1PclorKPYrcDHnRzQvhpaRaNf22tSRCWXa6HjemPSr9voHRa6faWl1MktxYkmNhwZPqa5+WaB8hcWFxB/T9l0cXtkUIja4MBHxv0+65AnVV8NRE2CQp+aPFdF0DXtP1BT4koiEi7ZI3rTJF02t1F4mn28CHje5Hzk0cutG6aS2ZbGxjeKX/ALssIztPpQFXXx4aYyLoijimjcXdoHDxuuUdS9HzQ3sbaLC11bTrlRHyQaG2GiSx3Kx6ir2gLYYuuMV2L9mXljaxr0rZu5AO0yPgKfxoa3WFhp2ly2/VuiXD6oQTvaLj6iqYuJyOYGNGrlg97zsnkoaYSmR1287f8fK+FsOkOm/sOgtEji+t3+ZHA7VkOpYlt52VifFj5XjuKF9L/Gs6PBHYCyItkY8k84zXTpr3pvqXRP2usiRw4xKz8FTQZbLTT65hgrdgq45GmOMgjw5LldhYJcu013kk9lWjFtdwRW62ktvugD5IPBNDW1azubyVNHgkVUPyyLznHnitloujf8x6HdzeMI763YFRt+8tEVVRE1uqTb0REYbHGTjxO90a0bo7p/XIEWOaTS71iNu85Q16s3/y5q/iL4ssrofIHAxXq550rb3bKs6aHU+8ZIHkCvnK9jhhkxbsCwAPzsSCffPY1Vg1ZI5vs9zkxSgkuFBEQHO4DzOR27Ghkl3NbOkVwrSQ7h+7Jyvv7mqiXKwXnj5EW07k3DIwewNe+6ivFy6xwug9Uw6bqdpbW2kySSrb5PiEqFkYqMKcck+/ArIw6WU2R3IMDE4IU8n39/6UQj6jtlg8O2iBmIBcnBXPv6j9aRdZE+oLIwaZ40DKuMBwO+R2/vih3XKKJY43QG8FxY3S+I5KYIXg4PPI5rw8KfeyAFiAqZHGKuXbNqdxEHiKRh2yQPlB+n86XUxFDcqbeMRpghl54OPKo3VYbueSz6gwOHViuG8q2PSuoQrNObxQQkYAAHGeTk1kJ5dmMYLZz9KZpV01rdYJIRvlk8+Krlj1i/NTp5+wkC6UNT02WYtIikdsUK1OysWkMtq6pnnAPapF0G2t4ftPiF4du78Kgj0+yulDr4gVuRz5Va1ug7rRNS57buaEDutU+yBkXDE9jUFteSRspn5D9jRTVulociS3kYp5qfKq8en2+FhuXYYHympnOyBM0uuyOaLKgmG04Z1IBHr3H8q0YuxG0iJnDMGwT931/PFYWwsbm1uElWTfHG+QPUVp3uU+0AA5BBU/XvWfUNIGVsUU5cM4IROVw9ywUqSxAPPkD/pQyWcXWp3Ahzhix48q8rf9STMW8JifmHmO+KdYPbi4mXBLFT24IHnWaRZa2vVjZC7mV8mNiFbvnPl61V0uT7JrtlMxO1ZVBYe/H9aJTWuGMu0KhLEHnJPn9fKs/qE7xPGYw3yyBwPoc1dARqwhJwWjUeS6BdIkkbzsBvzsCr2wck/0FNiYvMxZd7TbVDH+n8qiFws0cLZGHG8YOAaal1vaRdpTwypRh2A54H5GoSc0YHWIRJ8xtIWXaQed33TSwXAn2rJJtZRjaOFx6VT8SaaVo0DS4GTj0qBn2oChU57ketY723K0WvDUSmhQH5xlzjG0dxSx2KcOjkMDkYOf0qmk7zW42Eh1B7n0/rToLlgQEJUN5sc8+9DFrrbq9rm32ReG9ktA4uoleNV5Yrn5T71j+p0/6fYGydm6Ncc471peH5lYOSMOrc/WgurW6iBTx90kc5IFWUxDJAVCrBkiIQ7Sm8PLP8u4ZHPbjmjkV1HtEi8gjgZz9Ky+mTrMFjk+ZSChB/rRyNYPCMaE5TAGB5/StGZucrMp393CuRzLHKGRCxbjGex/tV6G48WMtNlGHGNveqVkpEQLqSoODU8kqn7mSRxg/wBqAfutFhxdWknUgRyBSQdyYbBI8+aIWeoT2UoNzJ4kKnABYNhPwoZYfZmiczExuCSH/wBKsTGymheG53MG/iRQCp+tBvsTpIRTAdOoHK2kLys2y2l8NmG6Mu2AwPcZotZIpQrKfGidMuvZwD5j1wfSsEWa3mVVZtqEBcng8cEe1Ewsrhbq3d0uE+bnufp9ax5YAea0mSEcltMoqiSC5ll2nLEOT+JzWr0jUtQs5Q7TxSWjoCUc9z9D2FYCHWBcRgiVFeQZYnvz34HPeoLi6njtHniulmli4kzlWUZGTgjn25rLdAXmxCNJbpschdP1Lp/QOoSX08rpuoOuW2/cY+uP/isxqPSmrWGRNHvhHLSxDcD/AFFZj9qTWqq9vMN+C6Kz/e9f/itd078RpQoW/dWj44YHP4UO6CoibqYbjof38pml8eGG/gfyhljOY3IYYDYAUnBNHIJigUMd2e2K00Y6a6kXLmKC6b325/8AUOPzFImgQIjrY3G9FJU5UNgj3FZ0s4J7zSCrxVstpeCCqtjcG3uYpASADWnn1prNQWbapxk5rPXFm9oY0htpbncwBcOoVB6kdzVfXTdTRCJbaYqw7iMn+VZbomTvbfZAzNjmeCuh2nUL2kO4yFR3GD51Jb9dXKylxcOwHZScisVqDTR6YibJC2ApO00NjPhoq7GKjHYGqIoCBdriM8kAOG08oJcLrpH/ADvd3Un7yZtpPbPFevuo5RGzPK7Fxt5PesV++8EmCCR2xx8pHP1q6bS7uEhD7IgPvFmzz+FUyR6jdzvmVUaCmYQQAArWt6i7aTceGcM0RAz78Vi+nlnXWImPzAbiSPTaa2qWcAjRZ3aXb3CjAqaONETZZwpCP/tgDP41ZFM2GJ0bRe6IZKyGNzGjdAZ71hKRn+LgZ5FUjrMNnqIhkYh5ody8HHB5/nWqk0hZo/8AqfDjjBLc9/zrH9RWumRyRSWrPLcwKQGzkKD3o6CNsmHC2P8ACIhkZKdICbdas00jiNyijjB4/Gg2tX1vDGkt1hsHaADwTQS51iRZzDKAY89/83f1zihOsXbvps5mwAybk8gAa2oKOzmrTDWsbcclnp9XuJb3UUsriSONptyKGK4GOQPxzVqLUJpkVbsqlwAChc5JIPH/AMVj+nr64hZxI2fEYvGW4yCTwK1+nyR3EBlWPdcMSVCtgq3p3z+ldTPCIcW2WfTPMuQd+SPWOmsqLLcgK3fAbIz7e9RatrAtV8GLaGI+8p49wPyoWl8sce648UJjJV85P+uRQ1r9byUtMvyg4GfL0xQLYC5+p2QFpdqAABzRFplvGCSMEnkRi20duAQfbijOiWn2SG8FyiCNpVQpnI4Axj8TQGNo5tat5ImSKE243jzK8hiT68UftrqK/srHKlRO3iKT5beQD+YqE9w3SNj9Of2UoyCbndRdWatJp3Tt04cmaWMQJ6kn5f5Zrl1tdSJKkbbgjd1Navrq7dJdOtJDk58eQD24X+tB9HtI7vUbaWXJQy5J8sDnH8q06JjYaYuI3uVmVZM1TpYdrD9+a6Vo58OzhG8tGsQUjHc9zXJ+v9Tju+oJI4hkWyiPHkD3P6munvdDTtHkkfCrbxNJJjz864Q0s1/czTSH5pHLsT6k5rR/pqm11MlQeWB8f49Vjf1XVdnTR07d3ZPkP59FLDOBueQduwp9vqKPKVdAwJqhfO6QlYRux3pdItiYnnl/CvRGrzI3uj0t5ZwR5iQ7zU1lrkaxNHGg3nzNZPVr3JVQu1h6VTivCFyW+aoP8E4fYrcyyfbYm+cb6EzRz2vM/KGgkN5KWBLkKaM21wLlTFK2VxxmhLFhV2oP80G1GWWJS0LHYfSqUV+8kZjkJI8qKXEIO+DyzxmqcGnOjcLuA86Ohdc3UA597KnuI45pOw96N3SwfZsLF+8HnQkQs3OK0mSB4UHt0mwK0PR9rI1xNfDcPsyYQg4+dhj+RNaksiQklgzIcFc+f9f9KqadENN06GHYN8Q3yD/FI39u1S+G0irG75c5ZjmuHrJvaakuvjYeQ/b/ABXc0UPs9OGc9z5n9t8E+eUC2ihUFSTuY47n0rKXw3SGNsBQeecZ860MuIkJO0KgCr9AKz2pBmDhELO54AGSM9/0/nT0ffksOahWu0x3PJB55fEkZl4QcKPQDtTFq9Z6Le3KGTw/CgDYaWQhVU+7Hj9auCHS7RAzPJfy99kfyqMHnLEfyH411rpooG6Sdlxul8hLiN0JjUs3Y4HcgE4qXT7qOPWYhKDtU4HPJB4zjuOcU691GS6BWGOO0iIwFhGOM+bHk0DW0lj1GKSIDw1x82ScnOeaBnvVMPdNlNj3QPBb1C6p1G8Y0SKSYRxKDjczbct5bVx6Y5zUnT2nCfpPUnfarYyCTywB48vL8OCaCy6/pWoWiQX2oJGIe8TRHv54Pby86kt+pLNdCmsLK+RriX5RCoJLZ9CO/wBK5mSGQUzWAZuOvVbzJmGpc8kWI8FsPhxrWnIZ9KZXkmmV9zKCQny4GceefXyrnPU8O1rJimyQQlHHuGNZ22Q2zNei/jSYy4CRyHxPqMdhWytuoDZBbbqLTkuwmDmRMOV9x2b68H3oulpoqSpMzHEk7j981TJVSVNP2MjbAbH44v8AJZDke1W7WQpyvBA8vOthN0vpmvxPc9JXQDd2tZc5T2/xL+O4f5qz+oaDfaLt/aNtJbPkffHDL6g9iPcVsVMsc0dgc9EDBG+KS+468lqenNVbfH4LlJCdy/8AnHIH49vxrq/2tXVL5AGiAMrrjhoyoy3vghc/Q+tcC0ifwGBUnKMCD/v/AHxXV+l9UN3HNFEU3wjxFBP8BzuH0+9/+NcfUQ6SSOX3XeUM/aNAJz+P0rb6cI9SsbrR2cCDUrQ25cn5d38D/g2w/hXzvcaRdDUJLSRGW6SQoyEcqwOCPzrumkj7OpgtQUms5Q8anByhHbn05X8Kr9e9Oq+sw69bRmBNVg8dmIwBMp2yD65AY/8Anp+GS9nO6Lk7P75j0QfGqbtGMlA8D+/Nc1sOiUiBfVSWk7hB5UWFjaW6JDFD857AU0a+0Vwcr4qjjn+KkGqLfXWwoIiVyQDyK6GRxGVzDA3YIjHoG4CS4kjhBONvnirUOrWumJILO4JnU7XLjjHtWU1DqK72mCBsJnCk4LYoM+rgK0UQ/eucM7ds1nlr5R3zhE9syI/2xlbAaib+dPG1LCu20EnGPrTtZ1DStPjaztrOC7vV+UTh8gj1rAm8a3meVzjwl2gY7k04SQs1vMrSSyZBZO2aqfDkZwOiZtSbEAZPM59UeuJoLqz37zHLG+Crn19KNaJ1pJodpNHlfFJAVQcqR649aBahY33VNzGbKzMC5wuG8vSjen/C9Ykhvdfv/s8YOHQ/ex9KCmiikiAn+W5RcLp2ykw/PYLqnTnxDsfsC/bR4KzMMPn5A3ufKtRZ6ronUs7W8QhvpDH227sD+1AOk7DpPRdJn0/UJVns5HEpW4Tv6H6Vo7nqTpj4d6bb6loFnb7rw+EXRQCU8zxXBVHD43SkQtcHE4XUioexl32OM/5Qm/8AhN09eRyMkAtZWBJcZOD64rMv8HJ1jktrbVWFrJhlQng+5Fdj6b6ttOpLP7cngRxhCys/mPMfWjFjqGjajIklm8cij5WKplc/WgxUcQpyWl5x1z6qovYM9n8v4XAx8HdX0tre80K4aWVOJAT39xXQOkrfUrI7uoLLwHQFGZRgOPXFdKEECXE8Wn3i+KnIH8DUNivOoftU0V5pgeJWyjq4IZf71TUVM9Q20uSOf+E8dQA0taAAeRNvVBotf0F70WE0csE2A27Ycc9hn1r1XZda0u/+0Jd2bWkkbjM0ke3aR2wa9WW9ucNUyCdw4fVfncIHJUmOQRJkMQDgegNMNn9otm2oA/BwO7GtFYi5sNPurSfdFMzostu4Ks+Txk+WfepINLa2MUkzBI2cmP5hjGCcgjvwMD1r6gL2ttc7rx8RkoBH01dpG8wZHRCAAD3OPTuParcmpxQW7xRRyQXLYDs2RtPY/U4+lFNXuoYVtyl0qz8lohGQQMfK271PoKxN5cyTTLuIXB/TvyfM1E2dsnJ7LAWgkkS0sGnLuq5/dDOT5c58qrzWt9JbFntLgl13I3hk5zg0DmuVkiUZJKnC0W0LqSXR7nH/AHLdxiWM8j6j6VW5rgLjdXRSRPfpkJA6hVBo185izaSoJWAjLKVB8hyf60OmD2UzRyxtGw7qwrrkpilVGtJhNDMMo4zgjOO/6UM1LSFv4LmPwC8SMCNw7KeM58jnH50EKuxs4Lcl4KAy8b7lBLXV3u9FtYkk3bOH4xyPL8sUy3eWJt8JJXJwvrU0OlQ6bEbZI5AC2cu2Tn1/36U+OMR3BRj84UjC9sjz/LNOZbuu0qxsBETWSBH9L1uKVoLW9g2tICpJHCnFBtd0aeK4JhbdGTlSKrXbGD95nJUglgM81utFvY3t1guFQgjKM3NLW6M6xlDysYbRPPkVzq2jdJNktwYgP8VELi48GJTG4kIIO5a3ms9O6ff2qCRooZwcmTsDQHXOmINH0xZ7W4EzIRvUDjB88/XFJ9QyVtuaqZTSQOJBuPNRJdgoPnHhleBj18qZHbKkp3g5PCg586B2d4GhWNjhkJX8O4q8L91lTJBQfXOc+tAuYQVqMmDgF6WcoSrZOw9vT2oPdYkUkcEnLZNEbyVZJAWAXd5j+tDrgZVjhX8+O/41GMWKjK64sjeg3Hi2MfzE7Mxnz4H+mKKsY0BXG4OBjjuf9/zrKdPXZhuZ7dTs3YdfqO/9KO3crOA8I7eh8qeYG6lBJdg8EWlvltbd/C3FpWG4A8ACmxyqQoYAMB2I7VVt5NlsPH2uTkbcU55ADu5TzHH+/Ksl7Rey1WvuAVdCiKRWA3g8kkYFOa1TxCiyqMHsefxz51TWfHZxjv8Ae7/hRKG5ilVRMhHGAf8Afb8qGdqblGR6SrEFvHu/en96eAfTH4cUK1golrMib/E748vrRhowxY25JBAJY4+X8qE3Mym3kiYbhjIY849vzquIkvur5gNFli9MnW2uZ0JO3cGB9DWlj8KOTxRISH7D0rNXUS2mpDHCsveiybZbbYrEIVxkHke9bsveseq5qE6Lt6I290fDP2c/e4I/hI86mt98p+ZN/HIHlVWwjRraNCd7gAFsdz71dWVYXQocvn5gRj8ay34uAtiMk2cU0xIkhj3GNvrnP9qtW5A2R8EHgkt3qKeNZYxJ4auOxx3z9apFgvykY47+Yqi2sIgO0FaATQlBHuyQODk4GKkh1nYzJcBm2/LvTgj0/wDig1pc5+U4CdwcZxXpmaJiybfrmqDCCdJRIlNtQWmsLmISqdxZiQwJ4/8Aijy3yT7kZwS6FWymeO2a5yNSBYKpzt7ZPINF7TWJsBJl3IcjO3tQk1ITlEw1TRhFrxp7C3gaQJPtYLLcRjK7jwGweQD/ADqITC3mLMniLIex/WktruK8V0kHhAjaeM/jg02eOSK3mDutyqfMmc7mA/r7VANt3XDKIyRqBwp01qS2uIlSQxR5zntz6gUW6c6qv7OaV7W/IIcsVZ8gjNZC6uBMUMRRPPke3ehOmXZtnDOyMA5BG3uDVwo2SsOMoSSrdG8DcL6B034nrNJ4GqxhHVsENxg1pU650aNV8WQJu8w+3I9q4OGkhiEqFri2l+VZXy2044GPL64qGC2ilVpWZ5bqJuIp4/l48hnH9Ky38Kgky4fRW9qxwsW5+S+k7HqvSryIyW164C5DbmGFPbB96e3U2nxuqC/JLdsEHkd/yr5xuNa1W5QCdp2fAIiVcBvqeM/Wq1veXQA4aFTywU5I9c88fjQLuBwHNk4EBOxX0rN1BpiyRrLfcucISpwfxxQ266k0mG5CW94lzNkYCOSRn+VcPg1W/sUxazPMpY5jPDZ9COaliu2tkl2bbS6mO8OgySD69iR6DsKp/wBHgaMIljIwcXXZL3rG105SpnRp3AKo+SB/vzqKTr54/wB1+4jkA5dTw3HcZ7VxOW2upp1e6aW4XI+dc5Vh+eBRGPxDGqXeXKkdkwcZ/wB81ceHxMAsVYGRE5b81s9V6v1aeY+HukhHAIJIb249KGy6rJdpu3NCv8QOCCfSqsEn2dDFGAxYYkGPL34FU5g3iFIIlQOMo+44x6DGeTSZCwHA+KMaNIxsmtcqLwSOnAGTkZAPlQzrLWM27/MQQh248/8AZp17JaxqyG5aYAk5z5+fasN1LfrcvFHACELhQr88Dk1s0lMJJWm2yBq6js4nDqrmkyR3doLYEbowGCs/Ix6e1H7XULS0lOx3NyTjOOx88YGOay9oiQyLJanZgfvAGO0+/NGBb2/ixTySEuMFRGpPPp7/AFo6djSTe9ig6dzgBa1wid81zfSB2Z2HGSx7VRmieGFiuEfcQefp3/Wnyaq0AeJuY2btzx/eqeq3qjZHjbIy8gfp/eh42PuG2wjHvjALr5VrS/HMd48e5fEjMXp3IB/Q1tdKVC9vAY9s0MarlvXGSMfiOaB2du6Q2EJIaRl8WUsSMseASD5j+lWNc1YaVptzfuVN3Ipit+eQWP8AQDP4UDPed2hvPb0RMJELC52w/wArH9SX41LW7y4RsxhvDj/8q8f3NFembTxXimyUSIhWXHdj5/yrJ6Yr3NzHE/fOW+ldN0G2NrZ754wskjlimey+WPoKPrCKeERt8kBQ3nlMhV/WtEn1jQru1sp0iadwWZz3UY+X9K4hr2l3+gTNb3kRjPkw7NXWG6pMk6WFvCBHuwhPc+9W76XS+oIG03U0VLhBgM3cV1XC4zw+nbG/c5K47jD28UqHPYdsDouHaWkk8+GBKnuDWjuLNWg2RgR4FR6xInS15JbGHcQfkfHcVFY9R295NHHMhDOwH51u9p/ybssiFkMY7J5uVmNUgKT/AL0HA86p+JDgqM5rba/Jp63EtrcrtKdmA71l7rTIZBvspBIf8NSDw4XKAqKUxPIab2+aoxylPPPoKtrJJGhkOUPlQ+NJLWdDdRsoDeYrfTaTFq2lqbddku3iqJZAwi/NKmpXVDXadxyWcW4W4VWHDDvRKGPfGGi7eYqTTumRbxhrp8vnsKTX9Rj0uBIbdMMfOotkBdpaifYpI4zLKbKQ2VvNGSzbT50200uOO8jkZw8MZ3kd847CgMes8DJzmtJYK7wQsxKCT5yvmR5f3qNRM+KM53T0cLZpgRm2VfdVn8NXxgyeIwPOSOR+WKlT5mdwxUt8owMcf7zTMKgMpXB27Exgk8/7/wBmmTSrbQEoSAMg57n1rnXE6cc8fldg0AG58/wobsB4UfcpjDELtYN27k1nodckjuJ0iEZVXwS43A+vHY+n4VO8jsngx7gkZLkepJzge2TQz7G4427fbFbdFSB4JJsFztdVOBACkvtSku5FaZ3m2jChz8o/CqTzPJxnA9BwKmNrJnBHFXra1i2jcmfU1sNjggGBdYj3ySHJQja58jUiIxPygk+wrQxzWMSBWQE0QtrjT7dWkVVLY9KZ1XbkkIR1WFvbfETsYsPnJOKpW13PYzLLaMsUwOVdVGVPqD5VuNRns7nTrraoErKSDWDYZXjg0G9wkOQrGt0i4KjjADV1Lqoi46f02QfeHhkfQp/cVzALyK6zZrBd9LW7XSlljijIPuCRWZVODJ4XnkbfNbPD266eePq2/wAsrGWMFybhGsC/jhsqUO1gfY1p7nr/AF2z0y50rV4I7yJkKslzF83Ixn6+h7+9M/bdlpykW0Sh/M4qvcXs+txfvY1lj/hDDOPofKipQ2V3u4WaxxiFmuygdnOqxI4bhhxnz4zj+dbno3UTFqdnKWVRI3gsD2Oe2fqcfnWMv9Mk0iKIqCIpAcZOcHviiFhOEtHjXIZgGQnyI/3+lZ9QwfZbtDMWkdRldthZF1C1yXVlY2zN90En5oieO/cfVz6Ub1i3k1TobU7KL5p9Pb7ZakeagfvF/FPm/wDRWN0W8TqCwXJ8Ka6TYsgbOyZTkE9uNwB9RvI861WiapPaEzeGjXEYJlgZMCT/ABDHo2T/AO6ublDoJBIN2n9+4XXOa2qgMfJwx5riNukkd0ZJwWXPHpmq8sj+LJJFkHPLA9vatF11Amlatd2NuhWCNt0THgtEw3If/aRWW+0iK1SGEAq/zNnvXYNeJGBw5rzyRmh5b0VA33hF2dSxJ4JqjIzvIZSuB3Aq1Oirtc85PnVmC0+2BWkYJHngUwCGIJNlFpmm3N83iyPtjzzurR2OkRxzOZJQ2PICprVlhtmVdpTGO3lV6wubLZ4cZIdeXdhwBVbzZFRxgLSaDaW7K6T3UtpKV3QxpHnfj38qpX0epX99Hb2UpvZ5l/dpCd/4H3obNqUaloo5I5t4wW3HgfWnWHUv7NuYxaMtp4fCv93B9fWsp7ZWOc8Z6Cy1GviewMOPFHNJ16DTWntte05pUaMROGc5Vl8/w9KGLcNY2Eer6hCLvSxc+EqEkFsc8UM1bVI7lVazdbqUgtcSDn5ieeao3l7cw6T4e3xoGyPCdshCf4gPKqGQlx1DF9/46Kb5tI07gDH89VuW+LUzNNb6VZwW+nzE7Y0AG0kY71uLK9u7nQtI1I3T2GnCVo7pIBwmBwc185NMyQqzRjxEPKqcceuK0vTfXeoaVbXNrp8CyLKyMPEJOzac8Dtmga3hTXsHYDPry/SrqTiTg60pwvpnS9a6Z6zvrKaz1+a0ubNl8aMNtWXHkQe3NXouutJ0HWbi21nWbtP3+3wXYAIG5BBA5GK+UWbULu8uLtmNs08hkYBsck10y10a31syasdctZLowxb7UgkjbgHfnk8DyrAqODtgIc5x0+Wxxzt58kfFOKm7bfudua+htQ6i02CNJdYli/ZtyiiF2QEEHyJ9a9WM6dl6evf2joyLBewSJHLIxkKqmSchFb/DjPHrXq5vsY4zaQG6K0MbgFw8l8lXGlWljDLBqt5BLLOBJOsDF8yeee3OfQ0Ea5tbeGCK2uZIpUfJwc7T2BAx5D386p332+7Crbxm5gjQJKy/dRuWxnJ7HJyMedA7tHtJ0R3XEiB1Ocgg/X3Br3ljHSHvOXlj5A3YI9dSidJprIRsjHw2MwBbHr7Z9aCtazFlEwVN52K7YAPv9PenWK3s+02DN4oHyooyrnPpWjbQX1aCFbu4gWaIASyRgqu3yGcYye3H4US15iwThUkdplYxYZLy5jgtl3yFiBGB5AZJ/IH8qhgt/Hukjll+zxs2GcqTtH071uoNM0uyZ55naa9CttKgFT3Gdv048/WqmpzSSMotrZ4zKMcRj5gPrycepqftNzYBV9jbJVzTbnStNtDaWd1JGxOXaZCS7fTsB7D9aMpctGgeOVriMkE7QDvHn2rmt2lwYw8sZEWQmTkDPeq8Op31kjJBNKieY3EA1S+nEubrep+L9iAx7LAbW/C6neQJqMDy2+3IyFTJz2/Ks+4MFxE7KUK43ZHYf/FVOmNSvrpWfaUt1+XeX7n0Hnijd9GJZNpQbseR59qCDXQv0FbRe2qiErMXVO/wItkJEjsSDx3Hr9Klt5LmKNArklR8px2xRay04bA10mW2gKCcHt7fSn3Niq7isRLcH5D+lSE4vZRfSdpZzgsvfXd8k7SNcvITgspcsv0x2pE6jumjkjuIppoZVKhUGf50WuYLS3gM8s8cTM4wr8MSf5+9AZZ4onV7VywVu6jIzRDXNfyWVVU/Zd5psoHd7G6US7owflYHyz2zVySU8EEFc5HtQjUbgXgJYkleOTyaS1vBJGFY/vB8pNWPjxdARTjZHo5dwBlRXiHJB9fwqK5jiWItB5jJAqnHcO+1UxjOSO2eP61alcLCzBMuByPQUEWlpWm2QPaULjuTbXMVxyNjYIPp51rUuVVVYAYbg59/9axsq742IHB8qKaHqIdBBNGH8MdicHHlzVsjNTbqmGXs36TzWjbayQhSSCDn86mjZlGC+9R2BHFDZ58xQsgClRggH3pY5pCc5GfLBrLfGSthkguixKAgjKsOcEefqKtBvEGVkCjHHHnQpJDgeLhlPbyNTRzpECyZB9M9qFcwo1ko5otDqEltKN5GMYLKtJdtlGwoZJORnGfxNNF54xGNjbhhvl7VSufE8NgRhR7dveh2s717WRhf3d7hZ3WQBIG80Pn3xUmnzGM4DcHkil1Ui5hfPDgY+tDbJvEtguSHHy8Hsa2mjVFlc9ISyY2WsguACCRtx35xV5EEyHBIzwc+VZ+0lPgxiX7wXB57miFrOyjjJz2B7Vnyx9FpxSA2uiieLEjhyVXBzgcH0NMjRZVKyHDjIBU5yaryXEiSBlULkYI/t7U3xmJHzAkDk470PpKM1N2RmCAxRs6I0inuB5VaIjvIWBU+hBPaqNvcSQhWj79xzmn/AGjModI1iJOcx8ChHNJN0a1zQLJsmlLLkKR4w5+UfepbVvsZKXCFtp7HIz9abPePbOkjfKVJBIB+aleeG9ReCZCO4PIqffI72yjZgPd3ROe+jkgLwqFdBjCjH+zVY6qt0pD5HkwJwe36VWs2+zgrONp7Ek5qnflS4lt1IVh8zZyPrg1BsTb2+qsMzg3V9FBqsZihYQOY4UXcMc/QH+1UdKupIoBknevnin6zdtNZ+EAAFXG5fPPrUFk5tpEyC6sOQa02NPZWKyJnAz3bstHa6xPEV8OR2VjmQEg9v8vrWkh1z5FkSNXkQYR5R94eYIHBrDSzSiZDbtjzHOfrxRS11F1A3KDjGQKAmhDgDZHQSkOsStLHrDzvi3jQIeRETwPXirEVzG02UKRScgnbncCO1ZZ5JpG3qAjdzkd6Y73croSxIBxnbnH40IacHY2R7ZtO+VoHsZZLlhFKEdiGBPGB2OeavxwRWbhr6ZnduB5E8fpWYj1K4tlAmbBj52tkfXFOteoPtgZI5toJ/iGSeag6CUjwV7JogfErSx3DhiY50IBxjdk/796tz3y6egkt5Q0vAYnn8h/esVAwW5KpJvA4b5v9/nRLxYIW+Y/Kvc57/j6VU+nF+quZPhGG1hrrdLFGuQvL4wSaFHVbmQqkQ2xgniq0t7G7KFf5dpVU/lxVUpKgV3cKmeQDnHoMVayBreSg6Vztirc5Np9oDLuIUkgdsYrIXk4ur5E8lxk+eTz3/KtLq2pq9o+VVdi7WI9uax1lFmaOWQkbiWbny8hitOkYdJc7dZNdJd4Y3ZHtNAW6dJ3wuMAe9GzeQwhWhGeBnPlWfQCdh4LnOBwF4FTz7o41jEpd88sBioSRh7sq2KUsbhX0vY2kZ5N2CeB3496kjje61ZFcb44gFfbg4A9D65oNHceDLySGAAGKO+MVhSIIVmuxmRic7EB7n3Iz+VVPbo25q1j+03OyP2TO960qjexJGGOcD1H6AewrO9XaguqaslosgMNouzPq/wDEfw7fhRGTUW0rRpL0/JNM2LdD5nybHsKyen2qzNumc5OWPPJ/1oemiGsynlgfdXVUvcEI55PlyR3pmxMm+SRDiVvDQDzAOSf0rR9Q6xNZ2LTWgBY/ImfJf4j/AEqC2C6fYBrhsMRyQOw9B/Kszfa7NO9xE6ABh+7X/CPIUZQ03ttX2rh3WoHiNWOH0fZMNnO+n7+7In07cDVZ55Xi/eom5CPWtBHc6bqVhJ9qieLVF+6w7GudaBr/AOxr+JrhTJEx2so9618sxh1dZLZ0eMjO0nyNbVZG7tifDH4XN0TwYARnNj9ivdS6JHrmiQys8aXKfKpJ71zuXQ20m52X2ckZGw0a6snlhv8AYkjJETvCA8A1nby+nupPEmcsxGB9KKhkfHHYc/opOpYJX63jI+q0PUHTc0f2e6ZWlhlhBDkZ/M1lQhtZlaEdjyK7V8OdYl1HQHsdQtBcW0Py7yMnB9Kmi+GFsdSkkgdRbyAuhbyPpUoappb/AHDZEVfA5J5RLTHDs+X5WNs7XTdbsYlvUCTAd8VcaKDTwIraVTGBjmjWpdNC02rb/v5BnxPCH3RQDVLLRbWS3a7kmjB+/wA1HQ1x1asIv2SSAXNr9dlRkurb7UITcDe3YUl/0/HeujTlT6DNZnUOn/G1R59Lv0FuWzGztyBTbo3lrcRrLqBlQdynlUmhl+45Zskj7FssdxfrhFrvpzTonVMbW8wPOp43EhLKAC+BGNvYeQ/So98FxGjwO7s42s7N+ePy/WrWUhyYwMhdoYD/AH7frWfUyFzrImmhbFcgAX6LzRfdw3CABMeeP9/pVDUcqAGJRR83Pnjt+v8AKrrO0agkZYYUHzzjt9c0I1CUlhGzfIvDYHfzNDsBMgHREyua2MnqoorxLUHK5Z+T/SrFvIlxIDKVUemaFtcC7GFiMeOBxUUel3M75jL7h2rpImGNoC5CV7pH6hkLYNHZywYjQZA5NRp+zdgikIRvWhlpb6nbDE0eYz3NMurKOQh8kNnmidVhchO3vZbv4qe80S2I8SF8qfOqKWMETlGnGD61qNK6au7iykmgIkQLwpNZe50q6e4OYGDqeeO1VCSKX3DsrHxuiILmbr0mjp4bsJuCp4rGFfI12CwXS9P0/OpR+LcMMBR5VySZNtxKAMDece3NUOdd1rKckbGAaeaiRcKB3xXVel1+2dJeCe4V1/I5rmCIVJGc811D4fOkmlPCxIxKQfoRWTxA2Y13RwK0+Ej+45vVpCrL07b3boHYA55AoolglsPCSFl29sCr2qafbWFu11bktInvQuXq6IRxRRAiVvvM1aGtZrmtYbHBUWvr9r0mWFoMNF86tnnI7/pmsnayh7ZWXgqwJ9x5/wC/etdeOs0JfxgQe9YzH2e5mgjOYycrihXjULoiGTS+xW86Fusz3en7sB1Lx+x9R+h/9NdCtLl1tXlRS88SBlRxuAIJV0J8hjtXF9FvpNPvLS+UHdDIC3oQO4P4V2K0u0WcPYlHiuEyCTwwbBHPluBA+pFYlbHkOt+/yuu4dLqjLb7eh/CH/E3SF1bRdL1izAHgk2c7AYBQ5eI/kXX/ANIrlFxB9jIbkjH513bSbNdT0/VdBmY+BexlIQxz4cwO6M/iwAP41xXWtsCrC6lZlJDA91PoaK4ZJeMxH/j6Hb8LB4vB2c5eNnZ+PNArmYXUkcKqwY+VHAIobZEHyuvB5oFHOqM0ndxUryyTqpfALc9627Lng4C5V+S8eUG3gOMc7s+VXLdlhs3QPvbjc39KDOhtoS3IZhgY8qmjnVrJV3Ym74FVubdWseQcojLfQQopjjVnUEAeefWgviXM7lg/JOCCM8VahjCuzSASk+deecW4KqB83mKpLVbe++Eh8VIna3Yo20qxHA/KpLK+ngQ/aSGXAKgjgtVWa5cwOo3Av296igVE2iVvn/zGoFiQeb4Vm4me6YsVCsT8xHnV7TEa1QyArKwH3T5UPt8xhwmGBPJ9KmtrhY5TuG4Dvg8VAjkFNpANyiT6ncreI05GScDHI2+laprm7tpYZIC1qDCTEwX72R2FZKRlu5V3KAo54rWaXr728IstRt/tVj4Z8IHkxt5Mp9KDnB04F/BaNNbWbm3ihY1G6t7qOczTRyIwxIp+YY8ga9RSaWWNfDdUdGIb7mQufMV6gnsifYuaEY10jMByZeaHodraAPHbbANwWNmyB55xXj0jpIjhdY7MCXBVcbiB5d6LTT2zwF5fDiZBx4XDv9ayWo38wvWZY3itkGEjVcnHvXo7h3sBcYdLQr66VpcDyZgtEkGUkKAflgeVVNS06yvbdLO3lgYRfcjSR02/QDgn61Csdv8AZF+0i4tmJ8RpVQZI8qKR6boTWbTtq8ktywBXZAV48/xql0YduE1wdgstB06NPYmC7ltG3nO2Xcrgdw3ng/Wh8umalFdrc2uqR4HytAImVCD3B5863D6J46p4NztQrlJNpO7+1Mh6egOC1yzFiMFOR71EwMOXAKvSdgudXmn6zuuDarZhGOfVwM8Akj+2aE3XTWoyh5J08Rl7hNpZs/Q4xXYrzRdPtZJFMl1BEyZWVoOXb0qmNBEJUrMuGBChnwSPcVUGxsNmiyd0LnDJWI0JrXQtDjGopLDMJGYxiNmY89yPyq9pnU+l3N4sJY25J4WdNmfLgnz5rSrp8ylopI8oG4kUDkfSrH7KtU3LewNdxbdqgjcCaofTxyEknJWtDX1ELWsaBZuNv5Wd1/WrLS7PJk8SUt8iRvgnnv8AhS6drdtqsIe3kVZQPun3/lUupdN6bqG5YdIEDJHmRg3bH8qEN0Za2rpNYvcWx27jhg4z9Of51R7G3Ta+VceJzGXUWjT9U7WtJj1WIpKF+YfI3ZlJGQR/881zZJpbV2QvllJU+YODXSp4dTgA2f8A1CLA3Hs+PTA/pn6Vi9b0Wa1uZLyGHxLSRtxBUjwmP8LDy9vWr4Ls7j0BxItmAmi3G6p/tANEqyQoCueQvJHvVYHwZFkByjDmpvs8ch27miBGRxu+vvQ65Bh+VJA488dqMaAcBYBe4HUUftpzHICp4IwM+dSTX0kjqEOAT83n+FZ+zuiw2OeV+6faiEVxtYH075od8VijYqgkYKKXEbbC7PuGO4NDYpzBcLMhJ9ceYq4kwmVgVOPPHaq91CMkoflHbiqmYwURIdXeatBDdIUUyY57Gpopl+8rYPmM8mszp97tP2eXP+U0RVP3hK5PpzQ8kIBRUVQSBZGWZiGzkZHl6VJDOCFG7dx3PHNCIrhoiVYncBjBqdZ45TwR70KYyjWTC+EbhkkTaofAzyTzx/pRSK+m8Jo3UMB3J7MP61lEujCOcsM8n+lXLe/t7hceKQT3ANCyQE5stKGpDcXVrUUDwt4RQL/Fk81l7djHePGOzcj60beKVWwcshHf1oFejwZhIOCDn1xRdOLAtQVWbkP6I/byjZhgO3P1pRe/ZmOckE5BIoPHc+NFujbDY4qYMXGDkkjz4pjFnKTZ8YWh8fxtrhuP5VYQjHGQ3v2oFaT+EAGB70WhnUbdr8+h759qCkj07LSikDhlEYrhI0/eNjHY+n4VM0rgE5AAI7diKGXWyWJ/DKlvNexqlb3MqYAOfXnv+FUCHULhE9uWnStLma5cqdoiZMZz5/Shk0ctn9zIKtlhn+VVkv3Xg/eB7jir8M63Ybah8QKDkN6VHQ6PfZXB7ZRYHKrJfyeMySkqGGBx3/361ZS5VIv3jYOTgEjn2+lU7yEkKXVgc4UgdqoPI8cqicYCnPzHg1cI2vGFSZHRmxUWvXe6GNYN3Ljd5Zq7Yy8B2AeJl7EdjQfVZEMkYRi47/pVuymKRoMFlfuBRRZ/aACzhITO4ko4FjYs0LKp8wP6U6F5CGCfMOBQsqUwVYFSP8VW7cqo3O+zsM98fhQbmWCPa/PRFDJcxACRcMvmTUsV3cCRjG+w9zjzqgtyrFctujHGST/KniSAcv8AMMYBzzQ5Z1CMbJ0KtXqPPCZJ2Yyq2OPT386p2yqMtgIy5JAp5vPBBMMmzjGc1FJdKyAPiU9ztGKdrXAWSL2E35pBdusnmQCcc8VdguGmbCxhwT824cAfWqUbW6pwzEDnGO1W5L/EQVflH++aTm32CTHWyXK1LsgcOv3wMKMYA9v9aZEZJ0dpmCoeR55NUgs15INhZ4l+ZvXH9qta/f2+m2pSBgWxtyD2AHP41VpNwwZJV+sBrnnAH1QbqO++0TR2lsRzywAxnHf8zTNNkUXLJNGH+TAGe3vWesWku7oyuM5OcHy9q0LzbmJiQ4xyc4P41qPiETBGFjxzGaQynr9ESBSAYjKoTzg9s/WoXuCikufmPYUONwAuWJfHv2pniNOwABYE4AFUCLqiHT8gjGnqrzGaTlY+/Hf2o/CqysCRwVLTFj9xR3x7cYH0oNb3CpJBAzFymMJEMbnI/X0/M0ms3gtoBptu4dy2+7lXzbyQf5V/nQb2OkeAP0I6ORsTL/t/37qvq+rSaveK4HhWsK7IlPYKPP6mi/Tlkeb64+SMHbGp8yaG2VgJraCe6O2HJCjzbH9KH69rrKxtLJ3AXg4P3B/c1b2fajsYsIWSoFMfaJjfp4ldIh1GxnEtuTvYqSg8iR5UK1iKyHh4gEM7Jy2exrGJ1Smlm1F2BKYlyQvGT7mqF5JqusBbu2uFCuTiMNlqtpYJad3vWb91kVVYypuSNTvslTVRZ34hvrfC7/lk9a0V/DNNGlxauy8ZDDzrKieZgiX6xlVbaS3JFajSuoLKz8W3urlblNv7tQMAVtteXDIT0bmuboebD5IPK88twFuSWY+bULnmEcjAHDA9qO32oQTuskVvIzK3DKMgV6802B5FvIFDBxllPkakQHmyte0i+k3stD8MLnUmu7n7JJ/06LudGOATW/1LqsW+kbElSGct843ZIrizaydPDLbu0RPBCHGaDzam8jlskk9yTmqPZmB5c5HR8TMMPZtXXB1SIgwS4aNHX5mAzmsZrEd71BdqsYLQqeG24zVbpjqK4tJDDNbG6tm7nZkr71vINXtbuZYbaaJGI7ONtEamc8IZ0j6xoaH46LMw9CTQW/2mcu8IH8JyB9akGmQRRFsDwwDu3Cthp2utpt0VRVljztlUHKsKBdcW0drPG2mzh4r7MgiH8AH+v8jTa2tJDh5Iaoo9LQYjtv1/ws7bKPF+RQIo+MA+fc4/CrW/96Bkqsa5OPM/61BZyIUyMfIACferDRgJ6vLh/l54HbP41jvNiSUbGMABNMjRrLI52Kq4BJ+8TQ+wkgjmkkny6nO1W586XV52dUgjPyKeSOfPk/jWrj6CggsEnu74RuqBpEHr3Iq6laGEOchqxz5AWx8kGFxaSoRDCAR54pqXrRAbIwp9RT7u50/TE/6SKW4YHHzLwaI22q6e8IdbVkkPcMOBWx7SQNisAxgm2oBV3uZUtVnlbxEzyg71q7GHpnWdNj8UeBORg5ODmuXdTay0c7LauEVvIeVZo63OjA72bb5g0PKJp24NkZHU01ObFt129NOn0Cfbpt00sTD7jdsVBfuZxsaFg0nBZRUHR2ujWNHiOoSqpQ7QfPFHNR1DTtKZIru7jEco+Ug1lWexx6rXPZvYHNNmlCrTTrO1jzNbmaQdia5D1FALfW75UXYplJC+gNdev3gv4n/Zl8Io1+9KD3rkXVK+BrMyrcfahtU+J68UVTNeXEuN0BWFjWANCFrJ8+GOa3/w+uMx3sA4wyuD+lc6VgzZAxW46AZVubzOOYgRn2NLiDQad3w9UuFPPtTfj6I3rsd9YiSSGUzR9tuc1g76acyLK/B9BXR72znsFc3O9RMN6rIvdT2I9qFLpkCMr3CiSNxyGGMVYyZlrrOqIy55ANll47u6uxsj3bMY4qS6sZbCCKecgsxx35FaZksbGB0t8+IeQQKGGwl1z5YwyKoOWYYANP2gdnYKtjCw9Sh1pefeQcMx3Lz5103pO8S/0qMt3tmEUyLyQpyQcf8AuGfI4rkQVopGRwQ6HH0I/wDitr8P9YNrq5t3Xcl0hQZPZu4//IChqiLVGdPmugoKjRK0O2OPmuqDUGZJZGmD3SkK8igqySA8NjzVgVPHrWE+IejNNrseqxAJbatCLoEDAWQ8Srjy+cE49GFa9ZpIVFu+6SKZSFGMlH5P8lP/ALBQvqa1m1zoyWGzAeXTpjcQ4+8I2wJUP0yrfRKx6VwhnBGxx8/5WxxOIzU5J3bn9+GVxrWBHY3XhQuJD548qRrzdEqdj5Uabpf7RAk4Y/aFB8RG7VSj07dMqxxs0xyMY4HvXUte1wXAOY9p81USaXaqljkeVE7WLwbdpXxuY4GRTk0Ocqo/7bljl88YofNf+C3g8qyfKc+dNdrsBTF2ZcrszFnHhMANvzY7V4LuUBPmPmT2FVoL5bSSOWJiroQwb/NXaugzZ9e6JO1/pVpNeWr7WcARmUfh2PvWfV1HsrNbhcLXoKYVz+zD7O5Yx8/4XIpIhg8Z881VS1nuZfDgia4Y87UGTXa5vh5peozy6aYZdJmJ3QSM2WP+Vge49MVn9F6Ul6S64t7TULlNwP7t1JGSeBkUG3iEL2u0+8Be3VHP4POyRgd7pNrjl81zeF3hOx0+Xtt96K6RZxyoxLqjNkEGundYdM6brqTvYRrba0iM7BOFlK9xjyb3865Dp0MslyWywRB8w9T6VdBUNqmEjB5oeoopKOcMd3gdiiT201td+CIXDZyBjkjyre6bpGnNoM2oa1PLCyuIlSAAsGYHBYHy47UCudbluXgkZVhkSIIzp/FjtVkzRP01M0kjwztdoVUjKyqAePYjOaCqTI5gvjI2WtDTxQ6yDqwbXwvSxrKC0U7OiDBI7H0zXqGQ6pFaeGhG8ZyU7Z9jXqjZ42CD1sdubLS2/wCy7Ahpo1uZDhWcvuIP0q3qVzBNJus/DtM8iR8AiuYfaPCYyWyNI7EFSTxRez0yTUF8TUixJ7LuNelE6hhcXqcwlpC0droWmXrudR1XxmByNrfpWp0rp6xS2RNOSER5w26QZrn7Wdrayxqf3SsNuAaNW8VjZKSlyXGM4LkChnvsbBFxRuI1aVpL+wu4JcPZv4AYCMx/MMetEUv7KO2MQt5LAxvwxiGHrKzfEmHSERLeQzMBgoTxWM6k+JV7q6tHDEturHPy/wB6EdICco1sRAuuive2Wp3ot5pmuGycCpV6bhupJvBg+0Oo3nLcrWB+H2oTWM1zqEsLXUyoSmRkA+9ax/iHMFlRrMW1zKvyTxcj6EVWXEC6d4jBsmvaX0LskMrwZIVWLZX8q8en9ctbe6W8vIfAkUlZGyBk+ZFZ616zM6i11RQ8UjEFuxznvReaeS5t/sULSmNzs3MxJx3HFR7TqqQ1p2VAmPptbWXUf3YmJLPEwIfP6jNR/a7a+kkFool8UZ4BGOe4PBH9aA6osl1ZTWt0XYQAgbuTigPTGuQafqcKNbNLMrgeDvPzDPlQ0mpty0lRbI0ODXDBW9urT7KQqgSxn5EwMEn/AEoVdPpzxMtxcZYkrJEiYBxxjB4qHWdb/ampXF7ZxNCkknCMPut6AUNuihbNtEFjwA+eTuxzjvTMc4jKnIW3OkID1Bokb20R0TfvjDMyFslgT6+vH0NZS1sPFE6SRFTJESi54LAggfoa6XZmOyuI3lKyKwIZWbDAY/rnj6UAv43tZSYgohk+ZsgjBPbjzowPcAsmaFpOpYR7B1uBEkEwkJHyj5hz70Rks7hBBbmImfBZmUZB8v6VrobdHiCyulsqqN0knDZOewHOPTtVGSHwpJFQs8cSBpNrH5FyFHH1I9e9QNQXctlQIgzKDeMbCyMB+Wed8uMg4Re35kn8qYrCUfMcU6a0S4mE8m5TkgKTwe5xxTL+yvtHm8G/hMb4yV9Af51IAHzVoe61yMBVJo9pDchh2NX7S6aWMsByn38D9aNWHRk95DFNfTi1EhBEe3c+0/yrSTaHFZaJd2GmghXUksfvSPjjd+WKolqIxZu5WjBRTOu/YW+JWOMvjjv8w9TUDSBWAyVahsV0SfmyjqcMp7g+lWRODy3PvVhjLUMJg5Xob0ZCOMjtmiMTRZBIUHuCPOgJkDAgcVJFcspw3f37VU+K+yLiqNODlaczqqHeDg9tvnQPUdrKSp5J9O1Sx3MhG1jgY45qG4AcBh8vHI9aojZocjZZe0YhVtMY2KMcelF4rklO2cUFuF2PuB5zxVq1ucj5SQT3FGyM1C6zI5Cx2lF1mbgqffv2qX7YUdS3K+ZoYNzgkE5BxT458A7u/ahDGCjmzELRxX6EgspP/lNeZgZvEQHB4I8/rQJLgZ3AEnHr2q1HqCkANyR2FDGEjZHtqA7coztUIcDI/wAXB/lSx3H2Y5jDEeo70MivPlIYEqcn0qzFdx+GRIQM+YGapdGRui2TNJwbK6+pGVGwpVsY5HYfWq8jb4gzYYjzz29qqSTMTi3JfnufKo5IZPALSPg8nbnt+NO2MDwTOlcfFUb7i8jVW3MAcnPvV6CfwlCtlecjI70M3xzXLRx4zxtOasyOUUCZTkdzRjm3AaVmtfZznBGRIzfeAOf8JqaNZFxtIK/XmhtrdRvCQ2cgcGpkfByH7njFBOYRhaTHg2KIqFVsFsHPAzg1KWGdzfdFDhKSd8br9O1TtfsydtuAMnbVRYVeHtCsXPhSII87f0qErsQAMD7A1Ta8WTK4OfM14ThVHcE8c+VSEZAsmMrSbq+8oZlVBtA7ktUm5QSd2SvPHahDXix5JO4gYFLGZbhS4OxAcY8zS7LGU3bXON0VW+dHYqQqrz7fSs9q1/8Ab7kxxszICS2T+OKh1S8WAfZ4W3TNwWz2qrbMsWP4vM+tFxQBnf8AkgqirdIezvjn+EXtzHG6FcoQOQR3NSyXT4IQFV/WqJulTOCMgYGBUDXRJADEsfSl2ZcbpjMGiwVx59xCg4Pfj9KKaeTG6phvGc9/8C+v1oVaxiAeJKuWI+RT5n3qafVxaBvsr7rpyd8g/gHt7/yqt7S/utU43hnfebIxeahDpqGOyGLxgA8uclPXB9aH2+SymRuO5JoEl0pbMh8+ST51Yg13feCEwg84H+XFOKctGM9VXJXMvc/AI7f608koWDESRjai+Sj+9OsrnT7suNQjdZJFyzR+XvimWUtvqxcLGBdKT8o43j1+tW9L6fsb26uIodUFpeMmI1nGFc+a7vI1W8wRs02II/eSEvU1ModcOB+X15qPVulI9TMB0SWAJtw3iNtOffNWLnp/VulbXbeWxtfGjwGHOf8AMDU1lo9xYamINRRBGCArK25W/GvoTTdS0u5tY9M1KOOeNYwrRuMkAjHBPpWTWcRdTlrQNbVq0fDRUB73dx2y+NJob6aRwqyyHPkCc0sWnX25XeNkG8Kc19A3fSM0N/dW2mTWkdkZCIpHOWYewFDOpvhs+iLbzz6msss3IjWFgOfMHtxW7FxGCQhjSLlZb+EzxgvNyBvt+crCX/VUGgWkVjaIkr7Pn4/iqHp7qCDUYpYL1hDO33D5GiT/AAvW8lFxLM2HOGfHGaSb4VXVvH8nzgch0bNG64wLA5Uu1rTJqc3ujl4LP9Ti3sTEiOGlYZO05xVLT7aW9aMW2yYk8qPvCtXN8JdUuLIXCXULbXwY3bDAep9qoy9O6jpMihEhldcFZI27H61W6RsgIjNyqZWy9pre0hqmsNP12FFmtwBuO0xY+ZQPM05tcupL37Jd2Qa4J2hyv60W03UtWAlkuyu8x7Cw5xVc6itxexi7yJ4/uSomVz7ms0CpLiHt+SuPZNaNDiD4qHT7LVoWuYYH328xwHz900z7YY5FWabeY/3e5j2Gas3vUckdzDLpirFIpIkBUFWJ9j7fzqpBBaXyspaW2lbjIHiJ+RII/M/SrYxJa8vNP2oabMN7KzCPGZFjBigY45PbOcZ/AVckkMSyNjHPGTg+xohedI6no+k2mova/abO7XxI5beQPhO3zIPmXkH7wxxxWcudRD2ziI4jOVyTy1UyN7RwA2WlFKGMJJynadm+1IPnKRHJPlx2/WjuqR6lMI5ILg7T94NxS9MWUEFj++lijkmy+WbGB5D/AH60QOvWt1aPbQxtdG1J3SAjAHnWjFI2PutFys6RhlB1OsqcNvFOipM3z+gNEBpUklufBXKqcMQM1Dpt5oMt+BLMpdQCAThWP1re/YI4rSRrWRFiADbYGySD50JUcVjicGkfMK+m4eZmk3HwK5pP0SJ3C/Zmkdz8uR3qJ+hobfIuYdpA5UDmt9F1TbaZqS6ddmG6kkTMLeJtYemTTL3VLjTbhWvFCBznDsGB/EU7OIOebEDO3infw2EDUDtv4LAr09b2m428kqDzQHiknjs7iPwtyNKvC+Kc4roUej2t+DNJCyiY/fztWg1z0HaW98mWjuJWJCMsgNECqhdh26ofQzNHd2WOttPurYukE0TRN/B2FZjX4km1Bkci3kjG1gFyCfWutXPR32CRWuISfdJAQPrXMOtY1tNVlWIAAoCCOamJY5MxoOWnkgbd4WdGnbn2xXcJ488itt8PNKgfXRHql/FbWzxkPsJZnxztX3OMZ96ysMGnPasp3rdhdyy+Jx9CKMdIbjrFjITty4oSsJdA8X5dFKjdonYbc+q6F1hqt5fajBcW9sPASIRQxeUaKeFFAxrJts/tGyaaNl5wPumtvqGmXOoGJbCIB0XD8/ePrzQaXpK8eRxeXEUCqPnywz+VD8N9ndSsLsHz8Vp10U7alxaL+myyVhqjz3D7bKWaD/y4xT767lsEjiYTtG5LEquAPaidzYLpYbZqGVXn5V74qomrPrIMcc7g44Hg1pGnjeQb4Wbrkb3XbrKahHi4ExjdEm+ZdwxyO9MtpTHIJIztdWyvPajmsaTcy2LO9xLKYvnVWTAHr+lZpZFjAz2xjj2pnR6cAqTX/wDZdds9UbVdOinDhBcbecZ8KYHIb2+ZeR6H3ozaX8Oi60lxIitZXAxMq8hoz8rr65AYisT0TcSapBc6VaJJLcNh4RFGXP8A7QOeQD+HvW/segOq72NJ72yXS4TjLX06xKCRg4U5YfXHp6VgVDI4nEPIA8cbrq4akSRDmT+lYjW9POnahe2s05kNvIyK6k4kXupHsRg/jQmPVJGRg8Kx54DIMH8a6r1j8MRfwvqX7fgl1O1s0EltbxSFZxGMFlcgchAvcc7TzXOLT7XpdqyxWEN7cO/zvOuQF9APWiYJu3hDo+8djYrnZaZ0UpD+6PJBrm4uHYPbx7iDwC2BQXUdJee7FxNmONhlyOcGtWbM6je+FLpz2QmwBMjb9p/8vkPpRe10XSNIuRBrkWoyoSVefw9kQHqB3NX9q6LOk36c1QKUy8xbqcD0uudy6O0oQ27hlPG4nAFdB+GvTrwajDNZ9UwafO3JhVTk+x3YBrPX95o9nM8NlJNLHuwm9NoAzVC7vrdeIJCr/wCIY4qc+qeIsBtfw+xRVIIKaXtHWJHQkfIhfW0unQ6jpq2+uFbobgUuIgEZD6gg8VQ1PpL9rRBZFGq/ZsNDOjATxkds/wCKvlP/AJp1CCMQx6jctCmQqeIQBnvXevgXPcnS7i5vLu4Rrk/JEZMjaOxH1rjanh81FH2uvY45LsabiEVc8xxtza55hAerb+W01eK7tFeK8VB4qMpBVxweD5GsRIC0s87QrD4jFjsGBnzr6P1rp3TuollS6Y/bEBxJkMyfSuedW9HR6ZB4TQObOFN4vSnG4+TAeXvR1BxCDS1jhZ23wSq6SSR5eHY3t4rl6IXwGI2Dtk1pdJvLREjs9Qht72xWQyKkoYFWIwSCDTNT0KCw0i31FbhFSRxCxI+Xd/iBHcY70FfQ9YGotboiggZSTOVkB7FT5g0fNLBM0jV9tkI1j6U95t72xutLqXTPTEl1LNp2qSgSwGa3XwspGwHKOSc+wNerRaZ8GtUu7GC6HhBsbpI0myCB6V6sEcSgjx21/koPoxIbiMD4riXRV9LdQN48Qk2fczWwluJxsaYpDGOflrA6dOdLjQRnGDyKNTapDJCWi3NK45ya9XFQGAgrjDSdo1hvnmhmvapJc3xaJyFU8Yqs2qTXEe15CMelWhpwuVLk4NDpbKSEsCMAVmOkLnHKN0uj22UBJLHJJNOjyp3SDIqdbQygSIe3emsyrwxAFIEbqsjK2/Tc0rWGyKTwIif3hx3FF9e1GZLm1h09oZLSFe6ID+dZXRNZ8G1FrsOJDjePKj7agLENbW0SKjrhjjLE+tEMF2oOd1nmxU2r6Ta3ejwy/ZSJs7lmQjt70N0TXrqwvQ0bPIUfAyvbFGtC0qW6t5k1KVfs4UuuXwcVmZAkbKkBYbXOxj2IqGkA2VZLrByL6xaNfXkt0X3bzuIRcAZrM6rpSCVL62Gy5QZWVR/FWksNYDKlt4eCrbWYHj61T1WCU4cNhHY/d7D1qq5GCpua141BZe2eaONRNvzvy0hOdzedW7m5tZLiO3a9htckkO4IGfTIp0duqrJDJMDEynbkc5FZbWLlUlgdVUSRtwVHlV7GB1yN0E+QxgXGF0KTpPULuBLiyjhu4JhhZI5QQfSqeraBq9kZEntWaOZFG6MbwCOc8cjmjvQvUEKXENiMR21yvzgn5Q+PvD0rd/Z5AuJCZY1JIK/eT0+tYFRxCemfpeAQupp+G0tZDrYSD87fRcI07TdS1q8awlUwSpG7KJo2HiHjjJ7U+Q3CTSxvaGO5IEUyMAFRF8gD9B+XvXabmNEVZgd7HO448vasl1ToMXUFmJosJdjiOX1I5APqKlFXiRw1NsChajgvZRns3XcPqFzqwsp9S1awhjiWWN5QCQNijBy2AfTPeukPpqz3Eq3sCkq25VkAPPnjP0rB6domtaVrNk72rBQ//cTBXHnyK6kzyXUkc4zvHMpHfFX1j/dLSLJ+EQlrHCRpBvsRyQafT1kDzxybsfKyE4KiqJULbgZfJdiQx9OM5+grTyRxxxztIBGpyVYL547Y96E33hxiJMoz7eRnGD70JG/VgrafGG5XHesdLnXWzPZW7lZgCSiEgt59vwNCbmOSxijS8Qw3EhJ2N/Co/v8A0rsklsJVKCNlRcBcDv51z7qrSXutVlRYiSEXw23Zzx2A/Pit2nn1WY7kuN4hRdjqmadzssukrEZB3EMBj61Ks+7y5qe20YxlmeXCs+wYIAHHfPnj29aGzBvtRVEaKItgZHYetHWa42CxhI5gyicdwQfvbSO3pVsXb7OSCPagckvgyFWDKP4d3mPWpEuS5Cx5YnsFGTVTob5RbKnldW55g/3lOfWqQkaF8jtmisOkahOpZ4TCgGS83yAfnQiUYZlOCQSOOamwDZKYPADiLIra3Rfjv6VOQrMSeDQeztbyaTFpBJKvmQOB+Pai97Y3OlrD9sKK0gyAHDEfWqnsDTjmronvczUWmw58l48D5W59KakzCTHp51XWfe3HJ9q80oHI5qGnqp9pzCMJNgKzZ/GpEYMxIzx5etA1uMHkHnzBqxFdFTy4H0qp0SJZUA7ot9oeBSRIAG45HNVppnkUl3OO5HYVUluGxuJ/M5obeX/ykbuTSjhJKlLUhjcq9bEySs8Zw2ciiwmaWIBlBweQO9ZyyuTGVKnkUWFxHIRu+UnuRUpWG6hTyjTgq8J1U7guG/KnRX245K/hVNxmPurL+tVt/wAwKMVA781QIw4IkzOYUdFw5AKcDy8sUizNKdsm7avkq0KE5J/7jY+tNe/CD5XYn61DsTyVntAGSjSyRxbti4KjlmqhI5nfIkO49gaoNdb1y8hHtUa3Yj5BA9ycVY2EjKqfUg45IwsJUAs5Yj17VW1DVhboYYGy3bv2/tQm41KY+PFbqxkjyWJU8Y7/AI4B/I0HjnBO5jknvREdMXZcg5eINb3I/mi8L72ZpjuJ7miC3SxgHgnzP9aBLd7ULKDgEZI8qj+1vIc7WI9hVzodW6HbViMY3Rl71mJCdyfWnJdJbASTleD5+f4UKjeRvuqVz+dTRWkTMTcxPITxy+DUTG0YKcVD3ZH1U02syzswiJ2nuR3x/SktpTO5j+ZTtJBxnmjVlY6VDabnEqzvlSCAw2+vfOaJwwaRb2ipEhilZ87ZG5HHcHOdpHlQzp2MFmtKJbDK86nvCxsKv9pjZ3JO4AqR+mK1Nho7m+kkgbxlmRgVMZBGfX0xRa40nThYi7NtGZZPkA3N8rDkllz6c596u2dno2p6SIbuWazu1kJV7fJEi+hUny8uaFlqu0bdoI5bK6Gi0Ps4gncZsq2j2FvoTy3GsRozIPkjeUhifUbTx+NGdL686dhuPG1Tp21uHZsvKHyxHsDxQ2fpOyeREj1SWaKQfIGUEk+mc96mX4XxSFws0jAAgScbfUH1HHlQL46ea5mcbnpcLUjNVDZsEYsOtiu2dFzdP9daM7W9ittbrMytEyLkehyvb61PrfQt2klzLol6ZbcKqvC3/dZfRW/vXI+ntEvumxMml9RTafI3cCIYOO3c58zziiWlQa5pV+99a9SvczSkh1lyQ31BbP0IrDPDnMlc6J/d5A3/AB9VvMrtcbWyx97mQR+foimqXUPSEYuruwuwhOEkbLKj+hOeDVbTvilqWqQtZ281taoT8nijf+QPFaLUrm66nsTpvUk0P2QpuZ7RGYO45G44PI9KzMPQOjAsLS8jJXa6fIDgY7k/Xyx6UZBTRubeYd75hUTS1DX/APjHu/AFW26kt72FrDVJoItRR1IZU8MMPRlHH41nb7qKW2u5UhunKK3hnw+2fQetaSLQBEWeSTT5JME/vo3x24DHbkH2rP3VjqFtPLImlWlwcZhkgkjCZ9c5z+GK2qdoZdoOFlVRkcAXb+F/rZaCC8LaazJZXdyFOWuGBXj0x2qMWv7gtHp2yM4b5oyTVGXWOo4LS3nW2jtY0Q+PtkBVcepyQM+9M/5mmu7/AGXngGDADx/axgH1BFWtDgLtz8VBz2GwdcfCyu+BFPG01pAIDwrI0XB/EU+60oWcZubmSG1gjTxcDncuMnHHepbe/iwZNM2zwsPnP2lSYjnGSD5+lBes7+ZdPkt5IpgbiQDe427hjOO+DnFQ1P1WGFNwjbGXHOPgslY3yX+oNcziIM7l9kgyAM9sefkK0Emm2PUXWLw9L7oNMlkRQ8rcIFQeI5/yghz9BWElsXkZGLvEDkFVOCa6z8PIE07Q73VJYxGhU2sBIwCOCxH1yi/RmqypcIIjJf4LHgaZ5BGR8Vc6gvVudWzaSSW9taRLDE3CsAqhVAxxwABnvxWJ1iSG9ubdb63F5IXUBo22SOM8gsO+e2SCaI6rqK2EyTz2q38Tlt8Zk4Ynzz58n9apdEwG91N7iZ4EW2IMSyEAMx7AZ74GfP0rDpmO/wB262p3BzhCAjb9E6QIxLNLc7WJARZOM+nP86a3Rul28QFlf3tqGBLqyAjJ8uOTWguJ5o52a2vo7Z3w4HhLIgXzBILEYx6Ul7qmqtaO4exvVfb90oWAx27g5/CtPt3mwBS9nhZclv78Ddc6vuh4LeWNv2nKqlxgtEQufTjmt/pdnBbQxPEBLdJFtO24KB19wfOoBqdpNboL/TWZ0xjCgZUDse3OfOs9eG1MzfZxNEGIZN0rcfiDVj6c1QtINkOySKlJdHbPnf6rQXXSWnaiwmXTWjk+8JGJYj07GmXOn3tk2w2kN0gGYwCwA+uaART3kDAw3k0a+Q3Z/A571YkmvZ4STe3bqD83DY/QVIUxZYEi3xTmpY4HSwg+Fkat+pNR0aErNbRy28qkELIDt+gNV49V0uS5SaGbwZ27eKxwB71n30G5uUM8MF1KV+8VVmwPfir0PTDyIpbw0DEYLcbfr6VNzKZuXOt5KAkqpMNZcDr+hXdS1W1YYi1hQm/Lb1OKxHXV1Z3UkF3ZTwzgJskRAQQc98VuLf4dtI+66/6mIjKtaTK2D75pk3SfTlnNGr7ppd2JEmnCY57gYGQKF9ppGOGgk26Kb6aslaQ9obfrdcbhaGQ5bcvtjFHdJ1CKC8tzEw+RwcD612bS9A0QGKTSIbSdvmKNLufd5cEce/rR63+G0cZaS20+3ZmGB4EijafxAJNBz8ThN2lp+Ktg4NOCHB4+CEaTqlzbl7tpkiglTIDxF8enbzqw/UjSGNG+w3TEEsHTk/hRe+6K1DTNMdLK4vLYysGdVkRyCORx/Y0C0j4ew6reyXus3bNKVJcxkxlWx3cE8D3AoSCanDM7D9/crXliqQ4Ac/l+/BF7GbpfVEL3enRxNwGw5Cknz9qLWHTdlP4b9P2NlMITnIfsuf1rO23WGk6HcNpBeLV0RESKQKkYJx8yMx4J8s0UtYdInWO5Tpu6hV172qmRHGeCHjbHB5xiq5ZHt5EA7f4uFfE2N+xBI35fUAhErvRb9pHW90GGReQFjOMj6Yr5juNNtmv7tYGlNuJGMSONrBc8BvcedfU0cccLNHZ3d4XmJjeF9/iLj/CGOefbvXC+v9Gj0fX52tRJ4FwDIBINrK/8YPvnn8at4fVOLy2+6C4rTDs2v6HKu/DrXbjpu/jn0+Vrcx/MyxSbPEiPEiHyOVJ7+ldn676hTShp9ta3Mfg6ntSOVmwoVsYb6AGvmax1Hw7gyRgxqjnADZwPTPnXY7vQ36/+HVittKzXumsYwcjIXuv8j+dU8QpozPHNP7oOfj/KGoqiTsXxw+8Rj4Lr/wCxtM0COO9tdU/av2OUJdK8ar4ibsOy4OCPLHfB8+cZXWtItNK1maARo1srfI3g7gUxlW/EY/OsP0NpfU9zcPHq8ci2qxsquWyJGxgYB7epz6flvdbHUskek3Wg/v7aNRb3EZi3Y2kbWIyDjacf+msVrXQ1Dow4Z8cLeieHRB7gT5jP7ugRvb7xD9l0pYreI7leNQrP9crx+FC5Oj9Q1l5Lq9hnnMxypEvf6DGa6XbaprF/qcVnNo8kccIZXumQrDIB2IJ7Z9+eaz0nWc0XVMmlahA2iyphInc74JG9d44Ax7/XFFMnna49k0Xtc5vj1SkZTuAErue3isJJ8JbaYk3dy9t/ldBzz2yTV2D4FabcRqYr8lexPhgAfjmqo6x1vUepI4J7+zmWKVX8ITI1uQnO7P0yfU/WuqW/xX0d9agsLKz8WOVtpmCnOMdgvcnPlV9VPxOKwa+9xfAGPog44+HvvaPnbJ3+qwUn/Drp8thJHFdut6SNsjj5R6jaKKaf8KuqtHsLey07WbO1ii+XxFtiZM5zjJ9qO6t8SJ7LV4Ip7SGNfET94fkjAIOPnIBB9VI8qMaP8SdB1y4a11G4ewkVtq/aJTsY+Y78fjWU+biTo7v7w32BRLBTwuvGNJ2NrhYm2+EnVNhry6rB1QXumOHea3bDD0wDgitP1R0D1l1Vp8FjNf2cFlLhZPARwZue2SOBx2rrxgdbQxad4UyCIGJywYEg9uc4GM88+VRsq6hBbSvHGshGPDjnOOcjcNvfj24oF1ROXBzrXG2AoCcAEN2O+Sfvz81yiH4MRR9N/sXVnNtp8dwJwWmBO7G0/MRwDRbT+mdA6Thj0+11yOKWDKvb3RWcMnfZtJB/EVoG+HmjSzSy3STTWvGIZ7p5YlyfJWOAal//AKZ9Hh5Hk0W3JZNru0ZZiPIg8n8jVTndph7zbe3j13UjUAG48sDl05rlfUfxhvdGubmz0PSizW/yC1mtjFIiAd92cY9q9XWNL6Q6dsZ9tlb5UjayB22n22ng/lXqtZ7A0WMId4kn7KuWYB2CR/8AUffK+ALiBi7HnH0qzpdtlzvGQaPnShcjeR3HIFDDBLYswBwueM16u52rCw+yLHXIUayG3mdCePKm3EolOFAbPc1UuZXkJYctV20tZLWASyEEvUQ3moE37oVfw3cCO3Ug1RutMm8QeKduKOpcHAYADHfFUNY1C1ii37y0h7CrQMqDmsDbuOybp+LOaPx5QsfrW00/9nattt7q6WGcf9qUHv7GuXrK16V3khD90jyNFbBLiKaOeeLcsZyCp+8KMjYWhYM1SJH2AwF0CLpmew1cmfUFlg2ksgfuKpzT2txdSR24+VTiNW7UMmv9O1mR2jmls5kXlnfv7CgmlCW1uzIZ0li3/Nk5qpwupB4GBst7a2mnwWdxJdN9nmVflPkTQQXiuoj25BJw58/TFFLvUtMfTp5Lh/Fn2/u4QMAVh5b9pZYpFPhIndc1RpLjhXvkDAFclvn+0yK0IDIcEfpWS1qBi7ghVwflAPNGdSvElkSRCYmLDLeooPqNx9pd/DHy+ZPei4gQsyocHCyJdKNHeSxre6h9gjh7MFyzewrtNjrtvLDBBY3wkCgKWkPLV83JO9u3+EeQNFdP16WycSI7HnJ57fSsuuoTUZC1eG8TbSDSRvucrv10Lq6d5AyKmMZVs5/CmadF/wBM8DuFYMSAx5IPpWZ6M6lh16eO1ljkE+0kOowG+tbw6bHPKVWbYykcFcGuYlDoP7TsLtoHNqB2zMqi9oJ7WJQAhhcZI86lUolrmCEGTPzcZwvmadN9p0x3W6Hj2efmZO4+tU7PUInn3QszqxI+9gGnYXOF9wrSWtNtiqGp3xgtp44lE8bYDFh8yDPl7VXurXwkMqRAKTgfJk59fWpuobci1lubVERN4LDOT38qsWbtqgkZnYIBt3k4xR7HaGamoaxfIWne2Pqg0t2rRsqYLd2/xDHnXMReG4vbg3KEuZMDLZ2nPHv5V0e400W0zmKUc/eA5/X3oVH09a2l0bhITcAks6Mu5CT5Z/GtGB7G38VhV9PNU6R03WSuFM1o3hopchiMgENzj/XFJBoD36lo4RGMBWdmyG91AroOndCRarMrrarGASdhYnb+fai//KiaeHLYSKJQSGPc+gxRRqI2YByqafgcjzql2XOYOhoBGDPD9oxzudgFH60Wsum2gEj2FoqhFJkeJBtAx3rTTXC3BNtaQNbxEfMSclv0q3Jpclpp8N3OsptpJMbF4VseX+tN2zz7x3Wwzh8EXuAD9+a5rrXTV/qyxReK9vbBj4h77/T8at6b0XZaUqSyIJCPvSS/MV/DtW5t1WTlQ5wcAHgKPPBNPvbb/uGNIpVK5VeTt9/rV3bkd1R/0+DWZdJc7x/lZy00yS8Ypb2xZdvAA7epqG4sIXeNpI0ld2PyhQxGPWjtzNJtRGO5YV7DhRmgg1HT5XMc12kDg/eUE04cdypuYG902SJBDBH4ssS2tuvEkrKOfasPqfWdlFcSRaZptvLD2LPGCW/HH8qP6/bSate+ELwT2SqAgVsDFAx0xCvBGMnjI7D1oiOMOGp3Nc7X10jX9lT4tucH5crLG/bDzgEVLBcTXDhIELN74A/OtYOl0nnEYAi4ySVOFA7knFWoNB08RSwwfbLqQ/xJEAgPv5ke2RVzntGLZXPsimOb4WKAnuPljZC+cbc+f17VWeyuDIRKjBvfjFbiPpy8tyDFbFuf4AAQPOi1roGp3Y22+mu21cgKB29yTVRnMewwpezGT3ibrm1vYXjOVjiOF/iPA/OrIt7xZRGYiD67hitld6bqFuxt7yEWb9pBIAvccY/DzqBOlJxEtym25jIbJt3DsuDg7gDlRz3IqHtF8usptpi3DbrH/bWjYo8bbgcEEU06gCcBTmtadFjzkI8gUjLqNw9+farc3TtpeWQkilXx0bb4bLhmGONuBz59/arO0aP+KQimN7OWJW6lkBCoxxzTo/GaQKyEZBIPr9PWtxZdILcRu9vJFJImMx+IEb8NxGTnyHNeXSr+BWCafEqZLKXCn+3NQ7YHDQpdhIAC4rELb3FxPsjI8POODzUp0qWWUbg43YwCeOf5fStnZWUxwTpgUIDgJ875ycgYyeOPeiV5YXNpZwyxWrx3Dgkbo2A9RzwM+3NRdNI04CTYGuFySgNhZrEuJLbPiLtdjn5wQB2+g889/KrF10lpIRLixYoI0DbS4PiEcHv7457Gp0ubye3+0mFRZWO0XIjkJxknbuA555Hfj2qa0t9Ov3ZItSZd6EBHjG6NvInGMgelCaJr6tVkU18RGnSCoP8Ala1uXJjCQxsF2qjKAxAGQvqSc98Ciw+HqrdLFDCZIHh8fxpvlCLkjBYcA9sgZqvYaPe2100F0JDcxnaqKpOT3GBjzwOR5c1ooNZ1XQIHhlkmW0MgJ3XPh7VAOMgEkHDMPxPrVUsVUB3HXRsLqbeRlkJh6Ps5b5k0xWlABKxu4jLEDjuPNuAP1FMfpk3kgMviW7gkGGaLB3ZORn6+vAzV0acmoRm5h1KFYmIbfypQZ8lz5cflRC20q0kcx3mpSsZP3nieDyGJxxk5wck4zgcGnFNKbEPv6q0SRnGi3xws/aaLBHn7fYQuqttKiYq3PHGDzz6A0lz0jElol9bxTmJ2fDoUnBwD8m0AMDx3PFaGTTYF3WjSm4mjbYUim4AB+vP0BxRCK3SOBhav9n8PJjCsSHz5Y+YA1eIHg3BULscLEIF0vZaWwke9u5YUZQMSwsJA3qPp58EEUZso5LR4LrSLQyRWrsPGWFmEpXueB3OeBgcV6WLVYlieO4uIbeVS0RYAElTjcp+ueQKE2mi6k9z4mjajdpdOw/eNJgE++OMVGSl3eSLeJx6K2KpLdMYF/IZ9T9lfuFnilmN3bP4k3zRbsw5588Y5OeeCav6aEa5EZlkjWVzwZ2Yq2DgeR49fStv09LrqL4WtS6dqRJ/wsxJxyMYwPrVnUbGK4jJi09FIbjwUTC+oB4IrGdXNF2Fov1Bwt6OgcbPDjboRn6ErI3FrqVkkIvFklslyww+4YJwTx2/GqtnbWsqkNJskeUBlztyM8HsSce2K2tilxptwIFWYwOMK21tp9vY4754qq+j2sV4/2SEkg4DICQck4OAOOMUo62PSQ4Z8E8lC/WCw4533CFywPHbOc/KCzSNIDjOcBhls9vpVT9nWc9sjEKqcb1jyXj/Nhnn0zR3UdIvLqAQh5IIk9gSe/wDOqD9NGCz2r49wyquQjhC49O3YfnxV8FTC4d51iTy6eJUJqaUO7rbgDn9ual03QEjR8Spd/u1ASJQp57NkkH8c+eMVFeaDO0clxpg8VIwC26dkKAeWGHlznyrOX89zZ3Ah8N7J94YK8mcjGMjBHFM/av8A0ytPd3DyYO1oAShJ9ckeVa7aIu74fe/7yWNJWsb3Cy1v3mjey/XSLnwLoQRTqRGd8UqMwPOMEMO3egsGjytEVv1stQRVyCIwjg+Y3E5z+OKjgvLaVwsZCBvlIKlWPoeBg1ZNuWYxx28xVjlWCnB/EDAq9tI1n/K3wQzqt0lsXt4/oVK50DR57qdr9WtS8ZKMDkqf4d6ryfzrOX32CGz+zXFxNLGWORudth7AgZ8u/atPPbyufBFnKXJHBUjbn681RbpO8mDPFA3H3mTg4PfPNLRFHu+/xVLjJJfTGPkucXWprpVyfsd59qg7DxIyrAe4Ix+VG7T4g3LadFaXEge2j4WMthV5zkAcA5NbaXoRpo0muILST5sFQC3GP/imp0xokA8O8062diACfs4HOew9e4oeUQTtta6hHDUwuvfT5rF3+tw6t+7ibwweAmcnHt71dtEv7JFt7O3Z2f59rAZz6dxW2h0jQLBk+z2f2aVCeUgCke3K8/nRJDp2oRyRm+Nqzhh+8fbgkc4IH04zih2M7EWaMI0RmTLnjV4LFpDqLWbyy6RexESgyhIy4APds5zwPKhvjtb/AL6JZgpbL4UjwxnjOOOa6BcaHp2hNA0Ot7zKgcmEnCE9g3ABP0Jqa96ak1eSG4TXUd0QK8R+UfL54+YHvj3q0VDWm/I+BTGkkcLA5HiP4WDh1czJhZGiRyVMsiMFH96N6TqdqBJaPEk7cR/aw3CksMOBzk+WPSr958PJLe0jfS9YgwwzLaXLgEEcnHJGM9h50l50L1LdtEYXtoxIFXwbe7WME+ZHoCKqfNFJgux8v30TsgqITfTc/P7/AMqve9RPpbPYQeDqVnKAyzQwhHUHnDtjIYeYBohpeuXl9I8lrqU0LRRnaJSm2TI2lfUcH3/Oqk3SOr27JBdaeY2bKyzPMrJISQFw+AM5/E5pbPp+1gvIY5Z7UHJQiVsbT55Vj29D9Kj2VM9nU/Aq0SVbH3O3xH8rW2U17ZJZTvdRQxF+HaX5SynuG4wR5d6I3Wow2sYkuhbMkpKgyThogfPDYJzk+Z/Cgw0TThZzR2d/BPNlWaJ8oHjHcjkj6EqRXtFePSlmjOoZ0+4hZmtGs0k3nPyjvwceoxWS+kZLcsFz5ELYbVSx2DsA87grT6Xe2NxazyWNxb3VzKu+QJKgBIPOTjI5/D2qJlkkkD6kkUcLjxI94UgIe3B8/fNZjWk6dmWKXSNIlibdkt4gTDeYwgzj2LfSq0esatZH/wCn2lxEisTEp3SbeO4LZJB74zVZ4S93eGCetvz9lMcUY3Bz5X/H3WhvLDSYrWNPvx/aCqyQr4iA49ck7sH6CvWtlDpQTZcXcUzMZDiNiySDt82eTj8ADWYsdUcQiVLCJ55XDyTqxT5sdjj86KXWudR6kPs7xLcwHlUeMMOO/JpHhkzcFwt4lRHEIT3g035WCtpBd6ZP9o069n3rMN0t48rRjyD/AHiGJzjBFSanf63YBZbR11lBmVm+zHwcdy28PkkYGABjk1SS76kSSQWijxWwGWJkDMPIFQeQKktenOsc+JayvG8i58MzxBtpPYKT+mKY0mkgvkb8T/F0varghkbvgP5srVr1Pa3czR61p6WVz4ZlAmtD4byMPNdoJX6HvRm1e0kjmktb6K18ZSqQpJJsYjAAdCDgc44/Cs5rHTnWtxbRQXUN1PbxMGj3FVVW7cEdhz2zigB6B6kDM37OmX1AkUhj7DPNMaCneL9sB8QR9Uza6oYbdiT8Lel11SDWOpkj1CV/scywQBVWJgM5BBIyp7cEZx3Fc/8AibYX2u6AL4RXbTWC+M6ToN208NgjAOMZ4z2zxQVuhOoJyZIbW8VlA3EyFGQHzOSCBVmD4S9Vzr4PiGCIk7h9t3bQR3YKTjNVsoYKaQSds24/SN/26aWsmqI3RmF1iP8AHJcntp8Ebxj3rqPw763m6clCyRpcWEpAnQuV+UA9vQ8j8qAx/B7UNQmuIdK1i2a5t5GSaFHZvDI9fl9aK2PwF1x0RLzqCEO5ZTFDCzFSByDyPp9SBR9a6kljLHvFj5rMpYK2CQO7M/RbC5+LRnv44ul9JbeC+IULSZz3+VRzzznH862+iQ9RRWNxqGveBCHCERRuhEQwfmfDDB5/Csn0r8M77QGItutZ7IfKJUW3S2G8/dByM8896l+KmtSafYR6R+0Y7m7mZfFaJskoOQGI8s81zYpo5JmxQNuDzN7/AFAXTwyShpfMbeGPsVuodL1O8+z2VxOm11zGFmMTMc8AjPLeeTwamHS89tdyNJrN3dqrHMRuQUB4zlVxXPulviDZy6b4fUwdJYEWFZ4iRu8gWCkcgefnXQdKv9I1q1muba7gmtbRgZD4hZVOMAsHPYZOPf6VRURT092vFh1thFizrEG60I02xeLdqVvb3Me7aI5okYg54+9nPHoay+vdIdIzbpJdHaORRnxLGN4tpB4PykfnQRviFEuojT7nWopHknKb4B42VzhSeBn35/CtfY/tyC4aOSSyuI3i2sqZUsvcHBbsCB5VT2U8GdRHzCrLGPy4A/JYnVvgtaa3LbXEHUd0hKKEjnCy+GoHA3DGMDjmhl/8HNZsVhNjqtjcQjKq00TIfUZOCCfqa6xc3EUbQpq8ZtHZGKuk0YRwFyww3BIHOM544r1nDJJCX0qaS/Z3IWVtpPbjaVCr+GTzV3ttTG0AuuPIfhCeywFxNrHz/lc7s06k6U069t5L28vrYhZBLp6LtiJXl1wSzdguCuD+tGNP680/S5be81mbqO5nkXDRXFqiooHO4BV79+cjitpp+mTXlvNFqFhLZ7lwkqkxMgI8mGMfnwaoN1BpnTN1dWt5qol+zIJGEjCQso4/iJzn0oN9Qx19bLnw/wAFWaOTXY/eaJW/xD0H7BFfzTTRxPhopndmU5zgKfu8kEfUUWbr6yS78OC4b7UNpaN9qsikZzg44+hzXL+nuvYOq5dY0xtBguNIkLC2VrdYlQdwwHYEHkY8/rR246ltrmGw0mxngkjeEq8rMolUgY4+tZ1S/sXFmkgj9H0U44I5rOtcH9P1XRU6kSa3EsUBkkYbxFIqgsOcHIzjnzr1cc1X4j6DZQ3ema7ayWclrEIkMLMrSn1U+hr1RhhrJRq0n5X+t0zoaRhs+1/E/wAr5+srz7RtCZRs81Dq0L2lygnG5Je1W4LVLVv3y4z2IoitgkzrPcnxI4wdo969bc4Ndfksh2sssd1lP2an2pc/Kmcmr99b27RBUlOQOBT74tGX3oQrH5SPKqEcby/KRkHzq4XIBQrAGg43VJPDiDK53E0D17SpbqSJ7YAr5itC+nSfaDnlatRaczffIHpRDbNOpDSQ9uwsOyz2m6PLCitK4CryVNW5rGadtttcCNBzV66JjOzIH0pluqx5JI5q0PJQwoYR3QsnK6Wl0VuH8TLeVWZAIsvZk5POO+KOS6JZ3TlwMOfOg+r6dc6aN0HzoB39qs7risuWjmgBda48EiawZR/1KtIcYYjjFWYbOS4t2uVUeEeFLHvWSaW5mBWKIqpPNaTprXJ9PTwL+3+1QK33fT3pOZpy1BMk1us8qC3lWLUEF3a+NAn31JxT7GxcT3skSxyWpXID/wAJJ8q0c/TsWrXE13aTeHCwyEHcVJZdLzadqSbrhZrV1BdWoZ9RCL5yr+xeDtcLITdOpLvkklWMKMj585ox0R0pNNqTTXcCzW8XbcMqa1R0DSit4jWzJIRmNt2VqKLqDWYNtpaRR20CL3UflzQj6pz2FrEVTwRRSh8uw6ZutpYiKylUPAtsiDGAoWrEt3JMytp8jDn58HIxXJOoer9atEaLUirow+R086q6D17PpMMqXMLyhl3KfSs0cPeW9oMldEOMwauzOB8l2RLpohsvZEkDNkENg496oXEVs8hNm5t7g/xZBU+mRXJbvrMX0niy3BB8h2xVeHqWW4lVLeRpJCflCnJNJtBK03GE54rA7G66tNPdyQy217bAzP8AcmiyVP4U+O9iBa3uLlYX2fL8m059DQzpJtX1OdYry4Mbp/AxyQvvW1/5ZimTdLO24HJIXvUHujgOmTfwWlTiSZuqPbxWQWbLZn8UlT91EJB+povaXltLAymC4LEgAbQB+tW20D/rNkdw4iVdzZ7ChGuz/YiY7dGmcc7lOM0SxzJLBqYaqe7nrQydQyaTF4NlZ2yrs2yPNNksayU/URv7hVmvVEgOAijCj6ViNc6gn+1/Z9RU2nGQuarwXETgbCjY8wamIjFm3xQ7uICV1gfh+2XUJLW7jAkihZ0YZzuyD/ercl3eXuI5/D8KMfLEDtX/AOawsXX0+lWQgQrI6/cJOcVodC6vttT09pdSCLIhySD3piJbB2m604qile7S11j4/lGrlhGyq6W6qQMwoM5I9TQ7ULi8srOWWztEuWPKhGwF/DzozpF5YTbZ7S3Eof34r2puuAiW0cPzZXnik2TOkhFyNu3UD8QuD6zruoveym5aaKU/fXOBVO01qa127NoOc7tvP0NdG+IVpaGONLqALczIHjmXjPqDWJtdNslUmV9/ALjBwB9RWgyZmi4C86r45Y6gsL7q1YXt3dM26HeCuQygHge9aF4RDYiW4hePOApY5GD/AIv7VXtJdP2v+ybmKGVsCNT5+30q7G7WcU9trMpSWVshgAU3eXNBvnkcbjHqq2MAG9/RP0i4hjhYQkSsQd2e4H+/Kp2vLNkTa/70OTjdzjvnjP5dzQE295Z3WzaJrc9jANwIqKTp4Xkpm0o3NvKGztx8p9/aiYpSDk4PP8qReSLEbLdaPcabq8N0y3DKiKcLggse20efP+xT7+DTLbw7Nke3mBy7PICzL/hYdx+GDWIgh6itZ2UrCj9zK3GceuKKw32oLLcx6ndxuZ0wzJbgtz3IJowscTj1TiVgGd/JbG6WXTLGay0v7RNaPGHe5Q5jOedp3cbePrWb1LQ2stRImtUt/GTxYt8YViO/AHGBkc+dSaVcQwwG0Msly2wKEkkONnpRaGwS4liaCCFGVRjnO3HYc0zYC03U3SiQbfwgdrC4lLRIqkeRPHP+Kr9y1vdIYptNaOUcCaJzwB27HG760QurB/EcfYrWWaUl96NgqaWEXzQvHNEsLO24Nuy5/GpGPN1BpIFkISyg2OJvHGR8sciggn+Y7eX50ttb2qszFJV2DHy4P4c9ua2QtILOzUSqjHAO5yWb6D2qlbztI7xx2w3seAAcGq7nkFeIxi5QSVWKeNFboFAyAsnf37fpSW2nzX+2OxPizJjMZkwcZ8z2Fae36fW+Mkl40FmjLgfLwOe5NSt07a2EiW9tfRTsQNz265B+pqsyAY5q1sDnG/JZCHpaeWUxXMVsWb/wzn97z54HpxUo6LNvP4TabYMy5P8A2MZ9vY1q4dEvA5LXTI2D85IUgeoqwumyYeaSW3u5Sf8AuPv3MMcAnsTTds7qpilZzasxPosbWkcU9qquSOIrx1KADgbckDgY4qk/TNvfQfZlu5AjZYiVvFH0GQCa1qS2Sq6S20UbJzmOJizH0/OiGmnTby2IjREuR6naR7e1MZ3NGycU0bza4XPLDoqREaP7aZNiDw/EiwMjjAXOBxVl+mtaihVdNv8AMqneytwCTxkHHp5GtjearJZeHCtpMFU48aMGQH0z6ChNympRq09jcJuaQbI+VZfcVNrs32UHQsA0gHCyF2Oo9P2wXyohEZCuAxVjnBBGO5HP0q3a67qFqjyyafaSNISrh32+Q5UEcH0xR636kuIgV1CCO6AP8RLEGrl/q+g9SW6293poEsakGS2iCSD0GauL3DBbceCoETT7r7HxWGu+qHhYJfWUAt94dsTBpFx/hxzjnt2zVSbr+K0hEem2rMCckyBifx4FFU0r7LceGuTHIf3bzIuB6At/epkVVW4aVY3EY55XvnHHrz6U8kMcoF9vNVRyTREkHPkgF58VA1si2yz2tywBchScN/l/1oavxLvxKksl1cuytlVPyrz6jtW4ttFbVZjLElqSy5ctGq7T54FX16K03UolD+EjsACBDj68+ZoR1HSt3RTaiuebh37810/QtQiGk2M1zCRcNEpfwTuBYjkD2qpPqmnLqRij1KGC/mUOLfeBuXt2Pn/vFYZunWubRYG1jUltrRfDRYpAgHlk4GT9aEN8MtHeUSFbm5mAOZjcMCfQjnNc+zhIDiXPt9fVdE/ishaAxl/M29LrT/Ei71zS9Dh1LR5biZ0m2TRwKHQIf4icZAyAPxrnlh8QOpWn3yxnwSNrK9vuz+QFbixj07Sbaa0lfUZEYAGOa7ZlA9CvnVu31rR7O5RIBmYNnJICgHy5zuI96Np6MRsLZGB3j4IOeqdJIHxylnhvlY2+1n9oSJNrNoSWI2yxtJGUJGM4IYdh6ClW2u5pYYtFMHhSHbm4fGc+uAMfWt7dpNLKrR6iieMoyuUyvPGCBgDFTJYzW6eK10kCA43lQ2T+I5rRZKYQNGB0ubIR8XbE6zc9bC/r6rC6bpVxNOltqBWynclQ4YFGOcAhvL8abDoOmapeGG4v7mG5SXAuZHG3vg5z27cV0VRAW8Yyi/VQF8GSBfDJPfPvQm70Wy1qZmksrK2yxACIVBB/xHj+VTFU4++FWaNo9zPn/CY8dvpLwKdQ+2CIeEBOSwbbxtHkABzV83Two4urLx4kX93CsoLk+vHDDBzwapTdLaLjw49Bu7hU+9NBcNuK+eBuNQTdJWG8T6RfS2nhhR4UjOGbH1P4Y4qnXC7cfvwOFdpnjvp9fyMq/wDt7TWlVLSOSOZHBeCWMhj9Tg9u/wCFEJLeI3b3Ukionh4CpCH78g5xz3+vlWQvOjL3UY5pdMkju5IAS+ZsMR7Kf75q10jpWr6jb3K2WvJptxaHa8E7uihPUd/yqp7IS3VG79KsjlnLtMjPL4fvVatrY/ZovtkS+Gq7jKE3bj/gzghfTGOKoXWm6Uk8QtbRfDcF38Eh0X1VlOCCAOfOsTqEQ0C98dteKbmYyLbyMe5yfvd8n1p9h1DdRwiSOe5mXxC7MfmJz55NWNopTlrvUKo10QOl7c/ArTvoVmILqKKC4ePxQTEjYV8duCcHGT6H2rydLR+B+4gkt2U7g8oVVZT5bgeMH286pwa296zyQXN0cEMAxxitLD1FK8RV5oLqN/KePa6H09KrdHVRC4N1Yx9LMciyDf8AKaxGH7RcSRPjEu/LRhj2IYcfQGidn0rp1zE0lvqPKybZPDiMgDeWR3H1qb/mW1tY0MTXTxBSZBHJ4gX6Bs4q/p+saLq1w0+n+DBdoCUV4QjkHvhh3oWR9SG3N0TG2lLtIsg130m8Mcxe4S5jxt/d7wVB74xkj60QtdOs7PTTDcapqdpA7h2khnL7NoyAyMAwA9s1at9ZsdWiuBbPKl8mRIknBz5kHvimwXDy29vcXMjR2HhlN8XLZQngjyx6igpHSOsH7otjIwDp2WJHQ1rqk11daFrMEt3NMXeaYOhZSeTwByT5HP1qlfdH9S6S0sbWv7RIYq4tW3OPqpw2R3962ul6X0/aXsN8shu7Y8SQ7yY3OOB3yKtSaNA5ml0O5eeVQAqtNuZU8sNz2PkaLFdLEbB2PEfcWQJoIpBfTY+B+xuud9PdP6pHK81/41nHEJD4bowdmUZAC44J7Ak9/WpLrrjVUmFvdQrBp9sVSa3jCq6AH+LIODz6VoNW1nqn9owW73c8ckQVHjLARyY5OSOBkVPDc6lIr3Gtafpd6joxG4EsnucDJ/GrDM951yhrhyF9vJVtgEY0QlzTzNt/NZKLrGG1tpha6YngZ2IfGZTu7jscGtVomq6hfaN+1IiVkUbpY/s4mLDk7gC27GAeap6hpVjqkBXS4tOtbqUI7RCbbG5H/wDKfwrF2UWs6PqN5ZXdhcpaTvtV423+Hg5BVgDkZ/EirXOiqWEAaSOvRVjtqWQajqB6deWy369caXLbGG11GzeaUhnS4tJLcA55Xcudv/myaLWnUHTrsVubqXTrp+RLDM7orA4JRsnIx6/hXP8AXfh7PaSPcQavp+qBoTPugnMhZv8ACRjIb61iF126spF8URSqjgPG4+X2BFKKjpKoEwuJ/fL7KElfVUxHbNA6ft/uvo0XtlaSIg1R44Lhd8btIEM6g8Nu8+c5Gcjzqv1XNr0UjX/R95FeQGH99bzAsVA7urdsflXHtb6zfVNHXS7aWSCzHzCFkRkRz3KnAIBoN091DLo91IBPd3jSIUijjnYbGPHK55FDHhDm9+48iL380T/rTNQZbHUFb23+KPUcl19j1C5bTLmPhY3gAQjOefUUSuupOqJbNln1ASKykCTwFcD0YHHBrD6lBrev20b6vcR2stmSBNeKyk4H3c4wTV7S9XuUt4ovtIhKj76j+dWeyQuF2tbcb4x87LRpasyXEl/A7fNBtDa66b1pbiWZyCfmlibnnz966Pb/ABI1PRZbiDqMPdQPGGt5oRjIPZsdjQDUUtjCj3awTZ48SL5W+vFMay/aOli2huVmWEZiWThgD5A+ntUp4oqixkb4FERB8ALGHxA+y6fpXXumXGki++1gsd3iCVSHHP3eFI7Y5rhkwl1G6uZy7rI8rMC5zkE8AmpEg1DQbnxlhcL/ABgfMrD0NFhrmjXG4x23hTMOQD51KnpW0ri6PN/ohzIJrB50kcjzQOBLlbS7MaOyqu59oyF57mqJupZEZTIwR+GVDgH6+tFpL2UGbww8KzIY2UfxD+tAZy0RVUQ7/MY7VohtyboVzyMArYdB9KS67c3TAxpDHGcys4Xa3GO/FbyWw6k6d+0z6NpN1fQwld227cs8YH3ozGwCn1GD+NYnp2a16cVb1tUDtcwlJbQRk7fqOxFXrL4p6norSjS4IkTd+7fbgj6jsa5udtZUTuMTQW+Nx5o/+0yINebHwyti46913Q3ntLeSXTjsc2+rxK2dx78juvHPGQc+1P6K0/WujbtdT6i1ddPhSQhLeCXxEwe+6PBVR6enFZ5/jJq09rNHM5glmxukj5BHup4oJca1HrcLM+sNvijO5WGNx7/MfOs+Wnr9DmSNa1p6C5+aVoQQ8OLiB1sPkV2Tqf4oGx0hbuC+TfvdYUg2slxGRgNIQB834V83ar1FcT39xPKTO87ZZzz+AoXrWu3F5LCisCsS42oMKfcCvaVol7rFwkUTgluVQHBJ9K0aPhsVC0vJuTzXPVVe+rcI422A5eK2XSVpL1JYz2Z15NH8Nt0YkJ+dj5ZHaiGk2NhomtSW11qwmvkOFkHMZPuTzWRudPuun4FilR4Lpn7EdqFX63E+ZR/3Ccl2PJqLqUzl1n2a7wHrzTtq+wDbs7zfE+nIrqV/0905NLPe9UdRzSSgd15BPkF75FerE9OabFenOtlpYcfeJ7fQV6s18XYO0Okebf8AW1vRaDZ+2GsRsz1vdWYNVa8i2zqoK9jVafWHjZIlfCk8rWIv9bNsmYn2nHrXunNQ/aVwWmJJU8V3QhaReyzpK7W4RNOSuiu9vfPHvlCDtVq56cMcAmt596YyeaB+B8pZKmtdUmtDtySp8qHMbhbQUbocRlNkvxCoRYxvXgmkiiF6S7ybMeQoH1Bd3MRM0EeEPJwKyzdWTxsACVI70QGXGEHJUshOmRdEayhwzMScetUVltixQOufPmsmnXEu0q/zAjFB5dRkmujJExUE5qTWOG6Hl4jA0AsyttdXFw8jRWS8Actih8VtqtzIwZvkHk3Y1S03V54+Ac+RNaWC+8Vowo3H2FQdLpwQs2SpklNw6wSJo9rDGr3HDY5C+dQxXVppQZzauInblmHetBb6jpyyCO5hYHH3j61R1WzF9E7xkSxL91VFU9rr7pVLm2yFHb61HeRSPEq2sSHC+RaiGntLqiys0yxJGvYnk1zHWryWG5WJkMCJ2UUU6evmffKbg58xntVclL3dV1GOou7SVvEvLCKKeGe7JlP/AIeKrSanaCHwIBJ4zcKcZ496zuqS2q3lvfWsgZ+AwFbt9Bi/ZKaxbXkYkZOUx2NAyBrLE3yjmapAbclk7/pSXVYxLcSmRIxnb5/lQ250tRbmCJcovHbk+1GbfqKSJt7cshwT5GriTfblkmhmiQnkrir2SSDBUDFE7IKxsXQFxdOZriaO2sgNzSHuB9Kbc39noUZg6XtDJNjDXcgyx+npWxiZZC0Mkh+YcjypraLCqmRYwEUckUbHOHG0hVZiDG/2hnrz+HRYTReqdT0VrqWVpDJOPvE85roHSHxGe5eODUJzye57ihs2i2N7FueNgw7HyNDp+grlx9oscADlQDzUJm08xNxYq2mqaultpNwOS7dPq0dtDdXDMDG0YZWPaubz/EDRnmnEqs7jOMHjNR38OrX2gWumXREQT7zqeSKD23SunWqr4sbS7TyTQUUDWg6r/BbFVxN7iBEBbndZXUrebqXUZLiOQM7n5UJxgVVPT99Z5MiSRDOBz3roP2KxtU2RwoN7Z3L94fjRJ4IptOaJbgM5PCtyVo4TvbZtsLB7Fr3FzjlcgvLGaBPEfcfqaSzvp7UMsbkKRjBraXHSM9ww3XO8E8A0z/8Ap/OwBWVR7UcDdtnZVGh7X6mYQvS+pdSsIzFazkZ8s1rtJ6u1ZFUagiXsIOSN3IoXb9CmOcJczAZ7Yq9J0ZHayLm8dM9sVS5jOi0oKqritZxx4onr91YdVWtqRujntjt2OccVBDplna2MkPiEJJ/3EUjBHuafDoYhfYsrTsOTmrjaCZo/37BIPM+dRZoa2ylUOdUyGQjJQODQLfapBWFSSflxnH1o5a6VFcRLHbxzTsDktIcqPfJobLBDDMI1LS28fvV2Wb/pVFrI4DcbQ1EARyINo0Xwj9jpiWw8LdGJD5xDJAqWWyWy3okTSAjI3HuKyP7elsbqK3ucxQnncp/nRl9XjKtJayNMpP3d3nTmMD3VNsjSM8leuNLtWVCp8S4bnCE4H1pJ+iZGaOUyCJ2xg7skimLr91GNtxBGAw4xXre5vL0hXugoX7vpTFkoyFMOhcbEL0umDTJMSRsWHEcmzg/jXp7u10wRLcTOWkcFdhyEPuBRS30HVNVfw3lSSCHkbm4q+mgpBPHD4EczEZDIMjND9pp3KJERd7ox4oFeXttdyS3Akd5pW4eJdgPtjypn2q7j2slzOTkKEwCQPY1pHtcKsFzYyk78rtGMVPbaRC17iW3dCy5XcaYThoypupyThZy51ApPCFnuJVRcEtj8qtQa5qNvKIlU7yOP9TSypYCaaG4D2zq3yH1NVdk07kWoLn1xk1d2ocNlSGOacORDUNRZdPgOprv/AHp8QIuR7VNper2Ky/8AQSbWK7mG3n6Cql5FqUECTyQOkLLhi470DREW5e8tYQuB8zHgUzdLxaym5z43Xut9F1BHcjwb1LeOZBmMyYBx70P1SfwJkkgvTMsg3FYuwrAXup2U8/i3qNI444PFVJ9Wt1bbbCWMMOFVqsFO3oqnVh5ldT07qDd+4jmI3cOCoyazWvdQ2ejC4jmtXgvVI8OVHwpB9aC6a0j2scs04gBbClj81F9V0SbUbeF5EjuY05396r7MNcFb2z5IzbdW9G6+1eOKJLRIJ1mPy5OSD70UuNSikvjcalJJbX6rtLIwZc/SsnZhLa4Rba2wV9q0I1CaMB57O3mU8PuFVyRN1YCsilfps4/hQ2kNlr8dyt1MtpfI/wB9RtVvQ1YbpmGyeOSYrJERlnifkn3qC3WynMrJYMiqdzOjGiKapZxxgJM0avgbNuafSeRSaWkXcBfqprnQ7KTTQ1kLiRm+9E5ypqhc6FYJZRzS6dItwo+ZcZB+lGNR1ebQ5LdXIeK5XKvjGBV+017TLtf+qu/Aftz51SS9ouMhEAROJBwUHtOntJv4o3jRrG5xkAcA/wBqinSC2uYre6hljft4u88D/EKu65Fc3kzpZBYkGNkpbAYetU10jXbeJGmv4ZowflDc8UwN8kpEacBvxQa71q1066aI3ExV2IWQn5sVJF1FCu50ZHB4BY8kefFHJemNP1CRc3kHjtglGXAB9qo3vTYsrpoXtIEPk55DCrQ6I4KocyZpuNlVm1ZbpRA6xeCrDbhsEmr7aPGYIZprfw1T7ssBDEfWg76XFDqqpIgszj5G7qxotYLLbX/2RtR8NPDyV8mpn6QO6VKMOJOseChXpiC/SRtM1Y/as5MbEKD+FTdRy9Qafb2UviNLGieFtBBXcB3PvWK1TUYtM1rCyuJkkyPfmtJd9WW8jqs1xIA6ZZFXgn6UiyS4O48lU2WKzm+6fAp3TOva6kckV5FFKUy6ibguPSiNn1cZ7yWJtGilbG5kaTkKO/1rIS69ql1BcLZ6dHIh4SRuGHvWWuP+ZSzN4OwgYLrwcU74b3OkXUBVmMNAJIXZ2+IejELJbtNYbPlZMDIPl2rKxdcXWoXN+bkwXLsdyeJxwPTFcyjF2kJe9zHED84I70R03VNLiUT8xOfl5OcigjABfCR4hK4i5stxp3V+oF3+3w2wePlHC8sPIH1pmqdRXGpWMtql4qF3BGxMEAeWazkOo20oZpZwuf8AtgedCIeoRY3jRXMQChuCB3qAYdWpoyE/tbtOhzsFEbvR9UWA/wDbuoGIfHG4fjV+zeO3tfES4cSxYEsbDGKj0fVoL6ecSsypncFU4Jo1PDpdySbaGVEx+8L+TetI8QnB0OCTKWFw1sPzQS464t7djHYxSxSx45J4b1q1Hraagx8aVo3ddy7m8/SrKaNppSSXPjSDspHcUNudAbUAp0v9xKvGKTZ74BI8SoOhkaeR8AitndXFjDJe2Ku1whyYl5BXzqAXcl9bS3kFytpKsvyxqcFaitZtY6TjkDbHmkGAWGeKS26k8SVhqNnAwdeCq4Kmna6e5da46gqy0YAa4kHpZH9D19W3z6vE7X1qQYp4BhpFPfI7Gj+jdXTQTCO8+z3GnySlyuwo+D+mawl3c3rLFc6UCABhlPGTRKyj197RrmXwmGM7CKHdT+0Ek4B8dvJFRVT47NFzbw381qBprX2pahNpc0P2OaEmED5Sjj2/rWZsdM6u0rWbea0eVWLkkDBH417S9fmd2MqC3mUfN6NWgteqjbRRvOzmJsjcp5WoGGqgBBs4bZCt7anmsSS3nhHdUsLjUYZdUeKW01PYqyrCwKSEcbiKEaZq2oafJEwuZb1X++m0Aqe3IohH13a6c9uGuBcRycEkZqDqWKdGfVNJkE1lJjMQHzIfUUBHK6MCORuDt08lou0POuN2Rv8AlV9Wu0unntvCFlcRt8rui5Kn19aDWOspp63EbXcN+Y2DJNCCjKfQVPaazp95C0l+7LeR58QOuS4qebpS0upIrmzmD288ZY7eCDRrJYmN0TNI/eqEf2r3a4nXKGx6pFCJL20eK1ukJZ3OQzZ/nQTqW5uNfniE2mrLdSLtEqJtEi9xn396zPUOm6omoy2ttJNLF5hl8quaffzWdh9ldXhVDlgznk1qxwsaRJEAT9llyVLpAYpLgfdC7iztbZo7eedrSXnMe7I/A1buobKYJNbI9vPjEjRNw+PP2NVZr2xkkYFwZASQXXJzQy/fUZVV4ZSAPILgYo0tkcRlZ+uNgNhdGJutLyGzexubiW9sj/4UzZAPqPegE/UTFWS1d4U8uc1VdxLtaZHJAx24zVC6gk8MyNHtjB71U2EMO1kjVSEYcj0PWdzDbmGTa58mNavpXW5NYeO2uIpEQ8eMo4Fcx06wfULyOOMbsnJz2rs2mTw6PYRpJ4YK/wCHFKZlm93da3DJZZXF0ju6FpYdBvNNkWaCY3sBwSC9S3um2PU15HD+zLfTZRhTOJNuTVCz6vhNrItvs4Ge/nWPuusrVLuVppG398Z4zWW2GdziSbEbFdPJU0kbABseR/JWzu9BttDne2uoZ5mX+NG3Cg2rW6RM8+mws8TD5t45FZ3TPi1JFcGO4jWWHOAWGSBW5h1PTtesftdndRxXCr80ZHB9qc9tE4GS/wBvkoNlpauMiEi4+f8AKxBuoc7pmYEeZphv7MN8swIB9a0Z6abULV7qwZJxkiSHzFc76j6ZudCkEzRSLbyHzH3a0Wyx3sDlY9QJoWayLjqtBdXCX8XhaQQZsfMS1M0zTNS0qVpZVjnR/vxk5zWb0bR5Lxi8MkiD2Na+06P1tIvtFrMzRnuGNBzEElrnY8UG18kzg4tPw/CKroFtqd0k/giM4ztQ8VrdR07/AJd022l0+zVZx83iJyye9c5vrnVOndktxL8vop7VLadd3sCmVWknDcHecgUFLSTPA0m7RyVgqIYXOa8Wcea1c+tNrmlTWF+iyXhO+K5YYZfauY3eo3Gm3ey9QuFbG7yNa1uo7Zgs6W4NyW3OfKier6da9Z2iS2kapcFQCqiroYuxOW2afohpz7QLtddw+q5redUTzN4dnuiB+6BXqNt040Vx4BgCzRHBbHevVpNjjAw1ZxjmO5X/2Q==";
// src/halloween.tsx
var looks = [
	"Lantern keeper",
	"Moonlit phantom",
	"Midnight familiar"
];
function PhotoSlot({ title, src, change, disabled, camera, cameraNote }) {
	const id = useId();
	const seq = useRef(0);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);
	useEffect(() => () => {
		++seq.current;
	}, []);
	return /* @__PURE__ */ jsxs("section", {
		className: "dc-booth-slot",
		children: [
			/* @__PURE__ */ jsx("h4", { children: title }),
			src ? /* @__PURE__ */ jsx("img", {
				alt: title + " preview",
				src
			}) : /* @__PURE__ */ jsx("div", {
				className: "dc-booth-negative",
				"aria-hidden": "true",
				children: /* @__PURE__ */ jsx("span", { className: camera || cameraNote ? "dc-booth-silhouette" : "dc-booth-film" })
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-booth-actions",
				children: [
					/* @__PURE__ */ jsxs("label", {
						className: "dc-booth-file",
						htmlFor: id,
						children: [src ? "Replace file" : "Choose file", /* @__PURE__ */ jsx("input", {
							type: "file",
							id,
							"aria-label": title,
							accept: "image/jpeg,image/png,image/webp",
							disabled,
							onChange: async (e) => {
								const file = e.currentTarget.files?.[0];
								if (!file) return;
								e.currentTarget.value = "";
								const n = ++seq.current;
								setError("");
								setLoading(true);
								change("");
								try {
									const data = await readPhoto(file);
									if (n === seq.current) change(data);
								} catch {
									if (n === seq.current) setError("Could not open this file. Try a JPG, PNG, or WebP under 24 MB.");
								} finally {
									if (n === seq.current) setLoading(false);
								}
							}
						})]
					}),
					camera && /* @__PURE__ */ jsx("button", {
						disabled: disabled || loading,
						onClick: camera,
						children: "Use camera"
					}),
					src && /* @__PURE__ */ jsx("button", {
						disabled,
						onClick: () => change(""),
						"aria-label": "Remove " + title,
						children: "Remove"
					})
				]
			}),
			cameraNote && /* @__PURE__ */ jsx("small", {
				role: "note",
				className: "dc-booth-camnote",
				children: cameraNote
			}),
			loading && /* @__PURE__ */ jsx("small", {
				role: "status",
				children: "Opening image…"
			}),
			error && /* @__PURE__ */ jsx("small", {
				role: "alert",
				children: error
			})
		]
	});
}
function ChartXray({ pid, select, value }) {
	const { api } = useApp();
	const chart = useLoad(() => api.patient(pid), [pid]);
	return /* @__PURE__ */ jsx(Loaded, {
		s: chart,
		rows: 1,
		children: (data) => {
			const films = data.patient.consent.halloween ? data.images.filter((i) => i.image.type === "xray") : [];
			return /* @__PURE__ */ jsxs("label", {
				className: "dc-booth-field",
				children: ["Chart X-ray", /* @__PURE__ */ jsxs("select", {
					value,
					onChange: (e) => select(e.target.value),
					children: [/* @__PURE__ */ jsx("option", {
						value: "",
						children: films.length ? "Select an X-ray" : "No X-rays available"
					}), films.map(({ image }) => /* @__PURE__ */ jsxs("option", {
						value: image.id,
						children: [
							image.taken_on,
							" · ",
							image.id
						]
					}, image.id))]
				})]
			});
		}
	});
}
function jpegBlob(dataUrl) {
	const bin = atob(dataUrl.split(",", 2)[1] ?? "");
	const bytes = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
	return new Blob([bytes], { type: "image/jpeg" });
}
function Booth({ patients, done }) {
	const { api, user, runs } = useApp();
	const [face, setFace] = useState(""), [xray, setXray] = useState("");
	const [pid, setPid] = useState(""), [film, setFilm] = useState("");
	const [look, setLook] = useState(looks[0]), [ok, setOk] = useState(false);
	const [camera, setCamera] = useState(false), [pending, setPending] = useState(false);
	const [camOff, setCamOff] = useState("");
	useEffect(() => {
		let off = false;
		cameraBlocked().then((w) => {
			if (!off && w) setCamOff(w);
		});
		return () => {
			off = true;
		};
	}, []);
	const [error, setError] = useState("");
	const latest = runs.list.find((r) => r.portrait && r.created_by === (user.id || "booth-owner"));
	const run = latest && !runs.dismissed.has(latest.id) ? latest : void 0;
	const busy = pending || Boolean(run && isLive(run));
	const finished = run?.state === "succeeded" ? run.id : "";
	useEffect(() => {
		if (finished) done();
	}, [finished, done]);
	const allowed = !user.id || ["dentist", "hygienist"].includes(user.role);
	const reset = (update, value) => {
		setOk(false);
		setError("");
		update(value);
	};
	async function start() {
		if (!face || !ok || busy) return;
		setError("");
		setPending(true);
		try {
			const result = await api.startPortrait({
				user_id: user.id,
				face: jpegBlob(face),
				look,
				consent: ok,
				provider_notice_ack: ok,
				...xray && !pid ? { xray: jpegBlob(xray) } : {},
				...pid ? {
					patient_id: pid,
					xray_image_id: film
				} : {}
			});
			runs.put(result.run);
		} catch (e) {
			const problem = toApiError(e);
			if (runIdOf(problem)) runs.refresh();
			setError(problem.message);
		} finally {
			setPending(false);
		}
	}
	return /* @__PURE__ */ jsxs("section", {
		className: "dc-booth-work",
		"aria-label": "Portrait booth",
		children: [
			/* @__PURE__ */ jsxs("fieldset", {
				disabled: busy,
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "dc-booth-pair",
						children: [/* @__PURE__ */ jsx(PhotoSlot, {
							title: "Face photo",
							src: face,
							disabled: busy,
							change: (v) => reset(setFace, v),
							camera: camOff ? void 0 : () => setCamera(true),
							cameraNote: camOff
						}), /* @__PURE__ */ jsxs("div", {
							className: "dc-booth-reference",
							children: [pid ? /* @__PURE__ */ jsxs("section", {
								className: "dc-booth-slot",
								children: [/* @__PURE__ */ jsx("h4", { children: "X-ray reference" }), /* @__PURE__ */ jsx(ChartXray, {
									pid,
									value: film,
									select: (v) => reset(setFilm, v)
								}, pid)]
							}) : /* @__PURE__ */ jsx(PhotoSlot, {
								title: "X-ray (optional)",
								src: xray,
								disabled: busy,
								change: (v) => reset(setXray, v)
							}), patients.length > 0 && /* @__PURE__ */ jsxs("label", {
								className: "dc-booth-field",
								children: ["X-ray source", /* @__PURE__ */ jsxs("select", {
									value: pid,
									onChange: (e) => {
										reset(setPid, e.target.value);
										setFilm("");
										setXray("");
									},
									children: [/* @__PURE__ */ jsx("option", {
										value: "",
										children: "My files"
									}), patients.map((p) => /* @__PURE__ */ jsxs("option", {
										value: p.id,
										children: [p.name, " · chart"]
									}, p.id))]
								})]
							})]
						})]
					}),
					/* @__PURE__ */ jsxs("fieldset", {
						className: "dc-booth-looks",
						children: [/* @__PURE__ */ jsx("legend", { children: "Choose a costume" }), looks.map((l, i) => /* @__PURE__ */ jsxs("label", { children: [
							/* @__PURE__ */ jsx("input", {
								type: "radio",
								name: "costume",
								value: l,
								checked: look === l,
								onChange: () => setLook(l)
							}),
							/* @__PURE__ */ jsx("span", {
								className: "dc-booth-swatch sw-" + i,
								"aria-hidden": "true"
							}),
							l
						] }, l))]
					}),
					/* @__PURE__ */ jsxs("label", {
						className: "dc-booth-ok",
						children: [/* @__PURE__ */ jsx("input", {
							type: "checkbox",
							checked: ok,
							onChange: (e) => setOk(e.target.checked)
						}), "I have permission to send these images to Kiro’s model provider and save the portrait in Dental Crew."]
					})
				]
			}),
			!allowed && /* @__PURE__ */ jsx("p", { children: "Choose a dentist or hygienist to open the booth." }),
			run && /* @__PURE__ */ jsxs("div", {
				role: "status",
				className: "dc-booth-status",
				children: [
					/* @__PURE__ */ jsx("strong", { children: STATE_TEXT[run.state] }),
					/* @__PURE__ */ jsx("span", { children: run.error?.message || (isLive(run) ? "The pumpkin artist is at work. You can leave and come back." : "Your print is in the tray below.") }),
					isLive(run) && /* @__PURE__ */ jsx("button", {
						onClick: async () => {
							try {
								runs.put((await api.cancelRun(run.id, user.id)).run);
							} catch (e) {
								setError(toApiError(e).message);
							}
						},
						children: "Cancel run"
					})
				]
			}),
			error && /* @__PURE__ */ jsx("p", {
				role: "alert",
				children: error
			}),
			/* @__PURE__ */ jsx("button", {
				className: "dc-booth-shutter",
				disabled: busy || !ok || !face || !allowed || !!pid && !film,
				onClick: start,
				children: busy ? "Making portrait…" : "Make portrait with Kiro"
			}),
			camera && /* @__PURE__ */ jsx(BoothCamera, {
				close: () => setCamera(false),
				refused: (w) => {
					setCamOff(w);
					setCamera(false);
				},
				take: (data) => {
					reset(setFace, data);
					setCamera(false);
				}
			})
		]
	});
}
function Print({ item }) {
	const { api } = useApp();
	const image = useLoad(() => api.portraitFile(item.id), [item.id]);
	const url = useObjectUrl(image.data);
	return /* @__PURE__ */ jsx(Loaded, {
		s: image,
		rows: 1,
		children: () => url && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("img", {
			src: url,
			alt: item.title || "Halloween portrait"
		}), /* @__PURE__ */ jsx("a", {
			download: "pumpkin-parlour.jpg",
			href: url,
			children: "Download portrait"
		})] })
	});
}
function HalloweenCorner() {
	const { api, user, notify } = useApp();
	const library = useLoad(() => Promise.all([api.halloween(), api.patients({})]), []);
	const [h, pl] = library.data ?? [];
	const patients = pl?.patients.filter((p) => h?.consent_patients.includes(p.id)) ?? [];
	const cards = (h?.items ?? []).filter((i) => i.status !== "discarded" && (i.patient_id === "booth" || h?.consent_patients.includes(i.patient_id))).reverse();
	const prints = cards.filter((i) => i.portrait), older = cards.filter((i) => !i.portrait);
	async function decide(item, keep) {
		try {
			await (keep ? api.keepHalloween : api.discardHalloween)(item.id, user.id);
			library.reload();
		} catch (e) {
			notify(toApiError(e).message, "error");
		}
	}
	function card(c) {
		const name = pl?.patients.find((p) => p.id === c.patient_id)?.name;
		return /* @__PURE__ */ jsxs("article", {
			className: "dc-booth-print",
			"data-print-id": c.id,
			children: [
				c.portrait ? /* @__PURE__ */ jsx(Print, { item: c }) : c.svg && /* @__PURE__ */ jsx("img", {
					src: "data:image/svg+xml;utf8," + encodeURIComponent(c.svg),
					alt: c.title || "Illustrated card"
				}),
				/* @__PURE__ */ jsx("h4", { children: c.title }),
				/* @__PURE__ */ jsx("p", { children: c.caption }),
				c.poem && /* @__PURE__ */ jsx("p", {
					className: "dc-pre",
					children: c.poem
				}),
				c.costume && /* @__PURE__ */ jsx("p", { children: c.costume }),
				/* @__PURE__ */ jsxs("small", { children: [c.status === "kept" ? "Kept print" : "Draft", name && " · " + name] }),
				c.status === "draft" && (!user.id || ["dentist", "hygienist"].includes(user.role)) && /* @__PURE__ */ jsxs("div", {
					className: "dc-booth-actions",
					children: [/* @__PURE__ */ jsx("button", {
						onClick: () => decide(c, true),
						children: "Keep"
					}), /* @__PURE__ */ jsx("button", {
						onClick: () => decide(c, false),
						children: "Discard"
					})]
				})
			]
		}, c.id);
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-booth",
		children: [
			/* @__PURE__ */ jsx("header", {
				className: "dc-booth-hero",
				style: { backgroundImage: `linear-gradient(90deg,#201226 15%,rgba(32,18,38,.85) 40%,transparent 75%), url("${pumpkin_parlour_default}")` },
				children: /* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("span", { children: "Halloween corner" }),
					/* @__PURE__ */ jsxs("h2", { children: [
						"Pumpkin",
						/* @__PURE__ */ jsx("br", {}),
						"Parlour"
					] }),
					/* @__PURE__ */ jsx("p", { children: "A face photo, a costume, and a little Kiro mischief." })
				] })
			}),
			/* @__PURE__ */ jsx(Booth, {
				patients,
				done: library.reload
			}, user.id),
			library.loading && !library.data && /* @__PURE__ */ jsx(Loading, { rows: 1 }),
			library.error && /* @__PURE__ */ jsx(ErrorCard, {
				e: library.error,
				retry: library.reload
			}),
			/* @__PURE__ */ jsxs("section", {
				className: "dc-booth-tray",
				children: [
					/* @__PURE__ */ jsx("h3", { children: "Print tray" }),
					prints.length ? /* @__PURE__ */ jsx("div", {
						className: "dc-booth-grid",
						children: prints.map(card)
					}) : /* @__PURE__ */ jsx("p", { children: "Your finished portraits appear here." }),
					!!older.length && /* @__PURE__ */ jsxs("details", { children: [/* @__PURE__ */ jsxs("summary", { children: [
						"Past illustrated cards (",
						older.length,
						")"
					] }), /* @__PURE__ */ jsx("div", {
						className: "dc-booth-grid",
						children: older.map(card)
					})] })
				]
			}),
			/* @__PURE__ */ jsx("footer", { children: "Just for fun. Not dental advice." })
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
.dc-cost-strip .dc-pill{border:1px solid var(--dc-border);border-radius:999px;padding:2px 10px;background:var(--dc-soft)}
.dc-nav-i svg{display:block}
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
.dc-booth{color-scheme:dark;--ink:#fff1dc;--dim:#ddcbdc;--bronze:#795764;--paper:#2d2032;background:#201725;color:var(--ink);border-radius:18px;overflow:hidden;border:1px solid #654553;min-width:0}
.dc-booth-hero{min-height:224px;display:flex;align-items:center;background-color:#261729;background-size:cover,auto 134%;background-repeat:no-repeat;background-position:center,right 44%;padding:clamp(18px,3vw,36px);border-bottom:1px solid var(--bronze)}
.dc-booth-hero div{max-width:55%}.dc-booth-hero span{color:#ffc58a;font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:700}
.dc-booth-hero h2{font:600 clamp(36px,5vw,64px)/.93 Georgia,serif;letter-spacing:-.045em;margin:10px 0;color:#fff0d7;text-shadow:0 2px 8px #21121a}
.dc-booth-hero p{font-size:14px;margin:0;color:#f4e2ed;max-width:250px}
.dc-booth-work,.dc-booth-tray{padding:clamp(14px,2.5vw,26px);display:grid;gap:16px}
.dc-booth fieldset{border:0;padding:0;margin:0;min-width:0}.dc-booth-work>fieldset{display:grid;gap:18px}
.dc-booth-pair,.dc-booth-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px}
.dc-booth-slot,.dc-booth-reference{min-width:0}.dc-booth-slot{border:1px solid var(--bronze);background:var(--paper);padding:12px;border-radius:12px;display:grid;align-content:start;gap:9px}
.dc-booth-slot h4,.dc-booth-print h4,.dc-booth-tray h3{margin:0}
.dc-booth-slot img,.dc-booth-negative{width:100%;height:104px;object-fit:contain;border-radius:6px;background:#19131d}
.dc-booth-negative{display:grid;place-items:center;font-size:36px;color:#b590a5;background:radial-gradient(ellipse at center,#49384b,#241a2a 75%);border:1px dashed #755c71}
.dc-booth-silhouette,.dc-booth-film{display:block;width:55px;height:63px;border:1px solid #ab8caa;border-radius:7px}
.dc-booth-silhouette{background:radial-gradient(ellipse 12px 15px at 50% 36%,#b199b2 92%,transparent 100%),radial-gradient(ellipse 23px 20px at 50% 104%,#9b809f 96%,transparent 100%);box-shadow:0 0 16px #816b872f}
.dc-booth-film{height:38px;width:68px;transform:rotate(-5deg);background:radial-gradient(ellipse 4px 12px at 27% 52%,#cdbbd4 30%,transparent 100%),radial-gradient(ellipse 5px 14px at 43% 45%,#cdbbd4 30%,transparent 100%),radial-gradient(ellipse 5px 14px at 58% 45%,#cdbbd4 30%,transparent 100%),radial-gradient(ellipse 4px 12px at 74% 52%,#cdbbd4 30%,transparent 100%),linear-gradient(#342939,#59465c,#302832);box-shadow:2px 3px 0 #1a141c}
.dc-booth-actions{display:flex;flex-wrap:wrap;gap:7px}
.dc-booth button,.dc-booth-file,.dc-booth-camera button{border:1px solid #926f80;border-radius:8px;background:#443040;color:#fff0e1;font:inherit;font-size:13px;font-weight:600;padding:8px 12px;cursor:pointer;min-height:36px}
.dc-booth button:disabled,.dc-booth-file:has(input:disabled){opacity:.5;cursor:default}
.dc-booth-file{position:relative;display:inline-grid;place-items:center;overflow:hidden}.dc-booth-file input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.dc-booth-file:focus-within,.dc-booth-looks label:focus-within{outline:2px solid #ffd38d;outline-offset:2px}
.dc-booth-field{margin:6px 0 0;display:grid;gap:4px;font-size:12px;color:var(--dim)}
.dc-booth-field select{min-width:0;width:100%;background:#342537;color:var(--ink);border:1px solid var(--bronze);border-radius:6px;padding:7px;font:inherit}
.dc-booth-looks{display:flex;flex-wrap:wrap;gap:6px}.dc-booth-looks legend{font-weight:700;margin-bottom:8px}
.dc-booth-looks label{position:relative;display:flex;align-items:center;gap:7px;background:#302233;color:#e9dce7;border:1px solid #725767;border-radius:18px;padding:8px 10px;cursor:pointer;font-size:13px}
.dc-booth-looks input{position:absolute;opacity:0}.dc-booth-looks label:has(:checked){background:#51323a;border-color:#ffbf7b;color:#ffe4bc}
.dc-booth-swatch{width:14px;height:14px;border-radius:50%;background:radial-gradient(at 30% 25%,#ffdf82,#eb7927 50%,#783f36)}.dc-booth-swatch.sw-1{background:radial-gradient(at 30% 25%,#f6ffff,#84d1ca 50%,#546b95)}.dc-booth-swatch.sw-2{background:radial-gradient(at 30% 25%,#ffd8ff,#b789ee 50%,#563a77)}
.dc-booth-ok{display:flex;align-items:flex-start;gap:8px;color:var(--dim);font-size:13px}.dc-booth-ok input{accent-color:#ffc174}
.dc-booth .dc-booth-shutter{justify-self:start;background:#ffc274;color:#321c20;border-color:#ffc274;padding:11px 18px;font-size:15px;border-radius:9px}
.dc-booth-status{padding:11px 14px;border-left:3px solid #db9a62;background:#382839;display:grid;gap:5px}.dc-booth-status button{justify-self:start}
.dc-booth-tray{border-top:1px solid var(--bronze);background:#271c2c}.dc-booth-tray h3{font:600 24px/1.1 Georgia,serif}.dc-booth p,.dc-booth footer{overflow-wrap:anywhere}.dc-booth-tray p{margin:0;color:var(--dim)}.dc-booth summary{cursor:pointer;padding:6px 0}
.dc-booth-print{background:#352639;border:1px solid var(--bronze);border-radius:10px;padding:12px;display:grid;gap:7px;align-content:start;min-width:0}.dc-booth-print img{max-width:100%;max-height:420px;object-fit:contain;justify-self:center}.dc-booth-print a{color:#ffd198}.dc-booth footer{color:var(--dim);font-size:12px;padding:0 20px 14px;background:#271c2c}
.dc-booth-camera{color:#fff0da;background:#281e2e;border:1px solid #a47b89;border-radius:12px;max-width:min(90vw,520px);padding:16px}.dc-booth-camera::backdrop{background:#160e1dce}.dc-booth-camera video{display:block;width:100%;max-height:55vh;background:#141018;margin:10px 0}
@media(max-width:520px){.dc-booth-hero{background-size:cover,auto 95%;background-position:center,right -40px center;min-height:195px}.dc-booth-hero div{max-width:62%}.dc-booth-hero p{font-size:12px}.dc-booth-pair{grid-template-columns:minmax(0,1fr)}}
.dc-hw-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px}
.dc-hw-img{width:100%;border-radius:8px;background:#151319}
.dc-hw-cap{font-style:italic;margin:0}
.dc-hw-tag{font-size:11px;border:1px solid var(--dc-border);border-radius:10px;padding:0 8px}
.dc-hw-foot{margin:0}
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
/* 0.4: Ask Kiro answers, run cards, debug view */
.dc-ask-none{font-size:13px;color:var(--dc-muted);margin:4px 0}
.dc-answer{display:flex;flex-direction:column;gap:6px}
.dc-ask-q{font-size:13px}
.dc-ask-a{font-size:13px;overflow-wrap:anywhere}
.dc-run-keep{margin-top:6px}
.dc-foot .dc-fact{flex-basis:100%}
.dc-table-wrap{max-width:100%;overflow-x:auto;border:1px solid var(--dc-border);border-radius:8px}
.dc-table{border-collapse:collapse;width:100%;font-size:12px}
.dc-table th,.dc-table td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--dc-border);white-space:nowrap}
.dc-table tr.on td{background:color-mix(in srgb,var(--dc-accent) 10%,transparent)}
.dc-linkbtn{background:none;border:0;padding:0;font:inherit;color:var(--dc-accent);text-decoration:underline;cursor:pointer;font-family:var(--dc-mono)}
.dc-debug-detail .dc-pre{font-family:var(--dc-mono);font-size:12px;background:var(--dc-soft);border-radius:6px;padding:8px;max-height:280px;overflow:auto;overflow-wrap:anywhere}
.dc-debug-link{text-align:center;font-size:12px;margin:8px 0 0}
@media (prefers-reduced-motion:reduce){.dc-viewer img{transition:none}.dc-progress span{animation:none}}
`;
// src/index.tsx
var ICON = {
	today: "M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8",
	schedule: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2",
	patients: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
	imaging: "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8 7v10M12 7v10M16 7v10",
	plans: "M9 2h6v4H9zM16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 12h6M9 16h6",
	claims: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8",
	messages: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M22 6l-10 7L2 6",
	about: "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M12 16v-4M12 8h.01"
};
var NavIcon = ({ k }) => /* @__PURE__ */ jsx("svg", {
	viewBox: "0 0 24 24",
	width: "18",
	height: "18",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	"aria-hidden": "true",
	children: /* @__PURE__ */ jsx("path", { d: ICON[k] })
});
var NAV = [
	{
		key: "today",
		label: "Today"
	},
	{
		key: "schedule",
		label: "Schedule"
	},
	{
		key: "patients",
		label: "Patients"
	},
	{
		key: "imaging",
		label: "Imaging"
	},
	{
		key: "plans",
		label: "Plans"
	},
	{
		key: "claims",
		label: "Claims"
	},
	{
		key: "messages",
		label: "Messages"
	},
	{
		key: "about",
		label: "About"
	}
];
var TITLE = {
	today: "Today",
	schedule: "Schedule",
	patients: "Patients",
	chart: "Patient chart",
	imaging: "Imaging",
	plans: "Treatment plan",
	claims: "Claims",
	messages: "Messages",
	halloween: "Messages",
	about: "About",
	debug: "Debug view"
};
var SUBTITLE = {
	today: "Morning huddle: who is coming and what needs you",
	schedule: "Chairs by hour",
	patients: "Find a chart",
	chart: "Alerts, teeth, gums and notes",
	imaging: "Look, run the AI read, decide each finding",
	plans: "The plan in plain words",
	claims: "Paperwork for planned work. No codes, no picking procedures.",
	messages: "Recalls, confirmations and post-op notes",
	halloween: "Just for fun",
	about: "What this is, what it is not, and settings",
	debug: "Owner only. Read-only list of AI runs."
};
function parse(hash) {
	const [path] = hash.replace(/^#\/?/, "").split("?");
	const [a = "today", b = null, c = null] = path.split("/").filter(Boolean);
	if (a === "patients" && b) return {
		screen: "chart",
		id: b,
		sub: c
	};
	return {
		screen: TITLE[a] ? a : "today",
		id: b,
		sub: c
	};
}
var useHash = () => {
	const [h, setH] = useState(window.location.hash);
	useEffect(() => {
		const f = () => setH(window.location.hash);
		window.addEventListener("hashchange", f);
		return () => window.removeEventListener("hashchange", f);
	}, []);
	return h;
};
function DentalPage() {
	const appApi = useAppApi();
	const theme = useTheme();
	const notifyHost = useNotify();
	const setBadge = useNavBadge();
	const hash = useHash();
	const route = parse(hash);
	const [boot, setBoot] = useState(null);
	const [userId, setUserId] = useState(() => flag("as") ?? localStorage.getItem("dc-user") ?? "prov-1");
	const [focus, setFocusState] = useState({
		patient_id: null,
		image_id: null
	});
	const [asst, setAsst] = useState(false);
	const [asstOff, setAsstOff] = useState(false);
	const [more, setMore] = useState(false);
	const [live, setLive] = useState("");
	const [n, setN] = useState(0);
	const [rootOk, setRootOk] = useState(true);
	useEffect(() => {
		let off = false;
		(async () => {
			const mock = flag("mock") === "1";
			const api = mock ? makeClient(mockTransport, mockRaw) : makeClient(realTransport(appApi), realRaw(appApi));
			let health = null;
			try {
				health = await api.health();
			} catch (e) {
				const x = toApiError(e);
				if (!off) setBoot({ error: x.status === 404 ? new ApiError(404, "The Dental backend did not answer. Ask the owner to update and enable the app in Apps > Library, then press Try again. (Add ?mock=1 to the address to see mock data.)", "backend_missing") : x });
				return;
			}
			try {
				const practice = await api.practice();
				if (!off) {
					setRootOk(health?.test_data_root_ok !== false);
					setBoot({
						api,
						mock,
						practice,
						health
					});
				}
			} catch (e) {
				if (!off) setBoot({ error: toApiError(e) });
			}
		})();
		return () => {
			off = true;
		};
	}, [n]);
	const ready = boot && "api" in boot ? boot : null;
	const people = useMemo(() => ready ? [...ready.practice.providers, ...ready.practice.staff] : [], [ready]);
	const user = people.find((p) => p.id === userId) ?? people[0] ?? {
		id: "",
		name: "No staff yet",
		role: "office_manager"
	};
	const notify = useCallback((m, type) => {
		notifyHost(m, { type });
		setLive(m);
	}, [notifyHost]);
	const refreshBadge = useCallback(() => {
		ready?.api.counts().then((c) => setBadge(c.findings_draft + c.claims_draft + c.messages_draft), () => void 0);
	}, [ready, setBadge]);
	const appActive = useAppInfo()?.active !== false;
	const [visible, setVisible] = useState(() => document.visibilityState !== "hidden");
	useEffect(() => {
		const f = () => setVisible(document.visibilityState !== "hidden");
		document.addEventListener("visibilitychange", f);
		return () => document.removeEventListener("visibilitychange", f);
	}, []);
	const polling = appActive && visible;
	useEffect(() => {
		if (!polling) return;
		refreshBadge();
		const h = setInterval(refreshBadge, 3e4);
		return () => clearInterval(h);
	}, [
		refreshBadge,
		hash,
		polling
	]);
	const [runList, setRunList] = useState([]);
	const [runsLoaded, setRunsLoaded] = useState(false);
	const [runsErr, setRunsErr] = useState(null);
	const [dismissed, setDismissed] = useState(() => new Set(JSON.parse(sessionStorage.getItem("dc-dismissed") ?? "[]")));
	const seq = useRef(0);
	const seen = useRef(/* @__PURE__ */ new Map());
	const fetchRuns = useCallback(async () => {
		if (!ready) return;
		const id = ++seq.current;
		try {
			const list = (await ready.api.runs(50)).runs;
			if (id !== seq.current) return;
			setRunList([...list].sort((a, b) => b.created_at.localeCompare(a.created_at)));
			setRunsErr(null);
			setRunsLoaded(true);
		} catch (e) {
			if (id === seq.current) setRunsErr(toApiError(e));
		}
	}, [ready]);
	useEffect(() => {
		fetchRuns();
	}, [fetchRuns, hash]);
	useEffect(() => {
		const f = () => {
			fetchRuns();
		};
		window.addEventListener("focus", f);
		return () => window.removeEventListener("focus", f);
	}, [fetchRuns]);
	const liveIds = runList.filter(isLive).map((r) => r.id).join(" ");
	const fetchLive = useCallback(async () => {
		if (!ready || !liveIds) return;
		const id = ++seq.current;
		try {
			const got = await Promise.all(liveIds.split(" ").map((rid) => ready.api.run(rid).then((x) => x.run)));
			if (id !== seq.current) return;
			setRunList((l) => l.map((x) => got.find((g) => g.id === x.id) ?? x));
			setRunsErr(null);
		} catch (e) {
			if (id === seq.current) setRunsErr(toApiError(e));
		}
	}, [ready, liveIds]);
	const wasPolling = useRef(polling);
	useEffect(() => {
		if (polling && !wasPolling.current) fetchRuns();
		wasPolling.current = polling;
	}, [polling, fetchRuns]);
	useEffect(() => {
		if (!polling) return;
		const h = setInterval(() => {
			if (liveIds) fetchLive();
			else fetchRuns();
		}, liveIds ? 3e3 : 3e4);
		return () => clearInterval(h);
	}, [
		polling,
		liveIds,
		fetchLive,
		fetchRuns
	]);
	useEffect(() => {
		let changed = false;
		for (const r of runList) {
			const was = seen.current.get(r.id);
			if (was && was !== r.state && [
				"queued",
				"running",
				"saving"
			].includes(was)) {
				changed = true;
				if (r.state === "succeeded") notify(r.action === "ask" ? "Kiro answered your question." : `${ACTION_LABEL[r.action]} saved as a draft. The dentist decides.`, "success");
				else if (r.state === "failed") notify(`${ACTION_LABEL[r.action]}: ${errText(r.error?.code, r.error?.message)}`, "error");
			}
			seen.current.set(r.id, r.state);
		}
		if (changed) refreshBadge();
	}, [
		runList,
		notify,
		refreshBadge
	]);
	const putRun = useCallback((r) => {
		seq.current++;
		setRunList((l) => [r, ...l.filter((x) => x.id !== r.id)].sort((a, b) => b.created_at.localeCompare(a.created_at)));
	}, []);
	const dismiss = useCallback((id) => setDismissed((d) => {
		const x = new Set(d);
		x.add(id);
		sessionStorage.setItem("dc-dismissed", JSON.stringify([...x].slice(-200)));
		return x;
	}), []);
	const runs = useMemo(() => ({
		list: runList,
		loaded: runsLoaded,
		error: runsErr,
		refresh: () => {
			fetchRuns();
		},
		put: putRun,
		dismissed,
		dismiss
	}), [
		runList,
		runsLoaded,
		runsErr,
		fetchRuns,
		putRun,
		dismissed,
		dismiss
	]);
	const setFocus = useCallback((f) => {
		setFocusState((prev) => prev.patient_id === f.patient_id && prev.image_id === f.image_id ? prev : {
			patient_id: f.patient_id,
			image_id: f.image_id
		});
	}, []);
	useEffect(() => {
		if ([
			"today",
			"schedule",
			"patients",
			"claims",
			"messages",
			"about",
			"halloween",
			"debug"
		].includes(route.screen)) setFocus({
			patient_id: null,
			image_id: null
		});
	}, [route.screen, setFocus]);
	const go = useCallback((h) => {
		window.location.hash = h;
		setMore(false);
	}, []);
	const pickUser = (id) => {
		setUserId(id);
		localStorage.setItem("dc-user", id);
	};
	const dark = theme.mode === "dark";
	useEffect(() => {
		setAsstOff(route.screen === "imaging");
	}, [route.screen]);
	const openAsst = () => {
		setAsst(true);
		setAsstOff(false);
		setMore(false);
	};
	const closeAsst = () => {
		setAsst(false);
		setAsstOff(true);
	};
	const navKey = route.screen === "chart" ? "patients" : route.screen === "halloween" ? "messages" : route.screen === "debug" ? "about" : route.screen;
	if (!ready) return /* @__PURE__ */ jsxs("div", {
		className: `dc-root${dark ? " dc-dark" : ""}`,
		children: [
			/* @__PURE__ */ jsx("style", { children: CSS }),
			/* @__PURE__ */ jsx(Banner, {}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-boot",
				children: boot && "error" in boot ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(ErrorCard, {
					e: boot.error,
					retry: () => {
						setBoot(null);
						setN(n + 1);
					}
				}), boot.error.code === "backend_missing" && /* @__PURE__ */ jsx(LibraryButton, {})] }) : /* @__PURE__ */ jsx(Loading, { rows: 6 })
			}),
			/* @__PURE__ */ jsx(FactLine, { compact: true })
		]
	});
	const recheckRoot = () => ready.api.health().then((h) => {
		setRootOk(h.test_data_root_ok !== false);
		return h;
	}, () => null);
	const reboot = () => {
		setBoot(null);
		setN((x) => x + 1);
	};
	const ctx = {
		api: ready.api,
		mock: ready.mock,
		practice: ready.practice,
		user,
		people,
		go,
		notify,
		setFocus,
		refreshBadge,
		rootOk,
		recheckRoot,
		focus,
		runs,
		health: ready.health,
		reboot
	};
	return /* @__PURE__ */ jsx(AppCtx.Provider, {
		value: ctx,
		children: /* @__PURE__ */ jsxs("div", {
			className: `dc-root${dark ? " dc-dark" : ""}${asstOff ? " dc-asst-off" : ""}`,
			children: [
				/* @__PURE__ */ jsx("style", { children: CSS }),
				/* @__PURE__ */ jsx(Banner, { booth: route.screen === "halloween" }),
				ready.health && !ready.health.ok && /* @__PURE__ */ jsxs("div", {
					className: "dc-degraded",
					role: "alert",
					children: [
						/* @__PURE__ */ jsx("strong", { children: "The Dental backend is not fully ready." }),
						" ",
						ready.health.degraded ?? "The demo data is not loaded yet.",
						" AI runs may fail. ",
						/* @__PURE__ */ jsx("a", {
							href: "#/about",
							children: "See the reason in About"
						}),
						"."
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "dc-body",
					children: [
						/* @__PURE__ */ jsxs("nav", {
							className: "dc-rail",
							"aria-label": "Dental screens",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "dc-brand",
								"aria-hidden": "true",
								children: ["🦷", /* @__PURE__ */ jsx("span", { children: " Dental" })]
							}), NAV.map((x) => /* @__PURE__ */ jsxs("a", {
								href: `#/${x.key}`,
								className: `dc-nav${navKey === x.key ? " on" : ""}`,
								"aria-current": navKey === x.key ? "page" : void 0,
								children: [/* @__PURE__ */ jsx("span", {
									className: "dc-nav-i",
									"aria-hidden": "true",
									children: /* @__PURE__ */ jsx(NavIcon, { k: x.key })
								}), /* @__PURE__ */ jsx("span", {
									className: "dc-nav-l",
									children: x.label
								})]
							}, x.key))]
						}),
						/* @__PURE__ */ jsxs("main", {
							className: "dc-main",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "dc-header",
									children: /* @__PURE__ */ jsx(PageHeader, {
										title: TITLE[route.screen],
										subtitle: SUBTITLE[route.screen],
										actions: /* @__PURE__ */ jsxs("div", {
											className: "dc-head-actions",
											children: [
												focus.patient_id && /* @__PURE__ */ jsxs("a", {
													className: "dc-pchip",
													href: `#/patients/${focus.patient_id}`,
													children: [focus.patient_id, " (synthetic)"]
												}),
												/* @__PURE__ */ jsxs("label", {
													className: "dc-you dc-you-head",
													children: [/* @__PURE__ */ jsx("span", { children: "You are" }), /* @__PURE__ */ jsx("select", {
														value: user.id,
														onChange: (e) => pickUser(e.target.value),
														"aria-describedby": "dc-demo-roles",
														children: people.length ? people.map((p) => /* @__PURE__ */ jsxs("option", {
															value: p.id,
															children: [
																p.name.replace(" (SYNTHETIC)", ""),
																" · ",
																p.role.replace("_", " ")
															]
														}, p.id)) : /* @__PURE__ */ jsx("option", {
															value: "",
															children: "No staff yet"
														})
													})]
												}),
												/* @__PURE__ */ jsx("span", {
													id: "dc-demo-roles",
													className: "dc-demo-roles",
													children: "Demo roles, not access control"
												})
											]
										})
									})
								}),
								/* @__PURE__ */ jsx("div", {
									className: "dc-screen",
									children: /* @__PURE__ */ jsx(Screen, { r: route })
								}),
								/* @__PURE__ */ jsxs("footer", {
									className: "dc-foot",
									children: [
										/* @__PURE__ */ jsx(FactLine, { compact: true }),
										/* @__PURE__ */ jsx("a", {
											href: "#/about",
											children: "Fact label"
										}),
										/* @__PURE__ */ jsx("a", {
											href: "#/about",
											children: "Data notice"
										}),
										ready.mock && /* @__PURE__ */ jsx("span", {
											className: "dc-mockchip",
											children: "Mock data"
										}),
										/* @__PURE__ */ jsx("span", {
											className: "dc-meta",
											children: ready.practice.practice.name
										})
									]
								})
							]
						}),
						/* @__PURE__ */ jsxs("aside", {
							className: `dc-asst${asst ? " open" : ""}`,
							"aria-label": "Assistant",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "dc-asst-h",
								children: [/* @__PURE__ */ jsx("strong", { children: "Ask Kiro" }), /* @__PURE__ */ jsx(Btn, {
									className: "dc-asst-x",
									"aria-label": "Close assistant",
									onClick: closeAsst,
									children: "✕"
								})]
							}), /* @__PURE__ */ jsx(AskKiro, { screen: route.screen })]
						})
					]
				}),
				/* @__PURE__ */ jsx("button", {
					className: "dc-fab",
					onClick: openAsst,
					children: "Ask Kiro"
				}),
				/* @__PURE__ */ jsxs("nav", {
					className: "dc-bottom",
					"aria-label": "Dental screens",
					children: [
						NAV.slice(0, 4).map((x) => /* @__PURE__ */ jsxs("a", {
							href: `#/${x.key}`,
							className: `dc-nav${navKey === x.key ? " on" : ""}`,
							children: [/* @__PURE__ */ jsx("span", {
								"aria-hidden": "true",
								children: /* @__PURE__ */ jsx(NavIcon, { k: x.key })
							}), /* @__PURE__ */ jsx("span", { children: x.label })]
						}, x.key)),
						/* @__PURE__ */ jsxs("button", {
							className: `dc-nav${more ? " on" : ""}`,
							"aria-expanded": more,
							onClick: () => setMore(!more),
							children: [/* @__PURE__ */ jsx("span", {
								"aria-hidden": "true",
								children: "⋯"
							}), /* @__PURE__ */ jsx("span", { children: "More" })]
						}),
						/* @__PURE__ */ jsxs("button", {
							className: "dc-nav dc-bottom-ask",
							onClick: openAsst,
							children: [/* @__PURE__ */ jsx("span", {
								"aria-hidden": "true",
								children: "💬"
							}), /* @__PURE__ */ jsx("span", { children: "Ask Kiro" })]
						})
					]
				}),
				more && /* @__PURE__ */ jsxs("div", {
					className: "dc-sheet",
					role: "dialog",
					"aria-label": "More screens",
					children: [
						NAV.slice(4).map((x) => /* @__PURE__ */ jsxs("a", {
							href: `#/${x.key}`,
							onClick: () => setMore(false),
							className: "dc-nav",
							children: [
								/* @__PURE__ */ jsx(NavIcon, { k: x.key }),
								" ",
								x.label
							]
						}, x.key)),
						/* @__PURE__ */ jsxs("label", {
							className: "dc-you dc-you-sheet",
							children: [/* @__PURE__ */ jsx("span", { children: "You are" }), /* @__PURE__ */ jsx("select", {
								value: user.id,
								onChange: (e) => pickUser(e.target.value),
								children: people.length ? people.map((p) => /* @__PURE__ */ jsxs("option", {
									value: p.id,
									children: [
										p.name.replace(" (SYNTHETIC)", ""),
										" · ",
										p.role.replace("_", " ")
									]
								}, p.id)) : /* @__PURE__ */ jsx("option", {
									value: "",
									children: "No staff yet"
								})
							})]
						}),
						/* @__PURE__ */ jsx("span", {
							className: "dc-demo-roles",
							children: "Demo roles, not access control"
						})
					]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "dc-sr",
					"aria-live": "polite",
					children: live
				})
			]
		})
	});
}
function Banner({ booth = false }) {
	if (booth) return /* @__PURE__ */ jsxs("div", {
		className: "dc-synth",
		role: "note",
		children: [/* @__PURE__ */ jsx("strong", { children: "Demo practice" }), " · The booth uses the photos you choose."]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-synth",
		role: "note",
		children: [/* @__PURE__ */ jsx("strong", { children: "SYNTHETIC DEMO" }), " — made-up patients, public test images"]
	});
}
function Screen({ r }) {
	const [kind, setKind] = useState("recall");
	switch (r.screen) {
		case "today": return /* @__PURE__ */ jsx(Today, {});
		case "schedule": return /* @__PURE__ */ jsx(Schedule, {});
		case "patients": return /* @__PURE__ */ jsx(Patients, {});
		case "chart": return /* @__PURE__ */ jsx(Chart, {
			pid: r.id,
			tab: r.sub ?? "chart"
		});
		case "imaging":
			if (r.id?.startsWith("IMG-")) return /* @__PURE__ */ jsx(Imaging, { imageId: r.id });
			if (r.id) return /* @__PURE__ */ jsx(ImagingPick, { pid: r.id });
			return /* @__PURE__ */ jsx(Picker, {
				title: "Pick a patient to see their images.",
				onPick: (pid) => {
					window.location.hash = `#/imaging/${pid}`;
				}
			});
		case "plans": return r.id ? /* @__PURE__ */ jsx(Plan, { pid: r.id }) : /* @__PURE__ */ jsx(Picker, {
			title: "Pick a patient to see their plan.",
			onPick: (pid) => {
				window.location.hash = `#/plans/${pid}`;
			}
		});
		case "claims": return /* @__PURE__ */ jsx(Claims, { cid: r.id });
		case "messages":
		case "halloween": return /* @__PURE__ */ jsx(MessagesScreen, {
			r,
			kind,
			setKind
		});
		case "debug": return /* @__PURE__ */ jsx(DebugView, {});
		default: return /* @__PURE__ */ jsx(About, {});
	}
}
function MessagesScreen({ r, kind, setKind }) {
	const tab = r.screen === "halloween" ? "halloween" : kind;
	return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("div", {
		className: "dc-tabs-scroll",
		role: "tablist",
		"aria-label": "Message kind",
		children: [
			["recall", "Recalls"],
			["confirm", "Confirmations"],
			["post_op", "Post-op"],
			["halloween", "🎃 Halloween corner"]
		].map(([k, l]) => /* @__PURE__ */ jsx("button", {
			role: "tab",
			"aria-selected": tab === k,
			className: `dc-tab${tab === k ? " on" : ""}`,
			onClick: () => {
				if (k === "halloween") window.location.hash = "#/halloween";
				else {
					setKind(k);
					window.location.hash = "#/messages";
				}
			},
			children: l
		}, k))
	}), tab === "halloween" ? /* @__PURE__ */ jsx(HalloweenCorner, {}) : /* @__PURE__ */ jsx(Messages, {
		mid: r.id,
		kind,
		setKind
	})] });
}
export { DentalPage as default };
