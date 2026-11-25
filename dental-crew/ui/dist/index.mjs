import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAppApi, useChatLauncher, useNavBadge, useNotify, useTheme } from "@kirocrew/app-sdk";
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
function makeClient(t) {
	const g = (p) => t("GET", p);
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
		imageFile: (id) => g(`/images/${id}/file`),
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
					disabled: !q.trim() || busy || !!run && isLive(run),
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
				children: /* @__PURE__ */ jsx(MarkdownRenderer, { content: plainPaths(text) })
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
var t = (s) => s ? new Date(s).toLocaleTimeString("en-US", {
	hour: "numeric",
	minute: "2-digit",
	second: "2-digit"
}) : "—";
function DebugView() {
	const { api, notify, mock } = useApp();
	const [busy, setBusy] = useState(false);
	const load = async () => {
		setBusy(true);
		try {
			const r = await api.loadTestPractice();
			notify(`Test practice loaded: ${r.patients} patients, ${r.images} images.`, "success");
			if (!mock) setTimeout(() => window.location.reload(), 600);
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
			/* @__PURE__ */ jsxs("div", {
				className: "dc-row-wrap",
				children: [/* @__PURE__ */ jsx(Btn, {
					onClick: s.reload,
					children: "Refresh"
				}), /* @__PURE__ */ jsx(Btn, {
					disabled: busy,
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
				}) : /* @__PURE__ */ jsx("div", {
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
							/* @__PURE__ */ jsx("th", { children: "Model" }),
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
								/* @__PURE__ */ jsx("td", { children: r.model ?? "—" }),
								/* @__PURE__ */ jsx("td", { children: t(r.created_at) }),
								/* @__PURE__ */ jsx("td", { children: t(r.started_at) }),
								/* @__PURE__ */ jsx("td", { children: t(r.finished_at) }),
								/* @__PURE__ */ jsx("td", { children: r.error ? /* @__PURE__ */ jsx("span", {
									title: errText(r.error.code, r.error.message),
									children: r.error.code
								}) : "—" }),
								/* @__PURE__ */ jsx("td", { children: r.job_status ?? "—" })
							]
						}, r.id)) })]
					})
				})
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
	const { api, user, notify, mock, rootOk, recheckRoot } = useApp();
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
				className: "dc-card",
				children: [/* @__PURE__ */ jsx("h3", {
					className: "dc-h3",
					children: "Fact label"
				}), /* @__PURE__ */ jsx(MarkdownRenderer, { content: plainPaths(FACT_LABEL_default) })]
			}),
			/* @__PURE__ */ jsxs(Card, {
				className: "dc-card",
				children: [
					/* @__PURE__ */ jsx("h3", {
						className: "dc-h3",
						children: "Data notice"
					}),
					/* @__PURE__ */ jsx("p", { children: NOTICE }),
					/* @__PURE__ */ jsx("p", { children: "Every patient here is SYNTHETIC. Images are public test images. No message is ever really sent." })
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
					/* @__PURE__ */ jsx(MarkdownRenderer, { content: plainPaths(credits) }),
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
								n.text ? /* @__PURE__ */ jsx(MarkdownRenderer, { content: plainPaths(n.text) }) : /* @__PURE__ */ jsxs("div", {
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
	return useLoad(() => id ? api.imageFile(id) : Promise.resolve(null), [id]);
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
				src: f.data.data_url,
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
									url: file.data?.data_url ?? null,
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
										url: cmpFile.data?.data_url ?? null,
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
												label: `${f.state === "accepted" ? "Accepted" : "Rejected"} by ${nameOf(people, f.decided_by)}${f.decided_at ? ` ${fmtDate(f.decided_at)} ${fmtTime(f.decided_at)}` : ""}`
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
						}), /* @__PURE__ */ jsx(MarkdownRenderer, { content: plainPaths(shown.analysis.result.follow_ups.map((x) => `- ${x}`).join("\n")) })] }),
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
							/* @__PURE__ */ jsx(MarkdownRenderer, { content: plainPaths(cleanPacket(d.packet.markdown)) })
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
// src/halloween.tsx
function HalloweenCorner() {
	const { api, user, notify, people } = useApp();
	const s = useLoad(() => Promise.all([api.halloween(), api.patients({})]), []);
	const act = async (f, ok) => {
		try {
			await f();
			notify(ok, "success");
			s.reload();
		} catch (e) {
			notify(toApiError(e).message, "error");
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-hw",
		children: [
			/* @__PURE__ */ jsx("h2", {
				className: "dc-hw-h",
				children: "🎃 Halloween corner"
			}),
			/* @__PURE__ */ jsx(Loaded, {
				s,
				rows: 3,
				children: ([h, pl]) => {
					const consented = pl.patients.filter((p) => h.consent_patients.includes(p.id));
					const cards = h.items.filter((i) => i.status !== "discarded");
					return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs(Card, {
						className: "dc-card dc-hw-card",
						children: [
							/* @__PURE__ */ jsx("h3", {
								className: "dc-h3",
								children: "Patients who said yes"
							}),
							consented.length === 0 ? /* @__PURE__ */ jsx("p", { children: "No one has said yes yet." }) : /* @__PURE__ */ jsx("ul", {
								className: "dc-hw-list",
								children: consented.map((p) => /* @__PURE__ */ jsx(HwPatient, {
									pid: p.id,
									name: p.name,
									people,
									onDone: s.reload
								}, p.id))
							}),
							/* @__PURE__ */ jsx("p", {
								className: "dc-hw-meta",
								children: "Only with the patient's OK. Everyone else is left out."
							})
						]
					}), cards.length === 0 ? /* @__PURE__ */ jsx(Empty, {
						icon: "👻",
						title: "No cards yet."
					}) : /* @__PURE__ */ jsx("div", {
						className: "dc-hw-grid",
						children: cards.map((c) => /* @__PURE__ */ jsxs(Card, {
							className: "dc-card dc-hw-card",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "dc-row-wrap",
									children: [/* @__PURE__ */ jsx("h3", {
										className: "dc-h3",
										children: c.title ?? "Spooky smile"
									}), /* @__PURE__ */ jsx("span", {
										className: "dc-hw-tag",
										children: c.status
									})]
								}),
								c.svg && /* @__PURE__ */ jsx("img", {
									className: "dc-hw-img",
									alt: c.title ?? "Halloween picture",
									src: `data:image/svg+xml;utf8,${encodeURIComponent(c.svg)}`
								}),
								c.caption && /* @__PURE__ */ jsxs("p", {
									className: "dc-hw-cap",
									children: [
										"“",
										c.caption,
										"”"
									]
								}),
								c.poem && /* @__PURE__ */ jsx("p", {
									className: "dc-pre",
									children: c.poem
								}),
								c.costume && /* @__PURE__ */ jsxs("p", { children: [
									/* @__PURE__ */ jsx("strong", { children: "Costume idea:" }),
									" ",
									c.costume
								] }),
								/* @__PURE__ */ jsxs("div", {
									className: "dc-hw-meta",
									children: ["For ", pl.patients.find((p) => p.id === c.patient_id)?.name ?? c.patient_id]
								}),
								c.status === "draft" && (["dentist", "hygienist"].includes(user.role) ? /* @__PURE__ */ jsxs("div", {
									className: "dc-actions",
									children: [/* @__PURE__ */ jsx(Btn, {
										primary: true,
										className: "dc-hw-primary",
										onClick: () => act(() => api.keepHalloween(c.id, user.id), "Card kept"),
										children: "Keep"
									}), /* @__PURE__ */ jsx(Btn, {
										onClick: () => act(() => api.discardHalloween(c.id, user.id), "Card discarded"),
										children: "Discard"
									})]
								}) : /* @__PURE__ */ jsx("div", {
									className: "dc-hw-meta",
									children: "The dentist or hygienist keeps or discards cards."
								}))
							]
						}, c.id))
					})] });
				}
			}),
			/* @__PURE__ */ jsx("footer", {
				className: "dc-hw-foot",
				children: "Just for fun. Not dental advice."
			})
		]
	});
}
function HwPatient({ pid, name, people, onDone }) {
	const { api } = useApp();
	const s = useLoad(() => api.patient(pid), [pid]);
	return /* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("strong", { children: name }), /* @__PURE__ */ jsx(Loaded, {
		s,
		rows: 1,
		children: (d) => {
			const c = d.patient.consent;
			const photo = d.images.find((i) => i.image.type === "photo")?.image, xray = d.images.find((i) => i.image.type === "xray")?.image;
			return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("span", {
				className: "dc-hw-meta",
				children: [
					" · OK recorded by ",
					nameOf(people, c.halloween_recorded_by),
					c.halloween_recorded_at ? ` on ${fmtDate(c.halloween_recorded_at)}` : ""
				]
			}), photo && xray ? /* @__PURE__ */ jsx(RunFlow, {
				action: "halloween",
				primaryClass: "dc-hw-primary",
				label: "Make a card with Kiro",
				disabled: !c.halloween,
				disabledReason: "Only with the patient's OK",
				body: {
					patient_id: pid,
					image_id: photo.id,
					compare_image_id: xray.id
				},
				sends: [photo.path, xray.path],
				onDone
			}) : /* @__PURE__ */ jsx("span", {
				className: "dc-hw-meta",
				children: " · needs one photo and one X-ray"
			})] });
		}
	})] });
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
var NAV = [
	{
		key: "today",
		label: "Today",
		icon: "☀"
	},
	{
		key: "schedule",
		label: "Schedule",
		icon: "🗓"
	},
	{
		key: "patients",
		label: "Patients",
		icon: "👥"
	},
	{
		key: "imaging",
		label: "Imaging",
		icon: "🩻"
	},
	{
		key: "plans",
		label: "Plans",
		icon: "📋"
	},
	{
		key: "claims",
		label: "Claims",
		icon: "📄"
	},
	{
		key: "messages",
		label: "Messages",
		icon: "✉"
	},
	{
		key: "about",
		label: "About",
		icon: "ⓘ"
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
			const api = mock ? makeClient(mockTransport) : makeClient(realTransport(appApi));
			let health = null;
			try {
				health = await api.health();
			} catch (e) {
				const x = toApiError(e);
				if (!off) setBoot({ error: x.status === 404 ? new ApiError(404, "The Dental backend did not answer. Ask the owner to update and enable the app in Apps > Library, then reload. (Add ?mock=1 to the address to see mock data.)", "backend_missing") : x });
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
	useEffect(() => {
		refreshBadge();
		const h = setInterval(refreshBadge, 3e4);
		return () => clearInterval(h);
	}, [refreshBadge, hash]);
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
	const anyLive = runList.some(isLive);
	useEffect(() => {
		const h = setInterval(() => {
			if (anyLive || document.visibilityState === "visible") fetchRuns();
		}, anyLive ? 3e3 : 3e4);
		return () => clearInterval(h);
	}, [anyLive, fetchRuns]);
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
				children: boot && "error" in boot ? /* @__PURE__ */ jsx(ErrorCard, {
					e: boot.error,
					retry: () => {
						setBoot(null);
						setN(n + 1);
					}
				}) : /* @__PURE__ */ jsx(Loading, { rows: 6 })
			}),
			/* @__PURE__ */ jsx(FactLine, { compact: true })
		]
	});
	const recheckRoot = () => ready.api.health().then((h) => {
		setRootOk(h.test_data_root_ok !== false);
		return h;
	}, () => null);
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
		runs
	};
	return /* @__PURE__ */ jsx(AppCtx.Provider, {
		value: ctx,
		children: /* @__PURE__ */ jsxs("div", {
			className: `dc-root${dark ? " dc-dark" : ""}${asstOff ? " dc-asst-off" : ""}`,
			children: [
				/* @__PURE__ */ jsx("style", { children: CSS }),
				/* @__PURE__ */ jsx(Banner, {}),
				ready.health && !ready.health.ok && /* @__PURE__ */ jsxs("div", {
					className: "dc-degraded",
					role: "alert",
					children: [
						/* @__PURE__ */ jsx("strong", { children: "The Dental backend is not fully ready." }),
						" ",
						ready.health.degraded ?? "The demo data is not loaded yet.",
						" AI runs may fail. Ask the owner to check the app in Apps > Library."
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
									children: x.icon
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
								children: x.icon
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
								x.icon,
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
function Banner() {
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
