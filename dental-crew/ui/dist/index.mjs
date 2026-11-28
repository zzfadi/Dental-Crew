import { createContext, forwardRef, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAppApi, useAppInfo, useChatLauncher, useNavBadge, useNavigate, useNotify, useTheme } from "@kirocrew/app-sdk";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { MarkdownRenderer } from "@kirocrew/app-sdk/ui";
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
// src/icons.tsx
var P = {
	today: "M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8",
	calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2",
	users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
	user: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8",
	scan: "M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M8 8v8M12 7v10M16 8v8",
	claim: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5",
	message: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
	info: "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M12 16v-4M12 8h.01",
	settings: "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3a1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8a1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5a1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1",
	sparkle: "M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9zM19 15l.8 1.9L21.7 17.7l-1.9.8L19 20.4l-.8-1.9L16.3 17.7l1.9-.8z",
	alert: "M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01",
	check: "M20 6L9 17l-5-5",
	x: "M18 6L6 18M6 6l12 12",
	left: "M15 18l-6-6l6-6",
	right: "M9 18l6-6l-6-6",
	down: "M6 9l6 6l6-6",
	up: "M18 15l-6-6l-6 6",
	back: "M19 12H5M12 19l-7-7l7-7",
	search: "M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M21 21l-4.3-4.3",
	plus: "M12 5v14M5 12h14",
	minus: "M5 12h14",
	sun: "M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2",
	contrast: "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M12 2v20",
	fit: "M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3",
	compare: "M12 3v18M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2",
	keyboard: "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10",
	clock: "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M12 6v6l4 2",
	phone: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2M11 18h2",
	mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M22 6l-10 7L2 6",
	tooth: "M7 3c-2.5 0-4 2-4 4.5c0 2 .8 3.4 1.4 5c.6 1.7.6 3.5 1.1 5.5c.4 1.7 1 3 2 3c1.3 0 1.4-2.2 1.9-4c.4-1.4 1-2.5 2.6-2.5s2.2 1.1 2.6 2.5c.5 1.8.6 4 1.9 4c1 0 1.6-1.3 2-3c.5-2 .5-3.8 1.1-5.5c.6-1.6 1.4-3 1.4-5C21 5 19.5 3 17 3c-2 0-3 1-5 1S9 3 7 3",
	clipboard: "M9 2h6v4H9zM16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 12h6M9 16h4",
	notes: "M4 4h16v16H4zM8 8h8M8 12h8M8 16h5",
	image: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M8.5 7a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3M21 15l-5-5L5 21",
	more: "M5 12h.01M12 12h.01M19 12h.01",
	refresh: "M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5",
	bug: "M8 2l1.9 1.9M16 2l-1.9 1.9M9 7.1V6a3 3 0 1 1 6 0v1.1M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6M12 20v-9M6.5 13H3M21 13h-3.5M6 9l-3-2M18 9l3-2M6 17l-3 2M18 17l3 2",
	pumpkin: "M12 6c-1-1.6-.6-3 .8-4M7.5 6.5C4.5 6.5 3 9.2 3 13s1.8 7 5 7c1.4 0 2.6-.6 4-.6s2.6.6 4 .6c3.2 0 5-3.2 5-7s-1.5-6.5-4.5-6.5c-1.5 0-2.6.6-3.5.6s-2-.6-3.5-.6M9 12l1 1M15 12l-1 1M9 16c2 1 4 1 6 0",
	download: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5l5-5M12 15V3",
	camera: "M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3zM12 10a3 3 0 1 0 0 6a3 3 0 1 0 0-6",
	history: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2",
	send: "M22 2L11 13M22 2l-7 20l-4-9l-9-4z",
	external: "M15 3h6v6M10 14L21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",
	invert: "M12 2a10 10 0 1 0 0 20zM12 2a10 10 0 0 1 0 20",
	edit: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1l1-4z",
	dollar: "M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
	shield: "M12 22s8-4 8-10V5l-8-3l-8 3v7c0 6 8 10 8 10",
	play: "M6 4l14 8l-14 8z",
	stop: "M6 6h12v12H6z",
	list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
	grid: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
	menu: "M4 6h16M4 12h16M4 18h16",
	chair: "M6 3v8a3 3 0 0 0 3 3h7M6 14v7M17 14l2 7M5 11h12a2 2 0 0 1 2 2v1",
	pin: "M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12M12 7a3 3 0 1 0 0 6a3 3 0 1 0 0-6",
	link: "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7",
	flag: "M4 22V4M4 4h13l-2 4l2 4H4"
};
function Icon({ name, size = 18, className, style, title }) {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		width: size,
		height: size,
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 1.8,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		className: `dc-icon${className ? ` ${className}` : ""}`,
		style,
		"aria-hidden": title ? void 0 : true,
		role: title ? "img" : void 0,
		"aria-label": title,
		focusable: "false",
		children: /* @__PURE__ */ jsx("path", { d: P[name] })
	});
}
// src/ui.tsx
var cx = (...c) => c.filter(Boolean).join(" ");
var Button = forwardRef(function Button({ variant = "secondary", size = "md", icon, iconRight, busy, className, children, onClick, type = "button", ...rest }, ref) {
	return /* @__PURE__ */ jsxs("button", {
		ref,
		type,
		className: cx("dc-btn", `dc-btn-${variant}`, `dc-btn-${size}`, busy && "is-busy", className),
		"aria-disabled": busy || void 0,
		"aria-busy": busy || void 0,
		onClick: busy ? (e) => e.preventDefault() : onClick,
		...rest,
		children: [
			busy ? /* @__PURE__ */ jsx("span", {
				className: "dc-spin",
				"aria-hidden": "true"
			}) : icon && /* @__PURE__ */ jsx(Icon, {
				name: icon,
				size: size === "sm" ? 15 : 17
			}),
			children !== void 0 && children !== null && children !== false && /* @__PURE__ */ jsx("span", {
				className: "dc-btn-l",
				children
			}),
			iconRight && /* @__PURE__ */ jsx(Icon, {
				name: iconRight,
				size: size === "sm" ? 15 : 17
			})
		]
	});
});
var IconButton = forwardRef(function IconButton({ icon, label, variant = "ghost", size = "md", className, ...rest }, ref) {
	return /* @__PURE__ */ jsx(Button, {
		ref,
		variant,
		size,
		icon,
		"aria-label": label,
		title: rest.title ?? label,
		className: cx("dc-btn-icon", className),
		...rest
	});
});
function Chip({ tone = "neutral", icon, dashed, solid, className, children, title }) {
	return /* @__PURE__ */ jsxs("span", {
		className: cx("dc-chip", `dc-tone-${tone}`, dashed && "is-dashed", solid && "is-solid", className),
		title,
		children: [icon && /* @__PURE__ */ jsx(Icon, {
			name: icon,
			size: 13
		}), /* @__PURE__ */ jsx("span", { children })]
	});
}
var Count = ({ n, tone = "neutral", label }) => n > 0 ? /* @__PURE__ */ jsx("span", {
	className: cx("dc-count", `dc-tone-${tone}`),
	children: label ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("span", {
		"aria-hidden": "true",
		children: n
	}), /* @__PURE__ */ jsx("span", {
		className: "dc-sr",
		children: label
	})] }) : n
}) : null;
function Panel({ title, subtitle, actions, icon, className, children, as = "section", id, flush, labelledBy }) {
	const hid = useId();
	return /* @__PURE__ */ jsxs(as, {
		className: cx("dc-panel", flush && "is-flush", className),
		id,
		"aria-labelledby": title ? hid : labelledBy,
		children: [(title || actions) && /* @__PURE__ */ jsxs("header", {
			className: "dc-panel-h",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "dc-panel-t",
				children: [icon && /* @__PURE__ */ jsx("span", {
					className: "dc-panel-i",
					children: /* @__PURE__ */ jsx(Icon, {
						name: icon,
						size: 17
					})
				}), /* @__PURE__ */ jsxs("div", { children: [title && /* @__PURE__ */ jsx("h2", {
					id: hid,
					className: "dc-h2",
					children: title
				}), subtitle && /* @__PURE__ */ jsx("p", {
					className: "dc-panel-sub",
					children: subtitle
				})] })]
			}), actions && /* @__PURE__ */ jsx("div", {
				className: "dc-panel-a",
				children: actions
			})]
		}), children]
	});
}
function PageTitle({ eyebrow, title, sub, actions, children }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-ptitle",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dc-ptitle-main",
			children: [
				eyebrow && /* @__PURE__ */ jsx("div", {
					className: "dc-eyebrow",
					children: eyebrow
				}),
				/* @__PURE__ */ jsx("h1", {
					className: "dc-h1",
					children: title
				}),
				sub && /* @__PURE__ */ jsx("p", {
					className: "dc-ptitle-sub",
					children: sub
				}),
				children
			]
		}), actions && /* @__PURE__ */ jsx("div", {
			className: "dc-ptitle-a",
			children: actions
		})]
	});
}
function Segmented({ label, options, value, onChange, size = "md", className }) {
	const ref = useRef(null);
	const live = options.filter((o) => !o.disabled);
	const key = (e) => {
		const i = live.findIndex((o) => o.key === value);
		const n = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? live.length - 1 : null;
		if (n === null || !live.length) return;
		e.preventDefault();
		const next = live[(n + live.length) % live.length];
		onChange(next.key);
		requestAnimationFrame(() => ref.current?.querySelector(`[data-k="${CSS.escape(next.key)}"]`)?.focus());
	};
	return /* @__PURE__ */ jsx("div", {
		ref,
		role: "radiogroup",
		"aria-label": label,
		className: cx("dc-seg", `dc-seg-${size}`, className),
		onKeyDown: key,
		children: options.map((o) => /* @__PURE__ */ jsxs("button", {
			type: "button",
			role: "radio",
			"data-k": o.key,
			"aria-checked": o.key === value,
			tabIndex: o.key === value ? 0 : -1,
			disabled: o.disabled,
			title: o.title,
			className: "dc-seg-b",
			onClick: () => onChange(o.key),
			children: [/* @__PURE__ */ jsx("span", { children: o.label }), o.count !== void 0 && /* @__PURE__ */ jsx("span", {
				className: "dc-seg-n",
				children: o.count
			})]
		}, o.key))
	});
}
function SubNav({ label, items, current, className }) {
	return /* @__PURE__ */ jsx("nav", {
		"aria-label": label,
		className: cx("dc-subnav", className),
		children: /* @__PURE__ */ jsx("div", {
			className: "dc-subnav-row",
			children: items.map((i) => /* @__PURE__ */ jsxs("a", {
				href: i.href,
				className: "dc-subnav-a",
				"aria-current": i.key === current ? "page" : void 0,
				children: [
					i.icon && /* @__PURE__ */ jsx(Icon, {
						name: i.icon,
						size: 16
					}),
					/* @__PURE__ */ jsx("span", { children: i.label }),
					i.count !== void 0 && i.count > 0 && /* @__PURE__ */ jsx("span", {
						className: cx("dc-count", `dc-tone-${i.tone ?? "neutral"}`),
						children: i.count
					})
				]
			}, i.key))
		})
	});
}
function Avatar({ name, tone, size = "md" }) {
	const ini = name.replace(/\(.*?\)/g, "").replace(/^Dr\.\s*/, "").split(/[\s,]+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
	return /* @__PURE__ */ jsx("span", {
		className: cx("dc-avatar", `dc-avatar-${size}`, tone && `dc-prov-${tone}`),
		"aria-hidden": "true",
		children: ini || "·"
	});
}
function Field({ label, hint, error, children, className }) {
	return /* @__PURE__ */ jsxs("label", {
		className: cx("dc-field", className),
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "dc-field-l",
				children: label
			}),
			children,
			hint && /* @__PURE__ */ jsx("span", {
				className: "dc-field-h",
				children: hint
			}),
			error && /* @__PURE__ */ jsx("span", {
				className: "dc-field-e",
				role: "alert",
				children: error
			})
		]
	});
}
var TextInput = forwardRef(function TextInput({ className, ...p }, ref) {
	return /* @__PURE__ */ jsx("input", {
		ref,
		className: cx("dc-input", className),
		...p
	});
});
var TextArea = forwardRef(function TextArea({ className, ...p }, ref) {
	return /* @__PURE__ */ jsx("textarea", {
		ref,
		className: cx("dc-input dc-textarea", className),
		...p
	});
});
function useFieldCheck(ref, test) {
	const [bad, setBad] = useState(false);
	return {
		bad,
		onInvalid: (e) => {
			const el = e.currentTarget;
			if (el.validity.valueMissing) el.setCustomValidity(test(el.value));
			setBad(true);
		},
		ok: () => {
			const el = ref.current;
			if (!el) return true;
			const why = test(el.value);
			el.setCustomValidity(why);
			if (why) el.reportValidity();
			return !why;
		},
		changed: (el, v = el.value) => {
			el.setCustomValidity(v ? test(v) : "");
			if (bad && !test(v)) setBad(false);
		}
	};
}
function SelectBox({ className, children, ...p }) {
	return /* @__PURE__ */ jsxs("span", {
		className: cx("dc-select", className),
		children: [/* @__PURE__ */ jsx("select", {
			...p,
			children
		}), /* @__PURE__ */ jsx(Icon, {
			name: "down",
			size: 15
		})]
	});
}
var SearchField = forwardRef(function SearchField({ className, ...p }, ref) {
	return /* @__PURE__ */ jsxs("span", {
		className: cx("dc-search", className),
		children: [/* @__PURE__ */ jsx(Icon, {
			name: "search",
			size: 17
		}), /* @__PURE__ */ jsx("input", {
			ref,
			type: "search",
			...p
		})]
	});
});
function Switch({ checked, onChange, label, disabled, className }) {
	return /* @__PURE__ */ jsxs("label", {
		className: cx("dc-switch", className),
		children: [
			/* @__PURE__ */ jsx("input", {
				type: "checkbox",
				role: "switch",
				checked,
				disabled,
				onChange: (e) => onChange(e.target.checked)
			}),
			/* @__PURE__ */ jsx("span", {
				className: "dc-switch-t",
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ jsx("span", { children: label })
		]
	});
}
function Confidence({ level }) {
	const n = level === "high" ? 3 : level === "medium" ? 2 : 1;
	return /* @__PURE__ */ jsxs("span", {
		className: cx("dc-conf", `dc-conf-${level}`),
		title: `${level} confidence`,
		children: [/* @__PURE__ */ jsx("span", {
			className: "dc-conf-bars",
			"aria-hidden": "true",
			children: [
				1,
				2,
				3
			].map((i) => /* @__PURE__ */ jsx("i", { className: i <= n ? "on" : "" }, i))
		}), /* @__PURE__ */ jsxs("span", { children: [level, " confidence"] })]
	});
}
var Dot = () => /* @__PURE__ */ jsx("span", {
	className: "dc-dot",
	"aria-hidden": "true",
	children: "·"
});
// src/shared.tsx
var FACT = "Demo only. Not FDA-cleared. Not for clinical decisions.";
var DISCLAIMER = "For dentist review only. Not a diagnosis. Not medical advice.";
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
function useWidth(ref) {
	const [w, setW] = useState(0);
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		const read = () => setW(el.getBoundingClientRect().width);
		read();
		if (typeof ResizeObserver === "undefined") return;
		const ro = new ResizeObserver(read);
		ro.observe(el);
		return () => ro.disconnect();
	}, [ref]);
	return w;
}
function toothLabel(t) {
	if (!t.tooth) return "General";
	return t.tooth_universal ? `#${t.tooth_universal} (FDI ${t.tooth})` : `FDI ${t.tooth}`;
}
var Tooth = ({ t }) => !t.tooth ? /* @__PURE__ */ jsx("span", {
	className: "dc-tooth",
	children: "General"
}) : t.tooth_universal ? /* @__PURE__ */ jsxs("span", {
	className: "dc-tooth",
	children: [
		"#",
		t.tooth_universal,
		" ",
		/* @__PURE__ */ jsxs("small", { children: [
			"(FDI ",
			t.tooth,
			")"
		] })
	]
}) : /* @__PURE__ */ jsxs("span", {
	className: "dc-tooth",
	children: ["FDI ", t.tooth]
});
var TZ = "America/Los_Angeles";
var asDate = (d) => new Date(d.length === 10 ? `${d}T12:00:00Z` : d);
var zoneOf = (d) => d.length === 10 ? "UTC" : TZ;
var fmtDate = (d) => asDate(d).toLocaleDateString("en-US", {
	weekday: "short",
	month: "short",
	day: "numeric",
	timeZone: zoneOf(d)
});
var fmtTime = (d) => new Date(d).toLocaleTimeString("en-US", {
	hour: "numeric",
	minute: "2-digit",
	timeZone: TZ
}).replace(/\s/g, " ");
var fmtLong = (d) => asDate(d).toLocaleDateString("en-US", {
	weekday: "long",
	month: "long",
	day: "numeric",
	timeZone: zoneOf(d)
});
var fmtShort = (d) => asDate(d).toLocaleDateString("en-US", {
	month: "short",
	day: "numeric",
	timeZone: zoneOf(d)
});
var fmtWhen = (d) => !d ? "" : d.length === 10 ? fmtDate(d) : `${fmtDate(d)} ${fmtTime(d)}`;
var addDays = (day, n) => {
	const x = /* @__PURE__ */ new Date(`${day}T12:00:00Z`);
	x.setUTCDate(x.getUTCDate() + n);
	return x.toISOString().slice(0, 10);
};
var money = (n) => n.toLocaleString("en-US", {
	style: "currency",
	currency: "USD"
});
var cleanName = (n) => n.replace(" (SYNTHETIC)", "");
var nameOf = (people, id) => {
	const p = people.find((x) => x.id === id);
	return p ? cleanName(p.name) : id ?? "";
};
var ROLE_LABEL = {
	dentist: "Dentist",
	hygienist: "Hygienist",
	front_desk: "Front desk",
	office_manager: "Office manager"
};
var roleLabel = (r) => ROLE_LABEL[r] ?? r.replace(/_/g, " ");
var toneOf = (people, id) => people.find((p) => p.id === id)?.color;
var SHAPE = {
	healthy: "ring",
	watch: "half",
	treat: "diamond",
	done: "disc",
	existing: "disc",
	completed: "disc",
	planned: "diamond",
	draft: "dash",
	accepted: "check",
	rejected: "x",
	queued: "dash",
	running: "dash",
	saving: "dash",
	succeeded: "check",
	failed: "x",
	cancelled: "x"
};
var STATUS_TONE = {
	healthy: "muted",
	watch: "warn",
	treat: "treat",
	planned: "treat",
	done: "done",
	existing: "done",
	completed: "done",
	draft: "ai",
	accepted: "ok",
	rejected: "muted",
	queued: "ai",
	running: "ai",
	saving: "ai",
	succeeded: "ok",
	failed: "alert",
	cancelled: "muted"
};
function Shape({ s, size = 12 }) {
	const k = SHAPE[s] ?? "dot";
	return /* @__PURE__ */ jsxs("svg", {
		className: `dc-shape dc-shape-${k}`,
		viewBox: "0 0 12 12",
		width: size,
		height: size,
		"aria-hidden": "true",
		focusable: "false",
		children: [
			k === "ring" && /* @__PURE__ */ jsx("circle", {
				cx: "6",
				cy: "6",
				r: "4.2",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.6"
			}),
			k === "half" && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("circle", {
				cx: "6",
				cy: "6",
				r: "4.2",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.6"
			}), /* @__PURE__ */ jsx("path", {
				d: "M6 1.8a4.2 4.2 0 0 1 0 8.4z",
				fill: "currentColor"
			})] }),
			k === "diamond" && /* @__PURE__ */ jsx("path", {
				d: "M6 1l5 5l-5 5l-5-5z",
				fill: "currentColor"
			}),
			k === "disc" && /* @__PURE__ */ jsx("circle", {
				cx: "6",
				cy: "6",
				r: "4.6",
				fill: "currentColor"
			}),
			k === "dash" && /* @__PURE__ */ jsx("circle", {
				cx: "6",
				cy: "6",
				r: "4.2",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.6",
				strokeDasharray: "2.2 1.8"
			}),
			k === "check" && /* @__PURE__ */ jsx("path", {
				d: "M2 6.4l2.6 2.6L10 3.4",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "2",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			}),
			k === "x" && /* @__PURE__ */ jsx("path", {
				d: "M3 3l6 6M9 3l-6 6",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "2",
				strokeLinecap: "round"
			}),
			k === "dot" && /* @__PURE__ */ jsx("circle", {
				cx: "6",
				cy: "6",
				r: "3",
				fill: "currentColor"
			})
		]
	});
}
function Status({ s, label, className }) {
	const tone = STATUS_TONE[s] ?? "neutral";
	return /* @__PURE__ */ jsxs("span", {
		className: cx("dc-st", `dc-st-${s}`, "dc-chip", `dc-tone-${tone}`, (s === "draft" || LIVE.includes(s)) && "is-dashed", className),
		children: [/* @__PURE__ */ jsx(Shape, { s }), /* @__PURE__ */ jsx("span", { children: label ?? s.replace(/_/g, " ") })]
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
		className: "dc-actions",
		children: /* @__PURE__ */ jsx(Button, {
			icon: "external",
			onClick: () => nav("/apps/library"),
			children: label
		})
	});
}
function FactLine({ compact, className }) {
	return /* @__PURE__ */ jsxs("div", {
		className: cx("dc-fact", compact && "dc-fact-sm", className),
		role: "note",
		children: [
			/* @__PURE__ */ jsx(Icon, {
				name: "shield",
				size: 14
			}),
			/* @__PURE__ */ jsx("span", {
				className: "dc-fact-k",
				children: "FACT LABEL"
			}),
			" ",
			/* @__PURE__ */ jsx("span", { children: FACT })
		]
	});
}
var DemoRoles = ({ id }) => /* @__PURE__ */ jsx("span", {
	id,
	className: "dc-demo-roles",
	children: DEMO_ROLES
});
function Loading({ rows = 4, image, label = "Loading" }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-loading",
		"aria-busy": "true",
		"aria-label": label,
		role: "status",
		children: [image && /* @__PURE__ */ jsx("div", { className: "dc-sk dc-sk-img" }), Array.from({ length: rows }, (_, i) => /* @__PURE__ */ jsx("div", {
			className: "dc-sk dc-sk-row",
			style: { opacity: 1 - i * .12 }
		}, i))]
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
function ErrorCard({ e, retry, title }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-panel dc-error dc-errcard",
		role: "alert",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dc-errcard-h",
			children: [/* @__PURE__ */ jsx("span", {
				className: "dc-errcard-i",
				children: /* @__PURE__ */ jsx(Icon, {
					name: "alert",
					size: 18
				})
			}), /* @__PURE__ */ jsxs("div", {
				className: "dc-stack dc-errcard-b",
				children: [
					title && /* @__PURE__ */ jsx("div", {
						className: "dc-h3",
						children: title
					}),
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
					})
				]
			})]
		}), /* @__PURE__ */ jsx("div", {
			className: "dc-actions",
			children: /* @__PURE__ */ jsx(Button, {
				icon: "refresh",
				onClick: retry,
				children: "Try again"
			})
		})]
	});
}
var UNSET = "The test-data folder is not set yet. Go to About → Settings → \"Test-data folder\", paste the full path, and press Save.";
var UnsetNote = ({ small }) => /* @__PURE__ */ jsxs("div", {
	className: `dc-unset-note${small ? " dc-unset-sm" : ""}`,
	role: "note",
	children: [
		/* @__PURE__ */ jsx(Icon, {
			name: "info",
			size: small ? 14 : 16
		}),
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
var base$2 = (p) => p.split(/[\\/]/).pop() || p;
function plainPaths(md) {
	return md.replace(/`([^`\s]*[\\/][^`\s]*)`/g, (m, p) => /^[a-z][a-z0-9+.-]*:\/\//i.test(p) ? m : base$2(p)).replace(/(^|[\s(\[])((?:docs|test-data|dental-crew|reports|skills|backend|fixtures)\/[^\s`)\]]+)/g, (_m, pre, p) => pre + base$2(p));
}
function ErrText({ e }) {
	if (e.code === "test_data_root_unset") return /* @__PURE__ */ jsxs("div", {
		className: "dc-inline-err dc-unset",
		role: "alert",
		children: [
			/* @__PURE__ */ jsx(Icon, {
				name: "alert",
				size: 15
			}),
			/* @__PURE__ */ jsx("span", { children: UNSET }),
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
			/* @__PURE__ */ jsx(Icon, {
				name: "alert",
				size: 15
			}),
			/* @__PURE__ */ jsx("span", { children: errText(e.code, e.message) }),
			" ",
			/* @__PURE__ */ jsx("code", {
				className: "dc-code",
				children: e.code
			})
		]
	});
}
function Empty({ title, sub, action, icon = "tooth" }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-empty",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "dc-empty-i",
				"aria-hidden": "true",
				children: /* @__PURE__ */ jsx(Icon, {
					name: icon,
					size: 22
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-empty-t",
				children: title
			}),
			sub && /* @__PURE__ */ jsx("div", {
				className: "dc-empty-s",
				children: sub
			}),
			action
		]
	});
}
function useLoad(fn, deps, opts) {
	const key = JSON.stringify(deps);
	const [state, set] = useState({ loading: true });
	const n = useRef(0);
	const reload = useCallback(() => {
		const id = ++n.current;
		set((s) => ({
			data: s.data,
			loading: true,
			key: s.key
		}));
		fn().then((data) => id === n.current && set({
			data,
			loading: false,
			key
		}), (e) => id === n.current && set({
			error: toApiError(e),
			loading: false,
			key
		}));
	}, deps);
	useEffect(reload, [reload]);
	const stale = !opts?.keep && state.key !== void 0 && state.key !== key;
	return {
		data: stale ? void 0 : state.data,
		error: stale ? void 0 : state.error,
		loading: stale || state.loading,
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
var AiTag = ({ label = "Draft · AI" }) => /* @__PURE__ */ jsxs("span", {
	className: "dc-ai-tag",
	children: [/* @__PURE__ */ jsx(Icon, {
		name: "sparkle",
		size: 13
	}), label]
});
function Decided({ state, by, at, people, reason }) {
	if (state !== "accepted" && state !== "rejected") return null;
	const ok = state === "accepted";
	return /* @__PURE__ */ jsxs("span", {
		className: cx("dc-decided", ok ? "is-ok" : "is-no"),
		children: [/* @__PURE__ */ jsx(Icon, {
			name: ok ? "check" : "x",
			size: 14
		}), /* @__PURE__ */ jsxs("span", { children: [
			ok ? "Accepted" : "Rejected",
			by ? ` by ${nameOf(people, by)}` : "",
			at ? ` ${fmtWhen(at)}` : "",
			reason ? ` · ${reason}` : ""
		] })]
	});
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
var STEPS = [
	["queued", "Queued"],
	["running", "Working"],
	["saving", "Saving"],
	["succeeded", "Draft ready"]
];
var secs = (r, now) => {
	const a = Date.parse(r.created_at), b = isLive(r) ? now : Date.parse(r.finished_at ?? "") || now;
	return Number.isNaN(a) ? null : Math.max(0, Math.round((b - a) / 1e3));
};
var runIcon = (s) => s === "succeeded" ? "check" : s === "failed" || s === "cancelled" ? "alert" : "sparkle";
function RunSteps({ state }) {
	const at = STEPS.findIndex(([s]) => s === state);
	return /* @__PURE__ */ jsx("ol", {
		className: "dc-steps",
		"aria-label": "Run steps",
		children: STEPS.map(([s, l], i) => /* @__PURE__ */ jsxs("li", {
			className: cx(at >= 0 && i < at && "on", i === at && (state === "succeeded" ? "on" : "now")),
			"aria-current": i === at ? "step" : void 0,
			children: [/* @__PURE__ */ jsx("i", { "aria-hidden": "true" }), l]
		}, s))
	});
}
function RunFlow({ action, body, label, sends, disabled, disabledReason, onDone, withQuestion, primaryClass, icon = "sparkle", size = "md" }) {
	const { api, user, rootOk, runs } = useApp();
	const [confirm, setConfirm] = useState(false);
	const [question, setQuestion] = useState("");
	const [err, setErr] = useState(null);
	const [now, setNow] = useState(Date.now());
	const qid = useId();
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
	const sendRef = useRef(null);
	useEffect(() => {
		if (confirm) sendRef.current?.focus();
	}, [confirm]);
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
		return /* @__PURE__ */ jsxs("div", {
			className: "dc-run",
			"data-run": run.id,
			"data-state": run.state,
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "dc-run-h",
					children: [/* @__PURE__ */ jsxs("span", {
						className: "dc-run-s",
						role: "status",
						children: [
							/* @__PURE__ */ jsxs("span", {
								className: "dc-sr",
								children: [ACTION_LABEL[action], ": "]
							}),
							live ? /* @__PURE__ */ jsx("span", {
								className: "dc-spin",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ jsx(Icon, {
								name: runIcon(run.state),
								size: 17
							}),
							STATE_TEXT[run.state]
						]
					}), /* @__PURE__ */ jsxs("span", {
						className: "dc-meta dc-num",
						children: [s === null ? "" : `${s} s · `, run.id]
					})]
				}),
				run.state !== "failed" && run.state !== "cancelled" && /* @__PURE__ */ jsx(RunSteps, { state: run.state }),
				live && /* @__PURE__ */ jsx("div", {
					className: "dc-progress",
					"aria-hidden": "true",
					children: /* @__PURE__ */ jsx("span", {})
				}),
				live && /* @__PURE__ */ jsx("p", {
					className: "dc-meta dc-run-keep",
					children: "You can open other screens. The run keeps going and shows here when you come back."
				}),
				run.state === "failed" && /* @__PURE__ */ jsxs("div", {
					className: "dc-inline-err",
					role: "alert",
					children: [
						/* @__PURE__ */ jsx(Icon, {
							name: "alert",
							size: 15
						}),
						/* @__PURE__ */ jsx("span", { children: errText(run.error?.code, run.error?.message) }),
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
					children: [/* @__PURE__ */ jsx(Icon, {
						name: "alert",
						size: 15
					}), /* @__PURE__ */ jsxs("span", { children: [errText(runs.error.code, runs.error.message), " Still checking…"] })]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "dc-actions",
					children: [
						live && /* @__PURE__ */ jsx(Button, {
							size: "sm",
							icon: "stop",
							onClick: cancel,
							children: "Cancel"
						}),
						run.state === "failed" && /* @__PURE__ */ jsx(Button, {
							size: "sm",
							icon: "refresh",
							onClick: () => {
								close();
								setConfirm(true);
							},
							children: "Try again"
						}),
						!live && /* @__PURE__ */ jsx(Button, {
							size: "sm",
							variant: "ghost",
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
			/* @__PURE__ */ jsx(Button, {
				variant: "ai",
				size,
				icon,
				className: primaryClass,
				disabled: disabled || !rootOk,
				onClick: () => setConfirm(true),
				children: label
			}),
			!rootOk && /* @__PURE__ */ jsx(UnsetNote, { small: true }),
			rootOk && disabled && disabledReason && /* @__PURE__ */ jsx("span", {
				className: "dc-meta",
				children: disabledReason
			}),
			err && /* @__PURE__ */ jsx(ErrText, { e: err })
		]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-run dc-run-confirm",
		"aria-live": "polite",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "dc-run-h",
				children: /* @__PURE__ */ jsxs("span", {
					className: "dc-run-s",
					role: "status",
					children: [/* @__PURE__ */ jsx(Icon, {
						name: "sparkle",
						size: 17
					}), label]
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-notice",
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "info",
					size: 16
				}), /* @__PURE__ */ jsx("span", { children: NOTICE })]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-meta",
				children: "What goes to Kiro:"
			}),
			/* @__PURE__ */ jsx("ul", {
				className: "dc-sends",
				children: sends.length ? sends.map((x) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("span", {
					className: "dc-num",
					children: x
				}) }, x)) : /* @__PURE__ */ jsx("li", { children: "none" })
			}),
			withQuestion && /* @__PURE__ */ jsxs("label", {
				className: "dc-field",
				htmlFor: qid,
				children: [/* @__PURE__ */ jsx("span", {
					className: "dc-field-l",
					children: "Question for Kiro (optional)"
				}), /* @__PURE__ */ jsx(TextInput, {
					id: qid,
					value: question,
					maxLength: 500,
					onChange: (e) => setQuestion(e.target.value),
					placeholder: "What should Kiro look at?"
				})]
			}),
			err && /* @__PURE__ */ jsx(ErrText, { e: err }),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-actions",
				children: [/* @__PURE__ */ jsx(Button, {
					ref: sendRef,
					variant: "ai",
					icon: "send",
					className: primaryClass,
					onClick: start,
					children: "Send to Kiro"
				}), /* @__PURE__ */ jsx(Button, {
					variant: "ghost",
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
function Decide({ onAccept, onReject, who = ["dentist"], wait = "Waiting for the dentist", reason, presets, acceptLabel = "Accept", rejectLabel = "Reject", size = "md", busy, about }) {
	const { user } = useApp();
	const [rej, setRej] = useState(false);
	const [why, setWhy] = useState("");
	const rid = useId();
	const boxRef = useRef(null);
	useEffect(() => {
		if (rej) boxRef.current?.focus();
	}, [rej]);
	if (!who.includes(user.role)) return /* @__PURE__ */ jsxs("span", {
		className: "dc-wait",
		children: [/* @__PURE__ */ jsx(Icon, {
			name: "clock",
			size: 15
		}), wait]
	});
	const name = (label) => about ? `${label}: ${about}` : void 0;
	const key = (e) => {
		if (e.nativeEvent.isComposing || e.keyCode === 229) return;
		if (e.key === "Escape") setRej(false);
		if (e.key === "Enter") {
			e.preventDefault();
			onReject(why);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: cx("dc-decide", rej && "is-rejecting"),
		children: [!rej ? /* @__PURE__ */ jsxs("div", {
			className: "dc-decide-b",
			children: [/* @__PURE__ */ jsx(Button, {
				variant: "primary",
				size,
				icon: "check",
				busy,
				onClick: onAccept,
				"aria-label": name(acceptLabel),
				children: acceptLabel
			}), /* @__PURE__ */ jsx(Button, {
				variant: "secondary",
				size,
				icon: "x",
				busy,
				onClick: () => reason ? setRej(true) : onReject(),
				"aria-label": name(rejectLabel),
				children: rejectLabel
			})]
		}) : /* @__PURE__ */ jsxs("div", {
			className: "dc-decide-why",
			children: [
				presets && presets.length > 0 && /* @__PURE__ */ jsx("div", {
					className: "dc-presets",
					role: "group",
					"aria-label": "Common reasons",
					children: presets.map((p) => /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "dc-preset",
						"aria-pressed": why === p,
						onClick: () => setWhy(why === p ? "" : p),
						children: p
					}, p))
				}),
				/* @__PURE__ */ jsx("label", {
					className: "dc-sr",
					htmlFor: rid,
					children: about ? `Reason for rejecting ${about} (optional)` : "Reason (optional)"
				}),
				/* @__PURE__ */ jsx(TextInput, {
					ref: boxRef,
					id: rid,
					placeholder: "Reason (optional)",
					value: why,
					maxLength: 500,
					onChange: (e) => setWhy(e.target.value),
					onKeyDown: key
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "dc-decide-b",
					children: [/* @__PURE__ */ jsx(Button, {
						variant: "danger",
						size,
						icon: "x",
						busy,
						onClick: () => onReject(why),
						"aria-label": name(rejectLabel),
						children: rejectLabel
					}), /* @__PURE__ */ jsx(Button, {
						variant: "ghost",
						size,
						onClick: () => setRej(false),
						children: "Back"
					})]
				})
			]
		}), /* @__PURE__ */ jsx(DemoRoles, {})]
	});
}
// src/styles.ts
var CORE_CSS = `
.dc-root{
 --dc-font:"Atkinson Hyperlegible Next","Atkinson Hyperlegible",system-ui,-apple-system,"Segoe UI",sans-serif;
 --dc-num:"Atkinson Hyperlegible Mono",ui-monospace,"SF Mono",Menlo,monospace;
 --dc-bg:var(--bg,#f6f7f9);--dc-surface:var(--card,#ffffff);--dc-sunk:var(--bg-accent,#f1f3f5);--dc-raised:var(--bg-elevated,#ffffff);
 --dc-hover:var(--bg-hover,#eef0f3);--dc-text:var(--text-strong,var(--text,#16181d));--dc-body:var(--text,#2d3139);--dc-muted:var(--muted,#5e6572);
 --dc-line:var(--border,#e2e5ea);--dc-line-strong:var(--border-strong,#cdd2d9);
 /* Field edges need 3:1 against the page (WCAG 1.4.11). Line colors are decoration and sit near 1.5:1, so fields mix
    their edge from the muted text color. It follows the theme and the host because both tokens do. */
 --dc-field-line:color-mix(in oklab,var(--dc-muted) 75%,var(--dc-surface));
 --dc-shadow-sm:var(--shadow-sm,0 1px 2px #0000000f);--dc-shadow-md:var(--shadow-md,0 4px 14px #00000014,0 0 0 1px #0000000a);--dc-shadow-lg:var(--shadow-lg,0 14px 34px #00000024);
 --dc-brand:#0b6e66;--dc-brand-strong:#095a53;--dc-brand-fg:#ffffff;--dc-brand-soft:#e4f3f1;--dc-brand-line:#9fd3cc;
 --dc-alert:#b42318;--dc-alert-bg:#fef1f0;--dc-alert-line:#f3bdb7;
 --dc-ai:#5b3fd6;--dc-ai-bg:#f3f0ff;--dc-ai-line:#c3b6f7;
 --dc-ok:#0a7545;--dc-ok-bg:#eaf8f0;--dc-ok-line:#a6e0c0;
 --dc-warn:#a35200;--dc-warn-bg:#fff6e5;--dc-warn-line:#f3cf8a;
 --dc-treat:#c2410c;--dc-treat-bg:#fff1e8;--dc-treat-line:#f6c0a0;
 --dc-done:#1d4fd7;--dc-done-bg:#edf2ff;--dc-done-line:#b4c6fb;
 --dc-info:#0b6584;--dc-info-bg:#e9f6fb;--dc-info-line:#a9d9ea;
 --dc-p-teal:#0e8f84;--dc-p-violet:#a21caf;--dc-p-amber:#b45309;--dc-p-grey:#6b7280;
 --dc-demo-bg:#fff7e0;--dc-demo-fg:#5c4300;--dc-demo-line:#f0d58a;
 --dc-viewer:#0b0d10;--dc-viewer-2:#16191e;--dc-viewer-line:#2a2f37;--dc-viewer-text:#e7e9ee;
 --dc-r-sm:6px;--dc-r-md:10px;--dc-r-lg:14px;
 --dc-fs-xs:.75rem;--dc-fs-sm:.8125rem;--dc-fs-md:.9375rem;--dc-fs-lg:1.0625rem;--dc-fs-xl:1.25rem;--dc-fs-2xl:1.625rem;
 --dc-pad:clamp(12px,2.2vw,28px);
 --dc-edge-x:max(var(--dc-pad),calc((100% - 1600px) / 2 + var(--dc-pad)));
 font-family:var(--dc-font);font-size:var(--dc-fs-md);line-height:1.5;color:var(--dc-body);background:var(--dc-bg);
 -webkit-font-smoothing:antialiased;font-synthesis-weight:none;font-size-adjust:from-font;
 min-height:100%;flex:1 0 auto;display:flex;flex-direction:column;position:relative;isolation:isolate;overflow-x:clip;color-scheme:light}
/* The dashboard mounts the page in main#main-content, a scrolling flex column. flex:1 0 auto fills that pane and
   never shrinks: with min-height:100vh and the default flex-shrink the page box stopped one screen down, so the
   footer sat mid-page, the content ran past it and the top bar scrolled away. */
.dc-root.dc-dark{color-scheme:dark;
 --dc-bg:var(--bg,#101216);--dc-surface:var(--card,#171a20);--dc-sunk:var(--bg-accent,#13161b);--dc-raised:var(--bg-elevated,#1d2128);--dc-hover:var(--bg-hover,#242933);
 --dc-text:var(--text-strong,#f4f5f7);--dc-body:var(--text,#d9dce2);--dc-muted:var(--muted,#9aa1ad);--dc-line:var(--border,#2a2f38);--dc-line-strong:var(--border-strong,#3a404b);
 --dc-brand:#3cc7b6;--dc-brand-strong:#5fd8c9;--dc-brand-fg:#03201d;--dc-brand-soft:#0f2b28;--dc-brand-line:#1f5e57;
 --dc-alert:#ff8f80;--dc-alert-bg:#3a1714;--dc-alert-line:#7d2d25;
 --dc-ai:#b6a3ff;--dc-ai-bg:#231c3d;--dc-ai-line:#5544a3;
 --dc-ok:#5dd39b;--dc-ok-bg:#0f2a1d;--dc-ok-line:#236b48;
 --dc-warn:#f6b94c;--dc-warn-bg:#2e2310;--dc-warn-line:#6f5520;
 --dc-treat:#ff9a62;--dc-treat-bg:#33190c;--dc-treat-line:#7a3b1b;
 --dc-done:#93b0ff;--dc-done-bg:#17223f;--dc-done-line:#344d8f;
 --dc-info:#6fd0ee;--dc-info-bg:#0f2731;--dc-info-line:#245a6c;
 --dc-p-teal:#3cc7b6;--dc-p-violet:#e879f9;--dc-p-amber:#f6b94c;--dc-p-grey:#9aa1ad;
 --dc-demo-bg:#2b2410;--dc-demo-fg:#f7dc8f;--dc-demo-line:#5d4c1a}
.dc-root *,.dc-root *::before,.dc-root *::after{box-sizing:border-box}
.dc-root :where(h1,h2,h3,h4,p,ul,ol,figure,dl,dd){margin:0}
.dc-root :where(ul,ol){padding:0;list-style:none}
.dc-root :where(button,input,select,textarea){font:inherit;color:inherit}
.dc-root :where(a){color:var(--dc-brand);text-underline-offset:2px}
.dc-root :where(a):hover{color:var(--dc-brand-strong)}
.dc-root :focus-visible{outline:2px solid var(--dc-brand);outline-offset:2px;border-radius:4px}
.dc-root ::selection{background:color-mix(in oklab,var(--dc-brand) 26%,transparent)}
.dc-num,.dc-tooth,.dc-time,.dc-money,.dc-id{font-family:var(--dc-num);font-variant-numeric:tabular-nums slashed-zero;letter-spacing:-.01em;word-spacing:-.25em}
.dc-id{font-size:.92em;color:var(--dc-muted)}
.dc-tooth{font-weight:700;color:var(--dc-text);white-space:nowrap}
.dc-tooth small{font-weight:500;color:var(--dc-muted);font-size:.86em}
.dc-icon{flex:none;display:block}
.dc-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.dc-dot{color:var(--dc-muted);padding:0 .15em}
.dc-h1{font-size:var(--dc-fs-2xl);line-height:1.2;font-weight:700;color:var(--dc-text);letter-spacing:-.015em;text-wrap:balance}
.dc-h2{font-size:var(--dc-fs-lg);line-height:1.3;font-weight:700;color:var(--dc-text);letter-spacing:-.005em}
.dc-h3{font-size:var(--dc-fs-md);line-height:1.3;font-weight:700;color:var(--dc-text)}
.dc-eyebrow{font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--dc-muted)}
.dc-muted{color:var(--dc-muted)}
.dc-meta{color:var(--dc-muted);font-size:var(--dc-fs-sm)}
.dc-small{font-size:var(--dc-fs-sm)}
.dc-strong{color:var(--dc-text);font-weight:700}
.dc-pre{white-space:pre-wrap;overflow-wrap:anywhere}

/* --- shell --- */
/* One sticky row: the header sticks, the demo strip scrolls away (no stacked sticky bars). */
.dc-top{display:contents}
.dc-demo{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:center;justify-content:space-between;
 padding:5px var(--dc-edge-x);background:var(--dc-demo-bg);color:var(--dc-demo-fg);border-bottom:1px solid var(--dc-demo-line);font-size:var(--dc-fs-xs);line-height:1.35}
.dc-synth{display:inline-flex;flex-wrap:wrap;gap:2px 6px;align-items:center;min-width:0}
.dc-synth strong{letter-spacing:.06em;white-space:nowrap}
.dc-fact-k{white-space:nowrap}
.dc-demo .dc-fact{background:none;border:0;padding:0;color:inherit}
.dc-head{position:sticky;top:0;z-index:30;background:color-mix(in oklab,var(--dc-surface) 94%,transparent);backdrop-filter:saturate(1.4) blur(8px);
 border-bottom:1px solid var(--dc-line);container:dc-head/inline-size}
.dc-head-in{display:flex;align-items:center;gap:12px;padding:0 var(--dc-pad);min-height:56px;max-width:1600px;margin:0 auto}
.dc-brand{display:flex;align-items:center;gap:9px;color:var(--dc-text);text-decoration:none!important;flex:none;padding:6px 0}
.dc-brand-mark{width:30px;height:30px;border-radius:9px;background:var(--dc-brand);color:var(--dc-brand-fg);display:grid;place-items:center}
.dc-brand-t{display:flex;flex-direction:column;line-height:1.1}
.dc-brand-t b{font-size:var(--dc-fs-md);letter-spacing:-.01em;color:var(--dc-text)}
.dc-brand-t span{font-size:var(--dc-fs-xs);color:var(--dc-muted);max-width:30ch;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-nav{display:flex;align-items:stretch;gap:2px;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none;align-self:stretch;margin-left:12px}
.dc-nav::-webkit-scrollbar{display:none}
.dc-nav a{position:relative;display:flex;align-items:center;gap:7px;padding:0 12px;color:var(--dc-muted);text-decoration:none;font-weight:600;font-size:var(--dc-fs-sm);white-space:nowrap;border-radius:8px 8px 0 0}
.dc-nav a:hover{color:var(--dc-text);background:var(--dc-hover)}
.dc-nav a[aria-current=page]{color:var(--dc-text)}
.dc-nav a[aria-current=page]::after{content:"";position:absolute;inset:auto 10px 0;border-bottom:3px solid var(--dc-brand);border-radius:3px 3px 0 0}
.dc-nav a[aria-current=page] .dc-icon{color:var(--dc-brand)}
.dc-head-tools{display:flex;align-items:center;gap:8px;flex:none}
.dc-me{position:relative}
.dc-me-b{display:flex;align-items:center;gap:8px;border:1px solid var(--dc-line);background:var(--dc-surface);border-radius:999px;padding:3px 10px 3px 3px;cursor:pointer;min-height:38px;max-width:240px}
.dc-me-b:hover{border-color:var(--dc-line-strong)}
.dc-me-t{display:flex;flex-direction:column;line-height:1.15;text-align:left;min-width:0}
.dc-me-t b{font-size:var(--dc-fs-sm);color:var(--dc-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-me-t span{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:40;min-width:270px;background:var(--dc-raised);border:1px solid var(--dc-line);border-radius:var(--dc-r-md);box-shadow:var(--dc-shadow-lg);padding:6px}
.dc-menu-h{padding:8px 10px 4px;font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted)}
.dc-menu-i{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border:0;background:none;border-radius:8px;cursor:pointer;text-align:left;color:var(--dc-body);text-decoration:none;min-height:40px}
.dc-menu-i:hover,.dc-menu-i:focus-visible{background:var(--dc-hover);color:var(--dc-text)}
.dc-menu-i[aria-checked=true]{background:var(--dc-brand-soft);color:var(--dc-text)}
.dc-menu-i small{display:block;color:var(--dc-muted);font-size:var(--dc-fs-xs)}
.dc-menu-sep{height:1px;border:0;background:var(--dc-line);margin:6px 4px}
.dc-menu-note{padding:6px 10px 8px;font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-degraded{display:flex;gap:10px;align-items:flex-start;padding:10px var(--dc-edge-x);background:var(--dc-alert-bg);color:var(--dc-text);border-bottom:1px solid var(--dc-alert-line);font-size:var(--dc-fs-sm)}
.dc-degraded .dc-icon{color:var(--dc-alert);margin-top:2px}
.dc-body{flex:1 0 auto;display:flex;width:100%;max-width:1600px;margin:0 auto}
.dc-main{flex:1;min-width:0;padding:var(--dc-pad);padding-bottom:40px;display:flex;flex-direction:column;gap:20px;container:dc-main/inline-size}
/* main takes focus after a screen change (index.tsx); it is not a control, so it draws no ring. */
.dc-main:focus{outline:none}
.dc-foot{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;padding:14px var(--dc-edge-x) 22px;border-top:1px solid var(--dc-line);font-size:var(--dc-fs-xs);color:var(--dc-muted);width:100%}
.dc-foot a{color:var(--dc-muted)}
.dc-mockchip{background:var(--dc-warn-bg);color:var(--dc-warn);border:1px solid var(--dc-warn-line);border-radius:999px;padding:1px 9px;font-weight:700}
.dc-bottom,.dc-sheet{display:none}
.dc-fab{display:none}

/* Ask Kiro drawer: docked beside the page when the app is wide, a modal pop-up over it when narrow. */
.dc-asst{display:none;flex:none;width:380px;border-left:1px solid var(--dc-line);background:var(--dc-surface);color:var(--dc-body);position:sticky;top:var(--dc-top-h,86px);align-self:flex-start;
 max-height:calc(100dvh - var(--dc-top-h,86px));overflow:auto;flex-direction:column;overscroll-behavior:contain}
.dc-asst.open{display:flex}
.dc-asst:popover-open{position:fixed;inset:0 0 0 auto;align-self:stretch;margin:0;width:min(420px,100%);height:auto;max-height:none;padding:0;border:0;border-left:1px solid var(--dc-line);box-shadow:var(--dc-shadow-lg)}
.dc-asst::backdrop{background:#0006}
.dc-asst-h{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 16px;border-bottom:1px solid var(--dc-line);position:sticky;top:0;background:var(--dc-surface);z-index:1}
.dc-asst-h h2{display:flex;align-items:center;gap:8px;margin:0}
.dc-asst-h .dc-icon{color:var(--dc-ai)}
.dc-asst-b{display:flex;flex-direction:column;gap:12px;padding:14px 16px 20px}

/* --- primitives --- */
.dc-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid var(--dc-line-strong);background:var(--dc-surface);color:var(--dc-text);
 border-radius:9px;padding:7px 14px;min-height:38px;font-weight:600;font-size:var(--dc-fs-sm);line-height:1.2;cursor:pointer;white-space:nowrap;text-decoration:none;
 transition:background-color .12s,border-color .12s,color .12s,box-shadow .12s}
.dc-btn:hover{background:var(--dc-hover);border-color:var(--dc-line-strong)}
.dc-btn:active{transform:translateY(.5px)}
.dc-btn:disabled,.dc-btn[aria-disabled=true]{opacity:.55;cursor:not-allowed;transform:none}
.dc-btn-sm{min-height:32px;padding:5px 10px;font-size:var(--dc-fs-xs);border-radius:8px;gap:5px}
.dc-btn-lg{min-height:46px;padding:10px 20px;font-size:var(--dc-fs-md);border-radius:11px}
.dc-btn-primary{background:var(--dc-brand);border-color:var(--dc-brand);color:var(--dc-brand-fg)}
.dc-btn-primary:hover{background:var(--dc-brand-strong);border-color:var(--dc-brand-strong);color:var(--dc-brand-fg)}
.dc-btn-ai{background:var(--dc-ai);border-color:var(--dc-ai);color:#fff}
.dc-dark .dc-btn-ai{color:#160f33}
.dc-btn-ai:hover{background:color-mix(in oklab,var(--dc-ai) 86%,black);border-color:transparent}
.dc-dark .dc-btn-ai:hover{background:color-mix(in oklab,var(--dc-ai) 86%,white)}
.dc-btn-danger{color:var(--dc-alert);border-color:var(--dc-alert-line);background:var(--dc-surface)}
.dc-btn-danger:hover{background:var(--dc-alert-bg);border-color:var(--dc-alert)}
.dc-btn-ghost{border-color:transparent;background:transparent;color:var(--dc-body)}
.dc-btn-ghost:hover{background:var(--dc-hover);border-color:transparent;color:var(--dc-text)}
.dc-btn-quiet{border-color:transparent;background:var(--dc-sunk);color:var(--dc-text)}
.dc-btn-icon{padding:7px;min-width:38px}
.dc-btn-icon.dc-btn-sm{padding:5px;min-width:32px}
.dc-btn-l{min-width:0;overflow:hidden;text-overflow:ellipsis}
.dc-spin{width:15px;height:15px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:dc-rot .8s linear infinite;flex:none}
/* Reduced motion slows the spinner instead of stopping it, so it still says work is going on. */
@media (prefers-reduced-motion:reduce){.dc-spin{animation-duration:3s}}
@keyframes dc-rot{to{transform:rotate(360deg)}}
.dc-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.dc-chip{display:inline-flex;align-items:center;gap:5px;max-width:100%;border:1px solid var(--dc-line);background:var(--dc-sunk);color:var(--dc-body);
 border-radius:999px;padding:2px 9px;font-size:var(--dc-fs-xs);font-weight:600;line-height:1.45;white-space:nowrap}
.dc-chip>span{overflow:hidden;text-overflow:ellipsis}
.dc-chip.is-dashed{border-style:dashed}
.dc-tone-alert{background:var(--dc-alert-bg);color:var(--dc-alert);border-color:var(--dc-alert-line)}
.dc-tone-ai{background:var(--dc-ai-bg);color:var(--dc-ai);border-color:var(--dc-ai-line)}
.dc-tone-ok{background:var(--dc-ok-bg);color:var(--dc-ok);border-color:var(--dc-ok-line)}
.dc-tone-warn{background:var(--dc-warn-bg);color:var(--dc-warn);border-color:var(--dc-warn-line)}
.dc-tone-treat{background:var(--dc-treat-bg);color:var(--dc-treat);border-color:var(--dc-treat-line)}
.dc-tone-done{background:var(--dc-done-bg);color:var(--dc-done);border-color:var(--dc-done-line)}
.dc-tone-info{background:var(--dc-info-bg);color:var(--dc-info);border-color:var(--dc-info-line)}
.dc-tone-accent{background:var(--dc-brand-soft);color:var(--dc-brand);border-color:var(--dc-brand-line)}
.dc-tone-muted{background:transparent;color:var(--dc-muted);border-color:var(--dc-line)}
.dc-chip.is-solid.dc-tone-alert{background:var(--dc-alert);color:#fff;border-color:var(--dc-alert)}
.dc-dark .dc-chip.is-solid.dc-tone-alert{color:#2a0905}
.dc-count{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 6px;border-radius:999px;font-size:.6875rem;font-weight:700;font-family:var(--dc-num);
 background:var(--dc-sunk);color:var(--dc-text);border:1px solid var(--dc-line)}
.dc-panel{background:var(--dc-surface);border:1px solid var(--dc-line);border-radius:var(--dc-r-lg);padding:18px;min-width:0;display:flex;flex-direction:column;gap:14px;box-shadow:var(--dc-shadow-sm)}
.dc-panel.is-flush{padding:0;gap:0;overflow:hidden}
.dc-panel.is-flush>.dc-panel-h{padding:16px 18px 12px}
.dc-panel-h{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:8px 12px}
.dc-panel-t{display:flex;gap:10px;align-items:flex-start;min-width:0}
.dc-panel-i{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:var(--dc-sunk);color:var(--dc-muted);flex:none;margin-top:-3px}
.dc-panel-sub{font-size:var(--dc-fs-sm);color:var(--dc-muted);margin-top:2px}
.dc-panel-a{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.dc-ptitle{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:flex-end;justify-content:space-between}
.dc-ptitle-main{min-width:0;display:flex;flex-direction:column;gap:4px}
.dc-ptitle-sub{color:var(--dc-muted);font-size:var(--dc-fs-sm)}
.dc-ptitle-a{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.dc-seg{display:inline-flex;gap:2px;padding:3px;border-radius:11px;background:var(--dc-sunk);border:1px solid var(--dc-line);width:fit-content;max-width:100%;overflow-x:auto;scrollbar-width:none}
.dc-seg::-webkit-scrollbar{display:none}
.dc-seg-b{display:inline-flex;align-items:center;gap:6px;border:1px solid transparent;background:none;border-radius:8px;padding:5px 12px;min-height:32px;cursor:pointer;color:var(--dc-muted);font-weight:600;font-size:var(--dc-fs-sm);white-space:nowrap;flex:none}
.dc-seg-b:hover{color:var(--dc-text)}
.dc-seg-b[aria-checked=true]{background:var(--dc-surface);color:var(--dc-text);border-color:var(--dc-line-strong);box-shadow:var(--dc-shadow-sm)}
.dc-seg-b:disabled{opacity:.5;cursor:not-allowed}
.dc-seg-sm .dc-seg-b{min-height:28px;padding:3px 10px;font-size:var(--dc-fs-xs)}
.dc-seg-n{font-family:var(--dc-num);font-size:.6875rem;color:var(--dc-muted)}
.dc-subnav{border-bottom:1px solid var(--dc-line);min-width:0}
.dc-subnav-row{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;scroll-padding-inline:24px}
.dc-subnav-row::-webkit-scrollbar{display:none}
.dc-subnav-a{position:relative;display:inline-flex;align-items:center;gap:7px;padding:10px 12px 12px;color:var(--dc-muted);text-decoration:none;font-weight:600;font-size:var(--dc-fs-sm);white-space:nowrap;flex:none;min-height:44px}
.dc-subnav-a:hover{color:var(--dc-text)}
.dc-subnav-a[aria-current=page]{color:var(--dc-text)}
.dc-subnav-a[aria-current=page]::after{content:"";position:absolute;inset:auto 8px -1px;border-bottom:3px solid var(--dc-brand);border-radius:3px 3px 0 0}
.dc-avatar{display:inline-grid;place-items:center;border-radius:50%;background:var(--dc-sunk);color:var(--dc-text);font-weight:700;flex:none;border:1px solid var(--dc-line);font-size:var(--dc-fs-xs);width:32px;height:32px;letter-spacing:.02em}
.dc-avatar-sm{width:24px;height:24px;font-size:.625rem}
.dc-avatar-lg{width:52px;height:52px;font-size:var(--dc-fs-lg)}
.dc-avatar.dc-prov-teal{background:color-mix(in oklab,var(--dc-p-teal) 16%,var(--dc-surface));border-color:color-mix(in oklab,var(--dc-p-teal) 40%,transparent)}
.dc-avatar.dc-prov-violet{background:color-mix(in oklab,var(--dc-p-violet) 14%,var(--dc-surface));border-color:color-mix(in oklab,var(--dc-p-violet) 40%,transparent)}
.dc-avatar.dc-prov-amber{background:color-mix(in oklab,var(--dc-p-amber) 16%,var(--dc-surface));border-color:color-mix(in oklab,var(--dc-p-amber) 40%,transparent)}
.dc-pdot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--dc-p-grey);flex:none}
.dc-pdot.dc-prov-teal{background:var(--dc-p-teal)}.dc-pdot.dc-prov-violet{background:var(--dc-p-violet)}.dc-pdot.dc-prov-amber{background:var(--dc-p-amber)}
.dc-kbd{font-family:var(--dc-num);font-size:.6875rem;border:1px solid var(--dc-line-strong);border-bottom-width:2px;border-radius:5px;padding:0 5px;background:var(--dc-surface);color:var(--dc-text)}
.dc-field{display:flex;flex-direction:column;gap:6px;min-width:0}
.dc-field-l{font-size:var(--dc-fs-sm);font-weight:700;color:var(--dc-text)}
.dc-field-h{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-field-e{font-size:var(--dc-fs-xs);color:var(--dc-alert);font-weight:600}
/* Text in form controls is never under 16px, or Safari on iPhone zooms the page when one is tapped. */
.dc-input{width:100%;min-width:0;border:1px solid var(--dc-field-line);background:var(--dc-surface);color:var(--dc-text);border-radius:9px;padding:8px 11px;min-height:40px;font-size:max(1rem,1em);line-height:1.4}
.dc-input::placeholder{color:var(--dc-muted);opacity:.85}
.dc-input:focus-visible{outline:2px solid var(--dc-brand);outline-offset:0;border-color:var(--dc-brand)}
/* aria-invalid is set when a check fails (useFieldCheck in ui.tsx), so the edge and the screen reader agree. */
.dc-input[aria-invalid=true],.dc-select select[aria-invalid=true]{border-color:var(--dc-alert)}
.dc-textarea{min-height:120px;resize:vertical}
.dc-select{position:relative;display:inline-flex;align-items:center;min-width:0}
.dc-select select{appearance:none;width:100%;border:1px solid var(--dc-field-line);background:var(--dc-surface);color:var(--dc-text);border-radius:9px;padding:7px 34px 7px 11px;min-height:40px;font-size:max(1rem,1em);cursor:pointer}
.dc-select .dc-icon{position:absolute;right:11px;pointer-events:none;color:var(--dc-muted)}
.dc-search{position:relative;display:flex;align-items:center;min-width:0}
.dc-search .dc-icon{position:absolute;left:12px;color:var(--dc-muted);pointer-events:none}
.dc-search input{width:100%;border:1px solid var(--dc-field-line);background:var(--dc-surface);color:var(--dc-text);border-radius:11px;padding:10px 12px 10px 40px;min-height:44px;font-size:max(1rem,1em)}
.dc-search input:focus-visible{outline:2px solid var(--dc-brand);outline-offset:0;border-color:var(--dc-brand)}
.dc-switch{display:inline-flex;align-items:center;gap:9px;cursor:pointer;font-size:var(--dc-fs-sm);font-weight:600;color:var(--dc-text);min-height:36px;position:relative}
.dc-switch input{position:absolute;opacity:0;width:1px;height:1px}
.dc-switch-t{width:36px;height:22px;border-radius:999px;background:var(--dc-field-line);position:relative;flex:none;transition:background-color .15s}
.dc-switch-t::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px #0004}
@media (prefers-reduced-motion:no-preference){.dc-switch-t::after{transition:transform .15s}}
.dc-switch input:checked+.dc-switch-t{background:var(--dc-brand)}
.dc-switch input:checked+.dc-switch-t::after{transform:translateX(14px)}
.dc-switch input:focus-visible+.dc-switch-t{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-switch input:disabled+.dc-switch-t{opacity:.5}
.dc-conf{display:inline-flex;align-items:center;gap:6px;font-size:var(--dc-fs-xs);color:var(--dc-muted);font-weight:600;white-space:nowrap}
.dc-conf-bars{display:inline-flex;gap:2px;align-items:flex-end}
.dc-conf-bars i{display:block;width:4px;border-radius:1px;background:var(--dc-line-strong)}
.dc-conf-bars i:nth-child(1){height:6px}.dc-conf-bars i:nth-child(2){height:9px}.dc-conf-bars i:nth-child(3){height:12px}
.dc-conf-bars i.on{background:var(--dc-text)}
.dc-toolbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.dc-grid2{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(300px,1fr);gap:20px;align-items:start}
.dc-stack{display:flex;flex-direction:column;gap:16px;min-width:0}
.dc-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0}
.dc-between{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between}

/* states */
.dc-loading{display:flex;flex-direction:column;gap:10px}
.dc-sk{border-radius:10px;background:linear-gradient(90deg,var(--dc-sunk) 0%,var(--dc-hover) 50%,var(--dc-sunk) 100%);background-size:200% 100%}
@media (prefers-reduced-motion:no-preference){.dc-sk{animation:dc-sk 1.3s ease-in-out infinite}}
.dc-sk-row{height:44px}.dc-sk-img{aspect-ratio:16/9;width:100%}
@keyframes dc-sk{to{background-position:-200% 0}}
.dc-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:32px 16px;color:var(--dc-muted)}
.dc-empty-i{width:48px;height:48px;border-radius:14px;display:grid;place-items:center;background:var(--dc-sunk);color:var(--dc-muted);border:1px solid var(--dc-line)}
.dc-empty-t{color:var(--dc-text);font-weight:700;font-size:var(--dc-fs-md);max-width:46ch;text-wrap:balance}
.dc-empty-s{max-width:52ch;font-size:var(--dc-fs-sm)}
.dc-error{border-color:var(--dc-alert-line)!important;background:color-mix(in oklab,var(--dc-alert-bg) 60%,var(--dc-surface))!important}
.dc-err-t{font-weight:700;color:var(--dc-text)}
.dc-code{font-family:var(--dc-num);font-size:var(--dc-fs-xs);color:var(--dc-muted);overflow-wrap:anywhere}
.dc-inline-err{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;color:var(--dc-alert);font-size:var(--dc-fs-sm);font-weight:600}
.dc-ok{color:var(--dc-ok);font-size:var(--dc-fs-sm);font-weight:600}
.dc-note{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);padding:10px 12px;background:var(--dc-sunk);font-size:var(--dc-fs-sm);color:var(--dc-body)}
.dc-note>.dc-icon{margin-top:2px;color:var(--dc-muted)}
.dc-note-ai{background:var(--dc-ai-bg);border-color:var(--dc-ai-line)}.dc-note-ai>.dc-icon{color:var(--dc-ai)}
.dc-note-warn{background:var(--dc-warn-bg);border-color:var(--dc-warn-line)}.dc-note-warn>.dc-icon{color:var(--dc-warn)}
.dc-unset-note{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;border:1px dashed var(--dc-warn-line);background:var(--dc-warn-bg);color:var(--dc-text);border-radius:var(--dc-r-md);padding:8px 12px;font-size:var(--dc-fs-sm)}
.dc-unset-sm{padding:5px 9px;font-size:var(--dc-fs-xs)}
.dc-fact{display:inline-flex;flex-wrap:wrap;gap:4px 8px;align-items:center;font-size:var(--dc-fs-xs);color:var(--dc-warn);font-weight:600;line-height:1.4}
.dc-fact-k{letter-spacing:.06em;font-weight:700}
.dc-fact .dc-icon{color:var(--dc-warn)}
.dc-fact-line{border-top:1px dashed var(--dc-line);padding-top:8px}
.dc-disclaimer{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-demo-roles{font-size:var(--dc-fs-xs);color:var(--dc-muted);font-style:italic}
.dc-draft{border-style:dashed!important;border-color:var(--dc-ai-line)!important}
.dc-ai-tag{display:inline-flex;align-items:center;gap:5px;font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-ai);background:var(--dc-ai-bg);border:1px dashed var(--dc-ai-line);border-radius:999px;padding:1px 9px;white-space:nowrap}
.dc-decided{display:inline-flex;align-items:center;gap:5px;font-size:var(--dc-fs-xs);font-weight:600;white-space:nowrap}
.dc-decided.is-ok{color:var(--dc-ok)}.dc-decided.is-no{color:var(--dc-alert)}
.dc-wait{display:inline-flex;align-items:center;gap:6px;font-size:var(--dc-fs-sm);color:var(--dc-muted)}
.dc-alert-chips{display:flex;flex-wrap:wrap;gap:6px}
.dc-alerts{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 14px;border-radius:var(--dc-r-md);background:var(--dc-alert-bg);border:1px solid var(--dc-alert-line);color:var(--dc-alert);font-weight:700;font-size:var(--dc-fs-sm)}

/* run card (every AI action) */
.dc-run{border:1px solid var(--dc-ai-line);background:linear-gradient(180deg,var(--dc-ai-bg),var(--dc-surface) 70%);border-radius:var(--dc-r-lg);padding:14px;display:flex;flex-direction:column;gap:10px}
.dc-run-h{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.dc-run-s{display:inline-flex;align-items:center;gap:8px;font-weight:700;color:var(--dc-text);font-size:var(--dc-fs-sm)}
.dc-run-s .dc-icon{color:var(--dc-ai)}
.dc-run[data-state=succeeded]{border-color:var(--dc-ok-line);background:linear-gradient(180deg,var(--dc-ok-bg),var(--dc-surface) 70%)}
.dc-run[data-state=succeeded] .dc-run-s .dc-icon{color:var(--dc-ok)}
.dc-run[data-state=failed],.dc-run[data-state=cancelled]{border-color:var(--dc-alert-line);background:linear-gradient(180deg,var(--dc-alert-bg),var(--dc-surface) 70%)}
.dc-run[data-state=failed] .dc-run-s .dc-icon,.dc-run[data-state=cancelled] .dc-run-s .dc-icon{color:var(--dc-alert)}
.dc-steps{display:flex;gap:6px;align-items:center;font-size:var(--dc-fs-xs);color:var(--dc-muted);flex-wrap:wrap}
.dc-steps{margin:0;padding:0;list-style:none}
.dc-steps li{display:inline-flex;align-items:center;gap:5px}
.dc-steps li+li::before{content:"";width:14px;height:1px;background:var(--dc-line-strong);margin-right:1px}
.dc-steps i{width:8px;height:8px;border-radius:50%;border:2px solid var(--dc-line-strong);display:inline-block}
.dc-steps .on i{border-color:var(--dc-ai);background:var(--dc-ai)}
.dc-steps .now i{border-color:var(--dc-ai);background:transparent;box-shadow:0 0 0 3px color-mix(in oklab,var(--dc-ai) 25%,transparent)}
.dc-steps .on,.dc-steps .now{color:var(--dc-text);font-weight:600}
.dc-progress{height:4px;border-radius:2px;background:var(--dc-sunk);overflow:hidden}
/* A run's length is unknown, so the bar is never part filled: that reads as a percentage. Without motion it is
   full-width stripes; with motion a short bar slides. */
.dc-progress span{display:block;height:100%;width:100%;border-radius:2px;background:repeating-linear-gradient(-45deg,var(--dc-ai) 0 6px,color-mix(in oklab,var(--dc-ai) 35%,transparent) 6px 12px)}
@media (prefers-reduced-motion:no-preference){.dc-progress span{width:38%;background:var(--dc-ai);animation:dc-slide 1.3s ease-in-out infinite}}
@keyframes dc-slide{0%{transform:translateX(-100%)}100%{transform:translateX(270%)}}
.dc-sends{display:flex;flex-direction:column;gap:4px;font-size:var(--dc-fs-xs);color:var(--dc-body)}
.dc-sends li{display:flex;gap:6px;align-items:flex-start;overflow-wrap:anywhere}
.dc-sends li::before{content:"";width:5px;height:5px;border-radius:50%;background:var(--dc-ai);margin-top:6px;flex:none}
.dc-notice{display:flex;gap:8px;align-items:flex-start;font-size:var(--dc-fs-xs);color:var(--dc-body);background:var(--dc-surface);border:1px solid var(--dc-line);border-radius:var(--dc-r-md);padding:8px 10px}
.dc-notice .dc-icon{color:var(--dc-info);margin-top:1px}
.dc-runbtn{display:flex;flex-wrap:wrap;gap:8px;align-items:center}

/* lists and tables */
/* The wrap scrolls sideways, so it is the box the headers stick to. The height cap lets it scroll down as well;
   without it the column headers never stuck. Row headers stick to the left edge. */
.dc-table-wrap{max-width:100%;max-block-size:max(16rem,calc(var(--dc-view-h,100dvh) - var(--dc-top-h,0px) - 24px));overflow:auto;border:1px solid var(--dc-line);border-radius:var(--dc-r-lg);background:var(--dc-surface)}
.dc-table{width:100%;border-collapse:separate;border-spacing:0;font-size:var(--dc-fs-sm)}
.dc-table th,.dc-table td{text-align:left;padding:10px 14px;border-bottom:1px solid var(--dc-line);vertical-align:middle}
.dc-table thead th{position:sticky;top:0;z-index:1;background:var(--dc-sunk);font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted);white-space:nowrap}
.dc-table tbody tr:last-child>*{border-bottom:0}
.dc-table tbody th[scope=row]{position:sticky;inset-inline-start:0;background:var(--dc-surface)}
.dc-table:has(tbody th[scope=row]) thead th:first-child{inset-inline-start:0;z-index:3}
.dc-table tbody tr.is-link{cursor:pointer}
.dc-table tbody tr.is-link:hover>*{background:var(--dc-hover)}
.dc-linkbtn{background:none;border:0;padding:0;color:var(--dc-brand);text-decoration:underline;cursor:pointer;font-family:var(--dc-num);font-size:inherit}
.dc-rowlink{color:var(--dc-text);font-weight:700;text-decoration:none}
.dc-rowlink:hover{text-decoration:underline;color:var(--dc-text)}
.dc-relative{position:relative}

.dc-run-confirm{background:var(--dc-surface)}
.dc-run-keep{margin:0}
.dc-fact-sm{font-size:var(--dc-fs-xs)}
.dc-st{gap:5px}
.dc-shape{flex:none;display:block}
.dc-credit{font-size:var(--dc-fs-xs);color:var(--dc-muted);overflow-wrap:anywhere}
.dc-credit a{color:inherit}
.dc-credit-sm{font-size:.6875rem}
.dc-errcard{gap:12px}
.dc-errcard-h{display:flex;gap:12px;align-items:flex-start}
.dc-errcard-i{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--dc-alert-bg);color:var(--dc-alert);border:1px solid var(--dc-alert-line);flex:none}
.dc-errcard-b{gap:4px}
.dc-inline-err .dc-icon{flex:none}
.dc-decide{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
.dc-decide-b{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.dc-decide-why{display:flex;flex-direction:column;gap:8px;width:100%}
.dc-presets{display:flex;flex-wrap:wrap;gap:6px}
.dc-preset{border:1px solid var(--dc-line-strong);background:var(--dc-surface);color:var(--dc-body);border-radius:999px;padding:4px 11px;min-height:32px;font-size:var(--dc-fs-xs);font-weight:600;cursor:pointer}
.dc-preset:hover{background:var(--dc-hover)}
.dc-preset[aria-pressed=true]{background:var(--dc-alert-bg);border-color:var(--dc-alert);color:var(--dc-alert)}
.dc-menu-set{border:0;margin:0;padding:0;min-width:0}
.dc-menu-i input[type=radio]{accent-color:var(--dc-brand);margin:0;flex:none}
.dc-menu-i>span{display:flex;flex-direction:column;min-width:0;line-height:1.25}
.dc-menu-i .dc-count{margin-left:auto}
.dc-foot-b{color:var(--dc-body)}
.dc-boot{max-width:720px;width:100%;margin:0 auto}
.dc-ask-head{color:var(--dc-ai)}
.dc-ask-head:hover{color:var(--dc-ai);background:var(--dc-ai-bg)}
.dc-ask-head.is-on{background:var(--dc-ai-bg);border-color:var(--dc-ai-line)}
.dc-bottom-i{position:relative;display:inline-flex}
.dc-bottom-dot{position:absolute;top:-2px;right:-4px;width:8px;height:8px;border-radius:50%;background:var(--dc-ai);box-shadow:0 0 0 2px var(--dc-surface)}
.dc-you .dc-select,.dc-you select{width:100%}

@media (forced-colors:active){.dc-chip,.dc-btn,.dc-panel,.dc-run{border:1px solid CanvasText}.dc-nav a[aria-current=page]::after,.dc-subnav-a[aria-current=page]::after{border-color:Highlight}
 /* The switch is drawn with backgrounds only, which forced colors remove: draw it in system colors instead. */
 .dc-switch-t{forced-color-adjust:none;background:Canvas;border:1px solid CanvasText}
 .dc-switch-t::after{top:2px;left:2px;background:CanvasText;box-shadow:none}
 .dc-switch input:checked+.dc-switch-t{background:Highlight;border-color:Highlight}
 .dc-switch input:checked+.dc-switch-t::after{background:HighlightText}
 .dc-switch input:focus-visible+.dc-switch-t{outline-color:Highlight}
 .dc-switch input:disabled+.dc-switch-t{border-color:GrayText}
 .dc-switch input:disabled+.dc-switch-t::after{background:GrayText}}

/* --- responsive shell --- */
/* The app sits beside the host's sidebar, so the window is wider than the app. The header and the page area answer
   to their own width (container queries), not the window's. A dc-main breakpoint is the old window breakpoint less
   the page padding, so an app that fills the window looks as before. Phone rules (640px) stay on the window. */
@container dc-head (max-width:1279px){.dc-brand-t span{display:none}.dc-me-t{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.dc-me-b{padding:3px;max-width:none}}
/* Icon-only links keep their names: the label leaves the screen, not the accessibility tree. */
@container dc-head (max-width:1080px){.dc-nav a{padding:0 10px}.dc-nav a .dc-nav-l{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
 .dc-nav a[aria-current=page] .dc-nav-l{position:static;width:auto;height:auto;overflow:visible;clip-path:none}}
@container dc-main (max-width:978px){.dc-grid2{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){
 .dc-nav{display:none}
 .dc-demo{padding-block:6px;gap:2px 12px}
 /* Phone tables stack into cards and scroll with the page: a box that scrolls inside the page traps a thumb. */
 .dc-table-wrap{max-block-size:none}
 .dc-head-in{min-height:52px}
 .dc-head-tools .dc-ask-head{display:none}
 .dc-bottom{display:flex;position:sticky;bottom:0;z-index:28;background:color-mix(in oklab,var(--dc-surface) 96%,transparent);backdrop-filter:blur(8px);border-top:1px solid var(--dc-line);padding:4px 4px calc(4px + env(safe-area-inset-bottom,0px))}
 .dc-bottom>*{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:54px;min-width:44px;border:0;background:none;color:var(--dc-muted);font-size:.6875rem;font-weight:600;text-decoration:none;border-radius:10px;cursor:pointer;padding:4px 2px}
 .dc-bottom>[aria-current=page],.dc-bottom>[aria-expanded=true],.dc-bottom>.is-here{color:var(--dc-brand)}
 .dc-bottom .dc-bottom-ask{color:var(--dc-ai)}
 .dc-sheet:popover-open{display:flex;flex-direction:column;gap:2px;position:fixed;inset:auto 8px calc(66px + env(safe-area-inset-bottom,0px)) 8px;margin:0;width:auto;height:auto;color:var(--dc-body);background:var(--dc-raised);border:1px solid var(--dc-line);border-radius:16px;padding:8px;box-shadow:var(--dc-shadow-lg);max-height:70vh;overflow:auto}
 .dc-sheet::backdrop{background:#0005}
 .dc-you-head{display:none!important}
 .dc-main{padding-bottom:24px;gap:16px}
 .dc-panel{padding:14px;border-radius:12px}
 .dc-h1{font-size:1.375rem}
 .dc-btn{min-height:44px}.dc-btn-sm{min-height:40px}.dc-seg-b{min-height:40px}
}
/* Touch screens get 44px targets at any width. A container cannot know the pointer, so this stays a media query. */
@media (pointer:coarse){
 .dc-btn,.dc-btn-sm,.dc-seg-b,.dc-seg-sm .dc-seg-b,.dc-preset,.dc-menu-i,.dc-switch,.dc-input,.dc-select select{min-height:44px}
 .dc-btn-icon,.dc-btn-icon.dc-btn-sm{min-width:44px}
 .dc-nav a{min-width:44px;justify-content:center}
 /* Links that stand alone (a name in a list, Open chart) are targets too, not text in a sentence. */
 .dc-hud-aname,.dc-rowlink,.dc-tap{display:inline-flex;align-items:center;min-block-size:44px}
}
`;
// src/fonts.ts
var FONT_CSS = `
@font-face{font-family:"Atkinson Hyperlegible Next";src:url(data:font/woff2;base64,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) format("woff2");font-weight:200 800;font-style:normal;font-display:swap}
@font-face{font-family:"Atkinson Hyperlegible Mono";src:url(data:font/woff2;base64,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) format("woff2");font-weight:200 800;font-style:normal;font-display:swap}
`;
// src/ask.tsx
var CHART_Q = [
	"Summarize this chart in plain words",
	"What changed since the last visit?",
	"Which teeth need a closer look?",
	"Which medical alerts matter for today?"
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
var EARLIER = 5;
function routePatient(screen) {
	if (screen !== "chart" && screen !== "plans") return null;
	const m = /^#\/?(?:patients|plans)\/([^/?#]+)/.exec(window.location.hash);
	return m ? decodeURIComponent(m[1]) : null;
}
var opensPatient = (screen) => (screen === "imaging" || screen === "plans") && /^#\/?(?:imaging|plans)\/[^/?#]+/.test(window.location.hash);
function scrollDrawerTo(el, pad = 64) {
	let box = el.parentElement;
	while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
	if (!box || box === document.scrollingElement || box === document.body) return;
	const top = box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - pad;
	box.scrollTo({
		top,
		behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
	});
}
var answerOf = (r) => r.output && r.output.kind === "answer" && "text" in r.output ? r.output.text : null;
function AskKiro({ screen }) {
	const { api, user, people, focus, runs, rootOk } = useApp();
	const pid = focus.patient_id ?? routePatient(screen);
	const [q, setQ] = useState("");
	const [err, setErr] = useState(null);
	const [busy, setBusy] = useState(false);
	const inRef = useRef(null);
	const qCheck = useFieldCheck(inRef, (v) => v.trim() ? "" : "Type a question first.");
	const ansRef = useRef(null);
	const sent = useRef(null);
	const qid = useId(), hid = useId(), nid = useId(), aid = useId();
	useEffect(() => {
		setErr(null);
		setQ("");
	}, [pid]);
	const who = useLoad(() => pid ? api.patients({ q: pid }) : Promise.resolve({ patients: [] }), [pid]);
	const row = pid ? who.data?.patients.find((p) => p.id === pid) : void 0;
	const [latest, ...older] = pid ? runs.list.filter((r) => matchRun(r, "ask", { patient_id: pid }) && !runs.dismissed.has(r.id)) : [];
	useEffect(() => {
		if (!latest || sent.current !== latest.id || isLive(latest)) return;
		sent.current = null;
		if (ansRef.current) scrollDrawerTo(ansRef.current);
	}, [latest?.id, latest?.state]);
	if (!pid) return /* @__PURE__ */ jsxs("div", {
		className: "dc-ask",
		children: [opensPatient(screen) ? /* @__PURE__ */ jsx("p", {
			className: "dc-meta dc-ask-wait",
			role: "status",
			children: "Kiro answers about this screen's patient once the screen loads."
		}) : /* @__PURE__ */ jsxs("div", {
			className: "dc-ask-none",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "dc-ask-ni",
					"aria-hidden": "true",
					children: /* @__PURE__ */ jsx(Icon, {
						name: "user",
						size: 20
					})
				}),
				/* @__PURE__ */ jsxs("p", { children: [/* @__PURE__ */ jsx("strong", { children: "Open a patient chart first." }), " Kiro answers questions about one patient at a time, from that patient's chart."] }),
				/* @__PURE__ */ jsxs("a", {
					className: "dc-btn dc-btn-secondary dc-btn-sm",
					href: "#/patients",
					children: [/* @__PURE__ */ jsx(Icon, {
						name: "users",
						size: 15
					}), /* @__PURE__ */ jsx("span", {
						className: "dc-btn-l",
						children: "Go to Patients"
					})]
				})
			]
		}), /* @__PURE__ */ jsx(FactLine, { compact: true })]
	});
	const live = !!latest && isLive(latest);
	const name = row ? cleanName(row.name) : null;
	const empty = !q.trim();
	const send = async (again) => {
		const text = (again ?? q).trim();
		if (!text || busy || live) return;
		setErr(null);
		setBusy(true);
		try {
			const r = (await api.startRun({
				user_id: user.id,
				action: "ask",
				patient_id: pid,
				question: text,
				provider_notice_ack: true
			})).run;
			sent.current = r.id;
			runs.put(r);
			if (again === void 0) setQ("");
		} catch (e) {
			const x = toApiError(e);
			if (x.code === "run_in_progress") runs.refresh();
			setErr(x);
		} finally {
			setBusy(false);
		}
	};
	const cancel = async (r) => {
		try {
			runs.put((await api.cancelRun(r.id, user.id)).run);
		} catch (e) {
			setErr(toApiError(e));
			runs.refresh();
		}
	};
	const pick = (x) => {
		if (inRef.current) qCheck.changed(inRef.current, x);
		setQ(x);
		inRef.current?.focus();
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-ask",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dc-ask-ctx",
				children: [/* @__PURE__ */ jsx(Avatar, { name: name ?? pid }), /* @__PURE__ */ jsxs("div", {
					className: "dc-ask-cb",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "dc-eyebrow",
							children: "Asking about"
						}),
						/* @__PURE__ */ jsx("b", { children: name ?? pid }),
						/* @__PURE__ */ jsxs("span", {
							className: "dc-meta",
							children: [
								"Patient ",
								pid,
								" (synthetic)",
								row ? ` · age ${row.age}` : ""
							]
						})
					]
				})]
			}),
			!latest && /* @__PURE__ */ jsx(FactLine, { compact: true }),
			/* @__PURE__ */ jsxs("form", {
				className: "dc-ask-form",
				onSubmit: (e) => {
					e.preventDefault();
					if (qCheck.ok()) send();
				},
				"aria-labelledby": hid,
				children: [
					/* @__PURE__ */ jsx("label", {
						id: hid,
						className: "dc-field-l",
						htmlFor: qid,
						children: "Your question"
					}),
					/* @__PURE__ */ jsx(TextInput, {
						ref: inRef,
						id: qid,
						value: q,
						maxLength: MAX_Q,
						autoComplete: "off",
						enterKeyHint: "send",
						placeholder: "Ask about this patient",
						required: true,
						"aria-invalid": qCheck.bad,
						onInvalid: qCheck.onInvalid,
						"aria-describedby": nid,
						onChange: (e) => {
							qCheck.changed(e.target);
							setQ(e.target.value);
						}
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-ask-try",
						children: [/* @__PURE__ */ jsx("span", {
							className: "dc-eyebrow",
							children: "Try asking"
						}), /* @__PURE__ */ jsx("ul", { children: (QUESTIONS[screen] ?? CHART_Q).map((x) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "dc-ask-sugg",
							onClick: () => pick(x),
							children: x
						}) }, x)) })]
					}),
					/* @__PURE__ */ jsxs("div", {
						id: nid,
						className: "dc-notice dc-ask-notice",
						children: [/* @__PURE__ */ jsx(Icon, {
							name: "info",
							size: 16
						}), /* @__PURE__ */ jsxs("span", { children: [NOTICE, " Kiro gets your question and this chart's facts as text, no image files."] })]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-ask-go",
						children: [/* @__PURE__ */ jsx(Button, {
							type: "submit",
							variant: "ai",
							icon: "send",
							disabled: !rootOk,
							busy: busy || live,
							children: "Ask Kiro"
						}), empty ? /* @__PURE__ */ jsx("span", {
							className: "dc-meta",
							children: "Type a question first."
						}) : /* @__PURE__ */ jsxs("span", {
							className: "dc-meta dc-num",
							children: [
								q.length,
								" / ",
								MAX_Q
							]
						})]
					}),
					!rootOk && /* @__PURE__ */ jsx(UnsetNote, { small: true }),
					err && /* @__PURE__ */ jsx(ErrText, { e: err })
				]
			}),
			latest && /* @__PURE__ */ jsx(Answer, {
				at: ansRef,
				run: latest,
				me: user.id,
				people,
				onClear: () => runs.dismiss(latest.id),
				onCancel: () => cancel(latest),
				onRetry: latest.question && !live && !busy ? () => send(latest.question) : void 0
			}),
			older.length > 0 && /* @__PURE__ */ jsxs("section", {
				className: "dc-ask-older",
				"aria-labelledby": aid,
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dc-ask-oh",
					children: [/* @__PURE__ */ jsx("h3", {
						id: aid,
						className: "dc-h3",
						children: "Earlier answers"
					}), /* @__PURE__ */ jsx(Button, {
						size: "sm",
						variant: "ghost",
						onClick: () => older.forEach((r) => runs.dismiss(r.id)),
						children: "Clear these"
					})]
				}), /* @__PURE__ */ jsx("ul", { children: older.slice(0, EARLIER).map((r) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(Earlier, { run: r }) }, r.id)) })]
			})
		]
	});
}
function Answer({ at, run, me, people, onClear, onCancel, onRetry }) {
	const text = answerOf(run);
	const live = isLive(run);
	const asker = run.created_by && run.created_by !== me ? `${nameOf(people, run.created_by)} asked` : "You asked";
	return /* @__PURE__ */ jsxs("article", {
		ref: at,
		className: "dc-answer dc-ask-ans",
		"data-run": run.id,
		"data-state": run.state,
		"aria-live": "polite",
		"aria-busy": live || void 0,
		children: [
			run.question && /* @__PURE__ */ jsxs("div", {
				className: "dc-ask-q",
				children: [/* @__PURE__ */ jsx("span", {
					className: "dc-ask-ql",
					children: asker
				}), /* @__PURE__ */ jsx("p", { children: run.question })]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-ask-st",
				children: [
					live ? /* @__PURE__ */ jsx("span", {
						className: "dc-spin",
						"aria-hidden": "true"
					}) : /* @__PURE__ */ jsx(Icon, {
						name: runIcon(run.state),
						size: 16
					}),
					/* @__PURE__ */ jsx("span", { children: run.state === "succeeded" ? "Answered" : STATE_TEXT[run.state] }),
					!live && run.finished_at && /* @__PURE__ */ jsx("span", {
						className: "dc-meta dc-num",
						children: fmtTime(run.finished_at)
					})
				]
			}),
			live && /* @__PURE__ */ jsx("div", {
				className: "dc-progress",
				"aria-hidden": "true",
				children: /* @__PURE__ */ jsx("span", {})
			}),
			text !== null && /* @__PURE__ */ jsx(Reply, { text }),
			run.state === "failed" && /* @__PURE__ */ jsxs("div", {
				className: "dc-inline-err",
				role: "alert",
				children: [
					/* @__PURE__ */ jsx(Icon, {
						name: "alert",
						size: 15
					}),
					/* @__PURE__ */ jsx("span", { children: errText(run.error?.code, run.error?.message) }),
					" ",
					/* @__PURE__ */ jsx("code", {
						className: "dc-code",
						children: run.error?.code
					})
				]
			}),
			run.state === "cancelled" && /* @__PURE__ */ jsx("p", {
				className: "dc-meta",
				children: errText(run.error?.code ?? "cancelled_by_user")
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-actions",
				children: [
					live && /* @__PURE__ */ jsx(Button, {
						size: "sm",
						icon: "stop",
						onClick: onCancel,
						children: "Cancel"
					}),
					(run.state === "failed" || run.state === "cancelled") && onRetry && /* @__PURE__ */ jsx(Button, {
						size: "sm",
						icon: "refresh",
						onClick: onRetry,
						children: "Try again"
					}),
					!live && /* @__PURE__ */ jsx(Button, {
						size: "sm",
						variant: "ghost",
						icon: "x",
						onClick: onClear,
						children: "Clear"
					})
				]
			})
		]
	});
}
function Reply({ text }) {
	return /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsx(AiTag, { label: "Draft answer · AI" }),
		/* @__PURE__ */ jsx("div", {
			className: "dc-ask-md",
			children: /* @__PURE__ */ jsx(MarkdownRenderer, {
				readOnlyCode: true,
				content: plainPaths(text)
			})
		}),
		/* @__PURE__ */ jsx("p", {
			className: "dc-ask-disc",
			children: DISCLAIMER
		}),
		/* @__PURE__ */ jsx(FactLine, { compact: true })
	] });
}
function Earlier({ run }) {
	const text = answerOf(run);
	return /* @__PURE__ */ jsxs("details", {
		className: "dc-ask-prev",
		"data-run": run.id,
		"data-state": run.state,
		children: [/* @__PURE__ */ jsxs("summary", { children: [
			/* @__PURE__ */ jsx(Icon, {
				name: runIcon(run.state),
				size: 14
			}),
			/* @__PURE__ */ jsx("span", {
				className: "dc-ask-pq",
				children: run.question ?? "Question"
			}),
			/* @__PURE__ */ jsx("span", {
				className: "dc-meta dc-num",
				children: fmtTime(run.finished_at ?? run.created_at)
			})
		] }), /* @__PURE__ */ jsx("div", {
			className: "dc-ask-pb",
			children: text !== null ? /* @__PURE__ */ jsx(Reply, { text }) : /* @__PURE__ */ jsx("p", {
				className: "dc-meta",
				children: run.state === "failed" ? errText(run.error?.code, run.error?.message) : STATE_TEXT[run.state]
			})
		})]
	});
}
var css$13 = `
.dc-ask{display:flex;flex-direction:column;gap:14px;min-width:0}
.dc-ask-ctx{display:flex;gap:12px;align-items:center;padding:12px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-sunk)}
.dc-ask-cb{display:flex;flex-direction:column;gap:1px;min-width:0}
.dc-ask-cb b{color:var(--dc-text);font-size:var(--dc-fs-lg);line-height:1.25;overflow-wrap:anywhere}
.dc-ask-none{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:16px;border:1px dashed var(--dc-line-strong);border-radius:var(--dc-r-md)}
.dc-ask-none p{margin:0;font-size:var(--dc-fs-sm);line-height:1.5}
.dc-ask-none strong{display:block;color:var(--dc-text);font-size:var(--dc-fs-md)}
.dc-ask-ni{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:var(--dc-ai-bg);color:var(--dc-ai);border:1px solid var(--dc-ai-line)}
.dc-ask-wait{display:flex;align-items:center;gap:8px;margin:0}
.dc-ask-form{display:flex;flex-direction:column;gap:10px;min-width:0}
.dc-ask-try{display:flex;flex-direction:column;gap:6px}
.dc-ask-try ul{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}
.dc-ask-sugg{font:inherit;font-size:var(--dc-fs-sm);line-height:1.3;text-align:left;color:var(--dc-text);background:var(--dc-ai-bg);border:1px solid var(--dc-ai-line);border-radius:999px;padding:7px 12px;min-height:36px;cursor:pointer}
.dc-ask-sugg:hover{border-color:var(--dc-ai)}
.dc-ask-sugg:focus-visible{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-ask-notice{margin:0}
.dc-ask-go{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.dc-ask-ans{display:flex;flex-direction:column;gap:10px;padding:14px;border:1px solid var(--dc-ai-line);border-radius:var(--dc-r-lg);background:linear-gradient(180deg,var(--dc-ai-bg),var(--dc-surface) 120px);min-width:0}
.dc-ask-ans[data-state=failed],.dc-ask-ans[data-state=cancelled]{border-color:var(--dc-alert-line);background:linear-gradient(180deg,var(--dc-alert-bg),var(--dc-surface) 120px)}
.dc-ask-q{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:var(--dc-r-sm);background:var(--dc-surface);border:1px solid var(--dc-line)}
.dc-ask-ql{font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-muted)}
.dc-ask-q p{margin:0;color:var(--dc-text);font-size:var(--dc-fs-sm);font-weight:600;overflow-wrap:anywhere}
.dc-ask-st{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font-size:var(--dc-fs-sm);font-weight:700;color:var(--dc-text)}
.dc-ask-st .dc-icon{color:var(--dc-ai)}
.dc-ask-ans[data-state=succeeded] .dc-ask-st .dc-icon{color:var(--dc-ok)}
.dc-ask-ans[data-state=failed] .dc-ask-st .dc-icon,.dc-ask-ans[data-state=cancelled] .dc-ask-st .dc-icon{color:var(--dc-alert)}
.dc-ask-st .dc-meta{font-weight:400}
.dc-ask-md{min-width:0;overflow-wrap:anywhere;color:var(--dc-body)}
.dc-ask-md :where(p,li){font-size:var(--dc-fs-sm);line-height:1.55}
.dc-ask-md :where(p){margin:0 0 8px}
.dc-ask-md :where(ul,ol){margin:0 0 8px;padding-left:20px}
.dc-ask-md :where(h1,h2,h3,h4){font-size:var(--dc-fs-md);line-height:1.3;color:var(--dc-text);margin:10px 0 4px}
.dc-ask-md :where(table,pre){display:block;max-width:100%;overflow-x:auto}
.dc-ask-disc{margin:0;font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-muted)}
.dc-ask-older{display:flex;flex-direction:column;gap:8px}
.dc-ask-oh{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dc-ask-oh .dc-h3{margin:0}
.dc-ask-older ul{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}
.dc-ask-prev{border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-surface)}
.dc-ask-prev summary{display:flex;align-items:center;gap:8px;padding:9px 12px;cursor:pointer;min-height:40px;font-size:var(--dc-fs-sm);color:var(--dc-text)}
.dc-ask-prev summary .dc-icon{color:var(--dc-muted);flex:none}
.dc-ask-prev summary:focus-visible{outline:2px solid var(--dc-brand);outline-offset:-2px;border-radius:var(--dc-r-md)}
.dc-ask-pq{flex:1;min-width:0;overflow-wrap:anywhere}
.dc-ask-pb{display:flex;flex-direction:column;gap:8px;padding:0 12px 12px}
`;
// src/today.tsx
var KIND$1 = {
	hygiene: "Hygiene",
	exam: "Exam",
	restorative: "Restorative",
	consult: "Consult",
	perio: "Gum care",
	post_op: "Post-op check",
	surgery: "Surgery"
};
var kindLabel = (k) => KIND$1[k] ?? k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
var APPT = {
	scheduled: {
		label: "Not confirmed",
		shape: "watch",
		tone: "warn"
	},
	unconfirmed: {
		label: "Not confirmed",
		shape: "watch",
		tone: "warn"
	},
	confirmed: {
		label: "Confirmed",
		shape: "accepted",
		tone: "ok"
	},
	checked_in: {
		label: "Checked in",
		shape: "done",
		tone: "info"
	},
	in_chair: {
		label: "In chair",
		shape: "done",
		tone: "done"
	},
	done: {
		label: "Done",
		shape: "done",
		tone: "muted"
	},
	no_show: {
		label: "No show",
		shape: "rejected",
		tone: "alert"
	},
	cancelled: {
		label: "Cancelled",
		shape: "rejected",
		tone: "muted"
	}
};
var apptOf = (s) => APPT[s] ?? {
	label: s.replace(/_/g, " "),
	shape: "dot",
	tone: "neutral"
};
var ApptChip = ({ s }) => {
	const a = apptOf(s);
	return /* @__PURE__ */ jsxs("span", {
		className: `dc-chip dc-tone-${a.tone}`,
		children: [/* @__PURE__ */ jsx(Shape, { s: a.shape }), /* @__PURE__ */ jsx("span", { children: a.label })]
	});
};
var weekend = (d) => {
	const w = (/* @__PURE__ */ new Date(`${d}T12:00:00Z`)).getUTCDay();
	return w === 0 || w === 6;
};
var isClosed = (d, closed) => weekend(d) || closed.includes(d);
var nextOpen = (d, closed) => {
	let x = addDays(d, 1);
	for (let i = 0; i < 14 && isClosed(x, closed); i++) x = addDays(x, 1);
	return x;
};
function useDayRoute(screen, today) {
	const read = useCallback(() => window.location.hash.match(new RegExp(`^#/${screen}/(\\d{4}-\\d{2}-\\d{2})`))?.[1] ?? today, [screen, today]);
	const [day, setDay] = useState(read);
	useEffect(() => {
		const f = () => {
			if (new RegExp(`^#/${screen}(/|$|\\?)`).test(window.location.hash)) setDay(read());
		};
		window.addEventListener("hashchange", f);
		return () => window.removeEventListener("hashchange", f);
	}, [screen, read]);
	return [day, useCallback((d) => {
		setDay(d);
		const h = d === today ? `#/${screen}` : `#/${screen}/${d}`;
		if (window.location.hash !== h) history.replaceState(history.state, "", h);
	}, [screen, today])];
}
function DayStepper({ day, today, set }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-hud-step",
		role: "group",
		"aria-label": "Change day",
		children: [
			/* @__PURE__ */ jsx(IconButton, {
				icon: "left",
				label: "Previous day",
				variant: "secondary",
				onClick: () => set(addDays(day, -1))
			}),
			/* @__PURE__ */ jsx(Button, {
				variant: day === today ? "quiet" : "secondary",
				"aria-pressed": day === today,
				onClick: () => set(today),
				children: "Today"
			}),
			/* @__PURE__ */ jsx(IconButton, {
				icon: "right",
				label: "Next day",
				variant: "secondary",
				onClick: () => set(addDays(day, 1))
			})
		]
	});
}
var FLAG = {
	new_image: {
		label: "New X-ray",
		tone: "info",
		icon: "image"
	},
	ai_draft: {
		label: "AI read to review",
		tone: "ai",
		icon: "sparkle",
		dashed: true
	},
	plan_today: {
		label: "Open treatment plan",
		tone: "treat",
		icon: "clipboard"
	},
	recall_due: {
		label: "Recall due",
		tone: "info",
		icon: "history"
	}
};
function Today() {
	const { api, practice } = useApp();
	const [date, setDate] = useDayRoute("today", practice.today);
	const s = useLoad(() => api.huddle(date), [date]);
	const h = s.data && s.data.date === date ? s.data : null;
	const stale = !!s.data && !h;
	const first = h && !h.closed && h.appointments.length ? h.appointments[0].appointment.start : null;
	const sub = !h ? "\xA0" : h.closed ? "No visits. The office is closed." : h.appointments.length ? `${h.appointments.length} ${h.appointments.length === 1 ? "visit" : "visits"}, first at ${fmtTime(first)}` : "No visits booked.";
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-hud",
		children: [/* @__PURE__ */ jsx(PageTitle, {
			eyebrow: date === practice.today ? "Morning huddle · Today" : "Huddle",
			title: fmtLong(date),
			sub,
			actions: /* @__PURE__ */ jsx(DayStepper, {
				day: date,
				today: practice.today,
				set: setDate
			})
		}), /* @__PURE__ */ jsx(Loaded, {
			s,
			rows: 6,
			children: (d) => {
				const data = h ?? d;
				if (data.closed) return /* @__PURE__ */ jsx(Panel, { children: /* @__PURE__ */ jsx(Empty, {
					icon: "calendar",
					title: date === practice.today ? "The office is closed today." : `The office is closed on ${fmtLong(date)}.`,
					sub: "Pick another day to see its visits.",
					action: /* @__PURE__ */ jsxs("div", {
						className: "dc-actions",
						children: [date !== practice.today && /* @__PURE__ */ jsx(Button, {
							onClick: () => setDate(practice.today),
							children: "Back to today"
						}), /* @__PURE__ */ jsx(Button, {
							variant: "secondary",
							iconRight: "right",
							onClick: () => setDate(nextOpen(date, practice.practice.closed_dates)),
							children: "Next open day"
						})]
					})
				}) });
				return /* @__PURE__ */ jsx("div", {
					className: cx("dc-hud-body", stale && "is-stale"),
					"aria-busy": stale || void 0,
					children: /* @__PURE__ */ jsx(Huddle, {
						h: data,
						date,
						setDate,
						reload: s.reload
					})
				});
			}
		})]
	});
}
function Huddle({ h, date, setDate, reload }) {
	const { api, practice, people, user, notify } = useApp();
	const [busy, setBusy] = useState(null);
	const rows = h.appointments;
	const names = new Map(rows.map((r) => [r.patient.id, r.patient.name]));
	const alerts = rows.filter((r) => r.alerts.length > 0);
	const unconfirmed = rows.filter((r) => ["unconfirmed", "scheduled"].includes(r.appointment.status));
	const today = date === practice.today;
	const toAlerts = () => {
		const el = document.getElementById("dc-hud-alerts");
		el?.scrollIntoView({
			block: "start",
			behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
		});
		el?.focus({ preventScroll: true });
	};
	const confirm = async (a, name) => {
		setBusy(a.id);
		try {
			await api.patchAppointment(a.id, {
				user_id: user.id,
				status: "confirmed"
			});
			notify(`${name}: visit confirmed`, "success");
			reload();
		} catch (e) {
			const x = toApiError(e);
			notify(errText(x.code, x.message), "error");
		} finally {
			setBusy(null);
		}
	};
	const ai = h.needs_you.filter((n) => n.kind === "ai_draft");
	const claims = h.needs_you.filter((n) => n.kind === "claim_draft");
	const msgs = h.needs_you.filter((n) => n.kind === "message_draft");
	const blocks = {
		ai: ai.map((n) => /* @__PURE__ */ jsx(Need, {
			icon: "sparkle",
			tone: "ai",
			text: /* @__PURE__ */ jsxs(Fragment, { children: [
				/* @__PURE__ */ jsx("strong", { children: n.patient_name ?? n.patient_id }),
				" · ",
				n.count,
				" ",
				n.count === 1 ? "finding" : "findings",
				" to review on the ",
				n.image_type === "photo" ? "photo" : "X-ray",
				n.taken_on ? ` from ${fmtDate(n.taken_on)}` : ""
			] }),
			ids: `${n.patient_id} · ${n.image_id}`,
			action: /* @__PURE__ */ jsx("a", {
				className: "dc-btn dc-btn-secondary dc-btn-sm",
				href: `#/imaging/${n.image_id}`,
				children: "Review"
			})
		}, `ai-${n.image_id}`)),
		claim: claims.map((n) => /* @__PURE__ */ jsx(Need, {
			icon: "claim",
			tone: "ai",
			text: /* @__PURE__ */ jsxs(Fragment, { children: [
				"Claim ",
				/* @__PURE__ */ jsx("span", {
					className: "dc-num",
					children: n.claim_id
				}),
				" packet draft",
				n.patient_id && names.get(n.patient_id) ? /* @__PURE__ */ jsxs(Fragment, { children: [" for ", /* @__PURE__ */ jsx("strong", { children: names.get(n.patient_id) })] }) : null
			] }),
			sub: "The dentist accepts it before it can be sent.",
			action: /* @__PURE__ */ jsx("a", {
				className: "dc-btn dc-btn-secondary dc-btn-sm",
				href: `#/claims/${n.claim_id}`,
				children: "Open"
			})
		}, `cl-${n.claim_id}`)),
		message: msgs.map((n) => /* @__PURE__ */ jsx(Need, {
			icon: "message",
			tone: "info",
			text: /* @__PURE__ */ jsxs(Fragment, { children: [
				"Post-op message ",
				/* @__PURE__ */ jsx("span", {
					className: "dc-num",
					children: n.message_id
				}),
				n.patient_id && names.get(n.patient_id) ? /* @__PURE__ */ jsxs(Fragment, { children: [" for ", /* @__PURE__ */ jsx("strong", { children: names.get(n.patient_id) })] }) : null
			] }),
			sub: "Needs a draft or a decision.",
			action: /* @__PURE__ */ jsx("a", {
				className: "dc-btn dc-btn-secondary dc-btn-sm",
				href: `#/messages/${n.message_id}`,
				children: "Open"
			})
		}, `m-${n.message_id}`)),
		confirm: unconfirmed.map((r) => /* @__PURE__ */ jsx(Need, {
			icon: "clock",
			tone: "warn",
			text: /* @__PURE__ */ jsxs(Fragment, { children: [
				/* @__PURE__ */ jsx("strong", { children: r.patient.name }),
				" · ",
				fmtTime(r.appointment.start),
				" visit not confirmed"
			] }),
			action: /* @__PURE__ */ jsx(Button, {
				size: "sm",
				busy: busy === r.appointment.id,
				onClick: () => confirm(r.appointment, r.patient.name),
				children: "Confirm"
			})
		}, `c-${r.appointment.id}`))
	};
	const needs = (user.role === "dentist" ? [
		"ai",
		"claim",
		"message",
		"confirm"
	] : user.role === "hygienist" ? [
		"ai",
		"message",
		"confirm",
		"claim"
	] : [
		"confirm",
		"claim",
		"message",
		"ai"
	]).flatMap((k) => blocks[k]);
	const chairs = [...practice.chairs];
	if (rows.some((r) => !practice.chairs.some((c) => c.id === r.appointment.chair_id))) chairs.push({
		id: "",
		name: "Other",
		kind: ""
	});
	const stats = [
		{
			n: h.stats.appointments,
			label: h.stats.appointments === 1 ? "Visit" : "Visits",
			icon: "calendar",
			tone: "accent",
			href: today ? "#/schedule" : `#/schedule/${date}`
		},
		{
			n: h.stats.unconfirmed,
			label: "Not confirmed",
			icon: "clock",
			tone: "warn",
			href: today ? "#/schedule" : `#/schedule/${date}`
		},
		{
			n: h.stats.alerts,
			label: h.stats.alerts === 1 ? "Medical alert" : "Medical alerts",
			icon: "alert",
			tone: "alert",
			onClick: alerts.length ? toAlerts : void 0
		},
		{
			n: h.stats.ai_drafts,
			label: "Findings to review",
			icon: "sparkle",
			tone: "ai",
			href: "#/imaging",
			cls: "dc-stat-review",
			title: "AI findings the dentist has not accepted or rejected yet, for patients seen this day."
		},
		{
			n: h.stats.claims_to_review,
			label: "Claims to review",
			icon: "claim",
			tone: "ai",
			href: "#/claims"
		},
		{
			n: h.stats.recalls_due,
			label: "Recalls due",
			icon: "history",
			tone: "info",
			href: "#/messages"
		}
	];
	return /* @__PURE__ */ jsxs(Fragment, { children: [stats.some((x) => x.n > 0) && /* @__PURE__ */ jsx("ul", {
		className: "dc-hud-sum",
		"aria-label": "Day summary",
		children: stats.map((x) => {
			const inner = /* @__PURE__ */ jsxs(Fragment, { children: [
				/* @__PURE__ */ jsx(Icon, {
					name: x.icon,
					size: 17
				}),
				/* @__PURE__ */ jsx("b", {
					className: "dc-num",
					children: x.n
				}),
				/* @__PURE__ */ jsx("span", { children: x.label })
			] });
			const cls = cx("dc-hud-stat", x.cls, x.n === 0 && "is-zero");
			return /* @__PURE__ */ jsx("li", { children: x.href ? /* @__PURE__ */ jsx("a", {
				className: cls,
				"data-tone": x.tone,
				href: x.href,
				title: x.title,
				children: inner
			}) : x.onClick ? /* @__PURE__ */ jsx("button", {
				type: "button",
				className: cls,
				"data-tone": x.tone,
				onClick: x.onClick,
				title: x.title,
				children: inner
			}) : /* @__PURE__ */ jsx("span", {
				className: cls,
				"data-tone": x.tone,
				title: x.title,
				children: inner
			}) }, x.label);
		})
	}), /* @__PURE__ */ jsxs("div", {
		className: "dc-hud-grid",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dc-stack",
			children: [alerts.length > 0 && /* @__PURE__ */ jsxs("section", {
				className: "dc-panel dc-hud-alerts",
				id: "dc-hud-alerts",
				tabIndex: -1,
				"aria-labelledby": "dc-hud-alerts-h",
				children: [/* @__PURE__ */ jsx("header", {
					className: "dc-panel-h",
					children: /* @__PURE__ */ jsxs("div", {
						className: "dc-panel-t",
						children: [/* @__PURE__ */ jsx("span", {
							className: "dc-panel-i",
							children: /* @__PURE__ */ jsx(Icon, {
								name: "alert",
								size: 17
							})
						}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
							id: "dc-hud-alerts-h",
							className: "dc-h2",
							children: "Medical alerts"
						}), /* @__PURE__ */ jsx("p", {
							className: "dc-panel-sub",
							children: "Read these before each patient sits down."
						})] })]
					})
				}), /* @__PURE__ */ jsx("ul", {
					className: "dc-hud-alist",
					children: alerts.map((r) => /* @__PURE__ */ jsxs("li", { children: [
						/* @__PURE__ */ jsx("span", {
							className: "dc-time",
							children: fmtTime(r.appointment.start)
						}),
						/* @__PURE__ */ jsx("a", {
							className: "dc-hud-aname",
							href: `#/patients/${r.patient.id}`,
							children: r.patient.name
						}),
						/* @__PURE__ */ jsx("span", {
							className: "dc-hud-atexts",
							children: r.alerts.map((x) => /* @__PURE__ */ jsxs("span", {
								className: cx("dc-hud-alert", x.severity === "high" && "is-high"),
								children: [/* @__PURE__ */ jsx(Icon, {
									name: "alert",
									size: 14
								}), x.text]
							}, x.text))
						})
					] }, r.appointment.id))
				})]
			}), /* @__PURE__ */ jsx(Panel, {
				title: "Visits by chair",
				icon: "chair",
				subtitle: rows.length ? `${rows.length} ${rows.length === 1 ? "visit" : "visits"} across ${practice.chairs.length} ${practice.chairs.length === 1 ? "chair" : "chairs"}` : void 0,
				className: "dc-hud-day",
				children: rows.length === 0 ? /* @__PURE__ */ jsx(Empty, {
					icon: "calendar",
					title: today ? "No visits today." : `No visits on ${fmtLong(date)}.`,
					sub: people.length ? "Nothing is booked for this day." : "This practice has no patients or staff yet."
				}) : /* @__PURE__ */ jsx("div", {
					className: "dc-hud-chairs",
					children: chairs.map((c) => {
						const list = rows.filter((r) => c.id ? r.appointment.chair_id === c.id : !practice.chairs.some((x) => x.id === r.appointment.chair_id));
						return /* @__PURE__ */ jsxs("section", {
							className: "dc-hud-chair",
							"aria-label": `${c.name}, ${list.length} ${list.length === 1 ? "visit" : "visits"}`,
							children: [/* @__PURE__ */ jsxs("h3", {
								className: "dc-hud-chair-h",
								children: [
									/* @__PURE__ */ jsx("span", { children: c.name }),
									c.kind && /* @__PURE__ */ jsx("span", {
										className: "dc-meta",
										children: c.kind === "hygiene" ? "Hygiene" : "Operatory"
									}),
									/* @__PURE__ */ jsx(Count, { n: list.length })
								]
							}), list.length ? /* @__PURE__ */ jsx("ol", {
								className: "dc-hud-visits",
								children: list.map((r) => /* @__PURE__ */ jsx(Visit, { r }, r.appointment.id))
							}) : /* @__PURE__ */ jsx("p", {
								className: "dc-meta dc-hud-free",
								children: "No visits in this chair."
							})]
						}, c.id || "other");
					})
				})
			})]
		}), /* @__PURE__ */ jsxs("div", {
			className: "dc-stack",
			children: [/* @__PURE__ */ jsx(Panel, {
				title: "Needs you",
				icon: "flag",
				subtitle: `Ordered for ${user.role === "dentist" ? "a dentist" : user.role === "hygienist" ? "a hygienist" : "the front office"}.`,
				actions: needs.length ? /* @__PURE__ */ jsx(Count, {
					n: needs.length,
					tone: "accent",
					label: `${needs.length} open items`
				}) : void 0,
				className: "dc-hud-needp",
				children: /* @__PURE__ */ jsx("div", {
					className: "dc-needs",
					children: needs.length ? /* @__PURE__ */ jsx("ul", {
						className: "dc-hud-needs",
						children: needs
					}) : /* @__PURE__ */ jsx("p", {
						className: "dc-meta",
						children: "Nothing waiting. Nice work."
					})
				})
			}), /* @__PURE__ */ jsx(NextDay, {
				date,
				setDate
			})]
		})]
	})] });
}
function Need({ icon, tone, text, sub, ids, action }) {
	return /* @__PURE__ */ jsxs("li", {
		className: "dc-hud-need",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "dc-hud-need-i",
				"data-tone": tone,
				children: /* @__PURE__ */ jsx(Icon, {
					name: icon,
					size: 16
				})
			}),
			/* @__PURE__ */ jsxs("span", {
				className: "dc-hud-need-b",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "dc-hud-need-t",
						children: text
					}),
					ids && /* @__PURE__ */ jsx("span", {
						className: "dc-meta dc-need-ids",
						children: ids
					}),
					sub && /* @__PURE__ */ jsx("span", {
						className: "dc-meta",
						children: sub
					})
				]
			}),
			action
		]
	});
}
function Visit({ r }) {
	const { people } = useApp();
	const a = r.appointment;
	const flags = r.flags.filter((f) => f !== "unconfirmed" && FLAG[f]);
	return /* @__PURE__ */ jsxs("li", {
		className: "dc-hud-visit",
		"data-tone": toneOf(people, a.provider_id) ?? "grey",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dc-hud-vtop",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "dc-time",
						children: fmtTime(a.start)
					}),
					/* @__PURE__ */ jsxs("span", {
						className: "dc-meta dc-num",
						children: [a.minutes, " min"]
					}),
					/* @__PURE__ */ jsx(ApptChip, { s: a.status })
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-hud-vname",
				children: [
					/* @__PURE__ */ jsx("a", {
						href: `#/patients/${r.patient.id}`,
						children: r.patient.name
					}),
					" ",
					/* @__PURE__ */ jsx("span", {
						className: "dc-meta",
						children: r.patient.age
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-meta dc-hud-vmeta",
				children: [
					kindLabel(a.kind),
					/* @__PURE__ */ jsx(Dot, {}),
					nameOf(people, a.provider_id)
				]
			}),
			a.note && /* @__PURE__ */ jsx("div", {
				className: "dc-meta dc-hud-vnote",
				children: a.note
			}),
			(r.alerts.length > 0 || flags.length > 0) && /* @__PURE__ */ jsxs("div", {
				className: "dc-hud-flags",
				children: [r.alerts.map((x) => /* @__PURE__ */ jsx(Chip, {
					tone: "alert",
					icon: "alert",
					solid: x.severity === "high",
					children: x.text
				}, x.text)), flags.map((f) => /* @__PURE__ */ jsx(Chip, {
					tone: FLAG[f].tone,
					icon: FLAG[f].icon,
					dashed: FLAG[f].dashed,
					children: FLAG[f].label
				}, f))]
			})
		]
	});
}
function NextDay({ date, setDate }) {
	const { api, practice } = useApp();
	const next = nextOpen(date, practice.practice.closed_dates);
	const s = useLoad(() => api.huddle(next), [next]);
	const d = s.data && s.data.date === next ? s.data : null;
	return /* @__PURE__ */ jsxs(Panel, {
		title: next === addDays(date, 1) ? "Tomorrow" : "Next open day",
		subtitle: fmtLong(next),
		icon: "calendar",
		className: "dc-hud-next",
		children: [s.error ? /* @__PURE__ */ jsxs("p", {
			className: "dc-meta",
			children: ["Could not load that day. ", errText(s.error.code, s.error.message)]
		}) : !d ? /* @__PURE__ */ jsx("div", {
			className: "dc-loading",
			"aria-busy": "true",
			"aria-label": "Loading",
			children: /* @__PURE__ */ jsx("div", { className: "dc-sk dc-sk-row" })
		}) : d.stats.appointments === 0 ? /* @__PURE__ */ jsx("p", {
			className: "dc-meta",
			children: "No visits booked yet."
		}) : /* @__PURE__ */ jsxs("ul", {
			className: "dc-hud-nlist",
			children: [
				/* @__PURE__ */ jsxs("li", { children: [
					/* @__PURE__ */ jsx("b", {
						className: "dc-num",
						children: d.stats.appointments
					}),
					" ",
					d.stats.appointments === 1 ? "visit" : "visits"
				] }),
				/* @__PURE__ */ jsxs("li", {
					className: cx(d.stats.unconfirmed > 0 && "is-warn"),
					children: [/* @__PURE__ */ jsx("b", {
						className: "dc-num",
						children: d.stats.unconfirmed
					}), " not confirmed"]
				}),
				/* @__PURE__ */ jsxs("li", {
					className: cx(d.stats.alerts > 0 && "is-alert"),
					children: [
						/* @__PURE__ */ jsx("b", {
							className: "dc-num",
							children: d.stats.alerts
						}),
						" ",
						d.stats.alerts === 1 ? "medical alert" : "medical alerts"
					]
				})
			]
		}), /* @__PURE__ */ jsxs("div", {
			className: "dc-actions",
			children: [/* @__PURE__ */ jsx(Button, {
				size: "sm",
				iconRight: "right",
				onClick: () => setDate(next),
				children: "Open that huddle"
			}), /* @__PURE__ */ jsxs("a", {
				className: "dc-btn dc-btn-sm",
				href: `#/schedule/${next}`,
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "calendar",
					size: 15
				}), "Schedule"]
			})]
		})]
	});
}
var css$12 = `
.dc-hud{display:flex;flex-direction:column;gap:18px;container:dc-hud/inline-size}
.dc-hud-step{display:inline-flex;gap:6px;align-items:center}
.dc-hud-body{display:flex;flex-direction:column;gap:18px;transition:opacity .15s}
.dc-hud-body.is-stale{opacity:.55}
.dc-hud-sum{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}
.dc-hud-stat{display:inline-flex;align-items:center;gap:8px;min-height:42px;padding:6px 14px 6px 11px;border:1px solid var(--dc-line);border-radius:999px;
 background:var(--dc-surface);color:var(--dc-body);text-decoration:none;font:inherit;font-size:var(--dc-fs-sm);font-weight:600;line-height:1.2;cursor:pointer;box-shadow:var(--dc-shadow-sm)}
span.dc-hud-stat{cursor:default}
.dc-root a.dc-hud-stat{color:var(--dc-body)}
.dc-hud-stat:is(a,button):hover{border-color:var(--dc-line-strong);background:var(--dc-hover);color:var(--dc-text)}
.dc-hud-stat b{font-size:var(--dc-fs-lg);line-height:1;color:var(--dc-text)}
.dc-hud-stat .dc-icon{color:var(--dc-hud-c,var(--dc-muted))}
.dc-hud-stat[data-tone=accent]{--dc-hud-c:var(--dc-brand)}
.dc-hud-stat[data-tone=warn]{--dc-hud-c:var(--dc-warn)}
.dc-hud-stat[data-tone=alert]{--dc-hud-c:var(--dc-alert)}
.dc-hud-stat[data-tone=ai]{--dc-hud-c:var(--dc-ai)}
.dc-hud-stat[data-tone=info]{--dc-hud-c:var(--dc-info)}
.dc-hud-stat:not(.is-zero)[data-tone=alert]{border-color:var(--dc-alert-line);background:var(--dc-alert-bg)}
.dc-hud-stat:not(.is-zero)[data-tone=warn]{border-color:var(--dc-warn-line)}
.dc-hud-stat:not(.is-zero)[data-tone=ai]{border-color:var(--dc-ai-line);border-style:dashed}
.dc-hud-stat.is-zero{box-shadow:none;background:transparent}
.dc-hud-stat.is-zero b,.dc-hud-stat.is-zero .dc-icon{color:var(--dc-muted)}
.dc-hud-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(300px,1fr);gap:18px;align-items:start}
@container dc-hud (width < 900px){.dc-hud-grid{grid-template-columns:minmax(0,1fr)}}
.dc-hud-alerts{border-color:var(--dc-alert-line);background:linear-gradient(180deg,var(--dc-alert-bg),var(--dc-surface) 80%)}
.dc-hud-alerts .dc-panel-i{background:var(--dc-alert);color:var(--dc-surface)}
.dc-hud-alerts:focus{outline:none}
.dc-hud-alerts:focus-visible{outline:2px solid var(--dc-alert);outline-offset:2px}
.dc-hud-alist{display:flex;flex-direction:column;margin:0;padding:0;list-style:none}
.dc-hud-alist li{display:grid;grid-template-columns:5.5rem minmax(0,12rem) minmax(0,1fr);gap:6px 12px;align-items:baseline;padding:9px 0;border-top:1px solid var(--dc-alert-line)}
.dc-hud-alist li:first-child{border-top:0;padding-top:0}
.dc-hud-alist .dc-time{font-weight:700;color:var(--dc-text)}
.dc-hud-aname{font-weight:700;color:var(--dc-text)!important}
.dc-hud-atexts{display:flex;flex-wrap:wrap;gap:4px 14px}
.dc-hud-alert{display:inline-flex;gap:6px;align-items:flex-start;color:var(--dc-text);font-weight:600}
.dc-hud-alert .dc-icon{color:var(--dc-alert);margin-top:3px}
.dc-hud-alert.is-high{color:var(--dc-alert)}
@container dc-hud (width < 560px){.dc-hud-alist li{grid-template-columns:auto minmax(0,1fr)}.dc-hud-atexts{grid-column:1/-1}}
.dc-hud-chairs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:14px;align-items:start}
.dc-hud-chair{display:flex;flex-direction:column;gap:8px;min-width:0}
.dc-hud-chair-h{display:flex;align-items:center;gap:8px;font-size:var(--dc-fs-sm);font-weight:700;color:var(--dc-text);margin:0;padding-bottom:6px;border-bottom:1px solid var(--dc-line)}
.dc-hud-chair-h .dc-count{margin-left:auto}
.dc-hud-visits{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;list-style:none}
.dc-hud-free{padding:8px 0}
.dc-hud-visit{--dc-hud-p:var(--dc-p-grey);display:flex;flex-direction:column;gap:4px;padding:10px 12px;border:1px solid var(--dc-line);border-left:4px solid var(--dc-hud-p);border-radius:10px;background:var(--dc-surface);min-width:0}
.dc-hud-visit[data-tone=teal]{--dc-hud-p:var(--dc-p-teal)}
.dc-hud-visit[data-tone=violet]{--dc-hud-p:var(--dc-p-violet)}
.dc-hud-visit[data-tone=amber]{--dc-hud-p:var(--dc-p-amber)}
.dc-hud-vtop{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}
.dc-hud-vtop .dc-time{font-weight:700;color:var(--dc-text)}
.dc-hud-vtop .dc-chip{margin-left:auto}
.dc-hud-vname{font-weight:700;font-size:var(--dc-fs-md);line-height:1.3;overflow-wrap:anywhere}
.dc-hud-vname a{color:var(--dc-text);text-decoration:none}
.dc-hud-vname a:hover{text-decoration:underline;color:var(--dc-text)}
.dc-hud-vmeta{display:flex;flex-wrap:wrap;align-items:center}
.dc-hud-vnote{font-style:italic}
.dc-hud-flags{display:flex;flex-wrap:wrap;gap:4px;margin-top:2px}
.dc-hud-flags .dc-chip{white-space:normal;text-align:left}
.dc-hud-needs{display:flex;flex-direction:column;margin:0;padding:0;list-style:none}
.dc-hud-need{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--dc-line)}
.dc-hud-need:first-child{border-top:0;padding-top:0}
.dc-hud-need-i{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:var(--dc-sunk);color:var(--dc-muted);border:1px solid var(--dc-line)}
.dc-hud-need-i[data-tone=ai]{background:var(--dc-ai-bg);color:var(--dc-ai);border:1px dashed var(--dc-ai-line)}
.dc-hud-need-i[data-tone=warn]{background:var(--dc-warn-bg);color:var(--dc-warn);border-color:var(--dc-warn-line)}
.dc-hud-need-i[data-tone=info]{background:var(--dc-info-bg);color:var(--dc-info);border-color:var(--dc-info-line)}
.dc-hud-need-b{display:flex;flex-direction:column;gap:2px;min-width:0}
.dc-hud-need-t{color:var(--dc-text);font-size:var(--dc-fs-sm);line-height:1.4;overflow-wrap:anywhere}
.dc-need-ids{font-family:var(--dc-num);font-size:var(--dc-fs-xs)}
.dc-hud-nlist{display:flex;flex-wrap:wrap;gap:6px 16px;margin:0;padding:0;list-style:none;font-size:var(--dc-fs-sm)}
.dc-hud-nlist b{font-size:var(--dc-fs-lg);color:var(--dc-text);margin-right:2px}
.dc-hud-nlist .is-warn b{color:var(--dc-warn)}
.dc-hud-nlist .is-alert b{color:var(--dc-alert)}
@media (max-width:640px){.dc-hud-sum{gap:6px}.dc-hud-stat{min-height:44px;padding:6px 12px 6px 10px}}
@container dc-hud (width < 560px){.dc-hud-sum{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.dc-hud-sum>li{display:flex;min-width:0}.dc-hud-sum .dc-hud-stat{flex:1;min-width:0;border-radius:12px}}
`;
// src/schedule.tsx
var SLOT = 15;
var clock = new Intl.DateTimeFormat("en-US", {
	hour: "2-digit",
	minute: "2-digit",
	hourCycle: "h23",
	timeZone: "America/Los_Angeles"
});
var minOf = (d) => {
	const p = clock.formatToParts(typeof d === "string" ? new Date(d) : d);
	return Number(p.find((x) => x.type === "hour")?.value ?? 0) % 24 * 60 + Number(p.find((x) => x.type === "minute")?.value ?? 0);
};
var hm = (s, dflt) => {
	const m = s?.match(/^(\d{1,2}):(\d{2})/);
	return m ? Number(m[1]) * 60 + Number(m[2]) : dflt;
};
var hourLabel = (min) => {
	const h = Math.floor(min / 60) % 24;
	return `${(h + 11) % 12 + 1} ${h < 12 ? "AM" : "PM"}`;
};
var weekOf = (d) => {
	const mon = addDays(d, -(((/* @__PURE__ */ new Date(`${d}T12:00:00Z`)).getUTCDay() + 6) % 7));
	return [mon, addDays(mon, 6)];
};
var endOf = (a) => new Date(Date.parse(a.start) + a.minutes * 6e4).toISOString();
var dayLabel = (d) => (/* @__PURE__ */ new Date(`${d}T12:00:00`)).toLocaleDateString("en-US", { weekday: "short" });
var dayNum = (d) => Number(d.slice(8, 10));
var NEXT = {
	scheduled: {
		to: "confirmed",
		label: "Confirm"
	},
	unconfirmed: {
		to: "confirmed",
		label: "Confirm"
	},
	confirmed: {
		to: "checked_in",
		label: "Check in"
	},
	checked_in: {
		to: "in_chair",
		label: "Seat in chair"
	},
	in_chair: {
		to: "done",
		label: "Mark done"
	}
};
var SIDE = {
	scheduled: [{
		to: "cancelled",
		label: "Cancel visit",
		ask: "Cancel this visit?"
	}],
	unconfirmed: [{
		to: "cancelled",
		label: "Cancel visit",
		ask: "Cancel this visit?"
	}],
	confirmed: [{
		to: "no_show",
		label: "No show",
		ask: "Mark this visit as a no show?"
	}, {
		to: "cancelled",
		label: "Cancel visit",
		ask: "Cancel this visit?"
	}]
};
function Schedule() {
	const { api, practice, people } = useApp();
	const [day, setDay] = useDayRoute("schedule", practice.today);
	const [from, to] = weekOf(day);
	const s = useLoad(() => api.appointments(from, to).then((r) => ({
		from,
		list: r.appointments
	})), [from, to]);
	const [sel, setSel] = useState(null);
	useEffect(() => setSel(null), [day]);
	const data = s.data && s.data.from === from ? s.data : null;
	const visits = data ? data.list.filter((a) => a.start.startsWith(day)) : [];
	const live = visits.filter((a) => a.status !== "cancelled");
	const closed = isClosed(day, practice.practice.closed_dates) && live.length === 0;
	const sub = !data ? "\xA0" : closed ? "The office is closed." : `${live.length} ${live.length === 1 ? "visit" : "visits"} · ${practice.chairs.length} ${practice.chairs.length === 1 ? "chair" : "chairs"}`;
	const days = data ? Array.from({ length: 7 }, (_, i) => addDays(from, i)).filter((x, i) => i < 5 || x === day || data.list.some((a) => a.start.startsWith(x))) : [];
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-sch",
		children: [/* @__PURE__ */ jsx(PageTitle, {
			eyebrow: day === practice.today ? "Schedule · Today" : "Schedule",
			title: fmtLong(day),
			sub,
			actions: /* @__PURE__ */ jsx(DayStepper, {
				day,
				today: practice.today,
				set: setDay
			})
		}), s.error ? /* @__PURE__ */ jsx(ErrorCard, {
			e: s.error,
			retry: s.reload
		}) : !data ? /* @__PURE__ */ jsx(Loading, { rows: 8 }) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("div", {
			className: "dc-sch-bar",
			children: [/* @__PURE__ */ jsx(Segmented, {
				label: "Day of the week",
				size: "sm",
				value: day,
				onChange: setDay,
				options: days.map((x) => {
					const n = data.list.filter((a) => a.start.startsWith(x) && a.status !== "cancelled").length;
					const shut = isClosed(x, practice.practice.closed_dates) && n === 0;
					return {
						key: x,
						label: /* @__PURE__ */ jsxs("span", {
							className: "dc-sch-dk",
							children: [
								dayLabel(x),
								" ",
								/* @__PURE__ */ jsx("span", {
									className: "dc-num",
									children: dayNum(x)
								}),
								shut && /* @__PURE__ */ jsx("span", {
									className: "dc-sch-shut",
									children: " · closed"
								})
							]
						}),
						count: shut ? void 0 : n,
						title: shut ? "Closed" : `${n} ${n === 1 ? "visit" : "visits"}`
					};
				})
			}), practice.providers.length > 0 && /* @__PURE__ */ jsxs("ul", {
				className: "dc-sch-legend",
				"aria-label": "Legend",
				children: [
					practice.providers.map((p) => /* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("span", {
						className: cx("dc-pdot", p.color && `dc-prov-${p.color}`),
						"aria-hidden": "true"
					}), cleanName(p.name)] }, p.id)),
					/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Shape, { s: "accepted" }), "Confirmed"] }),
					/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Shape, { s: "watch" }), "Not confirmed"] }),
					/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Icon, {
						name: "alert",
						size: 13,
						className: "dc-sch-alert"
					}), "Medical alert"] })
				]
			})]
		}), closed ? /* @__PURE__ */ jsx(Panel, { children: /* @__PURE__ */ jsx(Empty, {
			icon: "calendar",
			title: `The office is closed on ${fmtLong(day)}.`,
			sub: "No visits are booked on closed days.",
			action: /* @__PURE__ */ jsx(Button, {
				iconRight: "right",
				onClick: () => setDay(nextOpen(day, practice.practice.closed_dates)),
				children: "Next open day"
			})
		}) }) : practice.chairs.length === 0 ? /* @__PURE__ */ jsx(Panel, { children: /* @__PURE__ */ jsx(Empty, {
			icon: "chair",
			title: "No chairs set up yet.",
			sub: people.length ? "Add chairs to the practice to see the day by chair." : "This practice has no data yet. The owner can load the test practice from the debug view."
		}) }) : /* @__PURE__ */ jsx(DayView, {
			day,
			visits,
			sel,
			setSel,
			reload: s.reload
		})] })]
	});
}
function DayView({ day, visits, sel, setSel, reload }) {
	const { practice, people } = useApp();
	const box = useRef(null);
	const w = useWidth(box);
	const narrow = w > 0 && w <= 978;
	const hours = practice.practice.hours;
	const open = hm(hours?.open, 480), close = hm(hours?.close, 1020);
	const start = Math.floor(Math.min(open, ...visits.map((a) => minOf(a.start))) / 60) * 60;
	const end = Math.ceil(Math.max(close, ...visits.map((a) => minOf(a.start) + a.minutes)) / 60) * 60;
	const rows = Math.max(1, (end - start) / SLOT);
	const chairs = [...practice.chairs];
	if (visits.some((a) => !practice.chairs.some((c) => c.id === a.chair_id))) chairs.push({
		id: "",
		name: "Other",
		kind: ""
	});
	const col = (a) => Math.max(0, chairs.findIndex((c) => c.id === a.chair_id || !c.id && !practice.chairs.some((x) => x.id === a.chair_id)));
	const [now, setNow] = useState(() => minOf(/* @__PURE__ */ new Date()));
	useEffect(() => {
		const h = setInterval(() => setNow(minOf(/* @__PURE__ */ new Date())), 6e4);
		return () => clearInterval(h);
	}, []);
	const showNow = day === practice.today && now >= start && now < end;
	const selA = visits.find((a) => a.id === sel) ?? null;
	const detailId = useId();
	const hourList = Array.from({ length: (end - start) / 60 }, (_, i) => start + i * 60);
	const byHour = hourList.map((h) => [h, visits.filter((a) => {
		const m = minOf(a.start);
		return m >= h && m < h + 60;
	})]).filter(([, l]) => l.length > 0);
	const early = visits.filter((a) => minOf(a.start) < start);
	const block = (a, list = false) => {
		const st = apptOf(a.status);
		const chair = chairs[col(a)]?.name ?? "";
		return /* @__PURE__ */ jsxs("button", {
			type: "button",
			className: cx(list ? "dc-sch-item" : "dc-sch-block", `is-${a.status}`, a.minutes <= SLOT && "is-short", sel === a.id && "is-sel"),
			"data-tone": toneOf(people, a.provider_id) ?? "grey",
			"aria-expanded": sel === a.id,
			"aria-controls": sel === a.id ? detailId : void 0,
			style: list ? void 0 : {
				gridColumn: col(a) + 2,
				gridRow: `${2 + Math.max(0, Math.floor((minOf(a.start) - start) / SLOT))} / span ${Math.max(1, Math.round(a.minutes / SLOT))}`
			},
			onClick: () => setSel(sel === a.id ? null : a.id),
			children: [
				/* @__PURE__ */ jsxs("span", {
					className: "dc-sch-b1",
					children: [/* @__PURE__ */ jsx("span", {
						className: "dc-time",
						children: fmtTime(a.start)
					}), /* @__PURE__ */ jsxs("span", {
						className: "dc-sch-st",
						children: [/* @__PURE__ */ jsx(Shape, {
							s: st.shape,
							size: 11
						}), st.label]
					})]
				}),
				/* @__PURE__ */ jsxs("span", {
					className: "dc-sch-b2",
					children: [/* @__PURE__ */ jsx("span", { children: a.patient_name ?? a.patient_id }), a.alerts ? /* @__PURE__ */ jsx(Icon, {
						name: "alert",
						size: 13,
						className: "dc-sch-alert"
					}) : null]
				}),
				/* @__PURE__ */ jsxs("span", {
					className: "dc-sch-b3",
					children: [
						kindLabel(a.kind),
						" · ",
						a.minutes,
						" min",
						list && chair ? ` · ${chair}` : ""
					]
				}),
				/* @__PURE__ */ jsxs("span", {
					className: "dc-sr",
					children: [list ? "" : `, ${chair}`, a.alerts ? `, ${a.alerts} medical ${a.alerts === 1 ? "alert" : "alerts"}` : ""]
				})
			]
		}, a.id);
	};
	return /* @__PURE__ */ jsxs("div", {
		ref: box,
		className: cx("dc-sch-day", selA && !narrow && "has-sel"),
		children: [
			/* @__PURE__ */ jsxs("section", {
				className: "dc-sch-board",
				"aria-label": `Visits on ${fmtLong(day)}`,
				children: [
					visits.length === 0 && /* @__PURE__ */ jsx("div", {
						className: "dc-sch-none",
						children: /* @__PURE__ */ jsx(Empty, {
							icon: "calendar",
							title: "No visits on this day.",
							sub: "Nothing is booked yet."
						})
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-sch-grid",
						style: {
							"--dc-sch-cols": chairs.length,
							"--dc-sch-rows": rows
						},
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "dc-sch-corner",
								"aria-hidden": "true"
							}),
							chairs.map((c, i) => /* @__PURE__ */ jsxs("div", {
								className: "dc-sch-ch",
								style: { gridColumn: i + 2 },
								children: [/* @__PURE__ */ jsx("b", { children: c.name }), c.kind && /* @__PURE__ */ jsx("span", { children: c.kind === "hygiene" ? "Hygiene" : "Operatory" })]
							}, c.id || "other")),
							hourList.map((h) => /* @__PURE__ */ jsx("div", {
								className: "dc-sch-hour",
								"aria-hidden": "true",
								style: { gridRow: `${2 + (h - start) / SLOT} / span ${60 / SLOT}` },
								children: /* @__PURE__ */ jsx("span", {
									className: "dc-time",
									children: hourLabel(h)
								})
							}, h)),
							chairs.map((c, i) => /* @__PURE__ */ jsx("div", {
								className: "dc-sch-col",
								"aria-hidden": "true",
								style: {
									gridColumn: i + 2,
									gridRow: `2 / span ${rows}`
								}
							}, `l-${c.id || "other"}`)),
							visits.map((a) => block(a)),
							showNow && /* @__PURE__ */ jsx("div", {
								className: "dc-sch-now",
								"aria-hidden": "true",
								style: {
									gridRow: 2 + Math.floor((now - start) / SLOT),
									marginTop: `calc(var(--dc-sch-row) * ${(now - start) % SLOT / SLOT})`
								},
								children: /* @__PURE__ */ jsx("span", {})
							})
						]
					}),
					visits.length > 0 && /* @__PURE__ */ jsxs("ol", {
						className: "dc-sch-list",
						"aria-label": "Visits by hour",
						children: [early.length > 0 && /* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("h3", {
							className: "dc-sch-lh",
							children: "Earlier"
						}), /* @__PURE__ */ jsx("div", {
							className: "dc-sch-litems",
							children: early.map((a) => block(a, true))
						})] }), byHour.map(([h, list]) => /* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("h3", {
							className: "dc-sch-lh",
							children: hourLabel(h)
						}), /* @__PURE__ */ jsx("div", {
							className: "dc-sch-litems",
							children: list.map((a) => block(a, true))
						})] }, h))]
					})
				]
			}),
			selA && !narrow && /* @__PURE__ */ jsx("aside", {
				className: "dc-panel dc-sch-side",
				id: detailId,
				"aria-label": `Visit: ${selA.patient_name ?? selA.patient_id}`,
				children: /* @__PURE__ */ jsx(Detail$1, {
					a: selA,
					chair: chairs[col(selA)]?.name ?? "",
					close: () => setSel(null),
					reload
				})
			}),
			selA && narrow && /* @__PURE__ */ jsx(DetailDialog, {
				id: detailId,
				a: selA,
				chair: chairs[col(selA)]?.name ?? "",
				close: () => setSel(null),
				reload
			})
		]
	});
}
function Detail$1({ a, chair, close, reload, headingId, modal }) {
	const { api, user, notify, people } = useApp();
	const [busy, setBusy] = useState(null);
	const [ask, setAsk] = useState(null);
	useEffect(() => setAsk(null), [a.id, a.status]);
	const next = NEXT[a.status];
	const name = a.patient_name ?? a.patient_id;
	const move = async (to) => {
		setBusy(to);
		try {
			await api.patchAppointment(a.id, {
				user_id: user.id,
				status: to
			});
			notify(`${name}: ${apptOf(to).label.toLowerCase()}`, "success");
			setAsk(null);
			reload();
		} catch (e) {
			const x = toApiError(e);
			notify(errText(x.code, x.message), "error");
		} finally {
			setBusy(null);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-sch-detail",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dc-sch-dh",
				children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
					className: "dc-eyebrow",
					children: "Visit"
				}), /* @__PURE__ */ jsx(modal ? "h1" : "h2", {
					id: headingId,
					className: "dc-h2",
					children: name
				})] }), /* @__PURE__ */ jsx(IconButton, {
					icon: "x",
					label: "Close visit details",
					size: "sm",
					onClick: close
				})]
			}),
			/* @__PURE__ */ jsxs("dl", {
				className: "dc-sch-dl",
				children: [
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "When" }), /* @__PURE__ */ jsxs("dd", { children: [
						/* @__PURE__ */ jsx("span", {
							className: "dc-sch-nw",
							children: fmtDate(a.start)
						}),
						" · ",
						/* @__PURE__ */ jsxs("span", {
							className: "dc-time dc-sch-nw",
							children: [
								fmtTime(a.start),
								"–",
								fmtTime(endOf(a))
							]
						}),
						" ",
						/* @__PURE__ */ jsxs("span", {
							className: "dc-meta dc-sch-nw",
							children: [
								"(",
								a.minutes,
								" min)"
							]
						})
					] })] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Chair" }), /* @__PURE__ */ jsx("dd", { children: chair || a.chair_id })] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Provider" }), /* @__PURE__ */ jsxs("dd", {
						className: "dc-sch-prov",
						children: [/* @__PURE__ */ jsx(Avatar, {
							name: nameOf(people, a.provider_id),
							tone: toneOf(people, a.provider_id),
							size: "sm"
						}), nameOf(people, a.provider_id)]
					})] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Visit" }), /* @__PURE__ */ jsx("dd", { children: kindLabel(a.kind) })] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Status" }), /* @__PURE__ */ jsx("dd", { children: /* @__PURE__ */ jsx(ApptChip, { s: a.status }) })] })
				]
			}),
			a.alerts ? /* @__PURE__ */ jsxs("a", {
				className: "dc-sch-alertlink",
				href: `#/patients/${a.patient_id}`,
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "alert",
					size: 16
				}), /* @__PURE__ */ jsxs("span", { children: [
					a.alerts,
					" medical ",
					a.alerts === 1 ? "alert" : "alerts",
					". Read ",
					a.alerts === 1 ? "it" : "them",
					" in the chart."
				] })]
			}) : null,
			a.note && /* @__PURE__ */ jsxs("p", {
				className: "dc-note",
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "notes",
					size: 16
				}), /* @__PURE__ */ jsx("span", { children: a.note })]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-actions",
				children: [next && /* @__PURE__ */ jsx(Button, {
					variant: "primary",
					icon: "check",
					busy: busy === next.to,
					"data-autofocus": modal || void 0,
					onClick: () => move(next.to),
					children: next.label
				}), /* @__PURE__ */ jsxs("a", {
					className: "dc-btn dc-btn-secondary dc-btn-md",
					href: `#/patients/${a.patient_id}`,
					children: [/* @__PURE__ */ jsx(Icon, {
						name: "user",
						size: 17
					}), /* @__PURE__ */ jsx("span", {
						className: "dc-btn-l",
						children: "Open chart"
					})]
				})]
			}),
			SIDE[a.status] && /* @__PURE__ */ jsx("div", {
				className: "dc-sch-side-acts",
				children: ask ? /* @__PURE__ */ jsxs("div", {
					className: "dc-sch-ask",
					role: "group",
					"aria-label": ask.ask,
					children: [/* @__PURE__ */ jsx("span", { children: ask.ask }), /* @__PURE__ */ jsxs("div", {
						className: "dc-actions",
						children: [/* @__PURE__ */ jsx(Button, {
							size: "sm",
							variant: "secondary",
							autoFocus: true,
							onClick: () => setAsk(null),
							children: "Keep visit"
						}), /* @__PURE__ */ jsx(Button, {
							size: "sm",
							variant: "danger",
							busy: busy === ask.to,
							onClick: () => move(ask.to),
							children: ask.label
						})]
					})]
				}) : /* @__PURE__ */ jsx("div", {
					className: "dc-actions",
					children: SIDE[a.status].map((x) => /* @__PURE__ */ jsx(Button, {
						size: "sm",
						variant: "ghost",
						onClick: () => setAsk(x),
						children: x.label
					}, x.to))
				})
			})
		]
	});
}
function DetailDialog({ id, a, chair, close, reload }) {
	const ref = useRef(null);
	const hid = useId();
	const down = useRef(false);
	useEffect(() => {
		const d = ref.current;
		if (d && !d.open) {
			d.showModal();
			d.querySelector("[data-autofocus]")?.focus();
		}
		return () => {
			if (d?.open) d.close();
		};
	}, []);
	const outside = (e) => {
		const r = ref.current.getBoundingClientRect();
		return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
	};
	return /* @__PURE__ */ jsx("dialog", {
		ref,
		id,
		className: "dc-sch-dialog",
		"aria-labelledby": hid,
		closedby: "any",
		onClose: close,
		onPointerDown: (e) => {
			down.current = outside(e);
		},
		onPointerUp: (e) => {
			if (down.current && outside(e) && !("closedBy" in HTMLDialogElement.prototype)) ref.current?.close();
		},
		children: /* @__PURE__ */ jsx(Detail$1, {
			a,
			chair,
			close: () => ref.current?.close(),
			reload,
			headingId: hid,
			modal: true
		})
	});
}
var css$11 = `
.dc-sch-nw{white-space:nowrap}
.dc-sch{display:flex;flex-direction:column;gap:16px}
.dc-sch-bar{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:space-between}
.dc-sch-dk{white-space:nowrap}
.dc-sch-shut{color:var(--dc-muted);font-weight:500}
.dc-sch-legend{display:flex;flex-wrap:wrap;gap:4px 14px;margin:0;padding:0;list-style:none;font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-sch-legend li{display:inline-flex;align-items:center;gap:6px}
.dc-sch-legend .dc-shape{color:var(--dc-text)}
.dc-sch-alert{color:var(--dc-alert);flex:none}
.dc-sch-day{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;align-items:start}
.dc-sch-day.has-sel{grid-template-columns:minmax(0,1fr) minmax(280px,320px)}
.dc-sch-board{container:dc-sch/inline-size;min-width:0;background:var(--dc-surface);border:1px solid var(--dc-line);border-radius:var(--dc-r-lg);box-shadow:var(--dc-shadow-sm);overflow:clip}
.dc-sch-none{border-bottom:1px solid var(--dc-line)}
.dc-sch-grid{--dc-sch-row:1.375rem;display:grid;grid-template-columns:3.75rem repeat(var(--dc-sch-cols),minmax(0,1fr));
 grid-template-rows:auto repeat(var(--dc-sch-rows),var(--dc-sch-row));position:relative}
.dc-sch-corner{grid-row:1;grid-column:1;border-bottom:1px solid var(--dc-line);background:var(--dc-sunk)}
.dc-sch-ch{grid-row:1;display:flex;flex-direction:column;gap:1px;padding:8px 10px;border-bottom:1px solid var(--dc-line);border-left:1px solid var(--dc-line);background:var(--dc-sunk);position:sticky;top:var(--dc-top-h,0px);z-index:2;min-width:0}
.dc-sch-ch b{color:var(--dc-text);font-size:var(--dc-fs-sm)}
.dc-sch-ch span{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-sch-hour{grid-column:1/-1;border-top:1px solid var(--dc-line);padding:2px 8px 0 0;pointer-events:none;
 background:linear-gradient(transparent calc(50% - .5px),color-mix(in oklab,var(--dc-line) 55%,transparent) calc(50% - .5px),color-mix(in oklab,var(--dc-line) 55%,transparent) calc(50% + .5px),transparent calc(50% + .5px)) no-repeat 3.75rem 0/calc(100% - 3.75rem) 100%}
.dc-sch-hour .dc-time{display:block;width:3.75rem;text-align:right;padding-right:8px;font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-sch-col{border-left:1px solid var(--dc-line);pointer-events:none}
.dc-sch-block{--dc-sch-p:var(--dc-p-grey);position:relative;z-index:1;margin:2px 4px;min-width:0;overflow:hidden;display:flex;flex-direction:column;align-items:stretch;gap:1px;text-align:left;
 padding:4px 8px 4px 9px;border:1px solid color-mix(in oklab,var(--dc-sch-p) 38%,transparent);border-left:4px solid var(--dc-sch-p);border-radius:8px;cursor:pointer;
 background:color-mix(in oklab,var(--dc-sch-p) 11%,var(--dc-surface));color:var(--dc-text);font-size:var(--dc-fs-xs);line-height:1.3}
.dc-sch-block:hover{background:color-mix(in oklab,var(--dc-sch-p) 18%,var(--dc-surface))}
.dc-sch-block.is-sel{box-shadow:0 0 0 2px var(--dc-surface),0 0 0 4px var(--dc-sch-p)}
:is(.dc-sch-block,.dc-sch-item)[data-tone=teal]{--dc-sch-p:var(--dc-p-teal)}
:is(.dc-sch-block,.dc-sch-item)[data-tone=violet]{--dc-sch-p:var(--dc-p-violet)}
:is(.dc-sch-block,.dc-sch-item)[data-tone=amber]{--dc-sch-p:var(--dc-p-amber)}
:is(.dc-sch-block,.dc-sch-item):is(.is-cancelled,.is-no_show){border-style:dashed;background:var(--dc-sunk);color:var(--dc-muted)}
:is(.dc-sch-block,.dc-sch-item):is(.is-cancelled,.is-no_show) .dc-sch-b2>span:first-child{text-decoration:line-through}
.dc-sch-b1{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.dc-sch-b1 .dc-time{font-weight:700}
.dc-sch-st{display:inline-flex;align-items:center;gap:4px;color:var(--dc-muted);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.dc-sch-b2{display:flex;align-items:center;gap:5px;font-weight:700;font-size:var(--dc-fs-sm);min-width:0}
.dc-sch-b2>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dc-sch-b3{color:var(--dc-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-sch-block.is-short .dc-sch-b3{display:none}
.dc-sch-now{grid-column:2/-1;align-self:start;height:2px;background:var(--dc-alert);position:relative;z-index:3;pointer-events:none}
.dc-sch-now span{position:absolute;left:-5px;top:-4px;width:10px;height:10px;border-radius:50%;background:var(--dc-alert)}
.dc-sch-list{display:none;margin:0;padding:6px 14px 14px;list-style:none;flex-direction:column;gap:12px}
.dc-sch-lh{margin:8px 0 6px;font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--dc-muted)}
.dc-sch-litems{display:flex;flex-direction:column;gap:8px}
.dc-sch-item{--dc-sch-p:var(--dc-p-grey);display:flex;flex-direction:column;gap:2px;width:100%;text-align:left;padding:10px 12px;border:1px solid var(--dc-line);border-left:4px solid var(--dc-sch-p);
 border-radius:10px;background:var(--dc-surface);color:var(--dc-text);cursor:pointer;font-size:var(--dc-fs-sm);line-height:1.35}
.dc-sch-item:hover{background:var(--dc-hover)}
.dc-sch-item .dc-sch-b2{font-size:var(--dc-fs-md)}
@container dc-sch (width < 520px){.dc-sch-grid{display:none}.dc-sch-list{display:flex}}
.dc-sch-side{position:sticky;top:calc(var(--dc-top-h,86px) + 12px);padding:16px}
.dc-sch-detail{display:flex;flex-direction:column;gap:14px}
.dc-sch-dh{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.dc-sch-dh .dc-h2{margin:0;overflow-wrap:anywhere}
.dc-sch-dl{display:flex;flex-direction:column;gap:8px;margin:0;font-size:var(--dc-fs-sm)}
.dc-sch-dl>div{display:grid;grid-template-columns:5.5rem minmax(0,1fr);gap:8px;align-items:baseline}
.dc-sch-dl dt{color:var(--dc-muted);font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.04em;text-transform:uppercase}
.dc-sch-dl dd{margin:0;color:var(--dc-text)}
.dc-sch-prov{display:flex;align-items:center;gap:6px}
.dc-sch-alertlink{display:flex;gap:8px;align-items:flex-start;padding:9px 11px;border-radius:10px;background:var(--dc-alert-bg);border:1px solid var(--dc-alert-line);font-size:var(--dc-fs-sm);font-weight:600}
.dc-root a.dc-sch-alertlink{color:var(--dc-alert)}
.dc-sch-alertlink .dc-icon{margin-top:2px}
.dc-sch-side-acts{border-top:1px dashed var(--dc-line);padding-top:10px}
.dc-sch-ask{display:flex;flex-direction:column;gap:8px;font-size:var(--dc-fs-sm);font-weight:600;color:var(--dc-text)}
.dc-sch-dialog{width:min(30rem,calc(100% - 24px));max-height:calc(100dvh - 32px);border:1px solid var(--dc-line);border-radius:16px;padding:18px;background:var(--dc-raised);color:var(--dc-body);box-shadow:var(--dc-shadow-lg)}
.dc-sch-dialog:modal{overscroll-behavior:contain}
.dc-sch-dialog::backdrop{background:color-mix(in oklab,var(--dc-text,black) 55%,transparent);overflow:hidden;overscroll-behavior:contain}
.dc-dark .dc-sch-dialog::backdrop{background:color-mix(in oklab,var(--dc-bg,black) 75%,transparent)}
@media (max-width:640px){.dc-sch-bar{flex-direction:column;align-items:stretch}.dc-sch-bar .dc-seg{align-self:flex-start}}
`;
// src/patients.tsx
function useDebounced(v, ms) {
	const [d, setD] = useState(v);
	useEffect(() => {
		const h = setTimeout(() => setD(v), ms);
		return () => clearTimeout(h);
	}, [v, ms]);
	return d;
}
function useSlashFocus(ref) {
	useEffect(() => {
		const f = (e) => {
			const t = e.target;
			if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || t?.closest("input,textarea,select,[contenteditable=true]")) return;
			e.preventDefault();
			ref.current?.focus();
		};
		document.addEventListener("keydown", f);
		return () => document.removeEventListener("keydown", f);
	}, [ref]);
}
function Patients() {
	const { api, practice, people, go } = useApp();
	const [q, setQ] = useState("");
	const dq = useDebounced(q.trim(), 180);
	const [prov, setProv] = useState("");
	const [alerts, setAlerts] = useState(false);
	const search = useRef(null);
	useSlashFocus(search);
	const s = useLoad(() => api.patients({
		q: dq,
		provider_id: prov || void 0,
		has_alert: alerts
	}), [
		dq,
		prov,
		alerts
	], { keep: true });
	const filtered = !!dq || !!prov || alerts;
	const n = s.data?.patients.length;
	const capId = useId();
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-pts",
		children: [
			/* @__PURE__ */ jsx(PageTitle, {
				title: "Patients",
				sub: n === void 0 ? "\xA0" : filtered ? `${n} ${n === 1 ? "patient matches" : "patients match"}` : `${n} ${n === 1 ? "patient" : "patients"}, all synthetic`
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-pts-filters",
				role: "search",
				"aria-label": "Find a patient",
				children: [
					/* @__PURE__ */ jsx(SearchField, {
						ref: search,
						className: "dc-pts-q",
						"aria-label": "Find a patient by name or ID",
						placeholder: "Search by name or ID",
						value: q,
						onChange: (e) => setQ(e.target.value),
						"aria-keyshortcuts": "/"
					}),
					/* @__PURE__ */ jsxs(SelectBox, {
						"aria-label": "Provider",
						value: prov,
						onChange: (e) => setProv(e.target.value),
						className: "dc-pts-prov",
						children: [/* @__PURE__ */ jsx("option", {
							value: "",
							children: "All providers"
						}), practice.providers.map((p) => /* @__PURE__ */ jsx("option", {
							value: p.id,
							children: cleanName(p.name)
						}, p.id))]
					}),
					/* @__PURE__ */ jsx(Switch, {
						checked: alerts,
						onChange: setAlerts,
						label: "Has medical alert"
					})
				]
			}),
			/* @__PURE__ */ jsx(Loaded, {
				s,
				rows: 8,
				children: (d) => d.patients.length === 0 ? /* @__PURE__ */ jsx("div", {
					className: "dc-panel",
					children: filtered ? /* @__PURE__ */ jsx(Empty, {
						icon: "search",
						title: dq ? `No patient matches “${dq}”.` : "No patient matches these filters.",
						sub: "Check the spelling, or search by patient ID (for example P-001).",
						action: /* @__PURE__ */ jsx(Button, {
							onClick: () => {
								setQ("");
								setProv("");
								setAlerts(false);
								search.current?.focus();
							},
							children: "Clear search and filters"
						})
					}) : /* @__PURE__ */ jsx(Empty, {
						icon: "users",
						title: "No patients yet.",
						sub: people.length ? "Patients appear here once they are added." : "This practice has no data yet. The owner can load the test practice from the debug view."
					})
				}) : /* @__PURE__ */ jsx("div", {
					className: "dc-table-wrap dc-pts-wrap",
					tabIndex: 0,
					role: "region",
					"aria-labelledby": capId,
					children: /* @__PURE__ */ jsxs("table", {
						className: "dc-table dc-pts-table",
						children: [
							/* @__PURE__ */ jsxs("caption", {
								id: capId,
								className: "dc-sr",
								children: ["Patients", filtered ? ", filtered" : ""]
							}),
							/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("th", {
									scope: "col",
									children: "Patient"
								}),
								/* @__PURE__ */ jsx("th", {
									scope: "col",
									children: "Age"
								}),
								/* @__PURE__ */ jsx("th", {
									scope: "col",
									children: "Provider"
								}),
								/* @__PURE__ */ jsx("th", {
									scope: "col",
									children: "Medical alerts"
								}),
								/* @__PURE__ */ jsx("th", {
									scope: "col",
									children: "Next visit"
								}),
								/* @__PURE__ */ jsx("th", {
									scope: "col",
									children: "Recall due"
								}),
								/* @__PURE__ */ jsx("th", {
									scope: "col",
									className: "dc-pts-numh",
									children: "Images"
								}),
								/* @__PURE__ */ jsx("th", {
									scope: "col",
									children: "AI review"
								})
							] }) }),
							/* @__PURE__ */ jsx("tbody", { children: d.patients.map((p) => /* @__PURE__ */ jsx(Row$1, {
								p,
								today: practice.today,
								people,
								open: () => go(`#/patients/${p.id}`)
							}, p.id)) })
						]
					})
				})
			})
		]
	});
}
function Row$1({ p, today, people, open }) {
	const overdue = !!p.recall_due && p.recall_due < today;
	const tone = toneOf(people, p.primary_provider_id);
	const nick = p.preferred_name && !cleanName(p.name).startsWith(`${p.preferred_name} `) ? p.preferred_name : null;
	return /* @__PURE__ */ jsxs("tr", {
		className: "is-link",
		onClick: (e) => {
			if (!e.target.closest("a,button")) open();
		},
		children: [
			/* @__PURE__ */ jsxs("th", {
				scope: "row",
				className: "dc-pts-name",
				children: [/* @__PURE__ */ jsx("a", {
					href: `#/patients/${p.id}`,
					children: cleanName(p.name)
				}), /* @__PURE__ */ jsxs("span", {
					className: "dc-pts-sub",
					children: [nick && /* @__PURE__ */ jsxs("span", { children: [
						"“",
						nick,
						"”"
					] }), /* @__PURE__ */ jsx("span", {
						className: "dc-id",
						children: p.id
					})]
				})]
			}),
			/* @__PURE__ */ jsx("td", {
				"data-label": "Age",
				className: "dc-num",
				children: p.age
			}),
			/* @__PURE__ */ jsx("td", {
				"data-label": "Provider",
				children: /* @__PURE__ */ jsxs("span", {
					className: "dc-pts-prov-c",
					children: [/* @__PURE__ */ jsx("span", {
						className: cx("dc-pdot", tone && `dc-prov-${tone}`),
						"aria-hidden": "true"
					}), nameOf(people, p.primary_provider_id) || "Not set"]
				})
			}),
			/* @__PURE__ */ jsx("td", {
				"data-label": "Medical alerts",
				children: p.alerts ? /* @__PURE__ */ jsxs(Chip, {
					tone: "alert",
					icon: "alert",
					solid: true,
					children: [
						p.alerts,
						" ",
						p.alerts === 1 ? "alert" : "alerts"
					]
				}) : /* @__PURE__ */ jsx("span", {
					className: "dc-meta",
					children: "None"
				})
			}),
			/* @__PURE__ */ jsx("td", {
				"data-label": "Next visit",
				children: p.next_appointment ? /* @__PURE__ */ jsxs("span", {
					className: "dc-pts-when",
					children: [
						/* @__PURE__ */ jsx("span", { children: fmtDate(p.next_appointment.start) }),
						" ",
						/* @__PURE__ */ jsx("span", {
							className: "dc-time",
							children: fmtTime(p.next_appointment.start)
						})
					]
				}) : /* @__PURE__ */ jsx("span", {
					className: "dc-meta",
					children: "None booked"
				})
			}),
			/* @__PURE__ */ jsx("td", {
				"data-label": "Recall due",
				children: p.recall_due ? /* @__PURE__ */ jsxs("span", {
					className: cx("dc-pts-recall", overdue && "is-over"),
					children: [
						overdue && /* @__PURE__ */ jsx(Icon, {
							name: "clock",
							size: 14
						}),
						fmtShort(p.recall_due),
						overdue && /* @__PURE__ */ jsx("span", { children: " · overdue" })
					]
				}) : /* @__PURE__ */ jsx("span", {
					className: "dc-meta",
					children: "Not set"
				})
			}),
			/* @__PURE__ */ jsx("td", {
				"data-label": "Images",
				className: "dc-num dc-pts-numc",
				children: p.images
			}),
			/* @__PURE__ */ jsx("td", {
				"data-label": "AI review",
				className: cx(!p.findings_draft && "dc-pts-none"),
				children: p.findings_draft ? /* @__PURE__ */ jsxs(Chip, {
					tone: "ai",
					icon: "sparkle",
					dashed: true,
					children: [p.findings_draft, " to review"]
				}) : /* @__PURE__ */ jsx("span", {
					className: "dc-meta",
					children: "None"
				})
			})
		]
	});
}
function PatientPicker({ title, sub, to }) {
	const { api, people } = useApp();
	const [q, setQ] = useState("");
	const dq = useDebounced(q.trim(), 180);
	const search = useRef(null);
	useSlashFocus(search);
	const s = useLoad(() => api.patients({ q: dq }), [dq], { keep: true });
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-pts dc-pts-pick",
		children: [
			/* @__PURE__ */ jsx(PageTitle, {
				title,
				sub: sub ?? "Pick a patient."
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-pts-filters",
				role: "search",
				"aria-label": "Find a patient",
				children: /* @__PURE__ */ jsx(SearchField, {
					ref: search,
					className: "dc-pts-q",
					"aria-label": "Find a patient by name or ID",
					placeholder: "Search by name or ID",
					value: q,
					onChange: (e) => setQ(e.target.value),
					"aria-keyshortcuts": "/"
				})
			}),
			/* @__PURE__ */ jsx(Loaded, {
				s,
				rows: 4,
				children: (d) => d.patients.length === 0 ? /* @__PURE__ */ jsx("div", {
					className: "dc-panel",
					children: /* @__PURE__ */ jsx(Empty, {
						icon: dq ? "search" : "users",
						title: dq ? `No patient matches “${dq}”.` : "No patients yet.",
						sub: dq ? "Check the spelling, or search by patient ID." : people.length ? void 0 : "This practice has no data yet."
					})
				}) : /* @__PURE__ */ jsx("ul", {
					className: "dc-pts-cards",
					children: d.patients.map((p) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("a", {
						className: "dc-pts-card",
						href: to(p.id),
						children: [
							/* @__PURE__ */ jsx(Avatar, {
								name: cleanName(p.name),
								tone: toneOf(people, p.primary_provider_id)
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "dc-pts-card-t",
								children: [/* @__PURE__ */ jsx("b", { children: cleanName(p.name) }), /* @__PURE__ */ jsxs("span", {
									className: "dc-meta",
									children: [
										/* @__PURE__ */ jsx("span", {
											className: "dc-num",
											children: p.id
										}),
										" · ",
										p.age,
										" · ",
										nameOf(people, p.primary_provider_id) || "No provider"
									]
								})]
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "dc-pts-card-c",
								children: [p.alerts > 0 && /* @__PURE__ */ jsxs(Chip, {
									tone: "alert",
									icon: "alert",
									children: [
										p.alerts,
										" ",
										p.alerts === 1 ? "alert" : "alerts"
									]
								}), p.findings_draft > 0 && /* @__PURE__ */ jsxs(Chip, {
									tone: "ai",
									icon: "sparkle",
									dashed: true,
									children: [p.findings_draft, " to review"]
								})]
							}),
							/* @__PURE__ */ jsx(Icon, {
								name: "right",
								size: 18,
								className: "dc-pts-card-go"
							})
						]
					}) }, p.id))
				})
			})
		]
	});
}
var css$10 = `
.dc-pts{display:flex;flex-direction:column;gap:16px}
.dc-pts-filters{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center}
.dc-pts-q{flex:1 1 18rem;max-width:34rem}
.dc-pts-prov{flex:1 1 12rem;max-width:16rem}
.dc-pts-wrap{container:dc-pts/inline-size}
.dc-pts-table tbody th{font-weight:400;text-align:left}
.dc-pts-name a{color:var(--dc-text);font-weight:700;text-decoration:none;font-size:var(--dc-fs-md)}
.dc-pts-name a:hover{text-decoration:underline;color:var(--dc-text)}
.dc-pts-sub{display:flex;flex-wrap:wrap;gap:2px 8px;font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-pts-table td,.dc-pts-table th{white-space:nowrap}
.dc-pts-numh,.dc-pts-numc{text-align:right!important}
.dc-pts-prov-c{display:inline-flex;align-items:center;gap:7px}
.dc-pts-when{display:inline-flex;flex-wrap:wrap;gap:0 6px;align-items:baseline}
.dc-pts-when>span{white-space:nowrap}
.dc-pts-recall{display:inline-flex;align-items:center;gap:5px}
.dc-pts-recall.is-over{color:var(--dc-warn);font-weight:700}
.dc-pts-table tbody tr.is-link:focus-within>*{background:var(--dc-hover)}
@container dc-pts (width < 760px){
 .dc-pts-table,.dc-pts-table thead,.dc-pts-table tbody,.dc-pts-table tr,.dc-pts-table th,.dc-pts-table td{display:block}
 .dc-pts-table thead{display:none}
 .dc-pts-table tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px;padding:12px 14px;border-bottom:1px solid var(--dc-line)}
 .dc-pts-table tbody tr:last-child{border-bottom:0}
 .dc-pts-table tr>*{padding:0;border:0!important;white-space:normal;text-align:left!important}
 .dc-pts-table th{grid-column:1/-1}
 .dc-pts-table td.dc-pts-none{display:none}
 .dc-pts-table td::before{content:attr(data-label);display:block;font-family:var(--dc-font);font-size:.6875rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted);margin-bottom:2px}
}
.dc-pts-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,22rem),1fr));gap:10px;margin:0;padding:0;list-style:none}
.dc-pts-card{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"a t g" "a c g";align-items:center;gap:4px 12px;padding:12px 14px;border:1px solid var(--dc-line);
 border-radius:12px;background:var(--dc-surface);color:var(--dc-body);text-decoration:none;box-shadow:var(--dc-shadow-sm);min-height:64px}
.dc-root a.dc-pts-card{color:var(--dc-body)}
.dc-pts-card:hover{border-color:var(--dc-brand-line);background:var(--dc-hover)}
.dc-pts-card .dc-avatar{grid-area:a}
.dc-pts-card-t{grid-area:t;display:flex;flex-direction:column;min-width:0}
.dc-pts-card-t b{color:var(--dc-text);overflow-wrap:anywhere}
.dc-pts-card-c{grid-area:c;display:flex;flex-wrap:wrap;gap:4px}
.dc-pts-card-c:empty{display:none}
.dc-pts-card-go{grid-area:g;color:var(--dc-muted)}
`;
// src/imaging-parts.tsx
function useInView(rootMargin = "240px") {
	const ref = useRef(null);
	const [seen, setSeen] = useState(false);
	useEffect(() => {
		const el = ref.current;
		if (!el || seen) return;
		if (typeof IntersectionObserver === "undefined") {
			setSeen(true);
			return;
		}
		const io = new IntersectionObserver((es) => {
			if (es.some((e) => e.isIntersecting)) {
				setSeen(true);
				io.disconnect();
			}
		}, { rootMargin });
		io.observe(el);
		return () => io.disconnect();
	}, [seen, rootMargin]);
	return [ref, seen];
}
function useImageUrl(id, enabled = true) {
	const { api, rootOk } = useApp();
	const s = useLoad(() => id && enabled && rootOk ? api.imageFile(id).then((b) => ({
		id,
		b
	})) : Promise.resolve(null), [
		id,
		enabled,
		rootOk
	]);
	const url = useObjectUrl(s.data && s.data.id === id ? s.data.b : null);
	return {
		...s,
		url,
		unset: !rootOk || s.error?.code === "test_data_root_unset"
	};
}
var altOf = (img, pid) => `${viewLabel(img)}, ${fmtDate(img.taken_on)}, ${pid ?? "not linked to a patient"}`;
var byNewest = (a, b) => b.image.taken_on.localeCompare(a.image.taken_on) || b.image.id.localeCompare(a.image.id);
function Thumb({ img, drafts }) {
	const { api, rootOk } = useApp();
	const [ref, seen] = useInView();
	const f = useImageUrl(img.id, seen);
	const info = useLoad(() => seen && rootOk ? api.image(img.id) : Promise.resolve(null), [
		img.id,
		seen,
		rootOk
	]);
	return /* @__PURE__ */ jsxs("li", {
		ref,
		className: cx("dc-thumb", drafts > 0 && "has-drafts"),
		children: [
			/* @__PURE__ */ jsxs("a", {
				className: "dc-img-thumb-a",
				href: `#/imaging/${img.id}`,
				children: [/* @__PURE__ */ jsxs("span", {
					className: "dc-img-thumb-pic",
					children: [f.url ? /* @__PURE__ */ jsx("img", {
						src: f.url,
						alt: "",
						draggable: false
					}) : /* @__PURE__ */ jsx("span", {
						className: "dc-img-thumb-ph",
						"aria-hidden": "true",
						children: f.loading && seen && !f.unset ? /* @__PURE__ */ jsx("span", { className: "dc-spin" }) : /* @__PURE__ */ jsx(Icon, {
							name: img.type === "photo" ? "camera" : "scan",
							size: 24
						})
					}), drafts > 0 && /* @__PURE__ */ jsx("span", {
						className: "dc-img-thumb-flag",
						children: /* @__PURE__ */ jsxs(Chip, {
							tone: "ai",
							dashed: true,
							icon: "sparkle",
							children: [drafts, " to review"]
						})
					})]
				}), /* @__PURE__ */ jsxs("span", {
					className: "dc-img-thumb-t",
					children: [/* @__PURE__ */ jsx("b", { children: viewLabel(img) }), /* @__PURE__ */ jsxs("span", {
						className: "dc-meta",
						children: [
							fmtDate(img.taken_on),
							" · ",
							/* @__PURE__ */ jsx("span", {
								className: "dc-num",
								children: img.id
							})
						]
					})]
				})]
			}),
			f.unset && /* @__PURE__ */ jsx(UnsetNote, { small: true }),
			!f.unset && f.error && /* @__PURE__ */ jsxs("span", {
				className: "dc-meta dc-img-thumb-err",
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "alert",
					size: 14
				}), "Could not load this image."]
			}),
			f.url && info.data && /* @__PURE__ */ jsx(Credit, {
				d: info.data,
				small: true
			})
		]
	});
}
function ImageGrid({ images, empty = "No images for this patient yet." }) {
	const [kind, setKind] = useState("all");
	if (images.length === 0) return /* @__PURE__ */ jsx(Empty, {
		icon: "image",
		title: empty,
		sub: "X-rays and photos show here once they are on file."
	});
	const xr = images.filter((i) => i.image.type === "xray").length, ph = images.length - xr;
	const list = images.filter((i) => kind === "all" || i.image.type === kind).sort((a, b) => Number(b.findings_draft > 0) - Number(a.findings_draft > 0) || byNewest(a, b));
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack dc-img-gridw",
		children: [xr > 0 && ph > 0 && /* @__PURE__ */ jsx(Segmented, {
			label: "Image type",
			size: "sm",
			value: kind,
			onChange: setKind,
			options: [
				{
					key: "all",
					label: "All",
					count: images.length
				},
				{
					key: "xray",
					label: "X-rays",
					count: xr
				},
				{
					key: "photo",
					label: "Photos",
					count: ph
				}
			]
		}), /* @__PURE__ */ jsx("ul", {
			className: "dc-img-thumbs",
			children: list.map((i) => /* @__PURE__ */ jsx(Thumb, {
				img: i.image,
				drafts: i.findings_draft
			}, i.image.id))
		})]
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
var round = (n) => Math.round(n * 1e4) / 1e4;
var zoomTo = (v, to) => {
	const z = round(Math.min(8, Math.max(.5, to)));
	return {
		...v,
		z,
		...z <= 1 ? {
			x: 0,
			y: 0
		} : {}
	};
};
var zoomIn = (v) => zoomTo(v, v.z * 1.25);
var zoomOut = (v) => zoomTo(v, v.z / 1.25);
function clampTo(v, w, h) {
	const mx = Math.max(0, w * (v.z - 1) / 2), my = Math.max(0, h * (v.z - 1) / 2);
	const x = Math.min(mx, Math.max(-mx, v.x)), y = Math.min(my, Math.max(-my, v.y));
	return x === v.x && y === v.y ? v : {
		...v,
		x: x + 0,
		y: y + 0
	};
}
var PAN = 40;
function viewKey(e, setView, toggleCompare) {
	if (e.altKey || e.ctrlKey || e.metaKey) return;
	const k = e.key;
	const m = {
		"+": zoomIn,
		"=": zoomIn,
		"-": zoomOut,
		"_": zoomOut,
		"0": () => FIT,
		i: (v) => ({
			...v,
			inv: !v.inv
		}),
		I: (v) => ({
			...v,
			inv: !v.inv
		}),
		ArrowLeft: (v) => ({
			...v,
			x: v.x + PAN
		}),
		ArrowRight: (v) => ({
			...v,
			x: v.x - PAN
		}),
		ArrowUp: (v) => ({
			...v,
			y: v.y + PAN
		}),
		ArrowDown: (v) => ({
			...v,
			y: v.y - PAN
		})
	};
	if (k === "c" || k === "C") {
		e.preventDefault();
		toggleCompare();
		return;
	}
	if (m[k]) {
		e.preventDefault();
		setView(m[k]);
	}
}
function Viewer({ url, alt, view, setView, onKey, loading, failed, retry, unset, caption }) {
	const ref = useRef(null);
	const drag = useRef(null);
	const setRef = useRef(setView);
	setRef.current = setView;
	const fit = (v) => {
		const el = ref.current;
		return el ? clampTo(v, el.clientWidth, el.clientHeight) : v;
	};
	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		const f = (e) => {
			if (!e.ctrlKey && !e.metaKey) return;
			e.preventDefault();
			const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
			setRef.current((v) => fit(zoomTo(v, v.z * Math.exp(-d / 450))));
		};
		el.addEventListener("wheel", f, { passive: false });
		const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => setRef.current(fit));
		ro?.observe(el);
		return () => {
			el.removeEventListener("wheel", f);
			ro?.disconnect();
		};
	}, [unset]);
	useLayoutEffect(() => {
		if (fit(view) !== view) setView(fit);
	});
	if (unset) return /* @__PURE__ */ jsx("div", {
		className: "dc-viewer-unset",
		children: /* @__PURE__ */ jsx(UnsetNote, {})
	});
	const zoomed = view.z > 1;
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-img-view",
		children: [/* @__PURE__ */ jsxs("div", {
			ref,
			className: cx("dc-viewer", zoomed && "is-zoomed"),
			tabIndex: 0,
			role: "group",
			"aria-roledescription": "image viewer",
			"aria-label": `${alt}. Keys: plus and minus zoom, arrows pan, 0 fits, i inverts, c compares.`,
			onKeyDown: onKey,
			onPointerDown: (e) => {
				if (!e.isPrimary || e.button !== 0 || !zoomed) return;
				drag.current = {
					x: e.clientX - view.x,
					y: e.clientY - view.y
				};
				e.currentTarget.setPointerCapture?.(e.pointerId);
			},
			onPointerMove: (e) => {
				const d = drag.current;
				if (d && e.isPrimary) setView((v) => fit({
					...v,
					x: e.clientX - d.x,
					y: e.clientY - d.y
				}));
			},
			onPointerUp: () => {
				drag.current = null;
			},
			onPointerCancel: () => {
				drag.current = null;
			},
			onLostPointerCapture: () => {
				drag.current = null;
			},
			onDoubleClick: () => setView((v) => v.z > 1 ? {
				...v,
				z: 1,
				x: 0,
				y: 0
			} : {
				...v,
				z: 2
			}),
			children: [url ? /* @__PURE__ */ jsx("img", {
				draggable: false,
				src: url,
				alt,
				style: {
					transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`,
					filter: `brightness(${view.b}%) contrast(${view.c}%)${view.inv ? " invert(1)" : ""}`
				}
			}) : failed ? /* @__PURE__ */ jsxs("div", {
				className: "dc-img-stage-msg",
				role: "alert",
				children: [
					/* @__PURE__ */ jsx(Icon, {
						name: "alert",
						size: 20
					}),
					/* @__PURE__ */ jsx("span", { children: failed }),
					retry && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "dc-img-stage-btn",
						onClick: retry,
						children: "Try again"
					})
				]
			}) : /* @__PURE__ */ jsxs("div", {
				className: "dc-img-stage-msg",
				"aria-live": "polite",
				children: [loading !== false && /* @__PURE__ */ jsx("span", {
					className: "dc-spin",
					"aria-hidden": "true"
				}), /* @__PURE__ */ jsx("span", { children: "Loading image…" })]
			}), /* @__PURE__ */ jsxs("span", {
				className: "dc-img-zoomtag dc-num",
				"aria-hidden": "true",
				children: [Math.round(view.z * 100), "%"]
			})]
		}), caption && /* @__PURE__ */ jsx("div", {
			className: "dc-img-cap",
			children: caption
		})]
	});
}
var partsCss = `
.dc-img-gridw>.dc-seg{align-self:flex-start}
.dc-img-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));gap:14px}
.dc-thumb{position:relative;display:flex;flex-direction:column;gap:6px;min-width:0;background:var(--dc-surface);border:1px solid var(--dc-line);border-radius:var(--dc-r-lg);padding:8px;box-shadow:var(--dc-shadow-sm)}
.dc-thumb.has-drafts{border-color:var(--dc-ai-line)}
.dc-thumb:hover{border-color:var(--dc-line-strong)}
.dc-thumb:has(.dc-img-thumb-a:focus-visible){outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-thumb .dc-img-thumb-a{display:flex;flex-direction:column;gap:8px;color:inherit;text-decoration:none;min-width:0}
.dc-img-thumb-a:focus-visible{outline:none}
.dc-thumb .dc-img-thumb-a:hover{color:inherit}
.dc-img-thumb-pic{position:relative;display:grid;place-items:center;aspect-ratio:4/3;border-radius:8px;overflow:hidden;background:var(--dc-viewer);color:var(--dc-viewer-text)}
.dc-img-thumb-pic img{width:100%;height:100%;object-fit:cover;display:block}
.dc-img-thumb-ph{display:grid;place-items:center;opacity:.6}
.dc-img-thumb-flag{position:absolute;left:6px;top:6px;display:flex}
.dc-img-thumb-flag .dc-chip{background:var(--dc-surface)}
.dc-img-thumb-t{display:flex;flex-direction:column;gap:1px;min-width:0;padding:0 2px}
.dc-img-thumb-t b{color:var(--dc-text);font-size:var(--dc-fs-sm)}
.dc-img-thumb-err{display:inline-flex;gap:5px;align-items:center;color:var(--dc-alert)}
.dc-thumb .dc-credit{padding:0 2px}
.dc-img-view{display:flex;flex-direction:column;gap:6px;min-width:0}
.dc-viewer{position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;background:var(--dc-viewer);border:1px solid var(--dc-viewer-line);
 border-radius:var(--dc-r-lg);height:clamp(260px,58vh,660px);touch-action:pan-y pinch-zoom;cursor:default;-webkit-user-select:none;user-select:none}
/* Zoomed, one finger pans the picture (script) and two still zoom the page: pinch-zoom, never none. */
.dc-viewer.is-zoomed{cursor:grab;touch-action:pinch-zoom}
.dc-viewer.is-zoomed:active{cursor:grabbing}
.dc-viewer:focus-visible{outline:3px solid var(--dc-brand);outline-offset:2px}
.dc-viewer img{display:block;width:100%;height:100%;object-fit:contain;transform-origin:center;transition:filter .12s;will-change:transform}
.dc-img-stage-msg{display:flex;flex-direction:column;align-items:center;gap:8px;color:var(--dc-viewer-text);font-size:var(--dc-fs-sm);text-align:center;padding:16px}
.dc-img-stage-btn{border:1px solid var(--dc-viewer-line);background:var(--dc-viewer-2);color:var(--dc-viewer-text);border-radius:8px;padding:6px 12px;min-height:36px;cursor:pointer;font-weight:600}
.dc-img-zoomtag{position:absolute;right:10px;bottom:10px;font-size:.6875rem;color:var(--dc-viewer-text);background:color-mix(in oklab,var(--dc-viewer) 70%,transparent);border:1px solid var(--dc-viewer-line);border-radius:6px;padding:1px 6px;pointer-events:none}
.dc-img-cap{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-viewer-unset{display:grid;place-items:center;min-height:clamp(220px,40vh,420px);border:1px dashed var(--dc-warn-line);border-radius:var(--dc-r-lg);background:var(--dc-sunk);padding:16px}
@media (forced-colors:active){.dc-viewer{border:1px solid CanvasText}}
`;
// src/chart-teeth.tsx
var UPPER = Array.from({ length: 16 }, (_, i) => i + 1);
var LOWER = Array.from({ length: 16 }, (_, i) => 32 - i);
var U2F = {};
UPPER.forEach((u, i) => {
	U2F[u] = i < 8 ? `1${8 - i}` : `2${i - 7}`;
});
LOWER.forEach((u, i) => {
	U2F[u] = i < 8 ? `4${8 - i}` : `3${i - 7}`;
});
var F2U = Object.fromEntries(Object.entries(U2F).map(([u, f]) => [f, Number(u)]));
var uOf = (t) => {
	const u = t.tooth_universal ? Number(t.tooth_universal) : t.tooth ? F2U[t.tooth] : NaN;
	return u >= 1 && u <= 32 ? u : null;
};
var refOf = (u) => ({
	tooth: U2F[u],
	tooth_universal: String(u)
});
var NAMES = [
	"third molar",
	"second molar",
	"first molar",
	"second premolar",
	"first premolar",
	"canine",
	"lateral incisor",
	"central incisor"
];
var posOf = (u) => u <= 16 ? u <= 8 ? u - 1 : 16 - u : u <= 24 ? u - 17 : 32 - u;
function toothName(u) {
	const up = u <= 16;
	return `${up ? "Upper" : "Lower"} ${(up ? u <= 8 : u >= 25) ? "right" : "left"} ${NAMES[posOf(u)]}`;
}
var kindOf$1 = (u) => [
	"molar",
	"molar",
	"molar",
	"premolar",
	"premolar",
	"canine",
	"lateral",
	"central"
][posOf(u)];
var CROWN = {
	molar: "M5 54C3 64 3 80 6 89C9 95 15 96 20 93C25 96 31 95 34 89C37 80 37 64 35 54Z",
	premolar: "M9 54C7 64 7 78 10 87C13 93 17 96 20 96C23 96 27 93 30 87C33 78 33 64 31 54Z",
	canine: "M10 54C8 64 8 76 12 86L20 97L28 86C32 76 32 64 30 54Z",
	lateral: "M12 54C11 66 11 80 12 93C16 95 24 95 28 93C29 80 29 66 28 54Z",
	central: "M9 54C8 66 8 80 9 94C15 96 25 96 31 94C32 80 32 66 31 54Z"
};
var ROOT = {
	molar: "M7 55C6 40 7 24 11 12C13 9 15 11 15 15C16 26 18 36 20 40C22 36 24 26 25 15C25 11 27 9 29 12C33 24 34 40 33 55Z",
	premolar: "M11 55C11 38 14 20 18 9C19 6 21 6 22 9C26 20 29 38 29 55Z",
	canine: "M12 55C12 36 15 16 19 4C19.5 2.5 20.5 2.5 21 4C25 16 28 36 28 55Z",
	lateral: "M13 55C13 40 16 22 19 12C19.5 10 20.5 10 21 12C24 22 27 40 27 55Z",
	central: "M12 55C12 40 15 22 19 10C19.5 8 20.5 8 21 10C25 22 28 40 28 55Z"
};
var ORDER = [
	"treat",
	"watch",
	"done",
	"healthy"
];
var ST_LABEL = {
	treat: "To treat",
	watch: "Watch",
	done: "Done",
	healthy: "Healthy"
};
var SOURCE = {
	plan: "From the plan",
	ai_accepted: "AI, accepted by the dentist",
	ai_draft: "AI draft, waiting for the dentist"
};
var srcText = (s) => SOURCE[s] ?? s.replace(/_/g, " ");
var ITEM_ST$1 = {
	planned: "Planned",
	scheduled: "Scheduled",
	existing: "Already done"
};
var EMPTY = {
	st: "healthy",
	ai: false,
	conds: [],
	drafts: [],
	items: []
};
function infoOf(d, drafts) {
	const m = /* @__PURE__ */ new Map();
	const at = (u) => {
		let x = m.get(u);
		if (!x) {
			x = {
				...EMPTY,
				conds: [],
				drafts: [],
				items: []
			};
			m.set(u, x);
		}
		return x;
	};
	for (const c of d.patient.conditions) {
		const u = uOf(c);
		if (!u) continue;
		const x = at(u);
		x.conds.push(c);
		if (c.source === "ai_draft") x.ai = true;
		else if (ORDER.indexOf(c.status) < ORDER.indexOf(x.st)) x.st = c.status;
	}
	for (const dr of drafts) {
		const u = uOf(dr.f);
		if (u) {
			const x = at(u);
			x.drafts.push(dr);
			x.ai = true;
		}
	}
	for (const tp of d.treatment_plans) for (const ph of tp.phases) for (const it of ph.items) {
		const u = uOf(it);
		if (u) at(u).items.push({
			it,
			phase: `Phase ${ph.n}, ${ph.name}`
		});
	}
	return m;
}
var QUADS = [
	{
		key: "ur",
		short: "UR",
		long: "Upper R",
		full: "Upper right, teeth 1 to 8",
		teeth: UPPER.slice(0, 8)
	},
	{
		key: "ul",
		short: "UL",
		long: "Upper L",
		full: "Upper left, teeth 9 to 16",
		teeth: UPPER.slice(8)
	},
	{
		key: "ll",
		short: "LL",
		long: "Lower L",
		full: "Lower left, teeth 17 to 24",
		teeth: LOWER.slice(8)
	},
	{
		key: "lr",
		short: "LR",
		long: "Lower R",
		full: "Lower right, teeth 25 to 32",
		teeth: LOWER.slice(0, 8)
	}
];
var quadOf = (u) => QUADS.find((q) => q.teeth.includes(u)).key;
function TeethSection({ d, pid }) {
	const { api } = useApp();
	const key = d.images.filter((i) => i.findings_draft > 0).map((i) => i.image.id).join(",");
	const ds = useLoad(() => key ? Promise.all(key.split(",").map((id) => api.image(id))) : Promise.resolve([]), [key]);
	const drafts = useMemo(() => (ds.data ?? []).flatMap((x) => x.findings.filter((f) => f.state === "draft").map((f) => ({
		f,
		img: x.image
	}))), [ds.data]);
	const info = useMemo(() => infoOf(d, drafts), [d, drafts]);
	const [sel, setSel] = useState(null);
	const box = useRef(null);
	const w = useWidth(box);
	const narrow = w > 0 && w < 612;
	const first = useMemo(() => [...info.entries()].sort(([, a], [, b]) => ORDER.indexOf(a.st) - ORDER.indexOf(b.st) || Number(b.ai) - Number(a.ai))[0]?.[0], [info]);
	const [quad, setQuad] = useState(() => first ? quadOf(first) : "ur");
	const pick = (u) => {
		setSel(u);
		if (u) setQuad(quadOf(u));
	};
	const hatch = "dc-odo-hatch" + useId().replace(/[^a-z0-9]/gi, "");
	const byImg = /* @__PURE__ */ new Map();
	for (const x of drafts) {
		const o = byImg.get(x.img.id);
		byImg.set(x.img.id, {
			img: x.img,
			n: (o?.n ?? 0) + 1,
			g: (o?.g ?? 0) + (uOf(x.f) ? 0 : 1)
		});
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-ch-teeth",
		ref: box,
		children: [
			/* @__PURE__ */ jsx("svg", {
				className: "dc-odo-defs",
				width: "0",
				height: "0",
				"aria-hidden": "true",
				focusable: "false",
				children: /* @__PURE__ */ jsx("defs", { children: /* @__PURE__ */ jsxs("pattern", {
					id: hatch,
					width: "6",
					height: "6",
					patternUnits: "userSpaceOnUse",
					patternTransform: "rotate(45)",
					children: [/* @__PURE__ */ jsx("rect", {
						className: "dc-odo-hatch-bg",
						width: "6",
						height: "6"
					}), /* @__PURE__ */ jsx("line", {
						className: "dc-odo-hatch-l",
						x1: "1.5",
						y1: "0",
						x2: "1.5",
						y2: "6"
					})]
				}) })
			}),
			/* @__PURE__ */ jsxs(Panel, {
				title: "Tooth chart",
				icon: "tooth",
				className: "dc-ch-odo-p",
				subtitle: narrow ? "Pick a quadrant, then tap a tooth." : "Universal numbers. Pick a tooth to see what is on file for it.",
				children: [
					narrow && /* @__PURE__ */ jsx("div", {
						className: "dc-odo-arch",
						children: /* @__PURE__ */ jsx(Segmented, {
							label: "Arch",
							size: "sm",
							value: quad,
							onChange: (q) => {
								setQuad(q);
								setSel(null);
							},
							options: QUADS.map((q) => ({
								key: q.key,
								label: /* @__PURE__ */ jsxs(Fragment, { children: [
									/* @__PURE__ */ jsx("span", {
										"aria-hidden": "true",
										className: "dc-odo-ql",
										children: q.long
									}),
									/* @__PURE__ */ jsx("span", {
										"aria-hidden": "true",
										className: "dc-odo-qs",
										children: q.short
									}),
									/* @__PURE__ */ jsx("span", {
										className: "dc-sr",
										children: q.full
									})
								] })
							}))
						})
					}),
					/* @__PURE__ */ jsx(Odontogram, {
						info,
						sel,
						onSel: pick,
						rows: narrow ? [QUADS.find((q) => q.key === quad).teeth] : [UPPER, LOWER],
						hatch,
						narrow
					}),
					narrow && sel && /* @__PURE__ */ jsx(ToothDetail, {
						u: sel,
						inf: info.get(sel) ?? EMPTY,
						pid,
						onClose: () => setSel(null)
					}),
					/* @__PURE__ */ jsx(Legend, { hatch })
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-ch-side",
				children: [
					byImg.size > 0 && /* @__PURE__ */ jsxs("div", {
						className: "dc-note dc-note-ai dc-ch-wait",
						role: "note",
						children: [/* @__PURE__ */ jsx(Icon, {
							name: "sparkle",
							size: 16
						}), /* @__PURE__ */ jsxs("div", {
							className: "dc-stack",
							children: [/* @__PURE__ */ jsxs("b", { children: [
								drafts.length,
								" AI ",
								drafts.length === 1 ? "finding waits" : "findings wait",
								" for the dentist"
							] }), /* @__PURE__ */ jsx("ul", { children: [...byImg.values()].map((x) => /* @__PURE__ */ jsxs("li", { children: [
								/* @__PURE__ */ jsxs("a", {
									href: `#/imaging/${x.img.id}`,
									children: [
										viewLabel(x.img),
										", ",
										fmtDate(x.img.taken_on)
									]
								}),
								" ",
								/* @__PURE__ */ jsxs("span", {
									className: "dc-meta",
									children: [
										"· ",
										x.n,
										" to review",
										x.g === x.n ? ", none tied to a tooth" : x.g ? `, ${x.g} not tied to a tooth` : ""
									]
								})
							] }, x.img.id)) })]
						})]
					}),
					!narrow && sel && /* @__PURE__ */ jsx(ToothDetail, {
						u: sel,
						inf: info.get(sel) ?? EMPTY,
						pid,
						onClose: () => setSel(null)
					}),
					/* @__PURE__ */ jsx(Conditions, {
						conds: d.patient.conditions,
						sel,
						onPick: pick
					})
				]
			})
		]
	});
}
function Odontogram({ info, sel, onSel, rows, hatch, narrow }) {
	const ref = useRef(null);
	const all = rows.flat();
	const [focusU, setFocusU] = useState(null);
	const stop = focusU && all.includes(focusU) ? focusU : sel && all.includes(sel) ? sel : all[0];
	const onKey = (e) => {
		if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
		const u = Number(e.target.dataset.u);
		if (!u) return;
		let r = rows.findIndex((x) => x.includes(u)), c = rows[r]?.indexOf(u) ?? -1;
		if (r < 0) return;
		if (e.key === "ArrowLeft") c--;
		else if (e.key === "ArrowRight") c++;
		else if (e.key === "ArrowUp") r--;
		else if (e.key === "ArrowDown") r++;
		else if (e.key === "Home") c = 0;
		else if (e.key === "End") c = rows[r].length - 1;
		else return;
		if (r < 0 || r >= rows.length || c < 0) return;
		c = Math.min(c, rows[r].length - 1);
		const next = rows[r][c];
		if (next === u) return;
		e.preventDefault();
		setFocusU(next);
		ref.current?.querySelector(`[data-u="${next}"]`)?.focus();
	};
	return /* @__PURE__ */ jsxs("div", {
		className: cx("dc-odo", narrow && "is-quad"),
		children: [!narrow && /* @__PURE__ */ jsxs("div", {
			className: "dc-odo-sides",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ jsx("span", { children: "Patient's right" }), /* @__PURE__ */ jsx("span", { children: "Patient's left" })]
		}), /* @__PURE__ */ jsx("div", {
			ref,
			className: "dc-odo-grid",
			role: "grid",
			"aria-label": "Tooth chart, Universal numbers",
			onKeyDown: onKey,
			children: rows.map((row) => {
				const upper = row[0] <= 16;
				return /* @__PURE__ */ jsx("div", {
					role: "row",
					className: cx("dc-odo-row", upper ? "is-up" : "is-low"),
					"aria-label": narrow ? void 0 : upper ? "Upper teeth" : "Lower teeth",
					children: row.map((u) => {
						const inf = info.get(u) ?? EMPTY;
						const what = [
							...inf.conds.map((c) => `${ST_LABEL[c.status] ?? c.status}: ${c.label}${c.source === "ai_draft" ? " (AI draft)" : ""}`),
							...inf.drafts.length ? [`${inf.drafts.length} AI ${inf.drafts.length === 1 ? "finding" : "findings"} to review`] : [],
							...inf.items.length ? [`${inf.items.length} in the plan`] : []
						];
						return /* @__PURE__ */ jsx("div", {
							role: "gridcell",
							className: "dc-odo-cell",
							children: /* @__PURE__ */ jsxs("button", {
								type: "button",
								"data-u": u,
								tabIndex: u === stop ? 0 : -1,
								"aria-pressed": sel === u,
								onFocus: () => setFocusU(u),
								"aria-label": `${toothLabel(refOf(u))}, ${toothName(u)}. ${what.length ? what.join(". ") : "Nothing charted"}.`,
								className: cx("dc-odo-t", `is-${inf.st}`, inf.ai && "is-ai", sel === u && "is-sel"),
								onClick: () => onSel(sel === u ? null : u),
								children: [
									upper && /* @__PURE__ */ jsx("span", {
										className: "dc-odo-n dc-num",
										children: u
									}),
									/* @__PURE__ */ jsx(ToothSvg, {
										u,
										st: inf.st,
										hatch
									}),
									!upper && /* @__PURE__ */ jsx("span", {
										className: "dc-odo-n dc-num",
										children: u
									}),
									inf.ai && /* @__PURE__ */ jsx("span", {
										className: "dc-odo-ai",
										"aria-hidden": "true",
										children: /* @__PURE__ */ jsx(Icon, {
											name: "sparkle",
											size: 10
										})
									})
								]
							})
						}, u);
					})
				}, row[0]);
			})
		})]
	});
}
function ToothSvg({ u, st, hatch }) {
	const k = kindOf$1(u);
	return /* @__PURE__ */ jsx("svg", {
		className: "dc-odo-svg",
		viewBox: "0 0 40 100",
		"aria-hidden": "true",
		focusable: "false",
		children: /* @__PURE__ */ jsxs("g", {
			transform: u > 16 ? "matrix(1 0 0 -1 0 100)" : void 0,
			children: [
				/* @__PURE__ */ jsx("path", {
					className: "dc-odo-root",
					d: ROOT[k]
				}),
				/* @__PURE__ */ jsx("path", {
					className: "dc-odo-crown",
					d: CROWN[k],
					style: st === "watch" ? { fill: `url(#${hatch})` } : void 0
				}),
				st === "treat" && /* @__PURE__ */ jsx("path", {
					className: "dc-odo-glyph",
					d: "M20 67l6.5 7.5L20 82l-6.5-7.5z"
				}),
				st === "done" && /* @__PURE__ */ jsx("circle", {
					className: "dc-odo-glyph",
					cx: "20",
					cy: "75",
					r: "5"
				})
			]
		})
	});
}
function Swatch({ st, ai, hatch }) {
	return /* @__PURE__ */ jsx("span", {
		className: cx("dc-odo-sw", `is-${st}`, ai && "is-ai"),
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsxs("svg", {
			viewBox: "2 50 36 48",
			focusable: "false",
			children: [
				/* @__PURE__ */ jsx("path", {
					className: "dc-odo-crown",
					d: CROWN.molar,
					style: st === "watch" ? { fill: `url(#${hatch})` } : void 0
				}),
				st === "treat" && /* @__PURE__ */ jsx("path", {
					className: "dc-odo-glyph",
					d: "M20 67l6.5 7.5L20 82l-6.5-7.5z"
				}),
				st === "done" && /* @__PURE__ */ jsx("circle", {
					className: "dc-odo-glyph",
					cx: "20",
					cy: "75",
					r: "5"
				})
			]
		})
	});
}
function Legend({ hatch }) {
	return /* @__PURE__ */ jsxs("ul", {
		className: "dc-odo-legend",
		"aria-label": "Chart key",
		children: [
			/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Swatch, {
				st: "treat",
				hatch
			}), "To treat"] }),
			/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Swatch, {
				st: "watch",
				hatch
			}), "Watch"] }),
			/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Swatch, {
				st: "done",
				hatch
			}), "Done"] }),
			/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Swatch, {
				st: "healthy",
				ai: true,
				hatch
			}), "AI draft, waiting for the dentist"] }),
			/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Swatch, {
				st: "healthy",
				hatch
			}), "Nothing charted"] })
		]
	});
}
function ToothDetail({ u, inf, pid, onClose }) {
	const empty = !inf.conds.length && !inf.drafts.length && !inf.items.length;
	return /* @__PURE__ */ jsxs("section", {
		className: "dc-panel dc-ch-detail",
		"aria-label": `Tooth ${toothLabel(refOf(u))}`,
		"aria-live": "polite",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "dc-panel-h",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dc-panel-t",
					children: [/* @__PURE__ */ jsx("span", {
						className: "dc-panel-i",
						children: /* @__PURE__ */ jsx(Icon, {
							name: "tooth",
							size: 17
						})
					}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("h2", {
						className: "dc-h2",
						children: ["Tooth ", /* @__PURE__ */ jsx(Tooth, { t: refOf(u) })]
					}), /* @__PURE__ */ jsx("p", {
						className: "dc-panel-sub",
						children: toothName(u)
					})] })]
				}), /* @__PURE__ */ jsx(IconButton, {
					icon: "x",
					label: "Close tooth details",
					size: "sm",
					onClick: onClose
				})]
			}),
			empty && /* @__PURE__ */ jsx("p", {
				className: "dc-meta",
				children: "Nothing charted on this tooth."
			}),
			inf.conds.length > 0 && /* @__PURE__ */ jsx("ul", {
				className: "dc-ch-dlist",
				children: inf.conds.map((c, i) => /* @__PURE__ */ jsxs("li", {
					className: cx(c.source === "ai_draft" && "is-ai"),
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "dc-row",
							children: [/* @__PURE__ */ jsx(Status, {
								s: c.status,
								label: ST_LABEL[c.status] ?? c.status
							}), c.source === "ai_draft" && /* @__PURE__ */ jsx(AiTag, {})]
						}),
						/* @__PURE__ */ jsx("span", {
							className: "dc-ch-dt",
							children: c.label
						}),
						/* @__PURE__ */ jsx("span", {
							className: "dc-meta",
							children: c.source === "ai_draft" ? "Waiting for the dentist. The tooth is not marked until the dentist accepts it." : srcText(c.source)
						})
					]
				}, i))
			}),
			inf.drafts.length > 0 && /* @__PURE__ */ jsxs("div", {
				className: "dc-stack dc-ch-dsec",
				children: [/* @__PURE__ */ jsx("h3", {
					className: "dc-h3",
					children: "AI findings to review"
				}), /* @__PURE__ */ jsx("ul", {
					className: "dc-ch-dlist",
					children: inf.drafts.map((x) => /* @__PURE__ */ jsxs("li", {
						className: "is-ai",
						children: [/* @__PURE__ */ jsx("span", {
							className: "dc-ch-dt",
							children: x.f.finding
						}), /* @__PURE__ */ jsxs("div", {
							className: "dc-row",
							children: [/* @__PURE__ */ jsx(Confidence, { level: x.f.confidence }), /* @__PURE__ */ jsxs("a", {
								href: `#/imaging/${x.img.id}`,
								children: [
									"Review on the ",
									viewLabel(x.img).replace(/^\w/, (ch) => ch.toLowerCase()),
									", ",
									fmtDate(x.img.taken_on)
								]
							})]
						})]
					}, x.f.id))
				})]
			}),
			inf.items.length > 0 && /* @__PURE__ */ jsxs("div", {
				className: "dc-stack dc-ch-dsec",
				children: [
					/* @__PURE__ */ jsx("h3", {
						className: "dc-h3",
						children: "In the treatment plan"
					}),
					/* @__PURE__ */ jsx("ul", {
						className: "dc-ch-dlist",
						children: inf.items.map(({ it, phase }) => /* @__PURE__ */ jsxs("li", { children: [
							/* @__PURE__ */ jsxs("div", {
								className: "dc-row",
								children: [/* @__PURE__ */ jsx(Status, {
									s: it.status === "existing" ? "done" : "planned",
									label: ITEM_ST$1[it.status] ?? it.status
								}), /* @__PURE__ */ jsx("span", {
									className: "dc-meta",
									children: phase
								})]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "dc-ch-dt",
								children: it.plain_language
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "dc-meta",
								children: [it.plan_wording, it.surface ? `, ${it.surface}` : ""]
							})
						] }, it.id))
					}),
					/* @__PURE__ */ jsxs("a", {
						href: `#/patients/${pid}/plan`,
						className: "dc-ch-more",
						children: ["Open the plan", /* @__PURE__ */ jsx(Icon, {
							name: "right",
							size: 14
						})]
					})
				]
			})
		]
	});
}
function Conditions({ conds, sel, onPick }) {
	const groups = ORDER.map((s) => ({
		s,
		list: conds.filter((c) => c.status === s)
	})).filter((g) => g.list.length);
	return /* @__PURE__ */ jsx(Panel, {
		title: "Conditions",
		icon: "list",
		subtitle: conds.length ? `${conds.length} on file, most urgent first.` : void 0,
		className: "dc-ch-conds",
		children: !conds.length ? /* @__PURE__ */ jsx(Empty, {
			icon: "tooth",
			title: "No conditions charted.",
			sub: "Conditions from the plan and accepted AI reads show here."
		}) : groups.map((g) => /* @__PURE__ */ jsxs("div", {
			className: "dc-ch-cgroup",
			children: [/* @__PURE__ */ jsxs("h3", {
				className: cx("dc-ch-ch", `dc-tone-${g.s === "healthy" ? "muted" : g.s}`),
				children: [
					/* @__PURE__ */ jsx(Shape, { s: g.s }),
					ST_LABEL[g.s],
					/* @__PURE__ */ jsx("span", {
						className: "dc-meta",
						children: g.list.length
					})
				]
			}), /* @__PURE__ */ jsx("ul", { children: g.list.map((c, i) => {
				const u = uOf(c);
				return /* @__PURE__ */ jsxs("li", {
					className: cx("dc-ch-crow", c.source === "ai_draft" && "is-ai", u !== null && u === sel && "is-sel"),
					children: [u ? /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "dc-ch-ctooth",
						"aria-pressed": u === sel,
						title: "Show on the chart",
						onClick: () => onPick(u === sel ? null : u),
						children: /* @__PURE__ */ jsx(Tooth, { t: c })
					}) : /* @__PURE__ */ jsx("span", {
						className: "dc-ch-ctooth is-gen",
						children: /* @__PURE__ */ jsx(Tooth, { t: c })
					}), /* @__PURE__ */ jsxs("span", {
						className: "dc-ch-cmain",
						children: [/* @__PURE__ */ jsx("span", {
							className: "dc-ch-dt",
							children: c.label
						}), c.source === "ai_draft" ? /* @__PURE__ */ jsxs("span", {
							className: "dc-ch-csrc",
							children: [/* @__PURE__ */ jsx(AiTag, {}), /* @__PURE__ */ jsx("span", {
								className: "dc-meta",
								children: "waiting for the dentist"
							})]
						}) : /* @__PURE__ */ jsx("span", {
							className: "dc-meta",
							children: srcText(c.source)
						})]
					})]
				}, i);
			}) })]
		}, g.s))
	});
}
var teethCss = `
.dc-ch-teeth{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:start}
@container dcch (min-width:940px){.dc-ch-teeth{grid-template-columns:minmax(0,1fr) 340px}}
.dc-odo-defs{position:absolute;width:0;height:0;overflow:hidden}
.dc-ch-side{display:flex;flex-direction:column;gap:16px;min-width:0}
.dc-odo{display:flex;flex-direction:column;gap:6px;max-width:760px;width:100%;margin-inline:auto}
.dc-odo-sides{display:flex;justify-content:space-between;font-size:var(--dc-fs-xs);color:var(--dc-muted);font-weight:600;padding-inline:2px}
.dc-odo-grid{position:relative;display:flex;flex-direction:column;gap:14px}
.dc-odo:not(.is-quad) .dc-odo-grid::before{content:"";position:absolute;left:50%;top:-4px;bottom:-4px;border-left:1px dashed var(--dc-line-strong);pointer-events:none}
.dc-odo:not(.is-quad) .dc-odo-grid::after{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px dashed var(--dc-line-strong);pointer-events:none}
.dc-odo-row{display:grid;grid-template-columns:repeat(8,minmax(0,1fr)) 12px repeat(8,minmax(0,1fr));gap:0}
.dc-odo-row>.dc-odo-cell:nth-child(9){grid-column-start:10}
.dc-odo.is-quad .dc-odo-row{grid-template-columns:repeat(8,minmax(0,1fr))}
.dc-odo.is-quad .dc-odo-row>.dc-odo-cell:nth-child(9){grid-column-start:auto}
.dc-odo-cell{display:flex;min-width:0}
.dc-odo-t{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 1px;border:1.5px solid transparent;border-radius:9px;background:none;cursor:pointer;color:var(--dc-muted)}
.dc-odo-t:hover{background:var(--dc-hover);color:var(--dc-text)}
.dc-odo-t:focus-visible{outline:2px solid var(--dc-brand);outline-offset:1px}
.dc-odo-t.is-ai{border:1.5px dashed var(--dc-ai);background:color-mix(in oklab,var(--dc-ai-bg) 60%,transparent)}
.dc-odo-t.is-sel{border:2px solid var(--dc-brand);background:var(--dc-brand-soft);color:var(--dc-text)}
.dc-odo-t.is-sel.is-ai{border-style:dashed}
.dc-odo-n{font-size:var(--dc-fs-xs);font-weight:700;line-height:1.2;color:inherit}
.dc-odo-t:not(.is-healthy) .dc-odo-n{color:var(--dc-text)}
.dc-odo-t.is-sel .dc-odo-n{color:var(--dc-brand)}
.dc-odo-svg{display:block;width:100%;max-width:44px;height:auto;aspect-ratio:2/5;overflow:visible}
.dc-odo-root{fill:var(--dc-sunk);stroke:var(--dc-line-strong);stroke-width:1.4;stroke-linejoin:round}
.dc-odo-crown{fill:var(--dc-surface);stroke:var(--dc-line-strong);stroke-width:1.6;stroke-linejoin:round}
.is-treat .dc-odo-crown{fill:var(--dc-treat);stroke:var(--dc-treat)}
.is-done .dc-odo-crown{fill:var(--dc-done);stroke:var(--dc-done)}
.is-watch .dc-odo-crown{stroke:var(--dc-warn);stroke-width:2.6}
.dc-odo-glyph{fill:var(--dc-surface)}
.dc-dark .dc-odo-crown{fill:color-mix(in oklab,var(--dc-text) 13%,var(--dc-surface))}
.dc-dark .dc-odo-root{fill:color-mix(in oklab,var(--dc-text) 6%,var(--dc-surface))}
.dc-dark .is-treat .dc-odo-crown{fill:var(--dc-treat)}
.dc-dark .is-done .dc-odo-crown{fill:var(--dc-done)}
.dc-ch-odo-p .dc-ch-detail{box-shadow:none}
.dc-odo-hatch-bg{fill:var(--dc-warn-bg)}
.dc-odo-hatch-l{stroke:var(--dc-warn);stroke-width:2.2}
.dc-odo-ai{position:absolute;top:2px;right:2px;display:grid;place-items:center;width:14px;height:14px;border-radius:50%;background:var(--dc-ai);color:var(--dc-surface)}
.dc-odo-row.is-low .dc-odo-ai{top:auto;bottom:2px}
.dc-odo-arch{display:flex;flex-direction:column;gap:6px}
.dc-odo-arch .dc-seg{display:flex;width:100%}
.dc-odo-arch .dc-seg-b{flex:1 1 0;justify-content:center;padding-inline:4px;min-width:0}
.dc-odo-qs{display:none}
@media (max-width:359px){.dc-odo-ql{display:none}.dc-odo-qs{display:inline}}
.dc-odo-legend{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:var(--dc-fs-xs);color:var(--dc-body);border-top:1px solid var(--dc-line);padding-top:12px}
.dc-odo-legend li{display:inline-flex;align-items:center;gap:6px}
.dc-odo-sw{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:6px;border:1.5px solid transparent}
.dc-odo-sw svg{width:16px;height:16px;display:block}
.dc-odo-sw.is-ai{border:1.5px dashed var(--dc-ai);background:var(--dc-ai-bg)}
.dc-ch-wait{align-items:flex-start}
.dc-ch-wait .dc-stack{gap:4px}
.dc-ch-wait b{color:var(--dc-text)}
.dc-ch-wait ul{display:flex;flex-direction:column;gap:2px}
.dc-ch-detail{border-color:var(--dc-brand-line)}
.dc-ch-detail .dc-panel-sub{text-transform:none}
.dc-ch-dsec{gap:8px}
.dc-ch-dlist{display:flex;flex-direction:column;gap:8px}
.dc-ch-dlist>li{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-sunk)}
.dc-ch-dlist>li.is-ai{border:1.5px dashed var(--dc-ai-line);background:var(--dc-ai-bg)}
.dc-ch-dt{color:var(--dc-text);font-size:var(--dc-fs-sm);font-weight:600;line-height:1.4}
.dc-ch-more{display:inline-flex;align-items:center;gap:4px;font-size:var(--dc-fs-sm);font-weight:600;align-self:flex-start}
.dc-ch-conds{gap:12px}
.dc-ch-cgroup{display:flex;flex-direction:column;gap:6px}
.dc-ch-ch{display:flex;align-items:center;gap:7px;font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;background:none;border:0;padding:0}
.dc-ch-ch .dc-meta{font-family:var(--dc-num);font-size:var(--dc-fs-xs);letter-spacing:0}
.dc-ch-cgroup ul{display:flex;flex-direction:column;gap:4px}
.dc-ch-crow{display:flex;align-items:flex-start;gap:10px;padding:8px 10px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-surface)}
.dc-ch-crow.is-ai{border:1.5px dashed var(--dc-ai-line)}
.dc-ch-crow.is-sel{border-color:var(--dc-brand);background:var(--dc-brand-soft)}
.dc-ch-ctooth{flex:none;min-width:7.2em;text-align:left;border:0;background:none;padding:2px 0;cursor:pointer;color:inherit;border-radius:4px}
.dc-ch-ctooth:hover .dc-tooth{color:var(--dc-brand);text-decoration:underline}
.dc-ch-ctooth.is-gen{cursor:default}
.dc-ch-cmain{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}
.dc-ch-csrc{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;margin-top:3px}
@media (max-width:640px){
 .dc-odo-t{padding:3px 0;border-radius:7px}
 .dc-ch-ctooth{min-width:6.4em}
 .dc-ch-crow{flex-wrap:wrap}
}
@media (forced-colors:active){.dc-odo-crown,.dc-odo-root{stroke:CanvasText}.dc-odo-t.is-sel{outline:2px solid Highlight}}
`;
// src/chart-perio.tsx
var SITES = [
	"MB",
	"B",
	"DB",
	"ML",
	"L",
	"DL"
];
var SITE_NAME = {
	MB: "mesiofacial",
	B: "facial",
	DB: "distofacial",
	ML: "mesiolingual",
	L: "lingual",
	DL: "distolingual"
};
var leftSide = (u) => u <= 8 || u >= 25;
var facial = (u) => leftSide(u) ? [
	"DB",
	"B",
	"MB"
] : [
	"MB",
	"B",
	"DB"
];
var lingual = (u) => leftSide(u) ? [
	"DL",
	"L",
	"ML"
] : [
	"ML",
	"L",
	"DL"
];
var heads = (u) => leftSide(u) ? [
	"D",
	"Mid",
	"M"
] : [
	"M",
	"Mid",
	"D"
];
function PerioSection({ pc }) {
	const { people } = useApp();
	if (!pc || pc.rows.length === 0) return /* @__PURE__ */ jsx(Empty, {
		icon: "grid",
		title: "No perio chart yet.",
		sub: "The hygienist's probing chart shows here once it is on file."
	});
	const rows = pc.rows.map((r) => ({
		r,
		u: uOf(r)
	})).filter((x) => x.u !== null);
	const upper = rows.filter((x) => x.u <= 16).sort((a, b) => a.u - b.u);
	const lower = rows.filter((x) => x.u > 16).sort((a, b) => b.u - a.u);
	const all = rows.flatMap((x) => SITES.map((s) => ({
		...x,
		s,
		v: x.r.probing_depth_mm[s]
	}))).filter((x) => typeof x.v === "number");
	const bop = rows.reduce((n, x) => n + x.r.bleeding_on_probing.length, 0);
	const deep4 = all.filter((x) => x.v >= 4).length, deep6 = all.filter((x) => x.v >= 6).length;
	const top = all.reduce((m, x) => !m || x.v > m.v ? x : m, null);
	const mobile = rows.filter((x) => x.r.mobility > 0);
	const pct = all.length ? Math.round(100 * bop / all.length) : 0;
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack dc-perio",
		children: [
			/* @__PURE__ */ jsx("section", {
				className: "dc-panel dc-perio-sum",
				"aria-label": "Perio exam summary",
				children: /* @__PURE__ */ jsxs("dl", {
					className: "dc-perio-facts",
					children: [
						/* @__PURE__ */ jsxs("div", { children: [
							/* @__PURE__ */ jsx("dt", { children: "Exam" }),
							/* @__PURE__ */ jsx("dd", { children: fmtLong(pc.exam_date) }),
							/* @__PURE__ */ jsxs("dd", {
								className: "dc-meta",
								children: ["by ", nameOf(people, pc.examiner_id)]
							})
						] }),
						/* @__PURE__ */ jsxs("div", {
							className: cx(pct >= 30 ? "is-alert" : pct >= 10 && "is-warn"),
							children: [
								/* @__PURE__ */ jsx("dt", { children: "Bleeding on probing" }),
								/* @__PURE__ */ jsxs("dd", { children: [/* @__PURE__ */ jsxs("b", {
									className: "dc-num",
									children: [pct, "%"]
								}), " of sites"] }),
								/* @__PURE__ */ jsxs("dd", {
									className: "dc-meta dc-num",
									children: [
										bop,
										" of ",
										all.length
									]
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: cx(deep4 > 0 && "is-warn"),
							children: [
								/* @__PURE__ */ jsx("dt", { children: "Pockets 4 mm or deeper" }),
								/* @__PURE__ */ jsxs("dd", { children: [
									/* @__PURE__ */ jsx("b", {
										className: "dc-num",
										children: deep4
									}),
									" of ",
									all.length,
									" sites"
								] }),
								/* @__PURE__ */ jsx("dd", {
									className: "dc-meta",
									children: deep6 ? `${deep6} at 6 mm or more` : "none at 6 mm or more"
								})
							]
						}),
						top && /* @__PURE__ */ jsxs("div", {
							className: cx(top.v >= 5 && "is-alert"),
							children: [
								/* @__PURE__ */ jsx("dt", { children: "Deepest pocket" }),
								/* @__PURE__ */ jsxs("dd", { children: [
									/* @__PURE__ */ jsx("b", {
										className: "dc-num",
										children: top.v
									}),
									" mm at ",
									/* @__PURE__ */ jsx(Tooth, { t: top.r })
								] }),
								/* @__PURE__ */ jsxs("dd", {
									className: "dc-meta",
									children: [SITE_NAME[top.s], " site"]
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", { children: [
							/* @__PURE__ */ jsx("dt", { children: "Teeth charted" }),
							/* @__PURE__ */ jsxs("dd", { children: [/* @__PURE__ */ jsx("b", {
								className: "dc-num",
								children: rows.length
							}), " of 32"] }),
							/* @__PURE__ */ jsx("dd", {
								className: "dc-meta",
								children: mobile.length ? `Mobility on ${mobile.map((x) => `#${x.u}`).join(", ")}` : "No mobility recorded"
							})
						] })
					]
				})
			}),
			upper.length > 0 && /* @__PURE__ */ jsx(ArchTable, {
				title: "Upper teeth",
				rows: upper,
				order: ["facial", "lingual"]
			}),
			lower.length > 0 && /* @__PURE__ */ jsx(ArchTable, {
				title: "Lower teeth",
				rows: lower,
				order: ["lingual", "facial"]
			}),
			/* @__PURE__ */ jsxs("ul", {
				className: "dc-perio-key",
				"aria-label": "Perio chart key",
				children: [
					/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("span", {
						className: "dc-perio-kv",
						children: "3"
					}), "1 to 3 mm"] }),
					/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("span", {
						className: "dc-perio-kv is-4",
						children: "4"
					}), "4 mm, watch"] }),
					/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("span", {
						className: "dc-perio-kv is-5",
						children: "5"
					}), "5 mm or more"] }),
					/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("span", {
						className: "dc-perio-drop",
						"aria-hidden": "true"
					}), "Bleeding on probing"] }),
					/* @__PURE__ */ jsx("li", {
						className: "dc-meta",
						children: "D distal, M mesial, as seen facing the patient."
					})
				]
			})
		]
	});
}
function ArchTable({ title, rows, order }) {
	const upper = rows[0].u <= 16;
	const label = (k) => k === "facial" ? "Facial" : upper ? "Palatal" : "Lingual";
	return /* @__PURE__ */ jsxs("section", {
		className: "dc-perio-arch",
		"aria-label": title,
		children: [/* @__PURE__ */ jsx("h2", {
			className: "dc-h3",
			children: title
		}), /* @__PURE__ */ jsx("div", {
			className: "dc-table-wrap dc-perio-wrap",
			tabIndex: 0,
			role: "region",
			"aria-label": `${title}, probing depths in mm. Scrolls sideways on small screens.`,
			children: /* @__PURE__ */ jsxs("table", {
				className: "dc-table dc-perio-t",
				children: [
					/* @__PURE__ */ jsx("colgroup", { children: /* @__PURE__ */ jsx("col", { className: "dc-perio-hc" }) }),
					rows.map((x) => /* @__PURE__ */ jsx("colgroup", { span: 3 }, x.u)),
					/* @__PURE__ */ jsxs("thead", { children: [/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
						scope: "col",
						className: "dc-perio-rh",
						children: "Tooth"
					}), rows.map((x) => /* @__PURE__ */ jsx("th", {
						scope: "colgroup",
						colSpan: 3,
						className: "dc-perio-th",
						children: /* @__PURE__ */ jsx(Tooth, { t: x.r.tooth_universal ? x.r : refOf(x.u) })
					}, x.u))] }), /* @__PURE__ */ jsxs("tr", {
						className: "dc-perio-sub",
						children: [/* @__PURE__ */ jsx("th", {
							scope: "col",
							className: "dc-perio-rh",
							children: /* @__PURE__ */ jsx("span", {
								className: "dc-sr",
								children: "Site"
							})
						}), rows.map((x) => heads(x.u).map((h, i) => /* @__PURE__ */ jsx("th", {
							scope: "col",
							className: cx(i === 0 && "is-first"),
							children: h
						}, `${x.u}${i}`)))]
					})] }),
					/* @__PURE__ */ jsxs("tbody", { children: [
						order.map((k) => /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
							scope: "row",
							className: "dc-perio-rh",
							children: label(k)
						}), rows.map((x) => (k === "facial" ? facial(x.u) : lingual(x.u)).map((s, i) => {
							const v = x.r.probing_depth_mm[s], bleed = x.r.bleeding_on_probing.includes(s);
							return /* @__PURE__ */ jsxs("td", {
								className: cx("dc-perio-d", i === 0 && "is-first", v >= 5 ? "is-5" : v === 4 && "is-4"),
								title: `${toothLabel(x.r.tooth_universal ? x.r : refOf(x.u))} ${SITE_NAME[s]}: ${v ?? "–"} mm${bleed ? ", bleeding" : ""}`,
								children: [/* @__PURE__ */ jsxs("span", {
									className: "dc-perio-cell",
									children: [/* @__PURE__ */ jsx("span", {
										className: "dc-perio-v dc-num",
										children: v ?? "–"
									}), bleed && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("span", {
										className: "dc-perio-drop",
										"aria-hidden": "true"
									}), /* @__PURE__ */ jsx("span", {
										className: "dc-sr",
										children: " bleeding"
									})] })]
								}), typeof v === "number" && /* @__PURE__ */ jsx("span", {
									className: "dc-perio-bar",
									"aria-hidden": "true",
									style: { "--d": Math.min(v, 9) }
								})]
							}, `${x.u}${s}`);
						}))] }, k)),
						/* @__PURE__ */ jsxs("tr", {
							className: "dc-perio-extra",
							children: [/* @__PURE__ */ jsx("th", {
								scope: "row",
								className: "dc-perio-rh",
								children: "Recession"
							}), rows.map((x) => /* @__PURE__ */ jsxs("td", {
								colSpan: 3,
								className: "dc-num is-first",
								children: [x.r.recession_mm, " mm"]
							}, x.u))]
						}),
						/* @__PURE__ */ jsxs("tr", {
							className: "dc-perio-extra",
							children: [/* @__PURE__ */ jsx("th", {
								scope: "row",
								className: "dc-perio-rh",
								children: "Mobility"
							}), rows.map((x) => /* @__PURE__ */ jsx("td", {
								colSpan: 3,
								className: cx("dc-num is-first", x.r.mobility > 0 && "is-mob"),
								children: x.r.mobility > 0 ? `Grade ${x.r.mobility}` : "None"
							}, x.u))]
						})
					] })
				]
			})
		})]
	});
}
var perioCss = `
.dc-perio{gap:18px}
.dc-perio-sum{padding:14px 18px}
.dc-perio-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,118px),1fr));gap:12px}
.dc-perio-facts>div{display:flex;flex-direction:column;gap:2px;padding-left:12px;border-left:3px solid var(--dc-line)}
.dc-perio-facts>div.is-warn{border-left-color:var(--dc-warn)}
.dc-perio-facts>div.is-alert{border-left-color:var(--dc-alert)}
.dc-perio-facts dt{font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted)}
.dc-perio-facts dd{color:var(--dc-text);font-size:var(--dc-fs-sm)}
.dc-perio-facts dd b{font-size:var(--dc-fs-xl);font-weight:700;line-height:1.2}
.dc-perio-facts dd.dc-meta{color:var(--dc-muted);font-size:var(--dc-fs-xs)}
.dc-perio-arch{display:flex;flex-direction:column;gap:8px;min-width:0}
.dc-perio-wrap:focus-visible{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-perio-wrap{width:fit-content}
.dc-perio-t{width:auto}
.dc-perio-t thead th{vertical-align:middle}
.dc-perio-t th,.dc-perio-t td{padding:6px 5px;text-align:center;vertical-align:top}
.dc-perio-t thead th{text-transform:none;letter-spacing:0}
.dc-perio-t thead .dc-perio-th{font-size:var(--dc-fs-sm);color:var(--dc-text);padding:8px 6px}
.dc-perio-sub th{position:static;font-size:.6875rem;font-weight:600;color:var(--dc-muted);background:var(--dc-surface);padding:3px 4px}
.dc-perio-t .is-first{border-left:1px solid var(--dc-line)}
.dc-perio-t .dc-perio-rh{position:sticky;left:0;z-index:2;text-align:left;background:var(--dc-surface);font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-text);white-space:nowrap;padding-inline:12px 10px;text-transform:none;letter-spacing:0;box-shadow:1px 0 0 var(--dc-line)}
.dc-perio-t thead .dc-perio-rh{background:var(--dc-sunk);z-index:3}
.dc-perio-t thead .dc-perio-sub .dc-perio-rh{background:var(--dc-surface)}
.dc-perio-d{min-width:40px}
.dc-perio-cell{display:inline-flex;align-items:center;gap:2px;justify-content:center}
.dc-perio-v{font-size:var(--dc-fs-sm);font-weight:600;color:var(--dc-body);min-width:1.1em;border-radius:4px;padding:0 3px}
.dc-perio-d.is-4 .dc-perio-v{color:var(--dc-warn);font-weight:700;text-decoration:underline dotted;text-underline-offset:3px}
.dc-perio-d.is-5 .dc-perio-v{color:var(--dc-alert);background:var(--dc-alert-bg);font-weight:800}
.dc-perio-bar{display:block;width:6px;margin:3px auto 0;height:calc(var(--d) * 3px);border-radius:0 0 3px 3px;background:var(--dc-line-strong)}
.dc-perio-d.is-4 .dc-perio-bar{background:var(--dc-warn)}
.dc-perio-d.is-5 .dc-perio-bar{background:var(--dc-alert)}
.dc-perio-drop{display:inline-block;width:7px;height:7px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--dc-alert);flex:none}
.dc-perio-extra td{font-size:var(--dc-fs-xs);color:var(--dc-body);vertical-align:middle}
.dc-perio-extra td.is-mob{color:var(--dc-warn);font-weight:700}
.dc-perio-key{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;font-size:var(--dc-fs-xs);color:var(--dc-body)}
.dc-perio-key li{display:inline-flex;align-items:center;gap:6px}
.dc-perio-kv{display:inline-grid;place-items:center;min-width:20px;border-radius:4px;font-family:var(--dc-num);font-weight:600;font-size:var(--dc-fs-xs);color:var(--dc-body);border:1px solid var(--dc-line)}
.dc-perio-kv.is-4{color:var(--dc-warn);font-weight:700;text-decoration:underline dotted;text-underline-offset:3px}
.dc-perio-kv.is-5{color:var(--dc-alert);background:var(--dc-alert-bg);border-color:var(--dc-alert-line);font-weight:800}
`;
// src/chart-plan.tsx
var PLAN_ST = {
	proposed: "Proposed",
	accepted: "Accepted",
	declined: "Declined",
	completed: "Completed"
};
var ITEM_ST = {
	planned: "Planned",
	scheduled: "Scheduled",
	existing: "Already done",
	done: "Done"
};
var counted = (it) => it.status !== "existing" && !!it.estimate;
var sum = (items, k) => items.filter(counted).reduce((n, i) => n + (i.estimate?.[k] ?? 0), 0);
var pctOf = (a, b) => b > 0 ? Math.round(100 * a / b) : 0;
function PlanSection({ pid }) {
	const { api, user, notify, go } = useApp();
	const s = useLoad(() => api.plans(pid), [pid]);
	const [pv, setPv] = useState(false);
	const [busy, setBusy] = useState(null);
	const startClaim = async (it) => {
		setBusy(it.id);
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
		} finally {
			setBusy(null);
		}
	};
	return /* @__PURE__ */ jsx(Loaded, {
		s,
		rows: 5,
		children: (d) => d.treatment_plans.length === 0 ? /* @__PURE__ */ jsx(Empty, {
			icon: "clipboard",
			title: "No treatment plan on file.",
			sub: "A plan the dentist proposes shows here with its phases and estimates."
		}) : /* @__PURE__ */ jsxs("div", {
			className: cx("dc-stack dc-plan", pv && "is-pv"),
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "dc-plan-bar",
					children: [/* @__PURE__ */ jsx(Switch, {
						checked: pv,
						onChange: setPv,
						label: "Patient view"
					}), /* @__PURE__ */ jsx("span", {
						className: "dc-meta",
						children: pv ? "Plain words and estimates only, for showing the patient." : "Turn on to show the patient plain words without office details."
					})]
				}),
				d.treatment_plans.map((tp) => /* @__PURE__ */ jsx(PlanCard, {
					tp,
					pv,
					busy,
					onClaim: startClaim
				}, tp.id)),
				/* @__PURE__ */ jsxs("p", {
					className: "dc-meta dc-plan-note",
					children: [/* @__PURE__ */ jsx(Icon, {
						name: "info",
						size: 14
					}), d.estimate_note]
				})
			]
		})
	});
}
function PlanCard({ tp, pv, busy, onClaim }) {
	const all = tp.phases.flatMap((p) => p.items);
	const fee = sum(all, "fee"), ins = sum(all, "insurance"), pat = sum(all, "patient");
	return /* @__PURE__ */ jsxs("section", {
		className: "dc-panel dc-plan-tp",
		"aria-labelledby": `tp-${tp.id}`,
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "dc-plan-head",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dc-stack dc-plan-ht",
					children: [/* @__PURE__ */ jsxs("h2", {
						id: `tp-${tp.id}`,
						className: "dc-h2",
						children: [pv ? "Your treatment plan" : "Treatment plan", !pv && /* @__PURE__ */ jsx("span", {
							className: "dc-id dc-plan-id",
							children: tp.id
						})]
					}), /* @__PURE__ */ jsxs("span", {
						className: "dc-meta",
						children: ["Made ", fmtDate(tp.created_on)]
					})]
				}), /* @__PURE__ */ jsx(Status, {
					s: tp.status === "accepted" ? "accepted" : tp.status === "proposed" ? "planned" : tp.status,
					label: PLAN_ST[tp.status] ?? tp.status
				})]
			}),
			/* @__PURE__ */ jsx("ol", {
				className: "dc-plan-phases",
				children: [...tp.phases].sort((a, b) => a.n - b.n).map((ph) => {
					const sub = sum(ph.items, "patient"), live = ph.items.some(counted);
					return /* @__PURE__ */ jsxs("li", {
						className: "dc-plan-ph",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "dc-plan-phh",
							children: [
								/* @__PURE__ */ jsx("span", {
									className: "dc-plan-phn dc-num",
									"aria-hidden": "true",
									children: ph.n
								}),
								/* @__PURE__ */ jsx("h3", {
									className: "dc-h3",
									children: pv ? ph.name : `Phase ${ph.n}: ${ph.name}`
								}),
								live && /* @__PURE__ */ jsxs("span", {
									className: "dc-plan-sub",
									children: [
										pv ? "You pay about" : "Patient est.",
										" ",
										/* @__PURE__ */ jsx("span", {
											className: "dc-money",
											children: money(sub)
										})
									]
								})
							]
						}), /* @__PURE__ */ jsx("ul", {
							className: "dc-plan-items",
							children: ph.items.map((it) => /* @__PURE__ */ jsxs("li", {
								className: cx("dc-plan-it", it.status === "existing" && "is-existing"),
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "dc-plan-tooth",
										children: [/* @__PURE__ */ jsx(Tooth, { t: it }), it.surface && /* @__PURE__ */ jsx("span", {
											className: "dc-plan-surf",
											title: "Surfaces",
											children: it.surface
										})]
									}),
									/* @__PURE__ */ jsx("div", {
										className: "dc-plan-what",
										children: pv ? /* @__PURE__ */ jsx("b", {
											className: "dc-plan-plain",
											children: it.plain_language
										}) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("b", { children: it.plan_wording }), /* @__PURE__ */ jsxs("span", {
											className: "dc-meta",
											children: ["In plain words: ", it.plain_language]
										})] })
									}),
									/* @__PURE__ */ jsx("div", {
										className: "dc-plan-st",
										children: /* @__PURE__ */ jsx(Status, {
											s: it.status === "existing" ? "done" : it.status,
											label: ITEM_ST[it.status] ?? it.status
										})
									}),
									/* @__PURE__ */ jsx("div", {
										className: "dc-plan-money",
										children: it.estimate && it.status !== "existing" ? /* @__PURE__ */ jsxs("dl", { children: [
											!pv && /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Fee" }), /* @__PURE__ */ jsx("dd", {
												className: "dc-money",
												children: money(it.estimate.fee)
											})] }),
											/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Insurance est." }), /* @__PURE__ */ jsx("dd", {
												className: "dc-money",
												children: money(it.estimate.insurance)
											})] }),
											/* @__PURE__ */ jsxs("div", {
												className: "is-pat",
												children: [/* @__PURE__ */ jsx("dt", { children: pv ? "You pay about" : "Patient est." }), /* @__PURE__ */ jsx("dd", {
													className: "dc-money",
													children: money(it.estimate.patient)
												})]
											})
										] }) : it.status !== "existing" && /* @__PURE__ */ jsx("span", {
											className: "dc-meta",
											children: "No estimate yet"
										})
									}),
									!pv && ["planned", "scheduled"].includes(it.status) && /* @__PURE__ */ jsx("div", {
										className: "dc-plan-act",
										children: /* @__PURE__ */ jsx(Button, {
											size: "sm",
											icon: "claim",
											busy: busy === it.id,
											"aria-label": `Start a claim for ${it.tooth ? toothLabel(it) : it.plan_wording}`,
											onClick: () => onClaim(it),
											children: "Start a claim"
										})
									})
								]
							}, it.id))
						})]
					}, ph.n);
				})
			}),
			fee > 0 && /* @__PURE__ */ jsxs("div", {
				className: "dc-plan-tot",
				children: [
					/* @__PURE__ */ jsxs("dl", {
						className: "dc-plan-sums",
						children: [
							!pv && /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Fee total" }), /* @__PURE__ */ jsx("dd", {
								className: "dc-money",
								children: money(fee)
							})] }),
							/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Insurance estimate" }), /* @__PURE__ */ jsx("dd", {
								className: "dc-money",
								children: money(ins)
							})] }),
							/* @__PURE__ */ jsxs("div", {
								className: "is-pat",
								children: [/* @__PURE__ */ jsx("dt", { children: pv ? "You pay about" : "Patient estimate" }), /* @__PURE__ */ jsx("dd", {
									className: "dc-money",
									children: money(pat)
								})]
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-plan-split",
						role: "img",
						"aria-label": `Insurance pays about ${pctOf(ins, fee)} percent, the patient about ${pctOf(pat, fee)} percent.`,
						children: [/* @__PURE__ */ jsx("span", {
							className: "is-ins",
							style: { width: `${pctOf(ins, fee)}%` }
						}), /* @__PURE__ */ jsx("span", {
							className: "is-pat",
							style: { width: `${pctOf(pat, fee)}%` }
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-plan-legend",
						"aria-hidden": "true",
						children: [/* @__PURE__ */ jsxs("span", { children: [
							/* @__PURE__ */ jsx("i", { className: "is-ins" }),
							"Insurance ",
							pctOf(ins, fee),
							"%"
						] }), /* @__PURE__ */ jsxs("span", { children: [
							/* @__PURE__ */ jsx("i", { className: "is-pat" }),
							pv ? "You" : "Patient",
							" ",
							pctOf(pat, fee),
							"%"
						] })]
					})
				]
			})
		]
	});
}
var planCss = `
.dc-plan{gap:16px}
.dc-plan-bar{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center}
.dc-plan-note{display:flex;gap:6px;align-items:flex-start}
.dc-plan-note .dc-icon{margin-top:3px;flex:none}
.dc-plan-head{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 12px;align-items:flex-start}
.dc-plan-ht{gap:2px}
.dc-plan-id{margin-left:10px;font-size:var(--dc-fs-xs);font-weight:600;color:var(--dc-muted)}
.dc-plan-phases{display:flex;flex-direction:column;gap:18px}
.dc-plan-ph{display:flex;flex-direction:column;gap:8px}
.dc-plan-phh{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
.dc-plan-phn{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--dc-brand-soft);color:var(--dc-brand);border:1px solid var(--dc-brand-line);font-size:var(--dc-fs-xs);font-weight:700;flex:none}
.dc-plan-sub{margin-left:auto;font-size:var(--dc-fs-sm);font-weight:700;color:var(--dc-text)}
.dc-plan-items{display:flex;flex-direction:column;gap:8px}
.dc-plan-it{display:grid;grid-template-columns:8.5em minmax(0,1fr) auto;grid-template-areas:"tooth what st" "tooth money act";gap:6px 14px;align-items:start;padding:12px 14px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-surface)}
.dc-plan-it.is-existing{background:var(--dc-sunk)}
.dc-plan-it.is-existing .dc-plan-what b{color:var(--dc-body);font-weight:600}
.dc-plan-tooth{grid-area:tooth;display:flex;flex-direction:column;gap:4px;align-items:flex-start}
.dc-plan-surf{font-family:var(--dc-num);font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-body);border:1px solid var(--dc-line-strong);border-radius:5px;padding:0 5px}
.dc-plan-what{grid-area:what;display:flex;flex-direction:column;gap:2px;min-width:0}
.dc-plan-what b{color:var(--dc-text);font-size:var(--dc-fs-md);line-height:1.35}
.dc-plan-plain{font-size:var(--dc-fs-lg)!important}
.dc-plan-st{grid-area:st;justify-self:end}
.dc-plan-money{grid-area:money;min-width:0}
.dc-plan-money dl{display:flex;flex-wrap:wrap;gap:2px 18px}
.dc-plan-money dl>div{display:flex;gap:6px;align-items:baseline}
.dc-plan-money dt{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-plan-money dd{font-size:var(--dc-fs-sm);color:var(--dc-body)}
.dc-plan-money .is-pat dd{font-weight:700;color:var(--dc-text)}
.dc-plan-act{grid-area:act;justify-self:end;align-self:end}
.dc-plan-tot{display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--dc-line);padding-top:14px}
.dc-plan-sums{display:flex;flex-wrap:wrap;gap:8px 28px}
.dc-plan-sums>div{display:flex;flex-direction:column;gap:0}
.dc-plan-sums dt{font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted)}
.dc-plan-sums dd{font-size:var(--dc-fs-xl);font-weight:700;color:var(--dc-text);line-height:1.25}
.dc-plan-sums .is-pat dd{color:var(--dc-brand)}
.dc-plan-split{display:flex;height:10px;border-radius:5px;overflow:hidden;background:var(--dc-sunk);border:1px solid var(--dc-line)}
.dc-plan-split .is-ins,.dc-plan-legend i.is-ins{background:var(--dc-info)}
.dc-plan-split .is-pat,.dc-plan-legend i.is-pat{background:var(--dc-brand)}
.dc-plan-legend{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:var(--dc-fs-xs);color:var(--dc-body)}
.dc-plan-legend span{display:inline-flex;align-items:center;gap:6px}
.dc-plan-legend i{display:inline-block;width:10px;height:10px;border-radius:3px}
.dc-plan.is-pv .dc-plan-it{padding:14px 16px}
@container dcch (max-width:620px){
 .dc-plan-it{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"tooth st" "what what" "money money" "act act"}
 .dc-plan-tooth{flex-direction:row;align-items:center;gap:8px}
 .dc-plan-act{justify-self:start}
}
`;
// src/chart.tsx
var VISIT = {
	consult: "Consult",
	exam: "Exam",
	hygiene: "Hygiene",
	perio: "Perio care",
	post_op: "Post-op check",
	restorative: "Restorative",
	surgery: "Surgery"
};
var NOTE_KIND = {
	admin: "Admin",
	clinical: "Clinical",
	plan: "Plan"
};
var WRITERS = ["dentist", "hygienist"];
var base$1 = (p) => p.split(/[\\/]/).pop() || p;
var NEW_NOTE = "dc-ch-newnote";
function Chart({ pid, section }) {
	const { api, setFocus } = useApp();
	const s = useLoad(() => api.patient(pid), [pid]);
	useEffect(() => {
		setFocus({
			patient_id: pid,
			image_id: null
		});
	}, [pid, setFocus]);
	const cur = s.data?.patient.id === pid ? s : {
		...s,
		data: void 0
	};
	return /* @__PURE__ */ jsx("div", {
		className: "dc-ch",
		children: /* @__PURE__ */ jsx(Loaded, {
			s: cur,
			rows: 7,
			children: (d) => /* @__PURE__ */ jsxs(Fragment, { children: [
				/* @__PURE__ */ jsx(Banner, { d }),
				/* @__PURE__ */ jsx(Sections, {
					d,
					pid,
					section
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "dc-ch-body",
					children: [
						section === "chart" && /* @__PURE__ */ jsx(TeethSection, {
							d,
							pid
						}),
						section === "perio" && /* @__PURE__ */ jsx(PerioSection, { pc: d.patient.perio_chart }),
						section === "notes" && /* @__PURE__ */ jsx(Notes, {
							d,
							pid,
							reload: s.reload
						}),
						section === "images" && /* @__PURE__ */ jsx(ImageGrid, { images: d.images }),
						section === "plan" && /* @__PURE__ */ jsx(PlanSection, { pid })
					]
				}, pid)
			] })
		})
	});
}
function Banner({ d }) {
	const { practice, people } = useApp();
	const p = d.patient;
	const prov = people.find((x) => x.id === p.primary_provider_id);
	const next = d.appointments.filter((a) => a.start.slice(0, 10) >= practice.today && ![
		"done",
		"cancelled",
		"no_show"
	].includes(a.status)).sort((a, b) => a.start.localeCompare(b.start))[0];
	const overdue = !!p.recall_due && p.recall_due < practice.today;
	const pref = p.preferred_name && p.preferred_name !== p.first_name ? p.preferred_name : null;
	return /* @__PURE__ */ jsxs("header", {
		className: "dc-ch-banner",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dc-ch-id",
				children: [/* @__PURE__ */ jsx(Avatar, {
					name: `${p.first_name} ${p.last_name}`,
					tone: prov?.color,
					size: "lg"
				}), /* @__PURE__ */ jsxs("div", {
					className: "dc-ch-who",
					children: [/* @__PURE__ */ jsx("div", {
						className: "dc-eyebrow",
						children: "Patient chart"
					}), /* @__PURE__ */ jsxs("h1", {
						className: "dc-h1",
						children: [
							p.first_name,
							" ",
							p.last_name,
							pref && /* @__PURE__ */ jsxs("span", {
								className: "dc-ch-pref",
								children: [" goes by ", pref]
							})
						]
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("dl", {
				className: "dc-ch-facts",
				children: [
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Age" }), /* @__PURE__ */ jsx("dd", {
						className: "dc-num",
						children: p.age
					})] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Patient ID" }), /* @__PURE__ */ jsx("dd", {
						className: "dc-id",
						children: p.id
					})] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Provider" }), /* @__PURE__ */ jsx("dd", { children: prov ? cleanName(prov.name) : "Not set" })] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Insurance" }), /* @__PURE__ */ jsx("dd", { children: p.insurance ? cleanName(p.insurance.carrier) : "None on file" })] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Next visit" }), /* @__PURE__ */ jsx("dd", { children: next ? /* @__PURE__ */ jsxs(Fragment, { children: [
						next.start.slice(0, 10) === practice.today ? "Today" : fmtDate(next.start),
						" ",
						fmtTime(next.start),
						" · ",
						VISIT[next.kind] ?? next.kind
					] }) : "Not booked" })] }),
					/* @__PURE__ */ jsxs("div", {
						className: cx(overdue && "is-warn"),
						children: [/* @__PURE__ */ jsx("dt", { children: "Recall due" }), /* @__PURE__ */ jsx("dd", { children: p.recall_due ? /* @__PURE__ */ jsxs(Fragment, { children: [fmtDate(p.recall_due), overdue && /* @__PURE__ */ jsx("b", { children: " · overdue" })] }) : "Not set" })]
					})
				]
			}),
			/* @__PURE__ */ jsx("ul", {
				className: "dc-ch-alerts",
				"aria-label": "Medical alerts",
				children: p.medical_alerts.length ? p.medical_alerts.map((a) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(Chip, {
					tone: "alert",
					solid: true,
					icon: "alert",
					children: a.text
				}) }, a.text)) : /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(Chip, {
					tone: "muted",
					icon: "check",
					children: "No medical alerts on file"
				}) })
			})
		]
	});
}
function Sections({ d, pid, section }) {
	const noteDrafts = d.patient.notes.filter((n) => n.state === "draft").length;
	const imgDrafts = d.images.reduce((n, i) => n + i.findings_draft, 0);
	const wait = (label, n) => /* @__PURE__ */ jsxs(Fragment, { children: [label, n > 0 && /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("span", {
		className: "dc-sr",
		children: [
			", ",
			n,
			" to review"
		]
	}), /* @__PURE__ */ jsx("span", {
		className: "dc-count dc-tone-ai",
		"aria-hidden": "true",
		children: n
	})] })] });
	return /* @__PURE__ */ jsx(SubNav, {
		label: "Chart sections",
		className: "dc-ch-nav",
		current: section,
		items: [
			{
				key: "chart",
				label: "Chart",
				href: `#/patients/${pid}`,
				icon: "tooth"
			},
			{
				key: "perio",
				label: "Perio",
				href: `#/patients/${pid}/perio`,
				icon: "grid"
			},
			{
				key: "notes",
				label: wait("Notes", noteDrafts),
				href: `#/patients/${pid}/notes`,
				icon: "notes"
			},
			{
				key: "images",
				label: wait("Images", imgDrafts),
				href: `#/patients/${pid}/images`,
				icon: "image"
			},
			{
				key: "plan",
				label: "Plan",
				href: `#/patients/${pid}/plan`,
				icon: "clipboard"
			}
		]
	});
}
function Notes({ d, pid, reload }) {
	const [showRej, setShowRej] = useState(false);
	const notes = useMemo(() => [...d.patient.notes].sort((a, b) => b.date.localeCompare(a.date) || Number(b.state === "draft") - Number(a.state === "draft")), [d]);
	const rej = notes.filter((n) => n.state === "rejected").length;
	const shown = notes.filter((n) => showRej || n.state !== "rejected");
	const files = d.files ?? [];
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-ch-notes",
		children: [
			/* @__PURE__ */ jsxs("section", {
				className: "dc-ch-nlist",
				"aria-labelledby": "dc-ch-nh",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dc-between dc-ch-nbar",
					children: [/* @__PURE__ */ jsxs("h2", {
						id: "dc-ch-nh",
						className: "dc-h2",
						children: ["Notes ", /* @__PURE__ */ jsx("span", {
							className: "dc-meta dc-num",
							children: notes.length - rej
						})]
					}), /* @__PURE__ */ jsxs("div", {
						className: "dc-row",
						children: [rej > 0 && /* @__PURE__ */ jsx(Switch, {
							checked: showRej,
							onChange: setShowRej,
							label: `Show rejected (${rej})`
						}), /* @__PURE__ */ jsx(Button, {
							size: "sm",
							variant: "ghost",
							icon: "plus",
							className: "dc-ch-jump",
							onClick: () => document.getElementById(NEW_NOTE)?.focus(),
							children: "Write a note"
						})]
					})]
				}), shown.length === 0 ? /* @__PURE__ */ jsx(Empty, {
					icon: "notes",
					title: "No notes yet.",
					sub: "Notes the team writes, and drafts Kiro writes, show here newest first."
				}) : /* @__PURE__ */ jsx("ol", {
					className: "dc-ch-tl",
					children: shown.map((n) => /* @__PURE__ */ jsx(NoteCard, {
						n,
						reload
					}, n.id))
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-ch-nside",
				children: [/* @__PURE__ */ jsx(DraftNote, {
					d,
					pid,
					onDone: reload
				}), /* @__PURE__ */ jsx(NewNote, {
					pid,
					onSaved: reload
				})]
			}),
			files.length > 0 && /* @__PURE__ */ jsx(Panel, {
				title: "Synthetic files on record",
				icon: "notes",
				className: "dc-ch-files",
				subtitle: "Notes and results filed with this patient.",
				children: /* @__PURE__ */ jsx("ul", {
					className: "dc-ch-flist",
					children: files.map((f) => /* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("span", {
						className: "dc-num dc-ch-fname",
						children: base$1(f.path)
					}), /* @__PURE__ */ jsxs("span", {
						className: "dc-meta",
						children: [
							f.type === "result" ? "Result" : "Note",
							" · ",
							f.labels.replace(/;?\s*patient: P-\d+\s*$/, "")
						]
					})] }, f.path))
				})
			})
		]
	});
}
function NoteCard({ n, reload }) {
	const { api, user, people, notify } = useApp();
	const [edit, setEdit] = useState(false);
	const [text, setText] = useState(n.text ?? "");
	const [busy, setBusy] = useState(false);
	const x = n;
	const draft = n.state === "draft", rejected = n.state === "rejected";
	const ai = n.source === "agent" || !n.author_id && draft;
	const who = n.author_id ? nameOf(people, n.author_id) : ai ? "Kiro" : "Not recorded";
	const act = async (ok) => {
		setBusy(true);
		try {
			if (ok) await api.acceptNote(n.id, user.id, edit && text.trim() && text !== n.text ? text : void 0);
			else await api.rejectNote(n.id, user.id);
			notify(ok ? "Note accepted" : "Note rejected", "success");
			setEdit(false);
			reload();
		} catch (e) {
			notify(toApiError(e).message, "error");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ jsx("li", {
		className: "dc-ch-tli",
		children: /* @__PURE__ */ jsxs("article", {
			className: cx("dc-panel dc-ch-note", draft && "dc-draft", rejected && "is-rejected"),
			"aria-labelledby": `dc-note-${n.id}`,
			children: [
				/* @__PURE__ */ jsxs("header", {
					className: "dc-ch-nhead",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: cx("dc-ch-kind", `is-${n.kind}`),
							children: NOTE_KIND[n.kind] ?? n.kind
						}),
						/* @__PURE__ */ jsx("h3", {
							id: `dc-note-${n.id}`,
							className: "dc-h3",
							children: n.title
						}),
						/* @__PURE__ */ jsxs("span", {
							className: "dc-meta dc-ch-nwhen",
							children: [
								fmtDate(n.date),
								" · ",
								who
							]
						})
					]
				}),
				draft && /* @__PURE__ */ jsxs("div", {
					className: "dc-ch-ndraft",
					children: [/* @__PURE__ */ jsx(AiTag, {}), /* @__PURE__ */ jsx(FactLine, { compact: true })]
				}),
				edit && draft ? /* @__PURE__ */ jsx(Field, {
					label: "Edit the note, then accept it",
					children: /* @__PURE__ */ jsx(TextArea, {
						rows: 8,
						value: text,
						onChange: (e) => setText(e.target.value)
					})
				}) : n.text ? /* @__PURE__ */ jsx("div", {
					className: "dc-ch-md",
					children: /* @__PURE__ */ jsx(MarkdownRenderer, {
						content: plainPaths(n.text),
						readOnlyCode: true
					})
				}) : n.path ? /* @__PURE__ */ jsxs("p", {
					className: "dc-ch-file",
					children: [
						/* @__PURE__ */ jsx(Icon, {
							name: "notes",
							size: 15
						}),
						/* @__PURE__ */ jsx("span", { children: "File on record:" }),
						/* @__PURE__ */ jsx("span", {
							className: "dc-num dc-ch-fname",
							children: base$1(n.path)
						})
					]
				}) : null,
				draft && /* @__PURE__ */ jsxs("div", {
					className: "dc-ch-nfoot",
					children: [/* @__PURE__ */ jsx(Decide, {
						who: WRITERS,
						wait: "Waiting for the dentist or hygienist",
						onAccept: () => act(true),
						onReject: () => act(false),
						busy,
						size: "sm",
						acceptLabel: edit ? "Accept edited note" : "Accept",
						about: n.title
					}), WRITERS.includes(user.role) && (edit ? /* @__PURE__ */ jsx(Button, {
						size: "sm",
						variant: "ghost",
						onClick: () => {
							setEdit(false);
							setText(n.text ?? "");
						},
						children: "Undo edits"
					}) : n.text && /* @__PURE__ */ jsx(Button, {
						size: "sm",
						variant: "ghost",
						icon: "edit",
						onClick: () => setEdit(true),
						children: "Edit first"
					}))]
				}),
				x.accepted_by && /* @__PURE__ */ jsxs("div", {
					className: "dc-row",
					children: [/* @__PURE__ */ jsx(Decided, {
						state: "accepted",
						by: x.accepted_by,
						at: x.accepted_at,
						people
					}), x.edited && /* @__PURE__ */ jsx("span", {
						className: "dc-meta",
						children: "edited before accepting"
					})]
				}),
				rejected && /* @__PURE__ */ jsxs("div", {
					className: "dc-row",
					children: [/* @__PURE__ */ jsx(Chip, {
						tone: "muted",
						icon: "x",
						children: "Rejected"
					}), /* @__PURE__ */ jsx("span", {
						className: "dc-meta",
						children: "Kept for the record, not part of the chart."
					})]
				})
			]
		})
	});
}
function NewNote({ pid, onSaved }) {
	const { api, user, notify } = useApp();
	const front = user.role === "front_desk" || user.role === "office_manager";
	const [title, setTitle] = useState("");
	const [text, setText] = useState("");
	const [kind, setKind] = useState("clinical");
	const [busy, setBusy] = useState(false);
	const titleRef = useRef(null), textRef = useRef(null);
	const titleCheck = useFieldCheck(titleRef, (v) => v.trim() ? "" : "Add a title.");
	const textCheck = useFieldCheck(textRef, (v) => v.trim() ? "" : "Write the note.");
	const save = async (e) => {
		e.preventDefault();
		if (!titleCheck.ok() || !textCheck.ok()) return;
		setBusy(true);
		try {
			await api.addNote(pid, {
				user_id: user.id,
				kind: front ? "admin" : kind,
				title: title.trim(),
				text: text.trim()
			});
			setTitle("");
			setText("");
			notify("Note saved", "success");
			onSaved();
		} catch (err) {
			notify(toApiError(err).message, "error");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ jsx(Panel, {
		title: "New note",
		icon: "edit",
		className: "dc-ch-new",
		children: /* @__PURE__ */ jsxs("form", {
			className: "dc-stack dc-ch-form",
			onSubmit: save,
			children: [
				/* @__PURE__ */ jsx(Field, {
					label: "Title",
					children: /* @__PURE__ */ jsx(TextInput, {
						ref: titleRef,
						id: NEW_NOTE,
						value: title,
						maxLength: 120,
						required: true,
						"aria-invalid": titleCheck.bad,
						onInvalid: titleCheck.onInvalid,
						onChange: (e) => {
							titleCheck.changed(e.target);
							setTitle(e.target.value);
						},
						placeholder: "For example: Called about Thursday"
					})
				}),
				/* @__PURE__ */ jsx(Field, {
					label: "Note",
					children: /* @__PURE__ */ jsx(TextArea, {
						ref: textRef,
						rows: 4,
						value: text,
						maxLength: 4e3,
						required: true,
						"aria-invalid": textCheck.bad,
						onInvalid: textCheck.onInvalid,
						onChange: (e) => {
							textCheck.changed(e.target);
							setText(e.target.value);
						},
						placeholder: "What happened, in a few plain lines"
					})
				}),
				front ? /* @__PURE__ */ jsx("p", {
					className: "dc-meta",
					children: "Front office notes are saved as admin notes."
				}) : /* @__PURE__ */ jsxs("div", {
					className: "dc-field",
					children: [/* @__PURE__ */ jsx("span", {
						className: "dc-field-l",
						children: "Type"
					}), /* @__PURE__ */ jsx(Segmented, {
						label: "Note type",
						size: "sm",
						value: kind,
						onChange: setKind,
						options: [{
							key: "clinical",
							label: "Clinical"
						}, {
							key: "admin",
							label: "Admin"
						}]
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "dc-actions",
					children: /* @__PURE__ */ jsx(Button, {
						type: "submit",
						variant: "primary",
						icon: "check",
						busy,
						children: "Save note"
					})
				})
			]
		})
	});
}
function DraftNote({ d, pid, onDone }) {
	const { user } = useApp();
	const reads = useMemo(() => d.images.filter((i) => i.current_analysis_id).sort(byNewest), [d]);
	const [pick, setPick] = useState(null);
	const img = reads.find((r) => r.image.id === pick) ?? reads[0];
	return /* @__PURE__ */ jsx(Panel, {
		title: "Draft with Kiro",
		icon: "sparkle",
		className: "dc-ch-kiro",
		subtitle: "Kiro writes a chart note from an AI read. It stays a draft until the dentist or hygienist accepts it.",
		children: !img ? /* @__PURE__ */ jsx("p", {
			className: "dc-meta",
			children: "No AI read on file for this patient yet. Run one in Imaging first."
		}) : /* @__PURE__ */ jsxs(Fragment, { children: [reads.length > 1 ? /* @__PURE__ */ jsx(Field, {
			label: "From the AI read of",
			children: /* @__PURE__ */ jsx(SelectBox, {
				value: img.image.id,
				onChange: (e) => setPick(e.target.value),
				children: reads.map((r) => /* @__PURE__ */ jsxs("option", {
					value: r.image.id,
					children: [
						viewLabel(r.image),
						" · ",
						fmtDate(r.image.taken_on),
						" · ",
						r.image.id
					]
				}, r.image.id))
			})
		}) : /* @__PURE__ */ jsxs("p", {
			className: "dc-meta",
			children: [
				"From the AI read of the ",
				/* @__PURE__ */ jsxs("a", {
					href: `#/imaging/${img.image.id}`,
					children: [
						viewLabel(img.image).replace(/^\w/, (c) => c.toLowerCase()),
						", ",
						fmtDate(img.image.taken_on)
					]
				}),
				"."
			]
		}), /* @__PURE__ */ jsx(RunFlow, {
			action: "draft_note",
			label: "Draft a chart note from the AI read",
			body: {
				patient_id: pid,
				image_id: img.image.id
			},
			sends: [`AI read of ${img.image.id} (result JSON)`],
			onDone,
			disabled: !WRITERS.includes(user.role),
			disabledReason: "Only the dentist or hygienist can start a draft."
		})] })
	});
}
var css$9 = teethCss + perioCss + planCss + `
.dc-ch{container:dcch/inline-size;display:flex;flex-direction:column;gap:18px;min-width:0}
.dc-ch-body{min-width:0}
.dc-ch-banner{display:grid;grid-template-columns:minmax(0,auto) minmax(0,1fr);grid-template-areas:"id facts" "alerts alerts";gap:12px 28px;align-items:center;
 background:var(--dc-surface);border:1px solid var(--dc-line);border-radius:var(--dc-r-lg);padding:16px 18px;box-shadow:var(--dc-shadow-sm)}
.dc-ch-id{grid-area:id;display:flex;align-items:center;gap:14px;min-width:0}
.dc-ch-who{display:flex;flex-direction:column;gap:2px;min-width:0}
.dc-ch-who .dc-h1{overflow-wrap:anywhere}
.dc-ch-pref{font-size:var(--dc-fs-md);font-weight:500;color:var(--dc-muted);letter-spacing:0}
.dc-ch-facts{grid-area:facts;display:flex;flex-wrap:wrap;gap:8px 24px;justify-content:flex-end}
.dc-ch-facts>div{display:flex;flex-direction:column;gap:0;min-width:0}
.dc-ch-facts dt{font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted)}
.dc-ch-facts dd{font-size:var(--dc-fs-sm);font-weight:600;color:var(--dc-text)}
.dc-ch-facts .is-warn dd{color:var(--dc-warn)}
.dc-ch-alerts{grid-area:alerts;display:flex;flex-wrap:wrap;gap:6px;border-top:1px solid var(--dc-line);padding-top:12px}
.dc-ch-alerts .dc-chip{font-size:var(--dc-fs-sm);padding-block:3px;white-space:normal;text-align:left}
@container dcch (max-width:860px){
 .dc-ch-banner{grid-template-columns:minmax(0,1fr);grid-template-areas:"id" "alerts" "facts"}
 .dc-ch-alerts{border-top:0;padding-top:0}
 .dc-ch-facts{justify-content:flex-start;gap:8px 20px;border-top:1px solid var(--dc-line);padding-top:12px}
}
@container dcch (max-width:480px){
 .dc-ch-banner{padding:14px;gap:10px}
 .dc-ch-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px}
 .dc-ch-id .dc-avatar-lg{width:44px;height:44px;font-size:var(--dc-fs-md)}
}
.dc-ch-nav{margin-top:-4px}
.dc-ch-nav .dc-subnav-a{color:var(--dc-muted)}
.dc-ch-nav .dc-subnav-a:hover,.dc-ch-nav .dc-subnav-a[aria-current=page]{color:var(--dc-text)}
.dc-ch-nav .dc-subnav-a[aria-current=page] .dc-icon{color:var(--dc-brand)}
@container dcch (max-width:396px){
 .dc-ch-nav .dc-subnav-row{gap:0}
 .dc-ch-nav .dc-subnav-a{padding:10px 7px 12px;font-size:var(--dc-fs-xs);gap:4px}
 .dc-ch-nav .dc-subnav-a .dc-icon{display:none}
 .dc-ch-nav .dc-count{min-width:18px;height:18px;padding:0 5px}
}
.dc-ch-notes{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:start}
@container dcch (min-width:940px){
 .dc-ch-notes{grid-template-columns:minmax(0,1fr) 340px;grid-template-areas:"list side" "list files"}
 .dc-ch-nside{grid-area:side}
 .dc-ch-nlist{grid-area:list}
 .dc-ch-files{grid-area:files}
 .dc-ch-jump{display:none}
}
.dc-ch-nside{display:flex;flex-direction:column;gap:16px;min-width:0}
.dc-ch-nlist{display:flex;flex-direction:column;gap:12px;min-width:0}
.dc-ch-nbar{flex-wrap:wrap;gap:8px}
.dc-ch-nbar .dc-h2 .dc-meta{font-weight:600;margin-left:4px}
.dc-ch-tl{display:flex;flex-direction:column;gap:12px}
.dc-ch-note{gap:10px}
.dc-ch-note.is-rejected{background:var(--dc-sunk);opacity:.85}
.dc-ch-note.is-rejected .dc-ch-md{text-decoration:line-through;text-decoration-color:var(--dc-muted)}
.dc-ch-nhead{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px}
.dc-ch-nhead .dc-h3{flex:1 1 12em;min-width:0}
.dc-ch-nwhen{white-space:nowrap}
.dc-ch-kind{font-size:.6875rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--dc-muted);border:1px solid var(--dc-line-strong);border-radius:5px;padding:0 6px;align-self:center}
.dc-ch-kind.is-clinical{color:var(--dc-info);border-color:var(--dc-info-line);background:var(--dc-info-bg)}
.dc-ch-kind.is-plan{color:var(--dc-brand);border-color:var(--dc-brand-line);background:var(--dc-brand-soft)}
.dc-ch-ndraft{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center}
.dc-ch-md{font-size:var(--dc-fs-sm);color:var(--dc-body);line-height:1.55;min-width:0;overflow-wrap:anywhere}
.dc-ch-md :where(ul,ol){padding-left:1.2em;list-style:disc}
.dc-ch-md :where(p,ul,ol){margin:0 0 .5em}
.dc-ch-file{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;font-size:var(--dc-fs-sm);color:var(--dc-body)}
.dc-ch-file .dc-ch-fname{min-width:0}
.dc-ch-nfoot{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:flex-start;border-top:1px dashed var(--dc-line);padding-top:10px}
.dc-ch-nfoot .dc-decide{flex:1 1 auto}
.dc-ch-form{gap:12px}
.dc-ch-form .dc-seg{align-self:flex-start}
.dc-ch-kiro .dc-runbtn{display:flex;flex-direction:column;align-items:flex-start;gap:6px}
.dc-ch-flist{display:flex;flex-direction:column;gap:8px}
.dc-ch-flist li{display:flex;flex-direction:column;gap:1px;min-width:0}
.dc-ch-fname{font-size:var(--dc-fs-sm);color:var(--dc-text);overflow-wrap:anywhere}
.dc-ch-flist .dc-meta{font-size:var(--dc-fs-xs)}
`;
// src/imaging.tsx
var REASONS = [
	"Not visible on this image",
	"Already treated",
	"Image quality too low",
	"Wrong tooth"
];
var base = (p) => p.split(/[\\/]/).pop() || p;
var READERS = ["dentist", "hygienist"];
function ImagingHome() {
	const { api, people } = useApp();
	const [q, setQ] = useState("");
	const all = useLoad(() => api.patients({}), []);
	const rows = all.data?.patients;
	const waiting = rows?.filter((p) => p.findings_draft > 0).map((p) => p.id).join(",") ?? null;
	const queue = useLoad(async () => {
		if (!waiting) return [];
		return (await Promise.all(waiting.split(",").map((id) => api.patient(id)))).flatMap((d) => d.images.filter((i) => i.findings_draft > 0).map((i) => ({
			p: d.patient,
			img: i.image,
			n: i.findings_draft
		}))).sort((a, b) => b.n - a.n || b.img.taken_on.localeCompare(a.img.taken_on));
	}, [waiting]);
	const ql = q.trim().toLowerCase();
	const shown = (rows ?? []).filter((p) => !ql || p.name.toLowerCase().includes(ql) || p.id.toLowerCase().includes(ql) || (p.preferred_name ?? "").toLowerCase().includes(ql));
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack dc-img-home",
		children: [/* @__PURE__ */ jsx(PageTitle, {
			eyebrow: "Imaging",
			title: "X-rays and photos",
			sub: "AI reads wait here for the dentist. Pick a patient to see their images."
		}), all.error ? /* @__PURE__ */ jsx(Loaded, {
			s: all,
			children: () => null
		}) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Panel, {
			title: "Waiting for the dentist",
			icon: "sparkle",
			subtitle: "Images with AI findings nobody has decided on yet, most findings first.",
			className: "dc-img-queue-p",
			children: !rows || waiting && !queue.data && !queue.error ? /* @__PURE__ */ jsx(Loading, { rows: 2 }) : queue.error ? /* @__PURE__ */ jsx(Loaded, {
				s: queue,
				children: () => null
			}) : !queue.data?.length ? /* @__PURE__ */ jsx(Empty, {
				icon: "check",
				title: "Nothing to review",
				sub: "Every AI read on file has a dentist decision."
			}) : /* @__PURE__ */ jsx("ul", {
				className: "dc-img-queue",
				children: queue.data.map((x) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("a", {
					className: "dc-img-qrow",
					href: `#/imaging/${x.img.id}`,
					children: [
						/* @__PURE__ */ jsx(Avatar, {
							name: `${x.p.first_name} ${x.p.last_name}`,
							tone: toneOf(people, x.p.primary_provider_id),
							size: "sm"
						}),
						/* @__PURE__ */ jsxs("span", {
							className: "dc-img-qmain",
							children: [/* @__PURE__ */ jsxs("b", { children: [
								x.p.first_name,
								" ",
								x.p.last_name
							] }), /* @__PURE__ */ jsxs("span", {
								className: "dc-meta",
								children: [
									viewLabel(x.img),
									" · ",
									fmtDate(x.img.taken_on),
									" · ",
									/* @__PURE__ */ jsx("span", {
										className: "dc-num",
										children: x.img.id
									})
								]
							})]
						}),
						/* @__PURE__ */ jsxs(Chip, {
							tone: "ai",
							dashed: true,
							icon: "sparkle",
							children: [x.n, " to review"]
						}),
						/* @__PURE__ */ jsx(Icon, {
							name: "right",
							size: 16,
							className: "dc-img-qgo"
						})
					]
				}) }, x.img.id))
			})
		}), /* @__PURE__ */ jsxs(Panel, {
			title: "Patients",
			icon: "users",
			className: "dc-img-pick-p",
			subtitle: rows?.length ? `${rows.length} patients. Each opens their images, newest first.` : void 0,
			children: [/* @__PURE__ */ jsx(SearchField, {
				className: "dc-img-find",
				"aria-label": "Find a patient",
				placeholder: "Find a patient by name or ID",
				value: q,
				onChange: (e) => setQ(e.target.value)
			}), !rows ? /* @__PURE__ */ jsx(Loading, { rows: 4 }) : !rows.length ? /* @__PURE__ */ jsx(Empty, {
				icon: "users",
				title: "No patients yet.",
				sub: "Patients show here once the practice data is loaded."
			}) : !shown.length ? /* @__PURE__ */ jsx(Empty, {
				icon: "search",
				title: "No patient matches",
				sub: "Try part of the name or the patient ID."
			}) : /* @__PURE__ */ jsx("ul", {
				className: "dc-img-plist",
				children: shown.map((p) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("a", {
					className: "dc-img-prow",
					href: `#/imaging/${p.id}`,
					children: [
						/* @__PURE__ */ jsx(Avatar, {
							name: p.name,
							tone: toneOf(people, p.primary_provider_id),
							size: "sm"
						}),
						/* @__PURE__ */ jsxs("span", {
							className: "dc-img-qmain",
							children: [/* @__PURE__ */ jsx("b", { children: p.name }), /* @__PURE__ */ jsxs("span", {
								className: "dc-img-pmeta",
								children: [/* @__PURE__ */ jsxs("span", {
									className: "dc-meta",
									children: [
										/* @__PURE__ */ jsx("span", {
											className: "dc-num",
											children: p.id
										}),
										" · ",
										p.images,
										" ",
										p.images === 1 ? "image" : "images"
									]
								}), p.findings_draft > 0 && /* @__PURE__ */ jsxs(Chip, {
									tone: "ai",
									dashed: true,
									children: [p.findings_draft, " to review"]
								})]
							})]
						}),
						/* @__PURE__ */ jsx(Icon, {
							name: "right",
							size: 16,
							className: "dc-img-qgo"
						})
					]
				}) }, p.id))
			})]
		})] })]
	});
}
function ImagingPatient({ pid }) {
	const { api, setFocus } = useApp();
	const s = useLoad(() => api.patient(pid), [pid]);
	useEffect(() => {
		setFocus({
			patient_id: pid,
			image_id: null
		});
	}, [pid, setFocus]);
	const cur = s.data?.patient.id === pid ? s : {
		...s,
		data: void 0
	};
	return /* @__PURE__ */ jsx("div", {
		className: "dc-stack dc-img-page",
		children: /* @__PURE__ */ jsx(Loaded, {
			s: cur,
			rows: 4,
			image: true,
			children: (d) => {
				const p = d.patient;
				const drafts = d.images.reduce((n, i) => n + i.findings_draft, 0);
				return /* @__PURE__ */ jsxs(Fragment, { children: [
					/* @__PURE__ */ jsx(PageTitle, {
						eyebrow: /* @__PURE__ */ jsx("a", {
							href: "#/imaging",
							children: "Imaging"
						}),
						title: `${p.first_name} ${p.last_name}`,
						sub: `${d.images.length} ${d.images.length === 1 ? "image" : "images"}${drafts ? ` · ${drafts} AI ${drafts === 1 ? "finding" : "findings"} to review` : ""}`,
						actions: /* @__PURE__ */ jsxs("a", {
							className: "dc-btn dc-btn-secondary dc-btn-md",
							href: `#/patients/${pid}`,
							children: [/* @__PURE__ */ jsx(Icon, {
								name: "user",
								size: 17
							}), /* @__PURE__ */ jsx("span", {
								className: "dc-btn-l",
								children: "Open chart"
							})]
						})
					}),
					/* @__PURE__ */ jsx(AlertChips, { alerts: p.medical_alerts }),
					/* @__PURE__ */ jsx(ImageGrid, { images: d.images })
				] });
			}
		})
	});
}
function AlertChips({ alerts }) {
	if (!alerts.length) return null;
	return /* @__PURE__ */ jsx("ul", {
		className: "dc-img-alerts",
		"aria-label": "Medical alerts",
		children: alerts.map((a) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(Chip, {
			tone: "alert",
			solid: true,
			icon: "alert",
			children: a.text
		}) }, a.text))
	});
}
function Imaging({ imageId }) {
	const { api, user, notify, setFocus, people, refreshBadge } = useApp();
	const raw = useLoad(() => api.image(imageId), [imageId]);
	const s = raw.data?.image.id === imageId ? raw : {
		...raw,
		data: void 0
	};
	const histRaw = useLoad(() => api.analyses(imageId).then((r) => ({
		...r,
		id: imageId
	})), [imageId]);
	const hist = histRaw.data?.id === imageId ? histRaw : {
		...histRaw,
		data: void 0
	};
	const pid = s.data?.patient_id ?? null;
	const patRaw = useLoad(() => pid ? api.patient(pid) : Promise.resolve(null), [pid]);
	const pat = {
		...patRaw,
		data: patRaw.data && patRaw.data.patient.id === pid ? patRaw.data : null
	};
	const file = useImageUrl(imageId);
	const [view, setView] = useState(FIT);
	const [compare, setCompare] = useState(null);
	const [histIdx, setHistIdx] = useState(0);
	const [busy, setBusy] = useState(null);
	const focusNext = useRef(null);
	useEffect(() => {
		setView(FIT);
		setCompare(null);
		setHistIdx(0);
	}, [imageId]);
	const cmpFile = useImageUrl(compare);
	const cmpInfo = useLoad(() => compare ? api.image(compare) : Promise.resolve(null), [compare]);
	const analyses = hist.data?.analyses ?? [];
	const shown = analyses[histIdx] ?? analyses[0];
	const findings = useMemo(() => shown?.findings ?? s.data?.findings ?? [], [shown, s.data]);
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
	useEffect(() => {
		const id = focusNext.current;
		if (!id) return;
		const el = document.getElementById(`f-${id}`);
		if (el) {
			el.focus({ preventScroll: false });
			focusNext.current = null;
		}
	}, [fkey]);
	const others = useMemo(() => (pat.data?.images ?? []).filter((i) => i.image.id !== imageId).sort(byNewest), [pat.data, imageId]);
	const me = s.data?.image;
	const toggleCompare = useCallback(() => setCompare((c) => c ? null : (others.find((o) => me && viewLabel(o.image) === viewLabel(me)) ?? others[0])?.image.id ?? null), [others, me]);
	const onKey = (e) => viewKey(e, setView, toggleCompare);
	const reloadAll = useCallback(() => {
		raw.reload();
		histRaw.reload();
		patRaw.reload();
		refreshBadge();
	}, [
		raw.reload,
		histRaw.reload,
		patRaw.reload,
		refreshBadge
	]);
	const decide = async (f, ok, reason) => {
		const n = findings.indexOf(f) + 1;
		const next = findings.slice(findings.indexOf(f) + 1).concat(findings.slice(0, findings.indexOf(f))).find((x) => x.state === "draft" && x.id !== f.id);
		setBusy(f.id);
		try {
			if (ok) await api.acceptFinding(f.id, user.id);
			else await api.rejectFinding(f.id, user.id, reason);
			notify(`${f.tooth ? toothLabel(f) : `Finding ${n}`} ${ok ? "accepted" : "rejected"}`, "success");
			focusNext.current = next?.id ?? null;
			reloadAll();
		} catch (e) {
			notify(toApiError(e).message, "error");
		} finally {
			setBusy(null);
		}
	};
	return /* @__PURE__ */ jsx("div", {
		className: "dc-stack dc-img-page",
		children: /* @__PURE__ */ jsx(Loaded, {
			s,
			image: true,
			rows: 4,
			children: (d) => {
				const img = d.image;
				const p = pat.data?.patient;
				const series = [...pat.data?.images ?? []].sort(byNewest);
				const at = series.findIndex((i) => i.image.id === imageId);
				const newer = at > 0 ? series[at - 1] : null, older = at >= 0 && at < series.length - 1 ? series[at + 1] : null;
				return /* @__PURE__ */ jsxs(Fragment, { children: [
					/* @__PURE__ */ jsx(PageTitle, {
						eyebrow: d.patient_id ? /* @__PURE__ */ jsxs("a", {
							className: "dc-tap",
							href: `#/imaging/${d.patient_id}`,
							children: [p ? `${p.first_name} ${p.last_name}` : d.patient_id, " · images"]
						}) : "Not linked to a patient",
						title: viewLabel(img),
						sub: /* @__PURE__ */ jsxs(Fragment, { children: [
							fmtLong(img.taken_on),
							" · ",
							/* @__PURE__ */ jsx("span", {
								className: "dc-num",
								children: img.id
							}),
							p && /* @__PURE__ */ jsxs(Fragment, { children: [" · ", /* @__PURE__ */ jsx("a", {
								className: "dc-tap",
								href: `#/patients/${p.id}`,
								children: "Open chart"
							})] })
						] }),
						actions: series.length > 1 && /* @__PURE__ */ jsxs("nav", {
							className: "dc-img-step",
							"aria-label": "Other images of this patient",
							children: [older ? /* @__PURE__ */ jsxs("a", {
								className: "dc-btn dc-btn-secondary dc-btn-sm",
								href: `#/imaging/${older.image.id}`,
								title: `${viewLabel(older.image)}, ${fmtDate(older.image.taken_on)}`,
								children: [/* @__PURE__ */ jsx(Icon, {
									name: "left",
									size: 15
								}), /* @__PURE__ */ jsx("span", {
									className: "dc-btn-l",
									children: "Older"
								})]
							}) : /* @__PURE__ */ jsxs("span", {
								className: "dc-btn dc-btn-secondary dc-btn-sm",
								"aria-disabled": "true",
								children: [/* @__PURE__ */ jsx(Icon, {
									name: "left",
									size: 15
								}), /* @__PURE__ */ jsx("span", {
									className: "dc-btn-l",
									children: "Older"
								})]
							}), newer ? /* @__PURE__ */ jsxs("a", {
								className: "dc-btn dc-btn-secondary dc-btn-sm",
								href: `#/imaging/${newer.image.id}`,
								title: `${viewLabel(newer.image)}, ${fmtDate(newer.image.taken_on)}`,
								children: [/* @__PURE__ */ jsx("span", {
									className: "dc-btn-l",
									children: "Newer"
								}), /* @__PURE__ */ jsx(Icon, {
									name: "right",
									size: 15
								})]
							}) : /* @__PURE__ */ jsxs("span", {
								className: "dc-btn dc-btn-secondary dc-btn-sm",
								"aria-disabled": "true",
								children: [/* @__PURE__ */ jsx("span", {
									className: "dc-btn-l",
									children: "Newer"
								}), /* @__PURE__ */ jsx(Icon, {
									name: "right",
									size: 15
								})]
							})]
						})
					}),
					p && /* @__PURE__ */ jsx(AlertChips, { alerts: p.medical_alerts }),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-img-layout",
						children: [/* @__PURE__ */ jsxs("section", {
							className: "dc-img-main",
							"aria-label": "Image viewer",
							children: [
								/* @__PURE__ */ jsx(Tools, {
									view,
									setView,
									compare,
									toggleCompare,
									canCompare: others.length > 0
								}),
								/* @__PURE__ */ jsxs("div", {
									className: cx("dc-img-stage", compare && "is-compare"),
									children: [/* @__PURE__ */ jsx(Viewer, {
										url: file.url,
										alt: altOf(img, d.patient_id),
										view,
										setView,
										onKey,
										unset: file.unset,
										loading: file.loading,
										failed: file.error && !file.unset ? `We could not load this image. ${file.error.code}` : null,
										retry: file.reload,
										caption: compare ? `This image · ${fmtDate(img.taken_on)}` : void 0
									}), compare && /* @__PURE__ */ jsxs("div", {
										className: "dc-img-cmp",
										children: [/* @__PURE__ */ jsx(Viewer, {
											url: cmpFile.url,
											alt: `Compare: ${cmpInfo.data ? altOf(cmpInfo.data.image, cmpInfo.data.patient_id) : compare}`,
											view,
											setView,
											onKey,
											unset: cmpFile.unset,
											loading: cmpFile.loading,
											failed: cmpFile.error && !cmpFile.unset ? `We could not load ${compare}. ${cmpFile.error.code}` : null,
											retry: cmpFile.reload
										}), /* @__PURE__ */ jsx(CompareWith, {
											others,
											value: compare,
											onChange: setCompare
										})]
									})]
								}),
								/* @__PURE__ */ jsxs("p", {
									className: "dc-img-keys dc-meta",
									"aria-hidden": "true",
									children: [
										"Click the image, then ",
										/* @__PURE__ */ jsx("kbd", {
											className: "dc-kbd",
											children: "+"
										}),
										" ",
										/* @__PURE__ */ jsx("kbd", {
											className: "dc-kbd",
											children: "−"
										}),
										" zoom · ",
										/* @__PURE__ */ jsx("kbd", {
											className: "dc-kbd",
											children: "←"
										}),
										" ",
										/* @__PURE__ */ jsx("kbd", {
											className: "dc-kbd",
											children: "→"
										}),
										" pan · ",
										/* @__PURE__ */ jsx("kbd", {
											className: "dc-kbd",
											children: "0"
										}),
										" fit · ",
										/* @__PURE__ */ jsx("kbd", {
											className: "dc-kbd",
											children: "i"
										}),
										" invert · ",
										/* @__PURE__ */ jsx("kbd", {
											className: "dc-kbd",
											children: "c"
										}),
										" compare"
									]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "dc-img-credit",
									children: [
										file.url && /* @__PURE__ */ jsx(Credit, { d }),
										compare && cmpFile.url && cmpInfo.data && /* @__PURE__ */ jsx(Credit, { d: cmpInfo.data }),
										d.pair_note_paths.length > 0 && /* @__PURE__ */ jsxs("p", {
											className: "dc-meta",
											children: ["Notes on file with this image: ", d.pair_note_paths.map((x) => /* @__PURE__ */ jsxs("span", {
												className: "dc-num",
												children: [base(x), " "]
											}, x))]
										})
									]
								}),
								series.length > 1 && /* @__PURE__ */ jsx(Filmstrip, {
									series,
									current: imageId
								})
							]
						}), /* @__PURE__ */ jsx(FindingsPanel, {
							d,
							findings,
							analyses,
							histIdx,
							setHistIdx,
							histLoading: !hist.data && !hist.error,
							busy,
							decide,
							people,
							onRunDone: () => {
								setHistIdx(0);
								reloadAll();
							}
						})]
					})
				] });
			}
		})
	});
}
function Tools({ view, setView, compare, toggleCompare, canCompare }) {
	const bid = useId(), cid = useId();
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-img-tools",
		role: "group",
		"aria-label": "Viewer tools",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dc-img-tgroup is-zoom",
				children: [
					/* @__PURE__ */ jsx(IconButton, {
						icon: "minus",
						label: "Zoom out",
						size: "sm",
						variant: "secondary",
						onClick: () => setView(zoomOut)
					}),
					/* @__PURE__ */ jsxs("span", {
						className: "dc-img-zoomv dc-num",
						"aria-live": "polite",
						"aria-label": `Zoom ${Math.round(view.z * 100)} percent`,
						children: [Math.round(view.z * 100), "%"]
					}),
					/* @__PURE__ */ jsx(IconButton, {
						icon: "plus",
						label: "Zoom in",
						size: "sm",
						variant: "secondary",
						onClick: () => setView(zoomIn)
					}),
					/* @__PURE__ */ jsx(IconButton, {
						icon: "fit",
						label: "Fit and reset",
						size: "sm",
						variant: "secondary",
						onClick: () => setView(() => FIT)
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-img-tgroup is-adj",
				children: [/* @__PURE__ */ jsxs("label", {
					className: "dc-img-range",
					htmlFor: bid,
					title: "Brightness",
					children: [
						/* @__PURE__ */ jsx(Icon, {
							name: "sun",
							size: 16
						}),
						/* @__PURE__ */ jsx("span", {
							className: "dc-sr",
							children: "Brightness"
						}),
						/* @__PURE__ */ jsx("input", {
							id: bid,
							type: "range",
							min: 40,
							max: 200,
							value: view.b,
							onChange: (e) => {
								const b = Number(e.target.value);
								setView((v) => ({
									...v,
									b
								}));
							}
						})
					]
				}), /* @__PURE__ */ jsxs("label", {
					className: "dc-img-range",
					htmlFor: cid,
					title: "Contrast",
					children: [
						/* @__PURE__ */ jsx(Icon, {
							name: "contrast",
							size: 16
						}),
						/* @__PURE__ */ jsx("span", {
							className: "dc-sr",
							children: "Contrast"
						}),
						/* @__PURE__ */ jsx("input", {
							id: cid,
							type: "range",
							min: 40,
							max: 250,
							value: view.c,
							onChange: (e) => {
								const c = Number(e.target.value);
								setView((v) => ({
									...v,
									c
								}));
							}
						})
					]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-img-tgroup is-btns",
				children: [/* @__PURE__ */ jsx(Button, {
					size: "sm",
					variant: view.inv ? "quiet" : "secondary",
					icon: "invert",
					className: "dc-img-tbtn",
					"aria-pressed": view.inv,
					onClick: () => setView((v) => ({
						...v,
						inv: !v.inv
					})),
					children: "Invert"
				}), /* @__PURE__ */ jsx(Button, {
					size: "sm",
					variant: compare ? "quiet" : "secondary",
					icon: "compare",
					className: "dc-img-tbtn",
					"aria-pressed": !!compare,
					disabled: !canCompare,
					title: canCompare ? "Show another image of this patient beside this one" : "This patient has one image.",
					onClick: toggleCompare,
					children: "Compare"
				})]
			})
		]
	});
}
function CompareWith({ others, value, onChange }) {
	const id = useId();
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-img-cmpwith",
		children: [
			/* @__PURE__ */ jsx("label", {
				htmlFor: id,
				className: "dc-meta",
				children: "Compare with"
			}),
			/* @__PURE__ */ jsx(SelectBox, {
				id,
				value,
				onChange: (e) => onChange(e.target.value),
				children: others.map((o) => /* @__PURE__ */ jsxs("option", {
					value: o.image.id,
					children: [
						viewLabel(o.image),
						" · ",
						fmtDate(o.image.taken_on),
						" · ",
						o.image.id
					]
				}, o.image.id))
			}),
			/* @__PURE__ */ jsx("span", {
				className: "dc-meta",
				children: "Zoom and pan move both images."
			})
		]
	});
}
function Filmstrip({ series, current }) {
	const ref = useRef(null);
	useEffect(() => {
		const ul = ref.current, li = ul?.querySelector("[aria-current=\"page\"]")?.parentElement;
		if (ul && li) ul.scrollLeft = li.offsetLeft - ul.clientWidth / 2 + li.clientWidth / 2;
	}, [current]);
	return /* @__PURE__ */ jsx("nav", {
		className: "dc-img-film",
		"aria-label": "This patient's images, newest first",
		children: /* @__PURE__ */ jsx("ul", {
			ref,
			children: series.map((i) => /* @__PURE__ */ jsx(FilmItem, {
				img: i.image,
				drafts: i.findings_draft,
				current: i.image.id === current
			}, i.image.id))
		})
	});
}
function FilmItem({ img, drafts, current }) {
	const [ref, seen] = useInView("80px");
	const f = useImageUrl(img.id, seen);
	return /* @__PURE__ */ jsx("li", {
		ref,
		children: /* @__PURE__ */ jsxs("a", {
			href: `#/imaging/${img.id}`,
			className: "dc-img-film-a",
			"aria-current": current ? "page" : void 0,
			title: `${viewLabel(img)}, ${fmtDate(img.taken_on)}${drafts ? `, ${drafts} to review` : ""}`,
			children: [/* @__PURE__ */ jsxs("span", {
				className: "dc-img-film-pic",
				children: [f.url ? /* @__PURE__ */ jsx("img", {
					src: f.url,
					alt: "",
					draggable: false
				}) : /* @__PURE__ */ jsx(Icon, {
					name: img.type === "photo" ? "camera" : "scan",
					size: 18
				}), drafts > 0 && /* @__PURE__ */ jsx("span", {
					className: "dc-img-film-dot",
					"aria-hidden": "true"
				})]
			}), /* @__PURE__ */ jsxs("span", {
				className: "dc-img-film-t",
				children: [
					/* @__PURE__ */ jsxs("span", {
						className: "dc-sr",
						children: [viewLabel(img), ", "]
					}),
					fmtDate(img.taken_on),
					drafts > 0 && /* @__PURE__ */ jsxs("span", {
						className: "dc-sr",
						children: [
							", ",
							drafts,
							" to review"
						]
					})
				]
			})]
		})
	});
}
function FindingsPanel({ d, findings, analyses, histIdx, setHistIdx, histLoading, busy, decide, people, onRunDone }) {
	const { user } = useApp();
	const shown = analyses[histIdx] ?? analyses[0];
	const result = shown?.analysis.result ?? d.current_analysis?.result;
	const drafts = findings.filter((f) => f.state === "draft").length;
	const decided = findings.length - drafts;
	const pct = findings.length ? Math.round(100 * decided / findings.length) : 0;
	const num = (f) => findings.indexOf(f) + 1;
	const rejected = findings.filter((f) => f.state === "rejected");
	const live = findings.filter((f) => f.state !== "rejected");
	return /* @__PURE__ */ jsxs("aside", {
		className: "dc-panel dc-findings",
		"aria-labelledby": "dc-img-fh",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "dc-img-fhead",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "dc-between",
						children: [/* @__PURE__ */ jsxs("h2", {
							id: "dc-img-fh",
							className: "dc-h2 dc-img-ftitle",
							children: [/* @__PURE__ */ jsx(Icon, {
								name: "sparkle",
								size: 18
							}), "AI findings"]
						}), findings.length > 0 && /* @__PURE__ */ jsxs("span", {
							className: cx("dc-img-count dc-num", drafts === 0 && "is-done"),
							children: [
								decided,
								" of ",
								findings.length,
								" reviewed"
							]
						})]
					}),
					findings.length > 0 && /* @__PURE__ */ jsx("div", {
						className: "dc-img-bar",
						role: "progressbar",
						"aria-label": "Findings reviewed",
						"aria-valuemin": 0,
						"aria-valuemax": findings.length,
						"aria-valuenow": decided,
						children: /* @__PURE__ */ jsx("span", { style: { width: `${pct}%` } })
					}),
					/* @__PURE__ */ jsx(FactLine, { compact: true })
				]
			}),
			d.patient_id ? /* @__PURE__ */ jsx(RunFlow, {
				action: "analyze_image",
				withQuestion: true,
				label: "Run AI read",
				body: {
					patient_id: d.patient_id,
					image_id: d.image.id
				},
				sends: [`${viewLabel(d.image)}: ${base(d.image.path)}`, ...d.pair_note_paths.map((x) => `Note on file: ${base(x)}`)],
				onDone: onRunDone,
				disabled: !READERS.includes(user.role),
				disabledReason: "Only the dentist or hygienist can start a read."
			}) : /* @__PURE__ */ jsxs("p", {
				className: "dc-note",
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "info",
					size: 16
				}), /* @__PURE__ */ jsx("span", { children: "Link this image to a patient to run a read." })]
			}),
			shown && /* @__PURE__ */ jsxs("div", {
				className: "dc-img-read",
				children: [
					histIdx === 0 ? /* @__PURE__ */ jsx(Chip, {
						tone: "accent",
						icon: "check",
						children: "Current"
					}) : /* @__PURE__ */ jsx(Chip, {
						tone: "muted",
						icon: "history",
						children: "Earlier"
					}),
					/* @__PURE__ */ jsxs("span", {
						className: "dc-meta",
						children: ["AI read ", fmtWhen(shown.analysis.created_at)]
					}),
					histIdx > 0 && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "dc-linkbtn dc-img-back",
						onClick: () => setHistIdx(0),
						children: "Back to current"
					})
				]
			}),
			histLoading && !shown ? /* @__PURE__ */ jsxs("div", {
				className: "dc-loading",
				"aria-busy": "true",
				"aria-label": "Loading",
				children: [/* @__PURE__ */ jsx("div", { className: "dc-sk dc-sk-row" }), /* @__PURE__ */ jsx("div", { className: "dc-sk dc-sk-row" })]
			}) : findings.length === 0 ? /* @__PURE__ */ jsx(Empty, {
				icon: "scan",
				title: "No AI read yet.",
				sub: "Run an AI read to get draft findings for the dentist."
			}) : /* @__PURE__ */ jsx("ol", {
				className: "dc-img-flist",
				children: live.map((f) => /* @__PURE__ */ jsx(FindingRow, {
					f,
					n: num(f),
					busy: busy === f.id,
					decide,
					people
				}, f.id))
			}),
			rejected.length > 0 && /* @__PURE__ */ jsxs("details", {
				className: "dc-img-rej",
				children: [/* @__PURE__ */ jsxs("summary", { children: [rejected.length, " rejected"] }), /* @__PURE__ */ jsx("ol", {
					className: "dc-img-flist",
					children: rejected.map((f) => /* @__PURE__ */ jsx(FindingRow, {
						f,
						n: num(f),
						busy: false,
						decide,
						people
					}, f.id))
				})]
			}),
			result && result.follow_ups.length > 0 && /* @__PURE__ */ jsxs("div", {
				className: "dc-img-follow",
				children: [/* @__PURE__ */ jsx("h3", {
					className: "dc-h3",
					children: "Follow-ups"
				}), /* @__PURE__ */ jsx("ul", { children: result.follow_ups.map((x) => /* @__PURE__ */ jsx("li", { children: plainPaths(x) }, x)) })]
			}),
			analyses.length > 1 && /* @__PURE__ */ jsxs("details", {
				className: "dc-img-hist",
				children: [/* @__PURE__ */ jsxs("summary", { children: [
					"Earlier AI reads (",
					analyses.length - 1,
					")"
				] }), /* @__PURE__ */ jsx("ul", { children: analyses.slice(1).map((a, i) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("button", {
					type: "button",
					className: "dc-img-hbtn",
					"aria-pressed": histIdx === i + 1,
					onClick: () => setHistIdx(i + 1),
					children: [/* @__PURE__ */ jsx("span", { children: fmtWhen(a.analysis.created_at) }), /* @__PURE__ */ jsxs("span", {
						className: "dc-meta",
						children: [
							a.findings.length,
							" items · ",
							a.findings.some((f) => f.state === "draft") ? "waiting" : "reviewed"
						]
					})]
				}) }, a.analysis.id)) })]
			}),
			findings.length > 0 && /* @__PURE__ */ jsx("p", {
				className: "dc-disclaimer",
				children: "For dentist review only. Not a diagnosis. Not medical advice."
			}),
			drafts === 0 && findings.length > 0 && d.patient_id && /* @__PURE__ */ jsxs("a", {
				className: "dc-btn dc-btn-secondary dc-btn-md dc-img-notes",
				href: `#/patients/${d.patient_id}/notes`,
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "notes",
					size: 17
				}), /* @__PURE__ */ jsx("span", {
					className: "dc-btn-l",
					children: "Open chart notes"
				})]
			})
		]
	});
}
function FindingRow({ f, n, busy, decide, people }) {
	return /* @__PURE__ */ jsxs("li", {
		id: `f-${f.id}`,
		tabIndex: -1,
		className: cx("dc-frow", `dc-frow-${f.state}`),
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dc-frow-h",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "dc-frow-n dc-num",
						"aria-hidden": "true",
						children: n
					}),
					/* @__PURE__ */ jsx(Tooth, { t: f }),
					/* @__PURE__ */ jsx(Confidence, { level: f.confidence })
				]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "dc-frow-t",
				children: f.finding
			}),
			f.location_note && /* @__PURE__ */ jsxs("p", {
				className: "dc-meta dc-frow-loc",
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "pin",
					size: 13
				}), f.location_note]
			}),
			f.state === "draft" ? /* @__PURE__ */ jsx(Decide, {
				reason: true,
				presets: REASONS,
				size: "sm",
				busy,
				about: `finding ${n}${f.tooth ? `, tooth ${toothLabel(f)}` : ""}`,
				onAccept: () => decide(f, true),
				onReject: (r) => decide(f, false, r)
			}) : /* @__PURE__ */ jsxs("div", {
				className: "dc-frow-d",
				children: [/* @__PURE__ */ jsx(Decided, {
					state: f.state,
					by: f.decided_by,
					at: f.decided_at,
					people,
					reason: f.reject_reason
				}), f.seeded && /* @__PURE__ */ jsx(Chip, {
					tone: "muted",
					className: "dc-seed",
					title: "Set by the demo seed, not by a person in this session",
					children: "Demo seed"
				})]
			})
		]
	});
}
var css$8 = partsCss + `
.dc-img-page{gap:16px}
.dc-img-page a.dc-btn-secondary,.dc-img-page a.dc-btn-secondary:hover{color:var(--dc-text)}
.dc-img-alerts{display:flex;flex-wrap:wrap;gap:6px}
.dc-img-alerts .dc-chip{white-space:normal;text-align:left}
.dc-img-step{display:flex;gap:6px}
.dc-img-step [aria-disabled=true]{opacity:.45;pointer-events:none}
.dc-img-layout{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:start}
/* Findings sit beside the image once the image keeps about 670px: a 1100px window, Ask Kiro closed. */
@container dc-main (min-width:1051px){.dc-img-layout{grid-template-columns:minmax(0,1fr) 360px}}
.dc-img-main{display:flex;flex-direction:column;gap:10px;min-width:0}
.dc-img-tools{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;padding:8px;border:1px solid var(--dc-line);border-radius:var(--dc-r-lg);background:var(--dc-surface)}
.dc-img-tgroup{display:flex;gap:6px;align-items:center}
.dc-img-zoomv{min-width:3.6em;text-align:center;font-size:var(--dc-fs-xs);color:var(--dc-body)}
.dc-img-range{display:inline-flex;align-items:center;gap:6px;color:var(--dc-muted);min-height:32px}
.dc-img-range input{width:96px;accent-color:var(--dc-brand)}
.dc-img-keys{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:var(--dc-fs-xs)}
.dc-img-tools .dc-btn[aria-pressed=true]{border-color:var(--dc-brand);color:var(--dc-brand);background:var(--dc-brand-soft)}
.dc-img-stage{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.dc-img-stage.is-compare{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.dc-img-stage.is-compare .dc-viewer{height:clamp(240px,48vh,560px)}
.dc-img-cmp{display:flex;flex-direction:column;gap:8px;min-width:0}
.dc-img-cmpwith{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center}
.dc-img-cmpwith .dc-select{min-width:0;flex:1 1 220px}
.dc-img-credit{display:flex;flex-direction:column;gap:2px}
.dc-img-film ul{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 6px;scrollbar-width:thin;scroll-snap-type:x proximity}
.dc-img-film li{flex:none;scroll-snap-align:center}
.dc-img-film .dc-img-film-a{display:flex;flex-direction:column;gap:4px;width:92px;color:var(--dc-muted);text-decoration:none;font-size:.6875rem;text-align:center}
.dc-img-film-pic{position:relative;display:grid;place-items:center;height:64px;border-radius:8px;overflow:hidden;background:var(--dc-viewer);color:var(--dc-viewer-text);border:2px solid transparent}
.dc-img-film-pic img{width:100%;height:100%;object-fit:cover}
.dc-img-film .dc-img-film-a:hover .dc-img-film-pic{border-color:var(--dc-line-strong)}
.dc-img-film .dc-img-film-a[aria-current=page]{color:var(--dc-text);font-weight:700}
.dc-img-film .dc-img-film-a[aria-current=page] .dc-img-film-pic{border-color:var(--dc-brand)}
.dc-img-film-dot{position:absolute;top:4px;right:4px;width:9px;height:9px;border-radius:50%;background:var(--dc-ai);box-shadow:0 0 0 2px var(--dc-viewer)}
.dc-findings{gap:12px;min-width:0}
.dc-img-fhead{display:flex;flex-direction:column;gap:8px}
.dc-img-ftitle{display:flex;align-items:center;gap:8px}
.dc-img-ftitle .dc-icon{color:var(--dc-ai)}
.dc-img-count{font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-ai);background:var(--dc-ai-bg);border:1px solid var(--dc-ai-line);border-radius:999px;padding:1px 9px;white-space:nowrap}
.dc-img-count.is-done{color:var(--dc-ok);background:var(--dc-ok-bg);border-color:var(--dc-ok-line)}
.dc-img-bar{height:6px;border-radius:3px;background:var(--dc-sunk);overflow:hidden;border:1px solid var(--dc-line)}
.dc-img-bar span{display:block;height:100%;background:var(--dc-ok);border-radius:3px;transition:width .3s}
.dc-img-read{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}
.dc-img-back{font-family:inherit;font-size:var(--dc-fs-xs)}
.dc-img-flist{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;list-style:none}
.dc-frow{display:flex;flex-direction:column;gap:6px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);padding:10px 12px;background:var(--dc-surface);scroll-margin-top:4px}
.dc-frow:focus-visible{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-frow.dc-frow-draft{border:1.5px dashed var(--dc-ai-line);background:color-mix(in oklab,var(--dc-ai-bg) 55%,var(--dc-surface))}
.dc-frow.dc-frow-accepted{border-color:var(--dc-line)}
.dc-frow.dc-frow-rejected{background:var(--dc-sunk)}
.dc-frow.dc-frow-rejected .dc-frow-t{text-decoration:line-through;text-decoration-color:var(--dc-muted);color:var(--dc-muted)}
.dc-frow-h{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
.dc-frow-n{display:inline-grid;place-items:center;min-width:22px;height:22px;border-radius:6px;background:var(--dc-sunk);border:1px solid var(--dc-line);font-size:.6875rem;font-weight:700;color:var(--dc-text)}
.dc-frow-draft .dc-frow-n{background:var(--dc-ai-bg);border-color:var(--dc-ai-line);color:var(--dc-ai)}
.dc-frow-h .dc-conf{margin-left:auto}
.dc-frow-t{color:var(--dc-text);font-size:var(--dc-fs-sm);line-height:1.45;text-wrap:pretty}
.dc-frow-loc{display:flex;gap:5px;align-items:flex-start}
.dc-frow-loc .dc-icon{margin-top:3px}
.dc-frow-d{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}
.dc-frow .dc-decide .dc-demo-roles{flex-basis:100%}
.dc-img-rej,.dc-img-hist{border-top:1px solid var(--dc-line);padding-top:10px}
.dc-img-rej summary,.dc-img-hist summary{cursor:pointer;font-size:var(--dc-fs-sm);font-weight:700;color:var(--dc-text);min-height:32px;display:flex;align-items:center;gap:6px}
.dc-img-rej[open] summary,.dc-img-hist[open] summary{margin-bottom:8px}
.dc-img-hist ul{display:flex;flex-direction:column;gap:6px}
.dc-img-hbtn{display:flex;justify-content:space-between;gap:8px;width:100%;border:1px solid var(--dc-line);background:var(--dc-surface);border-radius:8px;padding:8px 10px;cursor:pointer;text-align:left;color:var(--dc-text);font-size:var(--dc-fs-sm);min-height:40px}
.dc-img-hbtn:hover{background:var(--dc-hover)}
.dc-img-hbtn[aria-pressed=true]{border-color:var(--dc-brand);background:var(--dc-brand-soft)}
.dc-img-follow{display:flex;flex-direction:column;gap:6px}
.dc-img-follow ul{display:flex;flex-direction:column;gap:4px;padding-left:18px;list-style:disc;font-size:var(--dc-fs-sm)}
.dc-img-notes{align-self:flex-start}
.dc-img-queue{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:8px}
.dc-img-plist{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:8px}
.dc-img-pmeta{display:flex;align-items:center;gap:8px;min-width:0}
.dc-img-pmeta .dc-meta{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-img-pmeta .dc-chip{flex:none;margin-left:auto}
.dc-img-find{max-width:480px}
.dc-img-home .dc-img-qrow,.dc-img-home .dc-img-prow{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);color:inherit;text-decoration:none;min-height:52px;background:var(--dc-surface)}
.dc-img-home .dc-img-qrow:hover,.dc-img-home .dc-img-prow:hover{background:var(--dc-hover);color:inherit;border-color:var(--dc-line-strong)}
.dc-img-home .dc-img-qrow{border-style:dashed;border-color:var(--dc-ai-line)}
.dc-img-qmain{display:flex;flex-direction:column;min-width:0;flex:1}
.dc-img-qmain b{color:var(--dc-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-img-qgo{color:var(--dc-muted)}
@media (max-width:640px){
 .dc-img-stage.is-compare{grid-template-columns:minmax(0,1fr)}
 .dc-img-keys{display:none}
 .dc-viewer{height:clamp(220px,46vh,380px)}
 .dc-img-tgroup.is-adj{order:3;flex:1 1 100%;gap:14px}
 .dc-img-tgroup.is-adj .dc-img-range{flex:1}
 .dc-img-range input{width:100%;min-width:0}
 .dc-img-tools{gap:8px 10px;padding:6px}
 .dc-img-tbtn .dc-btn-l{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
 .dc-img-tbtn{min-width:44px;justify-content:center;padding-inline:9px}
}
@container dc-main (max-width:860px){.dc-img-stage.is-compare{grid-template-columns:minmax(0,1fr)}}
@media (pointer:coarse){.dc-img-range,.dc-img-rej summary,.dc-img-hist summary,.dc-img-hbtn{min-height:44px}}
`;
// src/claims.tsx
var ST = {
	draft: {
		label: "Draft",
		tone: "ai",
		shape: "draft"
	},
	ready: {
		label: "Ready to send",
		tone: "ok",
		shape: "accepted"
	},
	sent: {
		label: "Sent",
		tone: "info",
		shape: "healthy"
	},
	needs_info: {
		label: "Needs info",
		tone: "warn",
		shape: "watch"
	},
	paid: {
		label: "Paid",
		tone: "done",
		shape: "done"
	},
	denied: {
		label: "Denied",
		tone: "alert",
		shape: "rejected"
	}
};
var FILTERS = [
	["all", "All"],
	["draft", "Draft"],
	["ready", "Ready"],
	["sent", "Sent"],
	["needs_info", "Needs info"],
	["paid", "Paid"],
	["denied", "Denied"]
];
var MOVES = {
	ready: [{
		to: "sent",
		label: "Mark sent",
		icon: "send",
		variant: "primary"
	}],
	sent: [
		{
			to: "paid",
			label: "Mark paid",
			icon: "check",
			variant: "secondary"
		},
		{
			to: "needs_info",
			label: "Payer needs info",
			icon: "info",
			variant: "secondary"
		},
		{
			to: "denied",
			label: "Mark denied",
			icon: "x",
			variant: "danger"
		}
	],
	needs_info: [{
		to: "sent",
		label: "Mark sent again",
		icon: "send",
		variant: "primary"
	}]
};
var REJECT_WHY = [
	"Wrong items",
	"Missing evidence",
	"Wording needs changes",
	"Not needed now"
];
var DISCLAIMER_BILLING = "For dentist review only. Not a diagnosis. Not billing advice.";
function ClaimStatus({ s }) {
	const x = ST[s] ?? {
		label: s.replace(/_/g, " "),
		tone: "neutral",
		shape: "dot"
	};
	return /* @__PURE__ */ jsxs("span", {
		className: cx("dc-chip", `dc-tone-${x.tone}`, s === "draft" && "is-dashed"),
		children: [/* @__PURE__ */ jsx(Shape, { s: x.shape }), /* @__PURE__ */ jsx("span", { children: x.label })]
	});
}
var LinkBtn = ({ href, icon, children, size = "md" }) => /* @__PURE__ */ jsxs("a", {
	className: `dc-btn dc-btn-secondary dc-btn-${size}`,
	href,
	children: [icon && /* @__PURE__ */ jsx(Icon, {
		name: icon,
		size: size === "sm" ? 15 : 17
	}), /* @__PURE__ */ jsx("span", {
		className: "dc-btn-l",
		children
	})]
});
function useTwoPanes() {
	const ref = useRef(null);
	const [two, setTwo] = useState(false);
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		const read = () => setTwo(getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length > 1);
		read();
		if (typeof ResizeObserver === "undefined") return;
		const ro = new ResizeObserver(read);
		ro.observe(el);
		return () => ro.disconnect();
	}, []);
	return [ref, two];
}
function Claims({ cid }) {
	const { api } = useApp();
	const [st, setSt] = useState("all");
	const [panes, wide] = useTwoPanes();
	const s = useLoad(() => api.claims(), []);
	const claims = s.data?.claims ?? [];
	const counts = useMemo(() => {
		const m = { all: claims.length };
		for (const c of claims) m[c.status] = (m[c.status] ?? 0) + 1;
		return m;
	}, [claims]);
	const listed = claims.filter((c) => st === "all" || c.status === st);
	const shown = cid ?? (wide ? listed[0]?.id ?? null : null);
	const open = claims.find((c) => c.id === shown) ?? null;
	const toReview = claims.filter((c) => c.packet_state === "draft").length;
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack dc-clm-page",
		children: [/* @__PURE__ */ jsx(PageTitle, {
			eyebrow: "Insurance",
			title: "Claims",
			sub: "Paperwork for planned work. No codes, no picking procedures.",
			actions: toReview > 0 ? /* @__PURE__ */ jsxs("span", {
				className: "dc-chip dc-tone-ai is-dashed",
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "sparkle",
					size: 13
				}), /* @__PURE__ */ jsxs("span", { children: [
					toReview,
					" ",
					toReview === 1 ? "packet" : "packets",
					" to review"
				] })]
			}) : void 0
		}), /* @__PURE__ */ jsxs("div", {
			ref: panes,
			className: cx("dc-clm", cid && "has-detail"),
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "dc-clm-bar",
					children: /* @__PURE__ */ jsx(Segmented, {
						label: "Claim status",
						size: "sm",
						className: "dc-clm-filter",
						value: st,
						onChange: setSt,
						options: FILTERS.map(([k, l]) => ({
							key: k,
							label: l,
							count: s.data ? counts[k] ?? 0 : void 0
						}))
					})
				}),
				/* @__PURE__ */ jsx("section", {
					className: "dc-clm-side",
					"aria-label": "Claim list",
					children: /* @__PURE__ */ jsx(Loaded, {
						s,
						rows: 4,
						children: () => listed.length === 0 ? /* @__PURE__ */ jsx(Empty, {
							icon: "claim",
							title: "Nothing here.",
							sub: claims.length === 0 ? "Claims start from a planned item on a patient's treatment plan." : "No claim has this status."
						}) : /* @__PURE__ */ jsx("ul", {
							className: "dc-clm-list",
							children: listed.map((c) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("a", {
								className: "dc-clm-item",
								href: `#/claims/${c.id}`,
								"aria-current": shown === c.id ? "page" : void 0,
								children: [
									/* @__PURE__ */ jsxs("span", {
										className: "dc-clm-item-t",
										children: [/* @__PURE__ */ jsx("b", { children: c.patient_name ?? c.patient_id }), /* @__PURE__ */ jsx(ClaimStatus, { s: c.status })]
									}),
									/* @__PURE__ */ jsxs("span", {
										className: "dc-clm-item-m",
										children: [
											/* @__PURE__ */ jsx("span", {
												className: "dc-id",
												children: c.id
											}),
											" · ",
											c.carrier,
											" · ",
											fmtShort(c.updated_on)
										]
									}),
									(c.packet_state === "draft" || typeof c.amount_billed === "number") && /* @__PURE__ */ jsxs("span", {
										className: "dc-clm-item-f",
										children: [c.packet_state === "draft" && /* @__PURE__ */ jsx(AiTag, { label: "Packet to review" }), typeof c.amount_billed === "number" && /* @__PURE__ */ jsx("span", {
											className: "dc-money",
											children: money(c.amount_billed)
										})]
									})
								]
							}) }, c.id))
						})
					})
				}),
				/* @__PURE__ */ jsx("div", {
					className: "dc-clm-main",
					children: shown ? /* @__PURE__ */ jsx(ClaimDetail, {
						cid: shown,
						listed: open,
						onChange: s.reload
					}, shown) : /* @__PURE__ */ jsx("div", {
						className: "dc-panel dc-clm-pick",
						children: /* @__PURE__ */ jsx(Empty, {
							icon: "claim",
							title: "Pick a claim to see its packet.",
							sub: "The packet, the evidence and the dentist's decision show here."
						})
					})
				})
			]
		})]
	});
}
function Steps({ status, packet }) {
	const done = [
		!!packet && packet.state !== "rejected" || status !== "draft",
		status !== "draft",
		[
			"sent",
			"needs_info",
			"paid",
			"denied"
		].includes(status),
		["paid", "denied"].includes(status)
	];
	const labels = [
		"Packet drafted",
		"Dentist accepted",
		"Marked sent",
		status === "denied" ? "Denied" : status === "needs_info" ? "Payer needs info" : "Paid"
	];
	const cur = done.findIndex((d) => !d);
	return /* @__PURE__ */ jsx("ol", {
		className: "dc-clm-steps",
		"aria-label": "Claim progress",
		children: labels.map((l, i) => {
			const bad = i === 3 && status === "denied", warn = i === 3 && status === "needs_info";
			return /* @__PURE__ */ jsxs("li", {
				className: cx(done[i] && "is-done", i === cur && "is-now", bad && "is-bad", warn && "is-warn"),
				"aria-current": i === cur ? "step" : void 0,
				children: [/* @__PURE__ */ jsx("span", {
					className: "dc-clm-step-i",
					"aria-hidden": "true",
					children: bad ? /* @__PURE__ */ jsx(Icon, {
						name: "x",
						size: 13
					}) : done[i] ? /* @__PURE__ */ jsx(Icon, {
						name: "check",
						size: 13
					}) : warn ? /* @__PURE__ */ jsx(Icon, {
						name: "info",
						size: 13
					}) : i + 1
				}), /* @__PURE__ */ jsx("span", {
					className: "dc-clm-step-l",
					children: l
				})]
			}, l);
		})
	});
}
function ClaimDetail({ cid, listed, onChange }) {
	const { api, user, people, notify, refreshBadge } = useApp();
	const s = useLoad(() => api.claim(cid), [cid]);
	const [busy, setBusy] = useState(false);
	const reload = () => {
		s.reload();
		onChange();
		refreshBadge();
	};
	const act = async (f, ok) => {
		setBusy(true);
		try {
			await f();
			notify(ok, "success");
			reload();
		} catch (e) {
			const x = toApiError(e);
			notify(errText(x.code, x.message), "error");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ jsxs("section", {
		className: "dc-panel dc-detail dc-clm-detail",
		"aria-label": `Claim ${cid}`,
		children: [/* @__PURE__ */ jsxs("a", {
			className: "dc-clm-back",
			href: "#/claims",
			children: [/* @__PURE__ */ jsx(Icon, {
				name: "back",
				size: 16
			}), "All claims"]
		}), /* @__PURE__ */ jsx(Loaded, {
			s,
			rows: 6,
			children: (d) => {
				const c = d.claim;
				const pending = d.drafts_pending ?? 0;
				const pid = c.patient_id;
				const name = c.patient_name ?? listed?.patient_name ?? pid;
				const fees = d.plan_items.reduce((n, i) => n + (i.estimate?.fee ?? 0), 0);
				const billed = typeof c.amount_billed === "number" ? c.amount_billed : fees;
				const pk = d.packet;
				const moves = MOVES[c.status] ?? [];
				return /* @__PURE__ */ jsxs(Fragment, { children: [
					/* @__PURE__ */ jsxs("header", {
						className: "dc-clm-head",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "dc-clm-head-t",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "dc-eyebrow",
									children: ["Claim ", /* @__PURE__ */ jsx("span", {
										className: "dc-id",
										children: c.id
									})]
								}),
								/* @__PURE__ */ jsx("h2", {
									className: "dc-h2",
									children: /* @__PURE__ */ jsx("a", {
										className: "dc-rowlink",
										href: `#/patients/${pid}`,
										children: name
									})
								}),
								/* @__PURE__ */ jsxs("p", {
									className: "dc-meta",
									children: [
										c.carrier,
										" · updated ",
										fmtDate(c.updated_on),
										billed > 0 && /* @__PURE__ */ jsxs(Fragment, { children: [" · billed ", /* @__PURE__ */ jsx("span", {
											className: "dc-money",
											children: money(billed)
										})] })
									]
								})
							]
						}), /* @__PURE__ */ jsx(ClaimStatus, { s: c.status })]
					}),
					/* @__PURE__ */ jsx(Steps, {
						status: c.status,
						packet: pk
					}),
					c.payer_note && /* @__PURE__ */ jsxs("div", {
						className: "dc-note dc-note-warn",
						role: "note",
						children: [/* @__PURE__ */ jsx(Icon, {
							name: "info",
							size: 16
						}), /* @__PURE__ */ jsxs("span", { children: [
							/* @__PURE__ */ jsx("b", { children: "Payer note:" }),
							" ",
							c.payer_note
						] })]
					}),
					/* @__PURE__ */ jsxs("section", {
						className: "dc-clm-sec",
						"aria-labelledby": `${cid}-items`,
						children: [
							/* @__PURE__ */ jsx("h3", {
								className: "dc-h3",
								id: `${cid}-items`,
								children: "What this claim covers"
							}),
							d.plan_items.length === 0 ? /* @__PURE__ */ jsx("p", {
								className: "dc-meta",
								children: "No plan items on this claim."
							}) : /* @__PURE__ */ jsx("ul", {
								className: "dc-clm-items",
								children: d.plan_items.map((i) => /* @__PURE__ */ jsxs("li", {
									className: "dc-clm-row",
									children: [
										/* @__PURE__ */ jsx(Tooth, { t: i }),
										/* @__PURE__ */ jsxs("span", {
											className: "dc-clm-row-t",
											children: [/* @__PURE__ */ jsx("span", { children: i.plain_language }), /* @__PURE__ */ jsxs("span", {
												className: "dc-meta",
												children: ["Plan wording: ", i.plan_wording]
											})]
										}),
										i.estimate && /* @__PURE__ */ jsxs("span", {
											className: "dc-clm-est",
											children: [/* @__PURE__ */ jsx("span", {
												className: "dc-money",
												children: money(i.estimate.fee)
											}), /* @__PURE__ */ jsxs("span", {
												className: "dc-meta",
												children: [
													"insurance ",
													/* @__PURE__ */ jsx("span", {
														className: "dc-money",
														children: money(i.estimate.insurance)
													}),
													" · patient ",
													/* @__PURE__ */ jsx("span", {
														className: "dc-money",
														children: money(i.estimate.patient)
													})
												]
											})]
										})
									]
								}, i.id))
							}),
							/* @__PURE__ */ jsx("p", {
								className: "dc-meta dc-clm-codes",
								children: "CDT codes come from the office, not from this tool."
							})
						]
					}),
					/* @__PURE__ */ jsxs("section", {
						className: "dc-clm-sec",
						"aria-labelledby": `${cid}-ev`,
						children: [
							/* @__PURE__ */ jsx("h3", {
								className: "dc-h3",
								id: `${cid}-ev`,
								children: "Evidence"
							}),
							/* @__PURE__ */ jsxs("p", {
								className: "dc-clm-count",
								children: [
									"Accepted findings used: ",
									/* @__PURE__ */ jsx("b", {
										className: "dc-num",
										children: d.accepted_findings.length
									}),
									" · Drafts left: ",
									/* @__PURE__ */ jsx("b", {
										className: "dc-num",
										children: pending
									}),
									pending === 0 && /* @__PURE__ */ jsx(Icon, {
										name: "check",
										size: 15,
										className: "dc-clm-okmark"
									})
								]
							}),
							d.accepted_findings.length > 0 && /* @__PURE__ */ jsx("ul", {
								className: "dc-clm-items",
								children: d.accepted_findings.map((f) => /* @__PURE__ */ jsxs("li", {
									className: "dc-clm-row",
									children: [
										/* @__PURE__ */ jsx(Tooth, { t: f }),
										/* @__PURE__ */ jsxs("span", {
											className: "dc-clm-row-t",
											children: [/* @__PURE__ */ jsx("span", { children: f.finding }), /* @__PURE__ */ jsx(Decided, {
												state: f.state,
												by: f.decided_by,
												at: f.decided_at,
												people
											})]
										}),
										/* @__PURE__ */ jsxs("a", {
											className: "dc-clm-img",
											href: `#/imaging/${f.image_id}`,
											children: [/* @__PURE__ */ jsx(Icon, {
												name: "image",
												size: 14
											}), /* @__PURE__ */ jsx("span", {
												className: "dc-id",
												children: f.image_id
											})]
										})
									]
								}, f.id))
							})
						]
					}),
					/* @__PURE__ */ jsxs("section", {
						className: "dc-clm-sec",
						"aria-labelledby": `${cid}-pk`,
						children: [
							/* @__PURE__ */ jsx("h3", {
								className: "dc-h3",
								id: `${cid}-pk`,
								children: "Claim packet"
							}),
							c.status === "draft" && (!pk || pk.state === "rejected") && /* @__PURE__ */ jsxs("div", {
								className: "dc-clm-run",
								children: [
									pk?.state === "rejected" && /* @__PURE__ */ jsx("p", {
										className: "dc-meta",
										children: "The last packet was rejected. Kiro can draft a new one."
									}),
									/* @__PURE__ */ jsx(RunFlow, {
										action: "draft_claim_packet",
										label: "Draft packet with Kiro",
										disabled: pending > 0,
										disabledReason: pending > 0 ? `The dentist must accept or reject ${pending} findings first.` : void 0,
										body: {
											patient_id: pid,
											claim_id: cid
										},
										sends: ["Accepted findings only", "The treatment plan rows for these items"],
										onDone: reload
									}),
									pending > 0 && /* @__PURE__ */ jsx(LinkBtn, {
										href: `#/patients/${pid}/images`,
										icon: "scan",
										children: "Go to Imaging"
									})
								]
							}),
							pk && pk.state !== "rejected" && /* @__PURE__ */ jsxs("article", {
								className: cx("dc-clm-packet", "dc-packet", pk.state === "draft" && "dc-draft"),
								"aria-label": "Claim packet",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "dc-clm-packet-h",
										children: [pk.state === "draft" ? /* @__PURE__ */ jsx(AiTag, {}) : /* @__PURE__ */ jsxs("span", {
											className: "dc-chip dc-tone-ok",
											children: [/* @__PURE__ */ jsx(Shape, { s: "accepted" }), /* @__PURE__ */ jsx("span", { children: "Accepted packet" })]
										}), /* @__PURE__ */ jsxs("span", {
											className: "dc-meta",
											children: ["Drafted ", fmtDate(pk.created_at)]
										})]
									}),
									/* @__PURE__ */ jsx(FactLine, { compact: true }),
									/* @__PURE__ */ jsx("p", {
										className: "dc-disclaimer",
										children: DISCLAIMER_BILLING
									}),
									/* @__PURE__ */ jsx("div", {
										className: "dc-clm-md",
										children: /* @__PURE__ */ jsx(MarkdownRenderer, {
											content: plainPaths(cleanPacket(pk.markdown)),
											readOnlyCode: true
										})
									}),
									pk.state === "accepted" && /* @__PURE__ */ jsx(Decided, {
										state: "accepted",
										by: pk.accepted_by,
										at: pk.accepted_at,
										people
									})
								]
							}),
							pk?.state === "draft" && pending > 0 && /* @__PURE__ */ jsxs("div", {
								className: "dc-clm-wait",
								children: [/* @__PURE__ */ jsxs("span", {
									className: "dc-wait dc-pending-reason",
									children: [
										/* @__PURE__ */ jsx(Icon, {
											name: "clock",
											size: 15
										}),
										"The dentist must accept or reject ",
										pending,
										" findings first."
									]
								}), /* @__PURE__ */ jsx(LinkBtn, {
									href: `#/patients/${pid}/images`,
									icon: "scan",
									size: "sm",
									children: "Go to Imaging"
								})]
							}),
							pk?.state === "draft" && pending === 0 && /* @__PURE__ */ jsx(Decide, {
								busy,
								reason: true,
								presets: REJECT_WHY,
								acceptLabel: "Accept packet",
								rejectLabel: "Reject",
								onAccept: () => act(() => api.acceptClaim(cid, user.id), "Packet accepted. The claim is ready to send."),
								onReject: (r) => act(() => api.rejectClaim(cid, user.id, r), "Packet rejected")
							})
						]
					}),
					moves.length > 0 && /* @__PURE__ */ jsxs("section", {
						className: "dc-clm-sec dc-clm-moves",
						"aria-labelledby": `${cid}-st`,
						children: [
							/* @__PURE__ */ jsx("h3", {
								className: "dc-h3",
								id: `${cid}-st`,
								children: "Status"
							}),
							/* @__PURE__ */ jsx("div", {
								className: "dc-actions",
								children: moves.map((m) => /* @__PURE__ */ jsx(Button, {
									variant: m.variant,
									icon: m.icon,
									busy,
									onClick: () => act(() => api.patchClaim(cid, {
										user_id: user.id,
										status: m.to
									}), `${m.label}: done (label only)`),
									children: m.label
								}, m.to))
							}),
							/* @__PURE__ */ jsx("p", {
								className: "dc-meta",
								children: "These are labels for the demo. Nothing goes to a payer."
							})
						]
					})
				] });
			}
		})]
	});
}
var css$7 = `
.dc-clm{display:grid;grid-template-columns:minmax(280px,360px) minmax(0,1fr);gap:20px;align-items:start}
.dc-clm-side{display:flex;flex-direction:column;gap:12px;min-width:0}
.dc-clm-bar{grid-column:1/-1;display:flex;min-width:0}
.dc-clm-bar .dc-clm-filter{flex-wrap:wrap;overflow:visible}
.dc-clm-list{display:flex;flex-direction:column;gap:6px}
.dc-clm-item{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-surface);color:var(--dc-body);text-decoration:none;position:relative}
.dc-root a.dc-clm-item{color:var(--dc-body)}
.dc-clm-item:hover{border-color:var(--dc-line-strong);background:var(--dc-hover)}
.dc-clm-item[aria-current=page]{border-color:var(--dc-brand);box-shadow:inset 3px 0 0 var(--dc-brand);background:color-mix(in oklab,var(--dc-brand-soft) 55%,var(--dc-surface))}
.dc-clm-item-t{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px}
.dc-clm-item-t b{color:var(--dc-text);font-size:var(--dc-fs-md)}
.dc-clm-item-m{font-size:var(--dc-fs-sm);color:var(--dc-muted);overflow-wrap:anywhere}
.dc-clm-item-f{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:space-between;font-size:var(--dc-fs-sm)}
.dc-clm-item-f .dc-money{margin-left:auto}
.dc-clm-main{min-width:0}
.dc-clm-pick{min-height:240px;justify-content:center}
.dc-clm-back{display:none;align-items:center;gap:6px;font-weight:600;font-size:var(--dc-fs-sm);text-decoration:none;min-height:44px;align-self:flex-start}
.dc-clm-detail{gap:18px}
.dc-clm-head{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:flex-start;justify-content:space-between}
.dc-clm-head-t{display:flex;flex-direction:column;gap:3px;min-width:0}
.dc-clm-head .dc-h2{font-size:var(--dc-fs-xl)}
.dc-clm-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:0;padding:0;list-style:none;counter-reset:none}
.dc-clm-steps li{display:flex;flex-direction:column;gap:6px;font-size:var(--dc-fs-xs);font-weight:600;color:var(--dc-muted);position:relative;padding-top:2px;min-width:0}
.dc-clm-steps li::before{content:"";position:absolute;top:13px;left:30px;right:4px;height:2px;border-radius:2px;background:var(--dc-line)}
.dc-clm-steps li:last-child::before{display:none}
.dc-clm-steps li.is-done::before{background:var(--dc-ok)}
.dc-clm-step-i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;border:2px solid var(--dc-line-strong);background:var(--dc-surface);color:var(--dc-muted);font-family:var(--dc-num);font-size:var(--dc-fs-xs);position:relative;z-index:1}
.dc-clm-steps li.is-done .dc-clm-step-i{background:var(--dc-ok);border-color:var(--dc-ok);color:var(--dc-surface)}
.dc-clm-steps li.is-now{color:var(--dc-text)}
.dc-clm-steps li.is-now .dc-clm-step-i{border-color:var(--dc-brand);color:var(--dc-brand);box-shadow:0 0 0 3px color-mix(in oklab,var(--dc-brand) 22%,transparent)}
.dc-clm-steps li.is-warn .dc-clm-step-i{border-color:var(--dc-warn);color:var(--dc-warn);box-shadow:0 0 0 3px color-mix(in oklab,var(--dc-warn) 22%,transparent)}
.dc-clm-steps li.is-warn{color:var(--dc-warn)}
.dc-clm-steps li.is-bad .dc-clm-step-i{background:var(--dc-alert);border-color:var(--dc-alert);color:var(--dc-surface)}
.dc-clm-steps li.is-bad{color:var(--dc-alert)}
.dc-clm-step-l{overflow-wrap:anywhere}
.dc-clm-sec{display:flex;flex-direction:column;gap:10px;border-top:1px solid var(--dc-line);padding-top:16px;min-width:0}
.dc-clm-items{display:flex;flex-direction:column}
.dc-clm-row{display:grid;grid-template-columns:minmax(92px,auto) minmax(0,1fr) auto;gap:4px 14px;align-items:baseline;padding:9px 0;border-bottom:1px dashed var(--dc-line)}
.dc-clm-row:last-child{border-bottom:0}
.dc-clm-row-t{display:flex;flex-direction:column;gap:2px;min-width:0;overflow-wrap:anywhere}
.dc-clm-est{display:flex;flex-direction:column;align-items:flex-end;gap:2px;text-align:right}
.dc-clm-est>.dc-money{font-weight:700;color:var(--dc-text)}
.dc-clm-img{display:inline-flex;align-items:center;gap:5px;font-size:var(--dc-fs-xs);white-space:nowrap}
.dc-clm-codes{margin-top:2px}
.dc-clm-count{font-size:var(--dc-fs-sm);color:var(--dc-body)}
.dc-clm-count b{color:var(--dc-text)}
.dc-clm-count .dc-clm-okmark{display:inline-block;vertical-align:-3px;margin-left:4px;color:var(--dc-ok)}
.dc-clm-run{display:flex;flex-direction:column;gap:10px;align-items:flex-start}
.dc-clm-packet{border:1px solid var(--dc-line);border-radius:var(--dc-r-lg);padding:14px 16px;display:flex;flex-direction:column;gap:10px;background:var(--dc-surface);min-width:0}
.dc-clm-packet.dc-draft{background:color-mix(in oklab,var(--dc-ai-bg) 40%,var(--dc-surface))}
.dc-clm-packet-h{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;justify-content:space-between}
.dc-clm-md{max-width:72ch;overflow-wrap:anywhere;min-width:0}
.dc-clm-md :where(h1,h2,h3,h4){font-size:var(--dc-fs-md);color:var(--dc-text);margin:12px 0 4px}
.dc-clm-md :where(p,li){font-size:var(--dc-fs-sm);line-height:1.55}
.dc-clm-md :where(table){display:block;max-width:100%;overflow-x:auto}
.dc-clm-wait{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:10px 12px;border-radius:var(--dc-r-md);background:var(--dc-warn-bg);border:1px solid var(--dc-warn-line)}
.dc-clm-wait .dc-wait{color:var(--dc-text)}
@container dc-main (max-width:978px){
 .dc-clm{grid-template-columns:minmax(0,1fr)}
 .dc-clm.has-detail :is(.dc-clm-side,.dc-clm-bar){display:none}
 .dc-clm:not(.has-detail) .dc-clm-main{display:none}
 .dc-clm-back{display:inline-flex}
}
@media (max-width:640px){
 .dc-clm-steps{grid-template-columns:minmax(0,1fr) minmax(0,1fr);row-gap:12px}
 .dc-clm-steps li:nth-child(2)::before{display:none}
 .dc-clm-row{grid-template-columns:minmax(0,1fr) auto}
 .dc-clm-row>.dc-tooth{grid-column:1/-1}
}
`;
// src/messages.tsx
function MessagesNav({ current }) {
	return /* @__PURE__ */ jsx(SubNav, {
		label: "Message areas",
		current,
		className: "dc-msg-nav",
		items: [{
			key: "messages",
			label: "Patient messages",
			href: "#/messages",
			icon: "message"
		}, {
			key: "halloween",
			label: "Halloween corner",
			href: "#/halloween",
			icon: "pumpkin"
		}]
	});
}
var KIND = {
	recall: {
		label: "Recall",
		plural: "Recalls",
		icon: "history"
	},
	confirm: {
		label: "Confirmation",
		plural: "Confirmations",
		icon: "calendar"
	},
	post_op: {
		label: "Post-op",
		plural: "Post-op",
		icon: "notes"
	}
};
var kindOf = (k) => KIND[k] ?? {
	label: k.replace(/_/g, " "),
	plural: k.replace(/_/g, " "),
	icon: "message"
};
var CHANNEL = {
	sms: {
		label: "Text message",
		icon: "phone"
	},
	email: {
		label: "Email",
		icon: "mail"
	}
};
var channelOf = (c) => CHANNEL[c] ?? {
	label: c,
	icon: "message"
};
function look(m) {
	if (m.status === "draft") return m.body ? m.draft_from === "agent" ? {
		label: "Draft · AI",
		shape: "draft",
		tone: "ai"
	} : {
		label: "Draft",
		shape: "draft",
		tone: "neutral"
	} : {
		label: "Needs a draft",
		shape: "draft",
		tone: "warn"
	};
	if (m.status === "to_send") return {
		label: "To send",
		shape: "watch",
		tone: "warn"
	};
	if (m.status === "sent") return {
		label: "Sent",
		shape: "done",
		tone: "done"
	};
	if (m.status === "replied") return {
		label: "Replied",
		shape: "accepted",
		tone: "ok"
	};
	return {
		label: m.status.replace(/_/g, " "),
		shape: "dot",
		tone: "neutral"
	};
}
var StatusChip = ({ m }) => {
	const l = look(m);
	return /* @__PURE__ */ jsxs("span", {
		className: cx("dc-chip", `dc-tone-${l.tone}`, l.shape === "draft" && "is-dashed"),
		children: [/* @__PURE__ */ jsx(Shape, { s: l.shape }), /* @__PURE__ */ jsx("span", { children: l.label })]
	});
};
var rank = (m) => m.status === "draft" ? 0 : m.status === "to_send" ? 1 : 2;
var order = (a, b) => rank(a) - rank(b) || (rank(a) < 2 ? a.due.localeCompare(b.due) : b.due.localeCompare(a.due));
var NARROW = 760;
function Messages({ mid }) {
	const { api, practice } = useApp();
	const s = useLoad(() => api.messages(), []);
	const [kind, setKind] = useState("all");
	const cur = mid ? s.data?.messages.find((m) => m.id === mid) ?? null : null;
	const rootRef = useRef(null), detRef = useRef(null), listRef = useRef(null);
	const prev = useRef(mid);
	const todoId = useId(), doneId = useId();
	useEffect(() => {
		if (cur && kind !== "all" && cur.kind !== kind) setKind("all");
	}, [cur?.id]);
	useEffect(() => {
		const was = prev.current;
		prev.current = mid;
		if ((rootRef.current?.clientWidth ?? NARROW) >= NARROW || was === mid) return;
		if (mid) detRef.current?.scrollIntoView({ block: "start" });
		else if (was) listRef.current?.querySelector(`a[href="#/messages/${CSS.escape(was)}"]`)?.scrollIntoView({ block: "center" });
	}, [mid]);
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-msg",
		ref: rootRef,
		children: [
			/* @__PURE__ */ jsx(PageTitle, {
				title: "Messages",
				sub: "Recalls, confirmations and post-op notes. Nothing leaves this machine."
			}),
			/* @__PURE__ */ jsx(MessagesNav, { current: "messages" }),
			/* @__PURE__ */ jsx(Loaded, {
				s,
				rows: 5,
				children: (d) => {
					if (d.messages.length === 0) return /* @__PURE__ */ jsx(Panel, { children: /* @__PURE__ */ jsx(Empty, {
						icon: "message",
						title: "No messages here.",
						sub: "Recalls, confirmations and post-op notes show up here when there are some."
					}) });
					const count = (k) => k === "all" ? d.messages.length : d.messages.filter((m) => m.kind === k).length;
					const shown = (kind === "all" ? d.messages : d.messages.filter((m) => m.kind === kind)).slice().sort(order);
					const groups = [{
						id: todoId,
						label: "To do",
						items: shown.filter((m) => rank(m) < 2)
					}, {
						id: doneId,
						label: "Sent",
						items: shown.filter((m) => rank(m) === 2)
					}].filter((g) => g.items.length > 0);
					return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("div", {
						className: cx("dc-msg-kinds", mid && "has-detail"),
						children: /* @__PURE__ */ jsx(Segmented, {
							label: "Message kind",
							value: kind,
							onChange: setKind,
							options: [
								"all",
								"recall",
								"confirm",
								"post_op"
							].map((k) => ({
								key: k,
								label: k === "all" ? "All" : kindOf(k).plural,
								count: count(k)
							}))
						})
					}), /* @__PURE__ */ jsxs("div", {
						className: cx("dc-msg-split", mid && "has-detail"),
						children: [/* @__PURE__ */ jsx("div", {
							className: "dc-msg-listw",
							ref: listRef,
							children: groups.length === 0 ? /* @__PURE__ */ jsx(Panel, { children: /* @__PURE__ */ jsx(Empty, {
								icon: "message",
								title: "No messages here.",
								sub: "Pick another kind above."
							}) }) : groups.map((g) => /* @__PURE__ */ jsxs("section", {
								className: "dc-msg-group",
								"aria-labelledby": g.id,
								children: [/* @__PURE__ */ jsxs("h2", {
									id: g.id,
									className: "dc-msg-gh",
									children: [g.label, /* @__PURE__ */ jsx(Count, { n: g.items.length })]
								}), /* @__PURE__ */ jsx("ul", {
									className: "dc-msg-list",
									children: g.items.map((m) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(Row, {
										m,
										on: m.id === mid,
										today: practice.today
									}) }, m.id))
								})]
							}, g.id))
						}), /* @__PURE__ */ jsx("div", {
							className: "dc-msg-detw",
							ref: detRef,
							children: mid ? cur ? /* @__PURE__ */ jsx(Detail, {
								m: cur,
								reload: s.reload
							}, cur.id) : /* @__PURE__ */ jsxs(Panel, { children: [/* @__PURE__ */ jsxs("a", {
								className: "dc-msg-back",
								href: "#/messages",
								children: [/* @__PURE__ */ jsx(Icon, {
									name: "back",
									size: 16
								}), "All messages"]
							}), /* @__PURE__ */ jsx(Empty, {
								icon: "message",
								title: "We could not find that message.",
								sub: "It may be gone."
							})] }) : /* @__PURE__ */ jsx("div", {
								className: "dc-msg-pick",
								children: /* @__PURE__ */ jsx(Empty, {
									icon: "message",
									title: "Pick a message to read it.",
									sub: "Drafts need a dentist or hygienist to approve them before they can be sent."
								})
							})
						})]
					})] });
				}
			})
		]
	});
}
function Row({ m, on, today }) {
	const k = kindOf(m.kind), ch = channelOf(m.channel);
	const late = m.status === "to_send" && m.due < today;
	return /* @__PURE__ */ jsxs("a", {
		className: cx("dc-msg-row", on && "is-on"),
		href: `#/messages/${m.id}`,
		"aria-current": on ? "page" : void 0,
		children: [/* @__PURE__ */ jsx("span", {
			className: "dc-msg-ri",
			"data-kind": m.kind,
			"aria-hidden": "true",
			children: /* @__PURE__ */ jsx(Icon, {
				name: k.icon,
				size: 16
			})
		}), /* @__PURE__ */ jsxs("span", {
			className: "dc-msg-rb",
			children: [
				/* @__PURE__ */ jsxs("span", {
					className: "dc-msg-r1",
					children: [/* @__PURE__ */ jsx("b", { children: m.patient_name ?? m.patient_id }), /* @__PURE__ */ jsxs("span", {
						className: cx("dc-msg-due", late && "is-late"),
						children: [late ? "Overdue · " : "Due ", fmtShort(m.due)]
					})]
				}),
				/* @__PURE__ */ jsxs("span", {
					className: "dc-msg-r2",
					children: [/* @__PURE__ */ jsxs("span", {
						className: "dc-meta",
						children: [/* @__PURE__ */ jsx(Icon, {
							name: ch.icon,
							size: 13
						}), k.label]
					}), /* @__PURE__ */ jsx(StatusChip, { m })]
				}),
				/* @__PURE__ */ jsx("span", {
					className: "dc-msg-r3",
					children: m.body || (m.kind === "post_op" ? "No text yet." : "")
				})
			]
		})]
	});
}
function Detail({ m, reload }) {
	const { api, user, notify, practice } = useApp();
	const [body, setBody] = useState(null);
	const [busy, setBusy] = useState(null);
	const hid = useId(), tid = useId(), cid = useId();
	const text = body ?? m.body;
	const edited = body !== null && body !== m.body;
	const aiDraft = m.status === "draft" && m.draft_from === "agent" && !!m.body;
	const staffDraft = m.status === "draft" && m.draft_from !== "agent" && !!m.body;
	const closed = m.status === "sent" || m.status === "replied";
	const k = kindOf(m.kind), ch = channelOf(m.channel);
	const late = m.status === "to_send" && m.due < practice.today;
	const act = async (key, f, ok) => {
		setBusy(key);
		try {
			await f();
			notify(ok, "success");
			setBody(null);
			reload();
		} catch (e) {
			const x = toApiError(e);
			notify(errText(x.code, x.message), "error");
		} finally {
			setBusy(null);
		}
	};
	const decide = (label) => /* @__PURE__ */ jsx(Decide, {
		who: ["dentist", "hygienist"],
		wait: "Waiting for the dentist or hygienist",
		busy: busy === "accept" || busy === "reject",
		acceptLabel: label,
		rejectLabel: aiDraft ? "Reject" : "Clear text",
		onAccept: () => act("accept", () => api.acceptMessage(m.id, user.id, body ?? void 0), "Approved. The message is ready to send."),
		onReject: () => act("reject", () => api.rejectMessage(m.id, user.id), "Draft cleared")
	});
	return /* @__PURE__ */ jsxs("article", {
		className: cx("dc-panel dc-msg-detail", aiDraft && "is-ai"),
		"aria-labelledby": hid,
		children: [
			/* @__PURE__ */ jsxs("a", {
				className: "dc-msg-back",
				href: "#/messages",
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "back",
					size: 16
				}), "All messages"]
			}),
			/* @__PURE__ */ jsxs("header", {
				className: "dc-msg-dh",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dc-msg-dt",
					children: [/* @__PURE__ */ jsx("span", {
						className: "dc-msg-ri",
						"data-kind": m.kind,
						"aria-hidden": "true",
						children: /* @__PURE__ */ jsx(Icon, {
							name: k.icon,
							size: 18
						})
					}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
						id: hid,
						className: "dc-h2",
						children: m.patient_name ?? m.patient_id
					}), /* @__PURE__ */ jsxs("p", {
						className: "dc-meta",
						children: [
							k.label,
							" message · ",
							/* @__PURE__ */ jsx("span", {
								className: "dc-id",
								children: m.id
							})
						]
					})] })]
				}), /* @__PURE__ */ jsx(StatusChip, { m })]
			}),
			/* @__PURE__ */ jsxs("dl", {
				className: "dc-msg-facts",
				children: [
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Due" }), /* @__PURE__ */ jsxs("dd", {
						className: cx(late && "is-late"),
						children: [fmtDate(m.due), late ? " · overdue" : ""]
					})] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Channel" }), /* @__PURE__ */ jsxs("dd", { children: [/* @__PURE__ */ jsx(Icon, {
						name: ch.icon,
						size: 14
					}), ch.label] })] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Patient" }), /* @__PURE__ */ jsx("dd", { children: /* @__PURE__ */ jsx("a", {
						className: "dc-tap",
						href: `#/patients/${m.patient_id}`,
						children: "Open chart"
					}) })] })
				]
			}),
			aiDraft && /* @__PURE__ */ jsxs("div", {
				className: "dc-msg-ai",
				children: [
					/* @__PURE__ */ jsx(AiTag, {}),
					/* @__PURE__ */ jsx("span", {
						className: "dc-meta",
						children: "Kiro wrote this draft. Read it and edit it, then approve or reject it."
					}),
					/* @__PURE__ */ jsx(FactLine, { compact: true })
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-field",
				children: [
					/* @__PURE__ */ jsx("label", {
						className: "dc-field-l",
						htmlFor: tid,
						children: "Message"
					}),
					/* @__PURE__ */ jsx(TextArea, {
						id: tid,
						className: cx("dc-msg-text", aiDraft && "dc-draft"),
						rows: 5,
						maxLength: 1e3,
						value: text,
						readOnly: closed,
						"aria-describedby": cid,
						placeholder: m.kind === "post_op" ? "No text yet. Ask Kiro for a draft, or type one." : "",
						onChange: (e) => setBody(e.target.value)
					}),
					/* @__PURE__ */ jsxs("span", {
						id: cid,
						className: "dc-field-h",
						children: [closed ? "Sent messages stay as they were sent." : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("span", {
							className: "dc-num",
							children: text.length
						}), " / 1000 characters."] }), " Nothing really leaves this machine. “Mark sent” is a label."]
					})
				]
			}),
			(edited || m.status === "to_send") && /* @__PURE__ */ jsxs("div", {
				className: "dc-actions",
				children: [
					m.status === "to_send" && /* @__PURE__ */ jsx(Button, {
						variant: "primary",
						icon: "send",
						busy: busy === "sent",
						onClick: () => act("sent", () => api.patchMessage(m.id, {
							user_id: user.id,
							status: "sent"
						}), "Marked sent (label only)"),
						children: "Mark sent"
					}),
					edited && /* @__PURE__ */ jsx(Button, {
						icon: "check",
						busy: busy === "save",
						onClick: () => act("save", () => api.patchMessage(m.id, {
							user_id: user.id,
							body
						}), "Text saved"),
						children: "Save text"
					}),
					edited && /* @__PURE__ */ jsx(Button, {
						variant: "ghost",
						onClick: () => setBody(null),
						children: "Undo changes"
					})
				]
			}),
			m.kind === "post_op" && m.status === "draft" && !m.body && /* @__PURE__ */ jsxs("div", {
				className: "dc-msg-run",
				children: [/* @__PURE__ */ jsx(RunFlow, {
					action: "draft_post_op",
					label: "Draft with Kiro",
					body: {
						patient_id: m.patient_id,
						message_id: m.id
					},
					sends: ["Visit kind and the plan wording", "Practice name"],
					onDone: reload
				}), /* @__PURE__ */ jsx(FactLine, { compact: true })]
			}),
			aiDraft && decide("Approve"),
			staffDraft && !edited && decide("Approve to send")
		]
	});
}
var css$6 = `
.dc-msg{display:flex;flex-direction:column;gap:16px;container:dc-msg/inline-size}
.dc-msg-split{display:grid;grid-template-columns:minmax(260px,22rem) minmax(0,1fr);gap:16px;align-items:start}
.dc-msg-listw{display:flex;flex-direction:column;gap:14px;min-width:0}
.dc-msg-group{display:flex;flex-direction:column;gap:6px}
.dc-msg-gh{display:flex;align-items:center;gap:8px;margin:0;font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--dc-muted)}
.dc-msg-list{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}
.dc-msg-row{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;padding:11px 12px;border:1px solid var(--dc-line);border-radius:12px;background:var(--dc-surface);text-decoration:none}
.dc-root a.dc-msg-row{color:var(--dc-body)}
.dc-msg-row:hover{background:var(--dc-hover);border-color:var(--dc-line-strong)}
.dc-msg-row.is-on{border-color:var(--dc-brand);box-shadow:inset 3px 0 0 var(--dc-brand);background:color-mix(in oklab,var(--dc-brand-soft) 55%,var(--dc-surface))}
.dc-msg-row:focus-visible{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-msg-ri{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:var(--dc-sunk);color:var(--dc-muted);border:1px solid var(--dc-line);flex:none}
.dc-msg-ri[data-kind=recall]{background:var(--dc-info-bg);color:var(--dc-info);border-color:var(--dc-info-line)}
.dc-msg-ri[data-kind=confirm]{background:var(--dc-brand-soft);color:var(--dc-brand);border-color:var(--dc-brand-line)}
.dc-msg-ri[data-kind=post_op]{background:var(--dc-treat-bg);color:var(--dc-treat);border-color:var(--dc-treat-line)}
.dc-msg-rb{display:flex;flex-direction:column;gap:3px;min-width:0}
.dc-msg-r1{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.dc-msg-r1 b{color:var(--dc-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dc-msg-due{font-size:var(--dc-fs-xs);color:var(--dc-muted);white-space:nowrap}
.dc-msg-due.is-late{color:var(--dc-warn);font-weight:700}
.dc-msg-r2{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px 8px}
.dc-msg-r2 .dc-meta{display:inline-flex;align-items:center;gap:5px}
.dc-msg-r3{font-size:var(--dc-fs-xs);color:var(--dc-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dc-msg-r3:empty{display:none}
.dc-msg-detw{min-width:0;scroll-margin-top:4px}
.dc-msg-pick{border:1px dashed var(--dc-line-strong);border-radius:var(--dc-r-lg)}
.dc-msg-detail{gap:16px}
.dc-msg-detail.is-ai{border-color:var(--dc-ai-line)}
.dc-msg-back{display:none;align-items:center;gap:6px;font-weight:600;font-size:var(--dc-fs-sm);text-decoration:none;min-height:44px;align-self:flex-start}
.dc-msg-dh{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:8px 12px}
.dc-msg-dt{display:flex;gap:12px;align-items:flex-start;min-width:0}
.dc-msg-dt .dc-h2{margin:0;overflow-wrap:anywhere}
.dc-msg-dt .dc-meta{margin:2px 0 0}
.dc-msg-facts{display:flex;flex-wrap:wrap;gap:8px 28px;margin:0;font-size:var(--dc-fs-sm)}
.dc-msg-facts dt{font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted)}
.dc-msg-facts dd{margin:2px 0 0;color:var(--dc-text);display:flex;align-items:center;gap:6px}
.dc-msg-facts dd.is-late{color:var(--dc-warn);font-weight:700}
.dc-msg-ai{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:10px 12px;border:1px dashed var(--dc-ai-line);border-radius:var(--dc-r-md);background:var(--dc-ai-bg)}
.dc-msg-ai .dc-fact{flex-basis:100%}
.dc-msg-run{display:flex;flex-direction:column;gap:10px;align-items:flex-start}
.dc-msg-run>.dc-run{align-self:stretch}
.dc-msg-text{min-height:8.5rem;line-height:1.5}
.dc-msg-text[readonly]{background:var(--dc-sunk);color:var(--dc-body)}
@container dc-msg (width < 760px){
 .dc-msg-split{grid-template-columns:minmax(0,1fr)}
 .dc-msg-split.has-detail .dc-msg-listw,.dc-msg-kinds.has-detail{display:none}
 .dc-msg-split:not(.has-detail) .dc-msg-detw{display:none}
 .dc-msg-back{display:inline-flex}
}
`;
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
	const shot = useRef(null);
	const [ready, setReady] = useState(false);
	const [error, setError] = useState("");
	useLayoutEffect(() => {
		const modal = dialog.current;
		modal?.showModal();
		shot.current?.focus();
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
					ref: shot,
					type: "button",
					"aria-disabled": !ready || void 0,
					onClick: () => {
						const v = video.current;
						if (!ready || !v) return;
						setError("");
						try {
							take(jpeg(v, v.videoWidth, v.videoHeight));
						} catch {
							setError("Try taking the photo again.");
						}
					},
					children: "Take photo"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: close,
					children: "Close camera"
				})]
			})
		]
	});
}
// src/art/pumpkin-parlour.jpg
var pumpkin_parlour_default = "data:image/jpeg;base64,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";
// src/halloween.tsx
var LOOKS$1 = [
	{
		name: "Lantern keeper",
		hint: "Warm candlelight"
	},
	{
		name: "Moonlit phantom",
		hint: "Cool moonlight"
	},
	{
		name: "Midnight familiar",
		hint: "Violet night"
	}
];
var canDecide = (role, id) => !id || ["dentist", "hygienist"].includes(role);
function PhotoSlot({ title, hint, src, change, disabled, camera, cameraNote, fileRef, children }) {
	const id = useId();
	const seq = useRef(0);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);
	useEffect(() => () => {
		++seq.current;
	}, []);
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-booth-slot",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dc-booth-slot-h",
				children: [/* @__PURE__ */ jsx("b", { children: title }), /* @__PURE__ */ jsx("span", { children: hint })]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-booth-frame",
				children: src ? /* @__PURE__ */ jsx("img", {
					alt: title + " preview",
					src
				}) : /* @__PURE__ */ jsx("div", {
					className: "dc-booth-negative",
					"aria-hidden": "true",
					children: /* @__PURE__ */ jsx("span", { className: camera || cameraNote ? "dc-booth-silhouette" : "dc-booth-film" })
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-booth-actions",
				children: [
					/* @__PURE__ */ jsxs("label", {
						className: cx("dc-btn dc-btn-secondary dc-btn-sm dc-booth-file", disabled && "is-off"),
						htmlFor: id,
						children: [
							/* @__PURE__ */ jsx(Icon, {
								name: "image",
								size: 15
							}),
							/* @__PURE__ */ jsx("span", { children: src ? "Replace file" : "Choose file" }),
							/* @__PURE__ */ jsxs("span", {
								className: "dc-sr",
								children: [", ", title]
							}),
							/* @__PURE__ */ jsx("input", {
								ref: fileRef,
								type: "file",
								id,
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
							})
						]
					}),
					camera && /* @__PURE__ */ jsx(Button, {
						size: "sm",
						icon: "camera",
						disabled: disabled || loading,
						onClick: camera,
						children: "Use camera"
					}),
					src && /* @__PURE__ */ jsx(Button, {
						size: "sm",
						variant: "ghost",
						icon: "x",
						disabled,
						onClick: () => change(""),
						"aria-label": "Remove " + title,
						children: "Remove"
					})
				]
			}),
			cameraNote && /* @__PURE__ */ jsx("small", {
				role: "note",
				className: "dc-booth-small",
				children: cameraNote
			}),
			loading && /* @__PURE__ */ jsx("small", {
				role: "status",
				className: "dc-booth-small",
				children: "Opening image…"
			}),
			error && /* @__PURE__ */ jsx("small", {
				role: "alert",
				className: "dc-booth-small is-bad",
				children: error
			}),
			children
		]
	});
}
function ChartSlot({ pid, value, select, children }) {
	const { api } = useApp();
	const chart = useLoad(() => api.patient(pid), [pid]);
	const url = useObjectUrl(useLoad(() => value ? api.imageFile(value) : Promise.resolve(null), [value]).data);
	const id = useId();
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-booth-slot",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dc-booth-slot-h",
				children: [/* @__PURE__ */ jsx("b", { children: "X-ray from the chart" }), /* @__PURE__ */ jsx("span", { children: "Adds a skeleton glow" })]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "dc-booth-frame",
				children: url ? /* @__PURE__ */ jsx("img", {
					alt: "Chart X-ray preview",
					src: url
				}) : /* @__PURE__ */ jsx("div", {
					className: "dc-booth-negative",
					"aria-hidden": "true",
					children: /* @__PURE__ */ jsx("span", { className: "dc-booth-film" })
				})
			}),
			/* @__PURE__ */ jsx(Loaded, {
				s: chart,
				rows: 1,
				children: (data) => {
					const films = data.patient.consent.halloween ? data.images.filter((i) => i.image.type === "xray") : [];
					return /* @__PURE__ */ jsxs("div", {
						className: "dc-booth-field",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: id,
							children: "Chart X-ray"
						}), /* @__PURE__ */ jsxs(SelectBox, {
							id,
							value,
							onChange: (e) => select(e.target.value),
							children: [/* @__PURE__ */ jsx("option", {
								value: "",
								children: films.length ? "Select an X-ray" : "No X-rays available"
							}), films.map(({ image }) => /* @__PURE__ */ jsxs("option", {
								value: image.id,
								children: [
									fmtDate(image.taken_on),
									" · ",
									image.id
								]
							}, image.id))]
						})]
					});
				}
			}),
			children
		]
	});
}
function jpegBlob(dataUrl) {
	const bin = atob(dataUrl.split(",", 2)[1] ?? "");
	const bytes = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
	return new Blob([bytes], { type: "image/jpeg" });
}
var Step = ({ n, children }) => /* @__PURE__ */ jsxs("legend", {
	className: "dc-booth-step-h",
	children: [/* @__PURE__ */ jsx("span", {
		className: "dc-booth-n",
		"aria-hidden": "true",
		children: n
	}), children]
});
function Booth({ patients, done }) {
	const { api, user, runs } = useApp();
	const [face, setFace] = useState(""), [xray, setXray] = useState("");
	const [pid, setPid] = useState(""), [film, setFilm] = useState("");
	const [look, setLook] = useState(LOOKS$1[0].name), [ok, setOk] = useState(false);
	const [camera, setCamera] = useState(false), [pending, setPending] = useState(false);
	const [camOff, setCamOff] = useState("");
	const [error, setError] = useState("");
	const hintId = useId(), srcId = useId();
	const faceFile = useRef(null), camBack = useRef(false);
	useLayoutEffect(() => {
		if (!camera && camBack.current) {
			camBack.current = false;
			faceFile.current?.focus();
		}
	}, [camera]);
	useEffect(() => {
		let off = false;
		cameraBlocked().then((w) => {
			if (!off && w) setCamOff(w);
		});
		return () => {
			off = true;
		};
	}, []);
	const latest = runs.list.find((r) => r.portrait && r.created_by === (user.id || "booth-owner"));
	const run = latest && !runs.dismissed.has(latest.id) ? latest : void 0;
	const busy = pending || Boolean(run && isLive(run));
	const finished = run?.state === "succeeded" ? run.id : "";
	useEffect(() => {
		if (finished) done();
	}, [finished, done]);
	const allowed = canDecide(user.role, user.id);
	const reset = (update, value) => {
		setOk(false);
		setError("");
		update(value);
	};
	const why = busy ? "" : !allowed ? "Choose a dentist or hygienist to open the booth." : !face ? "Add a face photo to start." : pid && !film ? "Pick the chart X-ray to start." : !ok ? "Tick the permission box to start." : "";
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
			setError(errText(problem.code, problem.message));
		} finally {
			setPending(false);
		}
	}
	const source = patients.length > 0 && /* @__PURE__ */ jsxs("div", {
		className: "dc-booth-field",
		children: [/* @__PURE__ */ jsx("label", {
			htmlFor: srcId,
			children: "X-ray source"
		}), /* @__PURE__ */ jsxs(SelectBox, {
			id: srcId,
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
	});
	const after = run && (run.state === "succeeded" ? "Your print is in the tray below." : run.state === "cancelled" ? "Stopped. Nothing was saved." : "Try again in a moment.");
	return /* @__PURE__ */ jsxs("section", {
		className: "dc-booth-work",
		"aria-label": "Portrait booth",
		children: [
			/* @__PURE__ */ jsxs("fieldset", {
				disabled: busy,
				className: "dc-booth-step",
				children: [/* @__PURE__ */ jsx(Step, {
					n: 1,
					children: "Photos"
				}), /* @__PURE__ */ jsxs("div", {
					className: "dc-booth-pair",
					children: [/* @__PURE__ */ jsx(PhotoSlot, {
						title: "Face photo",
						hint: "Needed",
						src: face,
						disabled: busy,
						change: (v) => reset(setFace, v),
						camera: camOff ? void 0 : () => setCamera(true),
						cameraNote: camOff,
						fileRef: faceFile
					}), pid ? /* @__PURE__ */ jsx(ChartSlot, {
						pid,
						value: film,
						select: (v) => reset(setFilm, v),
						children: source
					}, pid) : /* @__PURE__ */ jsx(PhotoSlot, {
						title: "X-ray (optional)",
						hint: "Adds a skeleton glow",
						src: xray,
						disabled: busy,
						change: (v) => reset(setXray, v),
						children: source
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-booth-side",
				children: [
					/* @__PURE__ */ jsxs("fieldset", {
						disabled: busy,
						className: "dc-booth-step",
						children: [/* @__PURE__ */ jsx(Step, {
							n: 2,
							children: "Costume"
						}), /* @__PURE__ */ jsx("div", {
							className: "dc-booth-looks",
							children: LOOKS$1.map((l, i) => /* @__PURE__ */ jsxs("label", {
								className: "dc-booth-look",
								children: [
									/* @__PURE__ */ jsx("input", {
										type: "radio",
										name: "costume",
										value: l.name,
										"aria-label": l.name,
										"aria-describedby": `${hintId}-${i}`,
										checked: look === l.name,
										onChange: () => setLook(l.name)
									}),
									/* @__PURE__ */ jsx("span", {
										className: "dc-booth-swatch sw-" + i,
										"aria-hidden": "true"
									}),
									/* @__PURE__ */ jsxs("span", {
										className: "dc-booth-look-t",
										children: [/* @__PURE__ */ jsx("b", { children: l.name }), /* @__PURE__ */ jsx("small", {
											id: `${hintId}-${i}`,
											children: l.hint
										})]
									})
								]
							}, l.name))
						})]
					}),
					/* @__PURE__ */ jsxs("fieldset", {
						disabled: busy,
						className: "dc-booth-step",
						children: [
							/* @__PURE__ */ jsx(Step, {
								n: 3,
								children: "Permission"
							}),
							/* @__PURE__ */ jsxs("p", {
								className: "dc-booth-notice",
								children: [/* @__PURE__ */ jsx(Icon, {
									name: "info",
									size: 16
								}), /* @__PURE__ */ jsx("span", { children: NOTICE })]
							}),
							/* @__PURE__ */ jsxs("label", {
								className: "dc-booth-ok",
								children: [/* @__PURE__ */ jsx("input", {
									type: "checkbox",
									checked: ok,
									onChange: (e) => setOk(e.target.checked)
								}), /* @__PURE__ */ jsx("span", { children: "I have permission to send these images to Kiro’s model provider and save the portrait in Dental Crew." })]
							})
						]
					}),
					run && /* @__PURE__ */ jsxs("div", {
						role: "status",
						className: cx("dc-booth-status", run.state === "failed" && "is-bad"),
						children: [
							isLive(run) ? /* @__PURE__ */ jsx("span", {
								className: "dc-spin",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ jsx(Icon, {
								name: run.state === "succeeded" ? "check" : "alert",
								size: 18
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "dc-booth-status-t",
								children: [/* @__PURE__ */ jsx("strong", { children: STATE_TEXT[run.state] }), /* @__PURE__ */ jsx("span", { children: run.error ? errText(run.error.code, run.error.message) : isLive(run) ? "The pumpkin artist is at work. You can leave and come back." : after })]
							}),
							isLive(run) ? /* @__PURE__ */ jsx(Button, {
								size: "sm",
								icon: "stop",
								onClick: async () => {
									try {
										runs.put((await api.cancelRun(run.id, user.id)).run);
									} catch (e) {
										setError(toApiError(e).message);
									}
								},
								children: "Cancel run"
							}) : /* @__PURE__ */ jsx(Button, {
								size: "sm",
								variant: "ghost",
								onClick: () => runs.dismiss(run.id),
								children: "Close"
							})
						]
					}),
					error && /* @__PURE__ */ jsxs("p", {
						role: "alert",
						className: "dc-booth-err",
						children: [/* @__PURE__ */ jsx(Icon, {
							name: "alert",
							size: 16
						}), /* @__PURE__ */ jsx("span", { children: error })]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-booth-go",
						children: [/* @__PURE__ */ jsx(Button, {
							variant: "primary",
							size: "lg",
							icon: "camera",
							className: "dc-booth-shutter",
							"aria-describedby": why ? `${hintId}-why` : void 0,
							busy,
							"aria-disabled": busy || !!why || void 0,
							onClick: why ? void 0 : start,
							children: busy ? "Making portrait…" : "Make portrait with Kiro"
						}), why && /* @__PURE__ */ jsx("span", {
							id: `${hintId}-why`,
							className: "dc-booth-small",
							children: why
						})]
					})
				]
			}),
			camera && /* @__PURE__ */ jsx(BoothCamera, {
				close: () => setCamera(false),
				refused: (w) => {
					camBack.current = true;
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
		}), /* @__PURE__ */ jsxs("a", {
			className: "dc-booth-dl",
			download: "pumpkin-parlour.jpg",
			href: url,
			children: [/* @__PURE__ */ jsx(Icon, {
				name: "download",
				size: 15
			}), "Download portrait"]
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
	const trayId = useId();
	async function decide(item, keep) {
		try {
			await (keep ? api.keepHalloween : api.discardHalloween)(item.id, user.id);
			library.reload();
		} catch (e) {
			const x = toApiError(e);
			notify(errText(x.code, x.message), "error");
		}
	}
	function card(c) {
		const name = pl?.patients.find((p) => p.id === c.patient_id)?.name;
		return /* @__PURE__ */ jsxs("article", {
			className: cx("dc-booth-print", c.status === "kept" && "is-kept"),
			"data-print-id": c.id,
			children: [/* @__PURE__ */ jsx("div", {
				className: "dc-booth-photo",
				children: c.portrait ? /* @__PURE__ */ jsx(Print, { item: c }) : c.svg && /* @__PURE__ */ jsx("img", {
					src: "data:image/svg+xml;utf8," + encodeURIComponent(c.svg),
					alt: c.title || "Illustrated card"
				})
			}), /* @__PURE__ */ jsxs("div", {
				className: "dc-booth-print-b",
				children: [
					c.title && /* @__PURE__ */ jsx("h3", { children: c.title }),
					c.caption && /* @__PURE__ */ jsx("p", { children: c.caption }),
					c.poem && /* @__PURE__ */ jsx("p", {
						className: "dc-pre dc-booth-poem",
						children: c.poem
					}),
					c.costume && /* @__PURE__ */ jsx("p", {
						className: "dc-booth-costume",
						children: c.costume
					}),
					/* @__PURE__ */ jsxs("p", {
						className: cx("dc-booth-stamp", c.status === "kept" && "is-kept"),
						children: [c.status === "kept" ? /* @__PURE__ */ jsx(Icon, {
							name: "check",
							size: 14
						}) : /* @__PURE__ */ jsx(Icon, {
							name: "clock",
							size: 14
						}), /* @__PURE__ */ jsxs("span", { children: [c.status === "kept" ? "Kept print" : "Draft", name && " · " + name] })]
					}),
					c.status === "draft" && canDecide(user.role, user.id) && /* @__PURE__ */ jsxs("div", {
						className: "dc-booth-actions",
						children: [/* @__PURE__ */ jsx(Button, {
							size: "sm",
							variant: "primary",
							icon: "check",
							onClick: () => decide(c, true),
							children: "Keep"
						}), /* @__PURE__ */ jsx(Button, {
							size: "sm",
							variant: "ghost",
							icon: "x",
							onClick: () => decide(c, false),
							children: "Discard"
						})]
					})
				]
			})]
		}, c.id);
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack dc-hw",
		children: [/* @__PURE__ */ jsx(MessagesNav, { current: "halloween" }), /* @__PURE__ */ jsxs("div", {
			className: "dc-booth",
			children: [
				/* @__PURE__ */ jsx("header", {
					className: "dc-booth-hero",
					style: { "--hw-art": `url("${pumpkin_parlour_default}")` },
					children: /* @__PURE__ */ jsxs("div", {
						className: "dc-booth-hero-t",
						children: [
							/* @__PURE__ */ jsxs("span", {
								className: "dc-booth-kicker",
								children: [/* @__PURE__ */ jsx(Icon, {
									name: "pumpkin",
									size: 15
								}), "Halloween corner"]
							}),
							/* @__PURE__ */ jsx("h1", {
								className: "dc-booth-title",
								children: "Pumpkin Parlour"
							}),
							/* @__PURE__ */ jsx("p", { children: "A face photo, a costume, and a little Kiro mischief." })
						]
					})
				}),
				/* @__PURE__ */ jsx(Booth, {
					patients,
					done: library.reload
				}, user.id),
				/* @__PURE__ */ jsxs("section", {
					className: "dc-booth-tray",
					"aria-labelledby": trayId,
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "dc-booth-tray-h",
							children: [/* @__PURE__ */ jsx("h2", {
								id: trayId,
								children: "Print tray"
							}), prints.length > 0 && /* @__PURE__ */ jsxs("span", {
								className: "dc-booth-small",
								children: [
									prints.length,
									" ",
									prints.length === 1 ? "print" : "prints"
								]
							})]
						}),
						library.loading && !library.data && /* @__PURE__ */ jsx(Loading, { rows: 2 }),
						library.error && /* @__PURE__ */ jsx(ErrorCard, {
							e: library.error,
							retry: library.reload
						}),
						library.data && (prints.length ? /* @__PURE__ */ jsx("div", {
							className: "dc-booth-grid",
							children: prints.map(card)
						}) : /* @__PURE__ */ jsx("p", {
							className: "dc-booth-empty",
							children: "Your finished portraits appear here."
						})),
						!!older.length && /* @__PURE__ */ jsxs("details", {
							className: "dc-booth-older",
							children: [/* @__PURE__ */ jsxs("summary", { children: [
								"Past illustrated cards (",
								older.length,
								")"
							] }), /* @__PURE__ */ jsx("div", {
								className: "dc-booth-grid",
								children: older.map(card)
							})]
						})
					]
				}),
				/* @__PURE__ */ jsx("footer", {
					className: "dc-booth-foot",
					children: "Just for fun. Not dental advice."
				})
			]
		})]
	});
}
var css$5 = `
.dc-booth{color-scheme:dark;
 --dc-surface:#2d2032;--dc-raised:#352639;--dc-sunk:#241a29;--dc-hover:#3d2b41;
 --dc-text:#fff1dc;--dc-body:#f1e2ea;--dc-muted:#d8c4d3;--dc-line:#5f4556;--dc-line-strong:#8a6a7c;
 --dc-brand:#ffc274;--dc-brand-strong:#ffd49b;--dc-brand-fg:#321c20;--dc-brand-soft:#4a3237;--dc-brand-line:#a9785a;
 --dc-alert:#ffa494;--dc-alert-bg:#3d1b1f;--dc-alert-line:#7d3a3a;--dc-ok:#a6e6bf;--dc-ok-bg:#1d2d24;--dc-ok-line:#3d6b51;
 --dc-warn:#ffd08a;--dc-warn-bg:#3a2a16;--dc-warn-line:#7a5a2a;--dc-info:#b8dcef;--dc-info-bg:#1c2834;--dc-info-line:#3d5b72;
 --dc-shadow-sm:none;--hw-night:#201725;--hw-deep:#19121d;--hw-ember:#db9a62;
 background:var(--hw-night);color:var(--dc-body);border:1px solid var(--dc-line);border-radius:18px;overflow:hidden;min-width:0}
.dc-booth-hero{min-height:220px;display:flex;align-items:center;background-color:#261729;
 background-image:linear-gradient(90deg,#201226 18%,#201226db 42%,#2012261a 78%),var(--hw-art);
 background-size:cover,auto 134%;background-repeat:no-repeat;background-position:center,right 44%;padding:clamp(18px,3vw,36px);border-bottom:1px solid var(--dc-line)}
.dc-booth-hero-t{max-width:min(55%,420px);display:flex;flex-direction:column;gap:8px}
.dc-booth-kicker{display:inline-flex;align-items:center;gap:6px;color:var(--dc-brand);font-size:var(--dc-fs-xs);letter-spacing:.08em;text-transform:uppercase;font-weight:700}
.dc-booth-title{font-family:Georgia,"Times New Roman",serif;font-weight:600;font-size:clamp(2.25rem,1.5rem + 3vw,4rem);line-height:.95;letter-spacing:-.04em;color:var(--dc-text);text-shadow:0 2px 8px #21121a;text-wrap:balance}
.dc-booth-hero p{font-size:var(--dc-fs-sm);color:var(--dc-body);max-width:28ch;text-shadow:0 1px 4px #21121a}
.dc-booth-work{padding:clamp(14px,2.5vw,26px);display:grid;gap:24px}
.dc-booth-side{display:grid;gap:22px;align-content:start;min-width:0}
.dc-booth fieldset{border:0;padding:0;margin:0;min-width:0}
.dc-booth-step{display:grid;gap:12px;min-width:0}
.dc-booth-step-h{display:flex;align-items:center;gap:10px;font-size:var(--dc-fs-md);font-weight:700;line-height:1.3;color:var(--dc-text);padding:0;margin:0 0 12px}
.dc-booth-n{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--dc-brand);color:var(--dc-brand-fg);font-family:var(--dc-num);font-size:var(--dc-fs-xs);font-weight:700;flex:none}
.dc-booth-pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px;align-items:start}
.dc-booth-slot{border:1px solid var(--dc-line);background:var(--dc-surface);padding:12px;border-radius:12px;display:grid;align-content:start;gap:10px;min-width:0}
.dc-booth-slot-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 10px}
.dc-booth-slot-h b{font-size:var(--dc-fs-sm);color:var(--dc-text)}
.dc-booth-slot-h span{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-booth-frame{aspect-ratio:4/3;max-height:260px;border-radius:8px;overflow:hidden;background:var(--hw-deep)}
.dc-booth-frame img{width:100%;height:100%;object-fit:contain;display:block}
.dc-booth-negative{width:100%;height:100%;display:grid;place-items:center;background:radial-gradient(ellipse at center,#49384b,#241a2a 75%);border:1px dashed #755c71;border-radius:8px}
.dc-booth-silhouette,.dc-booth-film{display:block;width:55px;height:63px;border:1px solid #ab8caa;border-radius:7px}
.dc-booth-silhouette{background:radial-gradient(ellipse 12px 15px at 50% 36%,#b199b2 92%,transparent 100%),radial-gradient(ellipse 23px 20px at 50% 104%,#9b809f 96%,transparent 100%);box-shadow:0 0 16px #816b872f}
.dc-booth-film{height:38px;width:68px;transform:rotate(-5deg);background:radial-gradient(ellipse 4px 12px at 27% 52%,#cdbbd4 30%,transparent 100%),radial-gradient(ellipse 5px 14px at 43% 45%,#cdbbd4 30%,transparent 100%),radial-gradient(ellipse 5px 14px at 58% 45%,#cdbbd4 30%,transparent 100%),radial-gradient(ellipse 4px 12px at 74% 52%,#cdbbd4 30%,transparent 100%),linear-gradient(#342939,#59465c,#302832);box-shadow:2px 3px 0 #1a141c}
.dc-booth-actions{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.dc-booth-file{position:relative;overflow:hidden}
.dc-booth-file input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.dc-booth-file:focus-within{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-booth-file.is-off{opacity:.55;cursor:not-allowed}
.dc-booth-file.is-off input{cursor:not-allowed}
.dc-booth-field{display:grid;gap:5px;font-size:var(--dc-fs-xs);color:var(--dc-muted);font-weight:600;padding-top:2px}
.dc-booth-field .dc-select{width:100%}
.dc-booth-looks{display:flex;flex-wrap:wrap;gap:8px}
.dc-booth-look{flex:1 1 180px;position:relative;display:flex;align-items:center;gap:10px;background:var(--dc-surface);color:var(--dc-body);border:1px solid var(--dc-line);border-radius:12px;padding:9px 14px 9px 10px;cursor:pointer;min-height:48px}
.dc-booth-look input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.dc-booth-look:hover{border-color:var(--dc-line-strong)}
.dc-booth-look:has(:checked){background:var(--dc-brand-soft);border-color:var(--dc-brand);color:var(--dc-text);box-shadow:0 0 0 1px var(--dc-brand)}
.dc-booth-look:focus-within{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-booth-look:has(:disabled),.dc-booth-ok:has(:disabled){opacity:.6;cursor:not-allowed}
.dc-booth-look input:disabled{cursor:not-allowed}
.dc-booth-look-t{display:flex;flex-direction:column;line-height:1.25}
.dc-booth-look-t b{font-size:var(--dc-fs-sm)}
.dc-booth-look-t small{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-booth-swatch{width:24px;height:24px;border-radius:50%;flex:none;background:radial-gradient(at 30% 25%,#ffdf82,#eb7927 50%,#783f36)}
.dc-booth-swatch.sw-1{background:radial-gradient(at 30% 25%,#f6ffff,#84d1ca 50%,#546b95)}
.dc-booth-swatch.sw-2{background:radial-gradient(at 30% 25%,#ffd8ff,#b789ee 50%,#563a77)}
.dc-booth-notice{display:flex;gap:8px;align-items:flex-start;font-size:var(--dc-fs-sm);color:var(--dc-body);background:var(--dc-sunk);border:1px solid var(--dc-line);border-radius:10px;padding:9px 12px;max-width:72ch}
.dc-booth-notice .dc-icon{color:var(--dc-info);margin-top:2px;flex:none}
.dc-booth-ok{display:flex;align-items:flex-start;gap:10px;color:var(--dc-body);font-size:var(--dc-fs-sm);cursor:pointer;max-width:72ch}
.dc-booth-ok input{accent-color:var(--dc-brand);width:18px;height:18px;margin:2px 0 0;flex:none}
.dc-booth-go{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}
.dc-booth-small{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-booth-small.is-bad,.dc-booth-err{color:var(--dc-alert)}
.dc-booth-err{display:flex;gap:6px;align-items:flex-start;font-size:var(--dc-fs-sm);font-weight:600}
.dc-booth-err .dc-icon{margin-top:2px;flex:none}
.dc-booth-status{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:center;padding:11px 14px;border-left:3px solid var(--hw-ember);border-radius:0 10px 10px 0;background:var(--dc-surface)}
.dc-booth-status>.dc-icon{color:var(--dc-ok)}
.dc-booth-status.is-bad{border-left-color:var(--dc-alert)}
.dc-booth-status.is-bad>.dc-icon{color:var(--dc-alert)}
.dc-booth-status-t{display:flex;flex-direction:column;gap:2px;flex:1 1 200px;min-width:0;font-size:var(--dc-fs-sm)}
.dc-booth-status-t strong{color:var(--dc-text)}
.dc-booth-tray{border-top:1px solid var(--dc-line);background:#271c2c;padding:clamp(14px,2.5vw,26px);display:grid;gap:14px}
.dc-booth-tray-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 12px}
.dc-booth-tray-h h2{font-family:Georgia,"Times New Roman",serif;font-weight:600;font-size:var(--dc-fs-2xl);line-height:1.1;color:var(--dc-text)}
.dc-booth-empty{color:var(--dc-muted);font-size:var(--dc-fs-sm)}
.dc-booth-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:14px}
.dc-booth-print{background:var(--dc-raised);border:1px solid var(--dc-line);border-radius:12px;overflow:hidden;display:flex;flex-direction:column;min-width:0}
.dc-booth-print.is-kept{border-color:var(--dc-brand-line)}
.dc-booth-photo{display:flex;flex-direction:column;gap:8px;align-items:center;padding:12px 12px 0}
.dc-booth-photo img{max-width:100%;max-height:420px;object-fit:contain;border-radius:6px;box-shadow:0 6px 18px #0006}
.dc-booth-dl{display:inline-flex;align-items:center;gap:6px;font-size:var(--dc-fs-sm);font-weight:600;min-height:32px}
.dc-booth-print-b{padding:12px;display:grid;gap:7px;align-content:start;min-width:0}
.dc-booth-print-b h3{margin:0;font-size:var(--dc-fs-md);line-height:1.3;color:var(--dc-text)}
.dc-booth-print-b p{font-size:var(--dc-fs-sm);overflow-wrap:anywhere}
.dc-booth-poem{font-style:italic;color:var(--dc-muted)}
.dc-booth-costume{color:var(--dc-muted)}
.dc-booth-stamp{display:inline-flex;align-items:center;gap:6px;font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-muted)}
.dc-booth-stamp.is-kept{color:var(--dc-brand)}
.dc-booth-older summary{cursor:pointer;padding:6px 0;font-weight:600;font-size:var(--dc-fs-sm);color:var(--dc-text);min-height:32px}
.dc-booth-older[open] summary{margin-bottom:10px}
.dc-booth-foot{color:var(--dc-muted);font-size:var(--dc-fs-xs);padding:0 clamp(14px,2.5vw,26px) 16px;background:#271c2c}
.dc-booth-camera{color:var(--dc-text);background:#281e2e;border:1px solid #a47b89;border-radius:14px;max-width:min(92vw,520px);padding:16px}
/* Scrolling over the camera or its backdrop must not move the page behind it. */
.dc-booth-camera:modal{overscroll-behavior:contain}
.dc-booth-camera::backdrop{background:#160e1dce;overflow:hidden;overscroll-behavior:contain}
.dc-booth-camera h3{margin:0;font-size:var(--dc-fs-lg)}
.dc-booth-camera video{display:block;width:100%;max-height:55vh;background:#141018;margin:10px 0;border-radius:8px}
.dc-booth-camera button{border:1px solid var(--dc-line-strong);border-radius:9px;background:var(--dc-surface);color:var(--dc-text);font:inherit;font-size:var(--dc-fs-sm);font-weight:600;padding:8px 14px;min-height:40px;cursor:pointer}
.dc-booth-camera button:first-child{background:var(--dc-brand);border-color:var(--dc-brand);color:var(--dc-brand-fg)}
.dc-booth-camera button[aria-disabled=true]{opacity:.55;cursor:not-allowed}
@media (min-width:1024px){
 .dc-booth-work{grid-template-columns:minmax(0,1.4fr) minmax(300px,1fr);align-items:start;column-gap:clamp(22px,3vw,40px)}
 .dc-booth-look{flex-basis:100%}
}
@media (max-width:640px){
 .dc-booth-hero{min-height:270px;align-items:flex-end;background-image:linear-gradient(180deg,#2012260a 8%,#201226a6 46%,#201226 82%),var(--hw-art);background-size:cover,cover;background-position:center,center 28%}
 .dc-booth-hero-t{max-width:none}
}
`;
// ../../docs/FACT-LABEL.md?raw
var FACT_LABEL_default = "# dental-crew fact label\n\nDemo only. Not FDA-cleared. Not for clinical decisions.\n\n## Intended use\n\n- It gives findings for a dentist to review.\n- It is a demo. It is not a diagnosis tool.\n- It is not FDA-cleared. No one has asked the FDA to clear it.\n- The user is a dentist. It is not for patients to use alone.\n- Every result ends with: \"For dentist review only. Not a diagnosis. Not medical advice.\"\n\nThe FDA has a test for clinical decision support (CDS) software.\nCDS software that passes all four of its criteria is not a device.\nThe first criterion is that the software does not analyze a medical image.\nThis app analyzes X-rays and dental photos, so it fails that criterion.\nSo the CDS exclusion does not apply, and the FDA says it may be a device.\nSource: [FDA Digital Health Policy Navigator, Step 6](https://www.fda.gov/medical-devices/digital-health-center-excellence/step-6-software-function-intended-provide-clinical-decision-support).\n\n## How it works\n\n- There is no model of its own. There is no trained dental model.\n- The app's backend runs a hidden AI turn on a backend-only agent. The model gets the image by its full path.\n- The agent's own vision model looks at the image.\n- The skill `dental-image-analysis` tells the model what to write.\n- The output is one JSON result (see `docs/CONTRACT.md`) and a short summary.\n- Images go to the model provider Kiro Crew uses for that turn. They leave this machine.\n- Check which provider that is before you use any real image.\n\n## Test data\n\nFrom `test-data/manifest.json` (261 entries: 146 images, 52 annotation files, 18 synthetic files, 45 test fixtures):\n\n| kind | count | source | license |\n|---|---|---|---|\n| Panoramic X-rays (age-labeled, 187-400 px tall) | 17 | Zenodo 16745408 | CC-BY-4.0 |\n| Panoramic X-rays (adult, no labels) | 30 | Zenodo 7812323 (DENTEX validation) | CC-BY-4.0 |\n| Periapical X-rays with bone-level ground truth | 26 | Zenodo 16645076 (DenPAR) | CC-BY-4.0 |\n| Intraoral X-rays (view not given), source boxes (who drew them unknown) | 26 | Zenodo 4907880 | CC-BY-4.0 |\n| Photos, 224 px, source boxes (who drew them unknown) | 32 | Zenodo 4907880 | CC-BY-4.0 |\n| Other X-rays (9 panoramic, 2 periapical) | 11 | Wikimedia Commons | CC0 / CC-BY |\n| Photos (3 gingivitis, 1 mesiodens) | 4 | Wikimedia Commons | CC0 / CC-BY |\n| Bone-level and keypoint annotation files | 52 | Zenodo 16645076 (DenPAR) | CC-BY-4.0 |\n| Synthetic notes and results (perio charts, labs, histories, SOAP notes, biopsies, caries risk, treatment plan) | 18 | made up here | CC0 |\n\nImage licenses: CC-BY-4.0 135, CC0-1.0 7, CC-BY-3.0 2, CC-BY-2.0 2. Source boxes are not expert labels and are not used in any accuracy count.\n\n- All real images are public and de-identified at the source.\n- Photo metadata (EXIF) was stripped.\n- Data v2 images were viewed for burned-in names or dates; files with them were dropped.\n- For most images the only \"truth\" is a caption or a filename label.\n- No real lab results or real clinical notes are included.\n- The app ships no data. The made-up practice used for testing is in `test-data/practice/`.\n\n## Results\n\nFrom `test-data/practice/batch/SUMMARY.md` (one 0.3 run, 15 images; the saved reads are now test data):\n\n| check | result | how strong |\n|---|---|---|\n| JSON passes the contract schema | 15 of 15 | strong |\n| Age range holds the age label | 4 of 4 | weak: ranges are 2-3 years wide |\n| Bone-loss level agrees with DenPAR | 4 of 4 | rough: 3 levels, no tooth match |\n| Photo findings agree with caption | 4 of 4 | weak: caption is the only truth |\n| Findings at `high` confidence | 6 of about 60 | n/a |\n\n- The same model read the ground truth before the final wording was set.\n- So treat these numbers as a smoke test, not an accuracy score.\n\n## Failure modes\n\n1. Small images (under 800 px wide) give only a rough look. All findings are capped at `low`.\n2. Periapical films have no side marker, so teeth often cannot be numbered (`tooth: null`).\n3. A multi-panel figure was first read as one film. The skill now has a rule for this.\n4. A dentist's note can list things the image does not show. The skill must not copy them as findings.\n5. Calculus is hard to tell apart from a filling edge or a bone line. It stays at `low`.\n\n## Not tested\n\n- Healthy controls. Every test image had something to find, so false positives were not measured.\n- Repeatability. Each image was run once.\n- Real patients.\n- Windows.\n";
// ../../test-data/MANIFEST.md?raw
var MANIFEST_default = "# Dental test data manifest\n\nMachine-readable twin: `manifest.json` (same entries). Only CC0 or CC-BY items were copied. All real files are public and de-identified at source. Photos had EXIF/XMP/comments stripped (APP1-15 and COM JPEG segments). All JPEGs were scanned (round-1 review) and contain no metadata segments (APP1/APP2/APP13/COM). Not checked: text burned into pixels, PNG/TIFF. In `manifest.json`, `license` is an SPDX id and `author` holds the credit; in the table below the license column shows `license, author`. Paths are relative to `test-data/`.\n\n## Files\n\n| path | type | source | license | real/synthetic | labels |\n|---|---|---|---|---|---|\n| `xray/panoramic/age_9_5.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 9 y (inferred from filename prefix in source zip); low-res 400px |\n| `xray/panoramic/age_12_1.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 12 y (inferred from filename prefix in source zip); low-res 400px |\n| `xray/panoramic/age_15_1.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 15 y (inferred from filename prefix in source zip); low-res 400px |\n| `xray/panoramic/age_18_1.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 18 y (inferred from filename prefix in source zip); low-res 400px |\n| `xray/panoramic/commons_basic_panoramic_radiograph.jpg` | xray | https://commons.wikimedia.org/wiki/File:Basic_panoramic_radiograph.jpg | CC-BY-3.0, Coronation Dental Specialty Group | real | none (normal adult panoramic, 2843x1384) |\n| `xray/periapical/commons_xray_dental_calculus.jpg` | xray | https://commons.wikimedia.org/wiki/File:X-ray_of_dental_calculus.jpg | CC0-1.0, Jmarchn | real | none (caption: dental calculus) |\n| `xray/periapical/commons_periapical_hyperdense_lesions_1.jpg` | xray | https://commons.wikimedia.org/wiki/File:Periapical_radiopaque-hyperdense_jaw_lesions_1.jpg | CC-BY-4.0, Silva B.S.F. 2017 | real | none (caption: periapical radiopaque-hyperdense jaw lesion) |\n| `xray/periapical/denpar_test_1000.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1000_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1000_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1000_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1007.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1007_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1007_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1007_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1027.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1027_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1027_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1027_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1036.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1036_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1036_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1036_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `photo/commons_gingivitis.jpg` | photo | https://commons.wikimedia.org/wiki/File:Gingivitis.jpg | CC0-1.0 | real | gingivitis (by caption); EXIF stripped |\n| `photo/commons_gingivitis_before.jpg` | photo | https://commons.wikimedia.org/wiki/File:Gingivitis-before.JPG | CC0-1.0 | real | gingivitis, before treatment (by caption); EXIF stripped |\n| `photo/commons_gingivitis_after.jpg` | photo | https://commons.wikimedia.org/wiki/File:Gingivitis-after.JPG | CC0-1.0 | real | gingivitis, after treatment (by caption); EXIF stripped |\n| `photo/commons_intraoral_mesiodens.jpg` | photo | https://commons.wikimedia.org/wiki/File:Intraoral-photograph-showing-conical-mesiodens.jpg | CC-BY-4.0, Singh, Sharma, Sharma | real | conical mesiodens (by caption); EXIF stripped |\n| `result/synthetic_perio_chart_001.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | self-contained values; sites >=5mm = 6, BOP 33.3% |\n| `result/synthetic_lab_panel_001.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | HbA1c flagged H |\n| `note/synthetic_soap_note_001.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | dx: deep caries tooth 36, reversible pulpitis |\n| `note/synthetic_treatment_plan_001.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | 4 chart rows (FDI) |\n\nAttribution (CC-BY):\n- Rasnayaka, Sumudu; Bandara, Dhanushka Leuke; Jayasundara, Amali; Jayasinghe, Ruwan; Wimalasiri, Chathura; Rathnayake, Piumal; Wijerathne, Shamod; Ragel, Roshan; Thambawita, Vajira; Nawinne, Isuru. \"DenPAR: Annotated Intra-Oral Periapical Radiographs Dataset\". Zenodo, 2024. https://zenodo.org/records/16645076 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n- saher, duaa; Saadoon, Bashar. \"Panoramic Dental X-rays for Age Estimation\". Zenodo, 2025. https://zenodo.org/records/16745408 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n- Coronation Dental Specialty Group. \"Basic panoramic radiograph\", [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Basic_panoramic_radiograph.jpg). CC BY 3.0 https://creativecommons.org/licenses/by/3.0/\n- Silva B.S.F. 2017. \"Periapical radiopaque-hyperdense jaw lesions 1\", [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Periapical_radiopaque-hyperdense_jaw_lesions_1.jpg). CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n- Singh, Sharma, Sharma. \"Intraoral photograph showing conical mesiodens\", [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Intraoral-photograph-showing-conical-mesiodens.jpg). CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n\nChanges: subset only; photos metadata-stripped.\n\nVerified pixel sizes: age_* 400x187 (low res); commons_basic_panoramic 2843x1384; periapical commons 1463x980 and 1500x1803; denpar 749x1167, 885x1167, 1171x886 x2; photos 4000x3000, 4608x2016, 4608x1800, 600x322.\n\n## Test practice and fixtures (`practice/`, type `fixture`)\n\nThe app ships empty (0.4). Everything below is for tests, the UI harness and the owner's debug action \"Load test practice\"; it is listed in `manifest.json` with type `fixture`.\n\n| path | what |\n|---|---|\n| `practice/practice.json` | the fake practice: 12 patients, charts, visits, plans, claims, messages, Halloween list, image pairs (all SYNTHETIC) |\n| `practice/batch/` | saved AI reads (AnalysisResult) linked as image results; `SUMMARY.md` is the batch run summary |\n| `practice/claims/`, `practice/halloween/` | a claim packet sample and 3 Halloween sample cards (md + svg) |\n| `practice/mock-images/` | 480 px copies of test images for the UI mock (harness build only) |\n| `practice/fixtures/` | smoke-test image (CC-BY-3.0, see `ATTRIBUTION.md`) and its result |\n| `practice/tests/` | backend test fixtures: frozen 0.2.0 image records, a copy of the 16 runs of a 0.3.4 install |\n\n## Not downloaded / Linked, not copied\n\n| item | link | why |\n|---|---|---|\n| Commons CC BY-SA files (e.g. \"Orthopantomogram of moderate crowding\", \"Abscessed tooth periapical radiograph\", \"Dental Caries Cavity 1/2\", \"Gummy Smile Woman\") | https://commons.wikimedia.org/wiki/Category:Dental_radiographs | BY-SA is not CC0/CC-BY per plan rule 2 |\n| DENTEX 2023 (panoramic, caries/lesion boxes) | https://zenodo.org/records/7812323 | CC-BY-4.0, but 11 GB; only a few files wanted, no cheap subset path found. Candidate to add later |\n| STS-Tooth | https://zenodo.org/records/10597292 | CC-BY-4.0, 32 GB, too big |\n| Zenodo Dental Caries Dataset | https://zenodo.org/records/4907880 | CC-BY-4.0, 106 MB single zip, no label format checked; not needed for the size goal |\n| Zenodo \"Dataset of dental radiographs for periapical lesions\" | https://zenodo.org/records/13772918 | CC-BY-4.0, 918 MB zip |\n| Zenodo 15487430 panoramic condition detection | https://zenodo.org/records/15487430 | CC-BY-4.0, 1.4 GB |\n| BoneLoss-PAN769 | https://zenodo.org/records/21939261 | restricted access (needs request) |\n| Tufts Dental Database | https://tdd.ece.tufts.edu/ | not retrieved; terms not verified as CC0/CC-BY, site may need a form. Not checked in detail |\n| Kaggle/Mendeley/Figshare/PhysioNet dental sets | n/a | Kaggle needs login; the others were not searched in the time. Not checked |\n| Real dental lab results / clinical notes | n/a | No open de-identified set found. Synthetic samples written instead |\n\n## Synthetic data\n\n`result/*` and `note/*` are SYNTHETIC, invented here, marked inside each file. No real person. Formats: FDI tooth numbers, 6-site perio probing, LOINC-coded lab rows, SOAP note, chart/treatment-plan table.\n\n## Open Dental notes\n\n- Source: https://github.com/OpenDental/opendental (GPL-2.0, per GitHub license metadata). Not copied here: GPL fails the CC0/CC-BY rule.\n- Open Dental stores data in MySQL/MariaDB. Core tables from memory (not verified here): `patient`, `procedurelog` (tooth number, surface, status), `toothinitial` (chart state), `perioexam`/`periomeasure` (probing depths), `appointment`, `commlog` and `procnote` (free-text notes), `document` (image files).\n- It ships a demo/sample database with fake patients (documented on opendental.com). I did not download it and did not verify its contents or license. Use it, if wanted, as a local format reference, not as redistributed test data.\n- Tooth numbering: US 1-32 by default, FDI optional. Our synthetic files use FDI.\n- The synthetic note/chart/perio files above mirror those table shapes (tooth, surface, procedure, status; per-site probing depth; note text).\n\n## Data v2 additions (branch data-v2)\n\nAll v2 images were viewed by eye on contact sheets. Dropped: 7 high-res panoramics from Zenodo 16745408 (patient name and date burned into the pixels), 1 DENTEX image (scan artifact), 1 Commons panoramic (small burned-in text). Every v2 image was decoded, copied to a fresh image (no EXIF, XMP, ICC, comments or PNG text chunks) and re-encoded as JPEG quality 88; images over 2048 px were resized. No DICOM. DenPAR annotation JSON files are copied unchanged (keys: Image_id, bboxes, CEJ_Points, Apex_Points, Bone_Lines).\n\n\n### v2 files\n\n| path | type | source | license | real/synthetic | labels |\n|---|---|---|---|---|---|\n| `xray/panoramic/age_9_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 9 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_10_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 10 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_11_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 11 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_12_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 12 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_13_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 13 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_14_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 14 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_15_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 15 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_16_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 16 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_17_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 17 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_19_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 19 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_13_18.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 13 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_10_0.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 10 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/age_18_22.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 18 y (inferred from filename prefix in source zip); view: panoramic |\n| `xray/panoramic/dentex_val_0.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_0; no labels in this zip |\n| `xray/panoramic/dentex_val_1.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_1; no labels in this zip |\n| `xray/panoramic/dentex_val_10.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_10; no labels in this zip |\n| `xray/panoramic/dentex_val_11.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_11; no labels in this zip |\n| `xray/panoramic/dentex_val_12.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_12; no labels in this zip |\n| `xray/panoramic/dentex_val_13.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_13; no labels in this zip |\n| `xray/panoramic/dentex_val_14.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_14; no labels in this zip |\n| `xray/panoramic/dentex_val_15.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_15; no labels in this zip |\n| `xray/panoramic/dentex_val_16.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_16; no labels in this zip |\n| `xray/panoramic/dentex_val_17.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_17; no labels in this zip |\n| `xray/panoramic/dentex_val_18.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_18; no labels in this zip |\n| `xray/panoramic/dentex_val_19.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_19; no labels in this zip |\n| `xray/panoramic/dentex_val_2.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_2; no labels in this zip |\n| `xray/panoramic/dentex_val_20.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_20; no labels in this zip |\n| `xray/panoramic/dentex_val_21.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_21; no labels in this zip |\n| `xray/panoramic/dentex_val_22.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_22; no labels in this zip |\n| `xray/panoramic/dentex_val_23.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_23; no labels in this zip |\n| `xray/panoramic/dentex_val_24.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_24; no labels in this zip |\n| `xray/panoramic/dentex_val_25.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_25; no labels in this zip |\n| `xray/panoramic/dentex_val_26.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_26; no labels in this zip |\n| `xray/panoramic/dentex_val_27.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_27; no labels in this zip |\n| `xray/panoramic/dentex_val_28.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_28; no labels in this zip |\n| `xray/panoramic/dentex_val_29.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_29; no labels in this zip |\n| `xray/panoramic/dentex_val_30.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_30; no labels in this zip |\n| `xray/panoramic/dentex_val_31.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_31; no labels in this zip |\n| `xray/panoramic/dentex_val_32.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_32; no labels in this zip |\n| `xray/panoramic/dentex_val_33.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_33; no labels in this zip |\n| `xray/panoramic/dentex_val_34.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_34; no labels in this zip |\n| `xray/panoramic/dentex_val_35.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_35; no labels in this zip |\n| `xray/panoramic/dentex_val_36.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_36; no labels in this zip |\n| `xray/periapical/denpar_annotations/denpar_test_301_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_301_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_301.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_301_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1242_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1242_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1242.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1242_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_458_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_458_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_458.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_458_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_851_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_851_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_851.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_851_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1079_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1079_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1079.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1079_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_109_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_109_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_109.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_109_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_641_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_641_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_641.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_641_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1140_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1140_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1140.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1140_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_394_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_394_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_394.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_394_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_716_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_716_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_716.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_716_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1082_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1082_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1082.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1082_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_583_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_583_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_583.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_583_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_152_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_152_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_152.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_152_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_107_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_107_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_107.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_107_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1121_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1121_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1121.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1121_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_5_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_5_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_5.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_5_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_474_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_474_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_474.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_474_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1088_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1088_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1088.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1088_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_178_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_178_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_178.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_178_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_1137_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_1137_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_1137.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1137_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_666_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_666_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_666.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_666_*.json |\n| `xray/periapical/denpar_annotations/denpar_test_483_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |\n| `xray/periapical/denpar_annotations/denpar_test_483_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |\n| `xray/periapical/denpar_test_483.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_483_*.json |\n| `xray/intraoral/caries_xray_133.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_927.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_652.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_199.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_301.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_718.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_715.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_669.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_136.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_663.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_672.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (693,147,738,233); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_479.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_123.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_299.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_120.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (234,55,343,190); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_643.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (269,86,362,236); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_957.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_209.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_369.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_502.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (279,225,375,330); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_220.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (132,14,219,52); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_626.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_193.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (344,102,446,209); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_657.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (351,83,425,152); 0 tooth box(es) |\n| `xray/intraoral/caries_xray_388.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `xray/intraoral/caries_xray_646.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |\n| `photo/caries_photo_9.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 9 cavity box(es) xmin,ymin,xmax,ymax px: (34,147,58,163) (23,123,33,137) (68,125,82,140) (77,135,96,159) (98,124,116,142) (119,154,135,170) (144,131,153,144) (112,73,118,83) (14,134,24,144); 10 tooth box(es) |\n| `photo/caries_photo_30.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (72,113,84,143) (118,122,127,147) (170,69,177,79) (103,71,114,92); 10 tooth box(es) |\n| `photo/caries_photo_21.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (100,78,112,102) (166,80,177,98) (190,142,206,164) (184,116,189,131); 10 tooth box(es) |\n| `photo/caries_photo_77.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (122,120,135,142) (97,157,128,174) (160,119,171,146) (108,60,121,82); 0 tooth box(es) |\n| `photo/caries_photo_76.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 5 cavity box(es) xmin,ymin,xmax,ymax px: (80,113,94,145) (120,113,129,135) (39,123,53,145) (164,113,173,139) (156,50,173,77); 0 tooth box(es) |\n| `photo/caries_photo_83.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (71,135,82,156); 0 tooth box(es) |\n| `photo/caries_photo_31.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 7 cavity box(es) xmin,ymin,xmax,ymax px: (1,71,11,98) (42,122,51,144) (82,122,92,139) (122,113,131,135) (166,113,172,138) (159,61,169,79) (94,69,106,97); 10 tooth box(es) |\n| `photo/caries_photo_52.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 3 cavity box(es) xmin,ymin,xmax,ymax px: (167,78,177,98) (117,133,124,156) (73,131,86,152); 0 tooth box(es) |\n| `photo/caries_photo_20.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (48,64,55,90) (37,116,41,135) (76,119,83,138) (112,114,119,141) (147,121,152,141) (184,128,194,148); 10 tooth box(es) |\n| `photo/caries_photo_73.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (119,118,130,148); 0 tooth box(es) |\n| `photo/caries_photo_17.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (109,62,116,71) (168,71,176,89) (22,122,33,137) (32,147,52,164) (69,121,99,157) (112,149,133,171); 10 tooth box(es) |\n| `photo/caries_photo_75.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (115,122,131,145) (101,69,113,90) (168,67,182,82) (72,117,83,133); 0 tooth box(es) |\n| `photo/caries_photo_16.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 5 cavity box(es) xmin,ymin,xmax,ymax px: (34,125,44,138) (78,123,84,141) (105,124,112,141) (145,131,155,143) (185,133,195,148); 10 tooth box(es) |\n| `photo/caries_photo_33.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (173,131,187,149) (130,128,140,143) (84,134,98,145) (39,135,50,144); 9 tooth box(es) |\n| `photo/caries_photo_67.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 2 cavity box(es) xmin,ymin,xmax,ymax px: (84,117,93,144) (69,40,96,53); 0 tooth box(es) |\n| `photo/caries_photo_71.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 5 cavity box(es) xmin,ymin,xmax,ymax px: (63,128,74,146) (101,122,110,141) (102,75,114,100) (170,72,179,93) (120,55,162,73); 0 tooth box(es) |\n| `photo/caries_photo_59.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 8 cavity box(es) xmin,ymin,xmax,ymax px: (42,70,60,106) (54,121,62,155) (125,71,150,84) (80,135,94,162) (191,71,207,88) (120,142,130,167) (152,143,160,166) (188,144,196,168); 0 tooth box(es) |\n| `photo/caries_photo_46.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (108,83,117,106) (127,57,160,76) (171,79,184,100) (61,120,75,138); 0 tooth box(es) |\n| `photo/caries_photo_63.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (51,124,67,147); 0 tooth box(es) |\n| `photo/caries_photo_62.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (14,124,33,143) (31,138,52,164) (63,118,104,155) (111,147,132,172) (107,60,118,82) (46,62,56,82); 0 tooth box(es) |\n| `photo/caries_photo_51.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 3 cavity box(es) xmin,ymin,xmax,ymax px: (127,129,138,154) (161,72,171,89) (169,137,177,160); 0 tooth box(es) |\n| `photo/caries_photo_44.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (43,51,51,74) (105,61,111,89) (165,55,173,66) (46,111,51,135) (83,111,92,134) (118,121,128,142); 9 tooth box(es) |\n| `photo/caries_photo_38.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (30,132,43,155) (71,133,83,156) (107,130,117,157) (181,147,193,166); 10 tooth box(es) |\n| `photo/caries_photo_90.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 3 cavity box(es) xmin,ymin,xmax,ymax px: (93,127,103,143) (129,127,143,147) (165,136,176,158); 0 tooth box(es) |\n| `photo/caries_photo_7.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (72,126,85,148) (116,129,128,157) (167,78,178,97) (105,79,113,101) (162,125,168,148) (46,67,58,85); 10 tooth box(es) |\n| `photo/caries_photo_19.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (38,60,46,89) (56,124,65,147) (136,120,142,148) (95,128,102,142); 10 tooth box(es) |\n| `photo/caries_photo_42.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (75,128,87,148) (105,88,112,103) (117,130,127,147) (162,133,170,151); 10 tooth box(es) |\n| `photo/caries_photo_27.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (47,79,56,95) (110,87,119,107) (49,122,56,140) (84,124,93,148) (123,130,130,156) (164,131,172,152); 9 tooth box(es) |\n| `photo/caries_photo_4.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 7 cavity box(es) xmin,ymin,xmax,ymax px: (44,69,53,95) (108,78,117,96) (171,71,183,94) (78,126,84,149) (40,133,47,150) (114,136,122,155) (191,145,201,157); 10 tooth box(es) |\n| `photo/caries_photo_68.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 7 cavity box(es) xmin,ymin,xmax,ymax px: (14,131,25,151) (42,130,59,157) (76,131,97,158) (122,127,139,151) (157,125,173,149) (106,83,118,105) (35,84,54,107); 0 tooth box(es) |\n| `photo/caries_photo_60.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 11 cavity box(es) xmin,ymin,xmax,ymax px: (27,139,61,176) (61,126,78,157) (79,164,113,195) (101,128,119,157) (119,163,147,185) (144,132,154,158) (24,20,107,45) (7,177,63,213) (171,185,198,205) (118,203,160,219) (127,17,177,32); 0 tooth box(es) |\n| `photo/caries_photo_29.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 8 cavity box(es) xmin,ymin,xmax,ymax px: (32,126,43,145) (70,132,80,147) (179,137,185,152) (108,127,118,152) (144,135,153,157) (6,153,18,168) (45,161,62,170) (87,163,104,171); 10 tooth box(es) |\n| `xray/panoramic/commons_cleidocranial_dysplasia_teeth.jpg` | xray | https://commons.wikimedia.org/wiki/File:Cleidocranial_dysplasia_teeth.jpg | CC-BY-2.0 | real | view: panoramic; caption: Panoramic view of the jaws showing multiple unerupted supernumerary teeth mimicking premolar, missing gonial angles and underdeveloped maxillary sinuses. |\n| `xray/panoramic/commons_dental_panorama_x_ray.jpg` | xray | https://commons.wikimedia.org/wiki/File:Dental_Panorama_X-ray.jpg | CC-BY-4.0 | real | view: panoramic; caption: Dental panoramic x-ray of an adult man (21 years of age). All four (4) third molars (also known as wisdom teeth) have been removed |\n| `xray/panoramic/commons_idealpano.jpg` | xray | https://commons.wikimedia.org/wiki/File:Idealpano.png | CC0-1.0 | real | view: panoramic; caption: Panoramic x-ray of the full permanent dentition, in very good condition. 19-year-old European male. He wears orthodontic retainers. |\n| `xray/panoramic/commons_opg_bild.jpg` | xray | https://commons.wikimedia.org/wiki/File:OPG-Bild.jpg | CC0-1.0 | real | view: panoramic; caption: OPG-Bild (Orthopantomogramm; siehe Orthopantomographie) |\n| `xray/panoramic/commons_opg_2015_02_04.jpg` | xray | https://commons.wikimedia.org/wiki/File:Opg-2015-02-04.jpg | CC0-1.0 | real | view: panoramic; caption: An Orthopantomogram of an 24-year old patient. |\n| `xray/panoramic/commons_panoramic_radiograph_depicting_transmigrant_maxill.jpg` | xray | https://commons.wikimedia.org/wiki/File:Panoramic-radiograph-depicting-transmigrant-maxillary-right-canine-case-20-with-overretained-deciduous-right-maxillary-c.jpg | CC-BY-4.0 | real | view: panoramic; caption: Panoramic radiograph depicting transmigrant maxillary right canine (case 20) with overretained deciduous right maxillary canine. |\n| `xray/panoramic/commons_panoramicrxhoriz.jpg` | xray | https://commons.wikimedia.org/wiki/File:PanoramicRXhoriz.jpg | CC-BY-3.0 | real | view: panoramic; caption: Radiografía Panorámica, observe la pieza 48 (abajo la última de la izquierda) invertida retenida. Se realizó la cirugía y se extrajo exitosamente. |\n| `xray/panoramic/commons_panorex_radiograph_from_a_patient_with_dentinogene.jpg` | xray | https://commons.wikimedia.org/wiki/File:Panorex_radiograph_from_a_patient_with_dentinogenesis_imperfecta.jpg | CC-BY-2.0 | real | view: panoramic; caption: Panorex radiograph from a patient with dentinogenesis imperfecta |\n| `note/synthetic_medical_history_002.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | diabetes type 2, HbA1c 8.1, penicillin allergy; pairs with synthetic_perio_chart_002 and synthetic_hba1c_002 |\n| `note/synthetic_medication_list_003.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | anticoagulated (warfarin), INR 2.6; pairs with synthetic_inr_003 |\n| `note/synthetic_medical_history_004.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | oral bisphosphonate 6 y (MRONJ risk) |\n| `note/synthetic_medical_history_005.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | child 9 y, mild asthma; mixed dentition age; pairs with synthetic_caries_risk_005 |\n| `note/synthetic_soap_note_006.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | perio re-eval: stage III grade B periodontitis, improving |\n| `result/synthetic_hba1c_002.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | HbA1c 8.1 % flagged H, fasting glucose 162 H |\n| `result/synthetic_inr_003.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | INR 2.6 on warfarin (in target range), PT 29.8 H |\n| `result/synthetic_cbc_007.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | CBC all within range (pre-implant) |\n| `result/synthetic_inr_008.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | INR 1.0 normal, not anticoagulated |\n| `result/synthetic_biopsy_009.md` | result | none (generated in this folder) | CC0-1.0 | synthetic | biopsy: leukoplakia lateral tongue, mild epithelial dysplasia, no carcinoma |\n| `result/synthetic_biopsy_010.md` | result | none (generated in this folder) | CC0-1.0 | synthetic | biopsy: irritation fibroma buccal mucosa, benign |\n| `result/synthetic_perio_chart_002.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | periodontitis pattern; sites >=5mm = 67, BOP 47.6% |\n| `result/synthetic_caries_risk_005.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | caries risk moderate (child 9 y) |\n| `result/synthetic_caries_risk_011.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | caries risk high (teen 16 y, braces) |\n\n### v2 credits (CC-BY and CC0)\n\nChanges for every image below: resized to at most 2048 px long side where larger, metadata removed, re-encoded as JPEG. Annotation JSON: unchanged copy.\n\n| files | author / credit | license | changes |\n|---|---|---|---|\n| 13 files, e.g. `xray/panoramic/age_9_2.jpg` | saher, duaa; Saadoon, Bashar. \"Panoramic Dental X-rays for Age Estimation\". Zenodo, 2025. https://zenodo.org/records/16745408 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |\n| 30 files, e.g. `xray/panoramic/dentex_val_0.jpg` | Er, Sezgin et al. \"DENTEX CHALLENGE 2023\". Zenodo, 2023. https://zenodo.org/records/7812323 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |\n| 66 files, e.g. `xray/periapical/denpar_annotations/denpar_test_301_bone_level.json` | Rasnayaka, Sumudu; Bandara, Dhanushka Leuke; Jayasundara, Amali; Jayasinghe, Ruwan; Wimalasiri, Chathura; Rathnayake, Piumal; Wijerathne, Shamod; Ragel, Roshan; Thambawita, Vajira; Nawinne, Isuru. \"DenPAR: Annotated Intra-Oral Periapical Radiographs Dataset\". Zenodo, 2024. https://zenodo.org/records/16645076 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |\n| 58 files, e.g. `xray/intraoral/caries_xray_133.jpg` | Rashid, Umer. \"Dental Caries Dataset\". Zenodo, 2021. https://zenodo.org/records/4907880 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_cleidocranial_dysplasia_teeth.jpg` | Garg RK, Agrawal P. Clinical spectrum of cleidocranial dysplasia: a case report. Cases Journal 2008;1:377. doi:10.1186/1757-1626-1-377. \"Cleidocranial dysplasia teeth.jpg\" (Wikimedia Commons). License: CC BY 2.0 https://creativecommons.org/licenses/by/2.0/ | CC-BY-2.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_dental_panorama_x_ray.jpg` | Farhang Amini. \"Dental Panorama X-ray.jpg\" (Wikimedia Commons). License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_idealpano.jpg` | Roquex. \"Idealpano.png\" (Wikimedia Commons). License: CC0 | CC0-1.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_opg_bild.jpg` | Vater von Benutzer:Sloyment. \"OPG-Bild.jpg\" (Wikimedia Commons). License: CC0 | CC0-1.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_opg_2015_02_04.jpg` | MartinThoma. \"Opg-2015-02-04.jpg\" (Wikimedia Commons). License: CC0 | CC0-1.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_panoramic_radiograph_depicting_transmigrant_maxill.jpg` | Gaurav Sharma, Archna Nagpal. \"Panoramic-radiograph-depicting-transmigrant-maxillary-right-canine-case-20-with-overretained-deciduous-right-maxillary-c.jpg\" (Wikimedia Commons). License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_panoramicrxhoriz.jpg` | DrShay. \"PanoramicRXhoriz.jpg\" (Wikimedia Commons). License: CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ | CC-BY-3.0 | resized, metadata removed, re-encoded JPEG |\n| `xray/panoramic/commons_panorex_radiograph_from_a_patient_with_dentinogene.jpg` | Zhang X, Chen L, Liu J, Zhao Z, Qu E, Wang X, Chang W, Xu C, Wang QK, Liu M. \"A novel DSPP mutation is associated with type II dentinogenesis imperfecta in a Chinese family.\" BMC Medical Genetics 2007, 8:52 (https://doi.org/10.1186/1471-2350-8-52). \"Panorex radiograph from a patient with dentinogenesis imperfecta.jpg\" (Wikimedia Commons). License: CC BY 2.0 https://creativecommons.org/licenses/by/2.0/ | CC-BY-2.0 | resized, metadata removed, re-encoded JPEG |\n\n### Linked only in v2 (nothing copied)\n\n| set | link | why |\n|---|---|---|\n| Commons BY-SA dental files (67 found in search) | https://commons.wikimedia.org/wiki/Category:Dental_radiographs | CC BY-SA: share-alike, fails the CC0/CC-BY rule |\n| Commons \"Public domain\" tagged dental files (127 found) | https://commons.wikimedia.org/wiki/Category:Dental_radiographs | PD tags are not CC0; rule allows only CC0 or CC-BY |\n| Commons \"Ortopantomografía.jpg\" | https://commons.wikimedia.org/wiki/File:Ortopantomograf%C3%ADa.jpg | CC BY 2.5 es (ported licence), skipped for a clean SPDX id |\n| Zenodo 15487430 panoramic YOLO set | https://zenodo.org/records/15487430 | CC-BY-4.0 but one 1.4 GB zip; not needed |\n| Zenodo 13772918 periapical lesions | https://zenodo.org/records/13772918 | CC-BY-4.0 but one 918 MB zip; not needed |\n| DENTEX training data (labeled) | https://zenodo.org/records/7812323 | CC-BY-4.0 but 10.9 GB; only the 150 MB unlabeled validation zip was used |\n| Tufts Dental Database | https://tdd.ece.tufts.edu/ | custom use terms and a request form, not CC |\n| Kaggle dental sets | https://www.kaggle.com/ | need a login |\n| Mendeley / Figshare dental sets | n/a | not checked in the time box |\n\nBitewing: no CC0/CC-BY file that is clearly a bitewing was found. `xray/intraoral/caries_xray_*` are intraoral crops; the source does not say bitewing or periapical.\n\n### v2 synthetic files\n\nEach file's first line says SYNTHETIC. Names follow `practice/practice.json` (made-up, marked SYNTHETIC). IDs are SYN-01xx. No date of birth, MRN, SSN, CDT or billing codes. Values are in normal ranges except where the case needs them (HbA1c 8.1, INR 2.6 on warfarin, dysplasia biopsy, high caries risk).\n\n";
// src/look-console.ts
var css$4 = `
/* --- Console: tokens --- */
.dc-root[data-look=console]{
 --cs-din:"DIN Alternate","D-DIN","DIN Pro","DIN Next LT Pro","DIN 2014",Bahnschrift,"Segoe UI",system-ui,-apple-system,sans-serif;
 --cs-cond:"DIN Condensed","D-DIN Condensed","DIN Pro Condensed","Bahnschrift Condensed","Arial Narrow",var(--cs-din);
 --dc-font:system-ui,-apple-system,"SF Pro Text","Segoe UI Variable Text","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
 --dc-num:"Atkinson Hyperlegible Mono","SF Mono",ui-monospace,Menlo,Consolas,monospace;
 --dc-r-sm:1px;--dc-r-md:2px;--dc-r-lg:2px;--dc-shadow-sm:none;--dc-shadow-md:none;
 --dc-fs-xs:.75rem;--dc-fs-sm:.8125rem;--dc-fs-md:.875rem;--dc-fs-lg:1rem;--dc-fs-xl:1.1875rem;--dc-fs-2xl:2rem;
 --cs-micro:.6875rem;
 --dc-pad:clamp(10px,1.6vw,20px);
 --dc-rail-r:0px;--dc-rail-bar:none;--dc-rail-me-r:0px;
 --cs-tk:var(--cs-tick);
 --cs-ticks:linear-gradient(currentColor,currentColor) 0 0/10px 2px no-repeat,linear-gradient(currentColor,currentColor) 0 0/2px 10px no-repeat,
  linear-gradient(currentColor,currentColor) 100% 0/10px 2px no-repeat,linear-gradient(currentColor,currentColor) 100% 0/2px 10px no-repeat,
  linear-gradient(currentColor,currentColor) 0 100%/10px 2px no-repeat,linear-gradient(currentColor,currentColor) 0 100%/2px 10px no-repeat,
  linear-gradient(currentColor,currentColor) 100% 100%/10px 2px no-repeat,linear-gradient(currentColor,currentColor) 100% 100%/2px 10px no-repeat;
 line-height:1.45;
 background-color:var(--dc-bg);
 background-image:linear-gradient(var(--cs-grid-major) 1px,transparent 1px),linear-gradient(90deg,var(--cs-grid-major) 1px,transparent 1px),
  linear-gradient(var(--cs-grid) 1px,transparent 1px),linear-gradient(90deg,var(--cs-grid) 1px,transparent 1px);
 background-size:120px 120px,120px 120px,24px 24px,24px 24px;
 /* The thumb is a control: muted text color gives it 3:1 or more on the page in both themes (line-strong was 2:1). */
 scrollbar-color:var(--dc-muted) transparent}
/* Light: clinical white equipment. */
.dc-root[data-look=console]:not(.dc-dark){
 --dc-bg:#e2e7eb;--dc-surface:#ffffff;--dc-sunk:#eff2f5;--dc-raised:#ffffff;--dc-hover:#e9eef2;
 --dc-line:#d5dce2;--dc-line-strong:#a3afb9;--dc-text:#0a1117;--dc-body:#1e2932;--dc-muted:#4f5d69;
 --dc-brand:#006f7f;--dc-brand-strong:#005966;--dc-brand-fg:#ffffff;--dc-brand-soft:#e0f3f5;--dc-brand-line:#86ccd5;
 --dc-ai:#9c1b9a;--dc-ai-bg:#fbeaf9;--dc-ai-line:#dba3d9;
 --dc-alert:#c21c1c;--dc-alert-bg:#fdeceb;--dc-alert-line:#eeaaa6;
 --dc-warn:#8f5200;--dc-warn-bg:#fff3dc;--dc-warn-line:#e3bd72;
 --dc-ok:#06703a;--dc-ok-bg:#e4f5ea;--dc-ok-line:#8fcfa8;
 --dc-done:#3045c4;--dc-done-bg:#ebeefd;--dc-done-line:#aab4f0;
 --dc-info:#0a5cad;--dc-info-bg:#e5f0fb;--dc-info-line:#98c0ea;
 --dc-treat:#b33b0a;--dc-treat-bg:#fff0e6;--dc-treat-line:#efb999;
 --dc-p-teal:#00808f;--dc-p-violet:#8a3fd6;--dc-p-amber:#b06200;--dc-p-grey:#66727d;
 --dc-demo-bg:#fff2cf;--dc-demo-fg:#4f3900;--dc-demo-line:#dcb862;
 --dc-viewer:#05080a;--dc-viewer-2:#121a20;--dc-viewer-line:#2a3640;--dc-viewer-text:#dde7ee;
 --dc-shadow-lg:0 0 0 1px rgb(10 25 40 / .08),0 3px 0 rgb(10 25 40 / .1);
 --cs-grid:rgb(20 50 75 / .045);--cs-grid-major:rgb(20 50 75 / .08);
 --cs-bezel:#f6f8fa;--cs-plate:linear-gradient(#ffffff,#edf1f4);--cs-hl:#ffffff;
 --cs-edge:#7d8b97;--cs-edge-2:#b3bec7;--cs-mod-edge:#c3cdd5;--cs-tick:#2b3843;--cs-strip:#f2f5f7;--cs-rule:#9aa7b2;
 --cs-well:#e3e8ec;--cs-well-shade:rgb(20 40 60 / .12);--cs-slot:#f6f8fa;--cs-field:#fbfcfd;--cs-field-shade:rgb(20 40 60 / .07);
 --cs-key:linear-gradient(#ffffff,#edf1f4);--cs-key-hi:linear-gradient(#ffffff,#e3e9ee);--cs-key-on:linear-gradient(#e9eef2,#f3f6f8);
 --cs-key-edge:#7d8b97;--cs-key-edge-hi:#5f6d79;
 --cs-bevel:inset 0 1px 0 #ffffff,inset 0 -2px 0 rgb(20 40 60 / .09);--cs-press:inset 0 2px 3px rgb(20 40 60 / .2);--cs-press-soft:inset 0 1px 2px rgb(20 40 60 / .16);
 --cs-key-lit:linear-gradient(#007b8a,#00687a);--cs-key-lit-hi:linear-gradient(#007180,#005c69);--cs-lit-edge:#005561;
 --cs-key-ai:linear-gradient(#ad2aab,#8f168d);--cs-key-ai-hi:linear-gradient(#a0229e,#801280);--cs-ai-edge:#6f0f6d;--cs-ai-fg:#ffffff;
 --cs-bevel-lit:inset 0 1px 0 rgb(255 255 255 / .28),inset 0 -2px 0 rgb(0 0 0 / .22);
 --cs-led-off:#c3ccd3;--cs-glow:0px;--cs-seg-off:#dfe5ea;--cs-zebra:#f7f9fa;--cs-row-hi:#e4f2f4;
 --cs-caution:rgb(150 105 0 / .38);--cs-finder:rgb(80 220 235 / .85)}
/* Dark: the graphite instrument panel. */
.dc-root.dc-dark[data-look=console]{
 --dc-bg:#090d11;--dc-surface:#11171d;--dc-sunk:#0b1014;--dc-raised:#161e25;--dc-hover:#1a232b;
 --dc-line:#212b34;--dc-line-strong:#3a4855;--dc-text:#e9f0f4;--dc-body:#c1ccd4;--dc-muted:#8594a1;
 --dc-brand:#38d6e6;--dc-brand-strong:#79ecf5;--dc-brand-fg:#02161a;--dc-brand-soft:#0a272c;--dc-brand-line:#1a5961;
 --dc-ai:#ee80e6;--dc-ai-bg:#26122a;--dc-ai-line:#6a2e68;
 --dc-alert:#ff6259;--dc-alert-bg:#2b1112;--dc-alert-line:#7a2b28;
 --dc-warn:#f5b13c;--dc-warn-bg:#271d0a;--dc-warn-line:#6b5019;
 --dc-ok:#4fd98c;--dc-ok-bg:#0c2317;--dc-ok-line:#215c3c;
 --dc-done:#8ea2ff;--dc-done-bg:#141a36;--dc-done-line:#34448a;
 --dc-info:#63b3ff;--dc-info-bg:#0c1e31;--dc-info-line:#224c75;
 --dc-treat:#ff8a4f;--dc-treat-bg:#2b150a;--dc-treat-line:#74371b;
 --dc-p-teal:#2fc6d6;--dc-p-violet:#b48cff;--dc-p-amber:#f0a73a;--dc-p-grey:#7d8b97;
 --dc-demo-bg:#15120a;--dc-demo-fg:#f2c66b;--dc-demo-line:#4a3a17;
 --dc-viewer:#000000;--dc-viewer-2:#0e1418;--dc-viewer-line:#24303a;--dc-viewer-text:#dbe6ee;
 --dc-shadow-lg:0 0 0 1px #000000,0 16px 36px -8px rgb(0 0 0 / .75);
 --cs-grid:rgb(130 175 205 / .035);--cs-grid-major:rgb(130 175 205 / .07);
 --cs-bezel:#0d1216;--cs-plate:linear-gradient(#182028,#11171d);--cs-hl:rgb(255 255 255 / .04);
 --cs-edge:#5b6b78;--cs-edge-2:#2c3843;--cs-mod-edge:#25303a;--cs-tick:#6f8291;--cs-strip:#0d1318;--cs-rule:#33414d;
 --cs-well:#06090c;--cs-well-shade:rgb(0 0 0 / .55);--cs-slot:#0d1317;--cs-field:#080c0f;--cs-field-shade:rgb(0 0 0 / .45);
 --cs-key:linear-gradient(#232c34,#1a2128);--cs-key-hi:linear-gradient(#2b3640,#1f2830);--cs-key-on:linear-gradient(#141a20,#181f26);
 --cs-key-edge:#5b6b78;--cs-key-edge-hi:#7c8d9b;
 --cs-bevel:inset 0 1px 0 rgb(255 255 255 / .07),inset 0 -2px 0 rgb(0 0 0 / .4);--cs-press:inset 0 2px 4px rgb(0 0 0 / .6);--cs-press-soft:inset 0 1px 3px rgb(0 0 0 / .55);
 --cs-key-lit:linear-gradient(#5ee6f2,#2cc8da);--cs-key-lit-hi:linear-gradient(#7aedf6,#3ad3e3);--cs-lit-edge:#8ff3fa;
 --cs-key-ai:linear-gradient(#f39cec,#dd6fd5);--cs-key-ai-hi:linear-gradient(#f6b0f0,#e47fdc);--cs-ai-edge:#f7b8f2;--cs-ai-fg:#2a0628;
 --cs-bevel-lit:inset 0 1px 0 rgb(255 255 255 / .45),inset 0 -2px 0 rgb(0 0 0 / .22);
 --cs-led-off:#2c3742;--cs-glow:6px;--cs-seg-off:#1d262e;--cs-zebra:#131a20;--cs-row-hi:#132329;
 --cs-caution:rgb(242 198 107 / .42);--cs-finder:rgb(56 214 230 / .8)}
/* The Halloween booth keeps its own colors, so the key and well tones follow them there. */
.dc-root[data-look=console] .dc-booth{
 --cs-key:linear-gradient(var(--dc-raised),var(--dc-surface));--cs-key-hi:linear-gradient(var(--dc-hover),var(--dc-raised));--cs-key-on:var(--dc-sunk);
 --cs-key-edge:var(--dc-line-strong);--cs-key-edge-hi:var(--dc-muted);--cs-edge:var(--dc-line-strong);--cs-edge-2:var(--dc-line);--cs-mod-edge:var(--dc-line);
 --cs-tick:var(--dc-line-strong);--cs-tk:var(--dc-line-strong);--cs-strip:var(--dc-sunk);--cs-well:var(--dc-sunk);--cs-slot:var(--dc-sunk);
 --cs-field:var(--dc-sunk);--cs-field-shade:rgb(0 0 0 / .3);--cs-well-shade:rgb(0 0 0 / .4);--cs-zebra:var(--dc-sunk);--cs-row-hi:var(--dc-hover);
 --cs-bevel:inset 0 1px 0 rgb(255 255 255 / .06),inset 0 -2px 0 rgb(0 0 0 / .35);--cs-press:inset 0 2px 4px rgb(0 0 0 / .5);--cs-press-soft:inset 0 1px 3px rgb(0 0 0 / .45);
 --cs-key-lit:var(--dc-brand);--cs-key-lit-hi:var(--dc-brand-strong);--cs-lit-edge:var(--dc-brand);--cs-bevel-lit:inset 0 -2px 0 rgb(0 0 0 / .2);
 --cs-led-off:var(--dc-line);--cs-glow:0px;--cs-seg-off:var(--dc-line)}

/* --- type: DIN for labels and names, mono for data, the system face for reading --- */
.dc-root:where([data-look=console]) :focus-visible{border-radius:0}
/* Keys inside scrolling strips draw their focus ring inside the key, where the strip cannot clip it. */
:where(.dc-root[data-look=console]) :is(.dc-nav a,.dc-subnav-a,.dc-seg-b):focus-visible{outline-offset:-4px}
:where(.dc-root[data-look=console]) .dc-h1{font-family:var(--cs-cond);font-weight:700;font-size:var(--dc-fs-2xl);line-height:1.02;letter-spacing:.015em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-h2{font-family:var(--cs-din);font-size:1rem;line-height:1.25;letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-h3{font-family:var(--cs-din);font-size:.875rem;letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-eyebrow{font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.16em;color:var(--dc-brand)}
:where(.dc-root[data-look=console]) :is(.dc-field-l,.dc-menu-h){font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.13em;text-transform:uppercase;color:var(--dc-muted)}
:where(.dc-root[data-look=console]) :is(.dc-rowlink,.dc-empty-t,.dc-err-t,.dc-strong){font-family:var(--cs-din);letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-tooth{letter-spacing:0}

/* --- shell --- */
:where(.dc-root[data-look=console]) .dc-demo{gap:3px 18px;padding:4px var(--dc-edge-x) 7px;font-family:var(--dc-num);letter-spacing:0;border-bottom:1px solid var(--dc-demo-line);
 background:repeating-linear-gradient(-45deg,var(--cs-caution) 0 5px,transparent 5px 10px) 0 100%/100% 3px no-repeat var(--dc-demo-bg)}
:where(.dc-root[data-look=console]) .dc-demo :is(.dc-synth strong,.dc-fact-k){font-family:var(--cs-din);letter-spacing:.16em}
:where(.dc-root[data-look=console]) .dc-demo .dc-fact{font-weight:500}
:where(.dc-root[data-look=console]) .dc-demo .dc-icon{color:currentColor}
:where(.dc-root[data-look=console]) .dc-head{background:var(--cs-bezel);border-bottom:1px solid var(--cs-edge-2);box-shadow:inset 0 1px 0 var(--cs-hl);-webkit-backdrop-filter:none;backdrop-filter:none}
:where(.dc-root[data-look=console]) .dc-head-in{min-height:56px;gap:10px}
/* The brand is the device nameplate. */
:where(.dc-root[data-look=console]) .dc-brand{position:relative;gap:9px;margin-block:7px;padding:4px 14px 4px 4px;border:1px solid var(--cs-mod-edge);background:var(--cs-plate);box-shadow:inset 0 1px 0 var(--cs-hl)}
:where(.dc-root[data-look=console]) .dc-brand::after{content:"";position:absolute;top:6px;right:6px;width:4px;height:4px;border-radius:50%;background:var(--dc-ok);box-shadow:0 0 var(--cs-glow) var(--dc-ok)}
:where(.dc-root[data-look=console]) .dc-brand-mark{width:28px;height:28px;border-radius:0;background:var(--dc-brand);color:var(--dc-brand-fg);box-shadow:inset 0 0 0 1px rgb(0 0 0 / .18)}
:where(.dc-root[data-look=console]) .dc-brand-t{gap:3px}
:where(.dc-root[data-look=console]) .dc-brand-t b{font-family:var(--cs-din);font-size:.8125rem;line-height:1;letter-spacing:.16em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-brand-t span{font-family:var(--dc-num);font-size:.6875rem;line-height:1.1;letter-spacing:.02em;text-transform:uppercase}
/* Screen links: a strip of hardware keys; the open screen's key is pressed in and its light is on. */
:where(.dc-root[data-look=console]) .dc-nav{flex:0 1 auto;align-self:center;gap:3px;margin-left:8px;padding:3px;background:var(--cs-well);border:1px solid var(--cs-mod-edge);box-shadow:inset 0 1px 3px var(--cs-well-shade)}
:where(.dc-root[data-look=console]) .dc-nav a{min-height:40px;padding:3px 10px 0 9px;gap:6px;border:1px solid var(--cs-key-edge);border-radius:1px;background:var(--cs-key);box-shadow:var(--cs-bevel);
 color:var(--dc-muted);font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.1em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-nav a:hover{background:var(--cs-key-hi);color:var(--dc-text)}
:where(.dc-root[data-look=console]) .dc-nav a:active{box-shadow:var(--cs-press)}
:where(.dc-root[data-look=console]) .dc-nav a::before{content:"";position:absolute;top:4px;left:50%;width:16px;height:2px;margin-left:-8px;background:var(--cs-led-off)}
:where(.dc-root[data-look=console]) .dc-nav a[aria-current=page]{background:var(--cs-key-on);box-shadow:var(--cs-press-soft);color:var(--dc-text)}
:where(.dc-root[data-look=console]) .dc-nav a[aria-current=page]::after{inset:4px auto auto 50%;width:16px;height:2px;margin-left:-8px;border:0;border-radius:0;background:var(--dc-brand);box-shadow:0 0 var(--cs-glow) var(--dc-brand)}
:where(.dc-root[data-look=console]) .dc-nav .dc-icon{width:16px;height:16px}
:where(.dc-root[data-look=console]) .dc-nav .dc-count{height:16px;min-width:18px;padding:0 4px;font-size:.625rem}
:where(.dc-root[data-look=console]) .dc-head-tools{margin-left:auto;gap:6px}
:where(.dc-root[data-look=console]) .dc-head .dc-ask-head{border-color:var(--dc-ai-line);background:var(--cs-key);box-shadow:var(--cs-bevel);color:var(--dc-ai);min-height:40px}
:where(.dc-root[data-look=console]) .dc-head .dc-ask-head:hover{background:var(--cs-key-hi);border-color:var(--dc-ai);color:var(--dc-ai)}
:where(.dc-root[data-look=console]) .dc-head .dc-ask-head.is-on{background:var(--dc-ai-bg);border-color:var(--dc-ai);box-shadow:var(--cs-press-soft)}
:where(.dc-root[data-look=console]) .dc-me-b{border-radius:1px;border:1px solid var(--cs-key-edge);background:var(--cs-key);box-shadow:var(--cs-bevel);padding:3px 8px 3px 3px;min-height:40px}
:where(.dc-root[data-look=console]) .dc-me-b:hover{border-color:var(--cs-key-edge-hi);background:var(--cs-key-hi)}
:where(.dc-root[data-look=console]) .dc-me-t b{font-family:var(--cs-din);font-size:.8125rem;letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-me-t span{font-family:var(--cs-din);font-size:.625rem;letter-spacing:.14em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-me-b:hover .dc-me-t span{color:var(--dc-body)}
@container dc-head (max-width:1279px){:where(.dc-root[data-look=console]) .dc-me-b{padding:3px 6px 3px 3px}}
/* Icon-only keys under 1080px: narrower keys and a tighter nameplate keep the whole strip in view. */
@container dc-head (max-width:1080px){:where(.dc-root[data-look=console]) .dc-nav{gap:2px}:where(.dc-root[data-look=console]) .dc-nav a{padding:3px 9px 0}
 :where(.dc-root[data-look=console]) .dc-brand{padding-right:12px}:where(.dc-root[data-look=console]) .dc-brand-t b{letter-spacing:.12em}}
@container dc-head (max-width:767px){:where(.dc-root[data-look=console]) .dc-nav{margin-left:4px}:where(.dc-root[data-look=console]) .dc-nav a{padding:3px 7px 0}:where(.dc-root[data-look=console]) .dc-brand-t b{letter-spacing:.08em}}
:where(.dc-root[data-look=console]) .dc-menu{border-radius:0;border:1px solid var(--cs-edge);border-top:2px solid var(--dc-brand);background:var(--dc-raised);box-shadow:var(--dc-shadow-lg);padding:4px}
:where(.dc-root[data-look=console]) .dc-menu-h{padding:8px 10px 4px}
:where(.dc-root[data-look=console]) .dc-menu-i{border-radius:0;min-height:38px;padding:6px 10px}
:where(.dc-root[data-look=console]) .dc-menu-i[aria-checked=true],:where(.dc-root[data-look=console]) .dc-menu-i:has(input:checked){background:var(--dc-brand-soft);box-shadow:inset 2px 0 0 var(--dc-brand)}
:where(.dc-root[data-look=console]) .dc-menu-i input[type=radio]{appearance:none;-webkit-appearance:none;width:12px;height:12px;border:1px solid var(--cs-key-edge);border-radius:50%;background:var(--cs-well);flex:none}
:where(.dc-root[data-look=console]) .dc-menu-i input[type=radio]:checked{border-color:var(--dc-brand);background:radial-gradient(circle,var(--dc-brand) 0 3px,transparent 3.5px) var(--cs-well);box-shadow:0 0 var(--cs-glow) var(--dc-brand)}
.dc-root:where([data-look=console]) .dc-menu-i input[type=radio]:focus-visible{border-radius:50%}
:where(.dc-root[data-look=console]) .dc-menu-sep{margin:4px 2px}
:where(.dc-root[data-look=console]) .dc-main{gap:16px;padding-bottom:32px}
:where(.dc-root[data-look=console]) .dc-foot{gap:4px 18px;padding:10px var(--dc-edge-x) 16px;border-top:1px solid var(--cs-edge-2);background:var(--cs-bezel);font-family:var(--dc-num)}
:where(.dc-root[data-look=console]) .dc-foot-b b{font-family:var(--cs-din);letter-spacing:.16em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-mockchip{border-radius:0;padding:1px 7px;font-family:var(--cs-din);letter-spacing:.12em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-degraded{box-shadow:inset 3px 0 0 var(--dc-alert)}
/* Ask Kiro: a docked side module; under 1024px the same module in a pop-up. */
:where(.dc-root[data-look=console]) .dc-asst{background:var(--dc-surface);border-left:1px solid var(--cs-edge-2)}
:where(.dc-root[data-look=console]) .dc-asst:popover-open{border-left:1px solid var(--cs-edge)}
:where(.dc-root[data-look=console]) .dc-asst::backdrop{background:rgb(2 6 10 / .62)}
:where(.dc-root[data-look=console]) .dc-asst-h{min-height:44px;padding:6px 8px 6px 14px;background:var(--cs-strip);border-bottom:1px solid var(--cs-mod-edge);box-shadow:inset 0 2px 0 var(--dc-ai)}
:where(.dc-root[data-look=console]) .dc-asst-h h2{font-size:.75rem;letter-spacing:.16em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-asst-h h2::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--dc-ai);box-shadow:0 0 var(--cs-glow) var(--dc-ai);order:-1}
:where(.dc-root[data-look=console]) .dc-asst-b{padding:12px 14px 18px;gap:12px}

/* --- kit: keys --- */
:where(.dc-root[data-look=console]) .dc-btn{border-radius:1px;border:1px solid var(--cs-key-edge);background:var(--cs-key);color:var(--dc-text);box-shadow:var(--cs-bevel);
 min-height:34px;padding:6px 12px;gap:6px;font-family:var(--cs-din);font-size:.71875rem;letter-spacing:.1em;text-transform:uppercase;
 transition:background-color .1s,border-color .1s,color .1s,box-shadow .1s}
:where(.dc-root[data-look=console]) .dc-btn:hover{background:var(--cs-key-hi);border-color:var(--cs-key-edge-hi)}
:where(.dc-root[data-look=console]) .dc-btn:active{transform:translateY(1px);box-shadow:var(--cs-press)}
:where(.dc-root[data-look=console]) .dc-btn[aria-pressed=true]{box-shadow:var(--cs-press-soft)}
:where(.dc-root[data-look=console]) .dc-btn .dc-icon{width:15px;height:15px}
:where(.dc-root[data-look=console]) .dc-btn-sm{min-height:28px;padding:4px 9px;gap:5px;font-size:.6875rem;border-radius:1px}
:where(.dc-root[data-look=console]) .dc-btn-sm .dc-icon{width:13px;height:13px}
:where(.dc-root[data-look=console]) .dc-btn-lg{min-height:42px;padding:9px 18px;font-size:.8125rem;border-radius:1px}
:where(.dc-root[data-look=console]) .dc-btn-primary{background:var(--cs-key-lit);border-color:var(--cs-lit-edge);color:var(--dc-brand-fg);box-shadow:var(--cs-bevel-lit)}
:where(.dc-root[data-look=console]) .dc-btn-primary:hover{background:var(--cs-key-lit-hi);border-color:var(--cs-lit-edge);color:var(--dc-brand-fg)}
:where(.dc-root[data-look=console]) .dc-btn.dc-btn-ai{background:var(--cs-key-ai);border-color:var(--cs-ai-edge);color:var(--cs-ai-fg);box-shadow:var(--cs-bevel-lit)}
:where(.dc-root[data-look=console]) .dc-btn.dc-btn-ai:hover{background:var(--cs-key-ai-hi);border-color:var(--cs-ai-edge);color:var(--cs-ai-fg)}
:where(.dc-root[data-look=console]) .dc-btn-danger{color:var(--dc-alert);border-color:var(--dc-alert-line);background:var(--cs-key)}
:where(.dc-root[data-look=console]) .dc-btn-danger:hover{background:var(--dc-alert-bg);border-color:var(--dc-alert)}
:where(.dc-root[data-look=console]) .dc-btn-ghost{border-color:transparent;background:transparent;box-shadow:none;color:var(--dc-body)}
:where(.dc-root[data-look=console]) .dc-btn-ghost:hover{background:var(--dc-hover);border-color:var(--dc-line);color:var(--dc-text)}
:where(.dc-root[data-look=console]) .dc-btn-quiet{border-color:var(--cs-mod-edge);background:var(--cs-key-on);box-shadow:var(--cs-press-soft);color:var(--dc-text)}
:where(.dc-root[data-look=console]) .dc-btn-icon{padding:6px;min-width:34px}
:where(.dc-root[data-look=console]) .dc-btn-icon.dc-btn-sm{padding:4px;min-width:28px}
:where(.dc-root[data-look=console]) .dc-spin{border-radius:0;width:12px;height:12px;border-width:2px}
:where(.dc-root[data-look=console]) .dc-kbd{border-radius:1px;border-bottom-width:1px;background:var(--cs-key);box-shadow:var(--cs-bevel);padding:0 5px}
:where(.dc-root[data-look=console]) .dc-preset{border-radius:1px;border-color:var(--cs-key-edge);background:var(--cs-key);box-shadow:var(--cs-bevel);min-height:28px;font-family:var(--cs-din);letter-spacing:.08em;text-transform:uppercase;font-size:var(--cs-micro)}
:where(.dc-root[data-look=console]) .dc-preset:hover{background:var(--cs-key-hi)}
:where(.dc-root[data-look=console]) .dc-preset[aria-pressed=true]{background:var(--dc-alert-bg);border-color:var(--dc-alert);color:var(--dc-alert);box-shadow:var(--cs-press-soft)}

/* --- kit: indicator chips, counts, tags --- */
:where(.dc-root[data-look=console]) .dc-chip{border-radius:1px;padding:1px 7px 1px 6px;gap:5px;font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.09em;text-transform:uppercase;line-height:1.6}
:where(.dc-root[data-look=console]) .dc-chip:not(:has(svg))::before{content:"";flex:none;width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 var(--cs-glow) currentColor}
:where(.dc-root[data-look=console]) .dc-chip .dc-icon{width:12px;height:12px}
:where(.dc-root[data-look=console]) .dc-count{border-radius:0;height:18px;min-width:20px;padding:0 5px;font-size:.6875rem;font-weight:600}
:where(.dc-root[data-look=console]) .dc-ai-tag{border-radius:1px;padding:1px 7px;font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.1em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-decided{font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.1em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-fact-k{font-family:var(--cs-din);letter-spacing:.16em}
:where(.dc-root[data-look=console]) .dc-avatar{border-radius:1px;font-family:var(--cs-din);letter-spacing:.06em;border-color:var(--cs-mod-edge)}
:where(.dc-root[data-look=console]) .dc-pdot{box-shadow:0 0 var(--cs-glow) currentColor}
:where(.dc-root[data-look=console]) .dc-conf{font-family:var(--cs-din);letter-spacing:.08em;text-transform:uppercase;font-size:var(--cs-micro)}
:where(.dc-root[data-look=console]) .dc-conf-bars{gap:2px}
:where(.dc-root[data-look=console]) .dc-conf-bars i{border-radius:0;width:5px}

/* --- kit: modules. Hairline frame, corner ticks, a labeled header strip with its light. --- */
:where(.dc-root[data-look=console] :is(.dc-panel,.dc-ch-banner,.dc-hud-sum,.dc-table-wrap)){position:relative}
:where(.dc-root[data-look=console]) .dc-panel{--cs-led:var(--dc-brand);border-radius:0;border:1px solid var(--cs-mod-edge);background:var(--dc-surface);padding:14px;gap:12px;box-shadow:none}
:where(.dc-root[data-look=console]) :is(.dc-panel,.dc-ch-banner,.dc-hud-sum)::before{content:"";position:absolute;inset:-1px;z-index:2;pointer-events:none;color:var(--cs-tk);background:var(--cs-ticks)}
:where(.dc-root[data-look=console]) .dc-panel>.dc-panel-h{margin:-14px -14px 0;padding:6px 10px 6px 12px;min-height:36px;align-items:center;gap:6px 12px;background:var(--cs-strip);border-bottom:1px solid var(--cs-mod-edge)}
:where(.dc-root[data-look=console]) .dc-panel.is-flush>.dc-panel-h{margin:0;padding:6px 10px 6px 12px}
:where(.dc-root[data-look=console]) .dc-panel-t{align-items:center;gap:8px}
:where(.dc-root[data-look=console]) .dc-panel-t::before{content:"";flex:none;width:6px;height:6px;border-radius:50%;background:var(--cs-led);box-shadow:0 0 var(--cs-glow) var(--cs-led)}
:where(.dc-root[data-look=console]) .dc-panel-i{width:auto;height:auto;margin:0;border-radius:0;background:none;color:var(--dc-muted)}
:where(.dc-root[data-look=console]) .dc-panel-i .dc-icon{width:15px;height:15px}
:where(.dc-root[data-look=console]) .dc-panel-t>div{display:flex;flex-wrap:wrap;align-items:baseline;gap:1px 12px;min-width:0}
:where(.dc-root[data-look=console]) .dc-panel-h .dc-h2{font-size:.75rem;line-height:1.35;letter-spacing:.15em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-panel-sub{margin-top:0;font-size:var(--dc-fs-xs)}
:where(.dc-root[data-look=console]) :is(.dc-hud-alerts,.dc-error,.dc-errcard){--cs-led:var(--dc-alert)}
:where(.dc-root[data-look=console]) :is(.dc-draft,.dc-findings,.dc-ch-kiro,.dc-img-queue-p){--cs-led:var(--dc-ai)}
:where(.dc-root[data-look=console]) .dc-draft{--cs-tk:var(--dc-ai)}
/* Page title: a screen header over a measuring rule. */
:where(.dc-root[data-look=console]) .dc-ptitle{gap:10px 20px;padding-bottom:14px;
 background:linear-gradient(var(--cs-rule),var(--cs-rule)) 0 100%/100% 1px no-repeat,
  repeating-linear-gradient(90deg,var(--cs-rule) 0 1px,transparent 1px 40px) 0 100%/100% 7px no-repeat,
  repeating-linear-gradient(90deg,var(--cs-rule) 0 1px,transparent 1px 8px) 0 100%/100% 4px no-repeat}
:where(.dc-root[data-look=console]) .dc-ptitle-main{gap:5px}
:where(.dc-root[data-look=console]) .dc-ptitle-sub{font-family:var(--dc-num);font-size:var(--dc-fs-xs)}
/* Switch banks and soft keys. */
:where(.dc-root[data-look=console]) .dc-seg{border-radius:0;padding:2px;gap:2px;background:var(--cs-well);border:1px solid var(--cs-mod-edge);box-shadow:inset 0 1px 3px var(--cs-well-shade)}
:where(.dc-root[data-look=console]) .dc-seg-b{position:relative;border-radius:0;min-height:30px;padding:4px 11px;font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.11em;text-transform:uppercase;color:var(--dc-muted)}
:where(.dc-root[data-look=console]) .dc-seg-b:hover{color:var(--dc-text);background:var(--dc-hover)}
:where(.dc-root[data-look=console]) .dc-seg-b[aria-checked=true]{background:var(--cs-key);border-color:var(--cs-key-edge);color:var(--dc-text);box-shadow:var(--cs-bevel)}
:where(.dc-root[data-look=console]) .dc-seg-b[aria-checked=true]::after{content:"";position:absolute;left:50%;top:2px;width:12px;height:2px;margin-left:-6px;background:var(--dc-brand);box-shadow:0 0 var(--cs-glow) var(--dc-brand)}
:where(.dc-root[data-look=console]) .dc-seg-sm .dc-seg-b{min-height:26px;padding:3px 9px;font-size:.65625rem}
:where(.dc-root[data-look=console]) .dc-seg-n{font-size:.6875rem;letter-spacing:0}
:where(.dc-root[data-look=console]) .dc-odo-arch .dc-seg-b{padding-inline:4px}
:where(.dc-root[data-look=console]) .dc-subnav{width:fit-content;max-width:100%;padding:3px;border:1px solid var(--cs-mod-edge);background:var(--cs-well);box-shadow:inset 0 1px 3px var(--cs-well-shade)}
:where(.dc-root[data-look=console]) .dc-subnav-row{gap:3px}
:where(.dc-root[data-look=console]) .dc-subnav-a{min-height:36px;padding:3px 13px 0;gap:6px;border:1px solid var(--cs-key-edge);border-radius:1px;background:var(--cs-key);box-shadow:var(--cs-bevel);
 color:var(--dc-muted);font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.12em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-subnav-a:hover{background:var(--cs-key-hi);color:var(--dc-text)}
:where(.dc-root[data-look=console]) .dc-subnav-a::before{content:"";position:absolute;top:4px;left:50%;width:14px;height:2px;margin-left:-7px;background:var(--cs-led-off)}
:where(.dc-root[data-look=console]) .dc-subnav-a[aria-current=page]{background:var(--cs-key-on);box-shadow:var(--cs-press-soft);color:var(--dc-text)}
:where(.dc-root[data-look=console]) .dc-subnav-a[aria-current=page]::after{inset:4px auto auto 50%;width:14px;height:2px;margin-left:-7px;border:0;border-radius:0;background:var(--dc-brand);box-shadow:0 0 var(--cs-glow) var(--dc-brand)}
:where(.dc-root[data-look=console]) .dc-subnav-a .dc-icon{width:15px;height:15px}
:where(.dc-root[data-look=console]) .dc-subnav-a .dc-count{height:16px;min-width:18px;padding:0 4px;font-size:.625rem}
/* Fields: recessed wells. */
:where(.dc-root[data-look=console]) .dc-input,:where(.dc-root[data-look=console]) .dc-select select,:where(.dc-root[data-look=console]) .dc-search input{border-radius:0;border-color:var(--cs-key-edge);background:var(--cs-field);box-shadow:inset 0 1px 2px var(--cs-field-shade)}
:where(.dc-root[data-look=console]) .dc-input{min-height:36px;padding:7px 10px}
:where(.dc-root[data-look=console]) .dc-select select{min-height:36px;padding:6px 32px 6px 10px}
:where(.dc-root[data-look=console]) .dc-search input{min-height:40px;padding:8px 12px 8px 38px}
:where(.dc-root[data-look=console]) .dc-textarea{min-height:120px}
:where(.dc-root[data-look=console]) .dc-switch-t{width:34px;height:18px;border-radius:0;background:var(--cs-well);border:1px solid var(--cs-key-edge)}
:where(.dc-root[data-look=console]) .dc-switch-t::after{top:2px;left:2px;width:12px;height:12px;border-radius:0;background:var(--dc-muted);box-shadow:none}
:where(.dc-root[data-look=console]) .dc-switch input:checked+.dc-switch-t{background:var(--dc-brand-soft);border-color:var(--dc-brand)}
:where(.dc-root[data-look=console]) .dc-switch input:checked+.dc-switch-t::after{transform:translateX(16px);background:var(--dc-brand);box-shadow:0 0 var(--cs-glow) var(--dc-brand)}
/* Tables: dense data grids with column rules. */
:where(.dc-root[data-look=console]) .dc-table-wrap{border-radius:0;border-color:var(--cs-mod-edge)}
:where(.dc-root[data-look=console]) .dc-table th,:where(.dc-root[data-look=console]) .dc-table td{padding:7px 10px}
:where(.dc-root[data-look=console]) .dc-table:where(:not(.dc-perio-t)) :is(th,td)+:is(th,td){border-left:1px solid var(--dc-line)}
:where(.dc-root[data-look=console]) .dc-table thead th{background:var(--cs-strip);border-bottom-color:var(--cs-edge-2);font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.13em}
:where(.dc-root[data-look=console]) .dc-table tbody tr:nth-child(even)>*{background:var(--cs-zebra)}
:where(.dc-root[data-look=console]) .dc-table tbody tr.is-link:hover>*{background:var(--cs-row-hi)}
:where(.dc-root[data-look=console]) .dc-pts-table tbody tr.is-link:focus-within>*{background:var(--cs-row-hi)}
/* Notes, notices, run cards. */
:where(.dc-root[data-look=console]) :is(.dc-note,.dc-notice,.dc-alerts,.dc-unset-note){border-radius:0}
:where(.dc-root[data-look=console]) .dc-note{box-shadow:inset 2px 0 0 var(--dc-line-strong)}
:where(.dc-root[data-look=console]) .dc-note-ai{box-shadow:inset 2px 0 0 var(--dc-ai)}
:where(.dc-root[data-look=console]) .dc-note-warn{box-shadow:inset 2px 0 0 var(--dc-warn)}
:where(.dc-root[data-look=console]) .dc-notice{box-shadow:inset 2px 0 0 var(--dc-info)}
:where(.dc-root[data-look=console]) .dc-alerts{box-shadow:inset 3px 0 0 var(--dc-alert)}
:where(.dc-root[data-look=console]) .dc-run{border-radius:0;padding:12px;background:var(--dc-surface);box-shadow:inset 0 2px 0 var(--dc-ai)}
:where(.dc-root[data-look=console]) .dc-run[data-state=succeeded]{background:var(--dc-surface);box-shadow:inset 0 2px 0 var(--dc-ok)}
:where(.dc-root[data-look=console]) .dc-run[data-state=failed],:where(.dc-root[data-look=console]) .dc-run[data-state=cancelled]{background:var(--dc-surface);box-shadow:inset 0 2px 0 var(--dc-alert)}
:where(.dc-root[data-look=console]) .dc-run-s{font-family:var(--cs-din);letter-spacing:.02em}
:where(.dc-root[data-look=console]) .dc-steps{font-family:var(--cs-din);letter-spacing:.08em;text-transform:uppercase;font-size:var(--cs-micro)}
:where(.dc-root[data-look=console]) .dc-steps i{width:7px;height:7px;border-radius:0;border-width:1px}
:where(.dc-root[data-look=console]) .dc-steps .on i{box-shadow:0 0 var(--cs-glow) var(--dc-ai)}
:where(.dc-root[data-look=console]) .dc-progress{height:6px;border-radius:0;background:repeating-linear-gradient(90deg,var(--cs-seg-off) 0 6px,transparent 6px 8px)}
:where(.dc-root[data-look=console]) .dc-progress span{border-radius:0;background:repeating-linear-gradient(90deg,var(--dc-ai) 0 6px,transparent 6px 8px)}
:where(.dc-root[data-look=console]) .dc-sends li::before{border-radius:0}
:where(.dc-root[data-look=console]) .dc-empty{padding:26px 14px}
:where(.dc-root[data-look=console]) .dc-empty-i{width:44px;height:44px;border-radius:0;border-color:var(--cs-mod-edge);background:var(--cs-well)}
:where(.dc-root[data-look=console]) .dc-errcard-i{border-radius:0}
:where(.dc-root[data-look=console]) .dc-sk{border-radius:0}

/* --- Today --- */
:where(.dc-root[data-look=console]) .dc-hud{gap:14px}
:where(.dc-root[data-look=console]) .dc-hud-body{gap:14px}
/* The day summary is a bank of digital readouts. */
:where(.dc-root[data-look=console]) .dc-hud-sum{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:1px;background:var(--cs-mod-edge);border:1px solid var(--cs-mod-edge)}
:where(.dc-root[data-look=console]) .dc-hud-sum>li{display:flex;min-width:0;background:var(--dc-surface)}
:where(.dc-root[data-look=console]) .dc-hud-stat{position:relative;flex:1;min-width:0;display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-areas:"num num" "ico cap";align-items:center;gap:7px 6px;
 min-height:0;padding:11px 12px 10px;border:0;border-radius:0;background:transparent;box-shadow:none;text-align:left;font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.12em;text-transform:uppercase;line-height:1.2}
:where(.dc-root[data-look=console]) .dc-hud-sum .dc-hud-stat{border-radius:0}
:where(.dc-root[data-look=console]) .dc-hud-stat b{grid-area:num;font-family:var(--dc-num);font-size:2.125rem;font-weight:500;line-height:.95;letter-spacing:-.02em;color:var(--dc-text)}
:where(.dc-root[data-look=console]) .dc-hud-stat .dc-icon{grid-area:ico;width:13px;height:13px}
:where(.dc-root[data-look=console]) .dc-hud-stat span{grid-area:cap;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
:where(.dc-root[data-look=console]) .dc-hud-stat::after{content:"";position:absolute;top:12px;right:12px;width:7px;height:7px;border-radius:50%;background:var(--dc-hud-c,var(--dc-muted));box-shadow:0 0 var(--cs-glow) var(--dc-hud-c,transparent)}
:where(.dc-root[data-look=console]) .dc-hud-stat.is-zero::after{background:var(--cs-led-off);box-shadow:none}
:where(.dc-root[data-look=console]) .dc-hud-stat:is(a,button):hover{background:var(--dc-hover);color:var(--dc-text)}
:where(.dc-root[data-look=console]) .dc-hud-stat:not(.is-zero)[data-tone=alert]{background:var(--dc-alert-bg)}
:where(.dc-root[data-look=console]) .dc-hud-stat:not(.is-zero)[data-tone=alert] b{color:var(--dc-alert)}
:where(.dc-root[data-look=console]) .dc-hud-stat:not(.is-zero)[data-tone=warn] b{color:var(--dc-warn)}
@container dc-hud (width < 900px){:where(.dc-root[data-look=console]) .dc-hud-sum{grid-template-columns:repeat(3,minmax(0,1fr))}}
@container dc-hud (width < 520px){:where(.dc-root[data-look=console]) .dc-hud-sum{grid-template-columns:repeat(2,minmax(0,1fr))}}
:where(.dc-root[data-look=console]) .dc-hud-grid{gap:14px}
:where(.dc-root[data-look=console]) .dc-hud-alerts{border-color:var(--dc-alert-line);border-top:2px solid var(--dc-alert);background:var(--dc-surface);--cs-tk:var(--dc-alert)}
:where(.dc-root[data-look=console]) .dc-hud-alerts>.dc-panel-h{background:var(--dc-alert-bg);border-bottom-color:var(--dc-alert-line)}
:where(.dc-root[data-look=console]) .dc-hud-alerts .dc-panel-i{background:none;color:var(--dc-alert)}
:where(.dc-root[data-look=console]) .dc-hud-alist li{padding:8px 0;border-top-color:var(--dc-line)}
:where(.dc-root[data-look=console]) .dc-hud-aname{font-family:var(--cs-din);letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-hud-alert{font-weight:600}
:where(.dc-root[data-look=console]) .dc-hud-chairs{gap:12px}
:where(.dc-root[data-look=console]) .dc-hud-chair-h{padding-bottom:6px;border-bottom:1px solid var(--cs-edge-2);font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.13em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-hud-chair-h .dc-meta{font-size:inherit}
:where(.dc-root[data-look=console]) .dc-hud-visits{gap:6px}
:where(.dc-root[data-look=console]) .dc-hud-visit{padding:8px 10px;gap:3px;border-radius:0;border-color:var(--dc-line);border-left-width:3px;background:var(--cs-slot)}
:where(.dc-root[data-look=console]) .dc-hud-vname{font-family:var(--cs-din);font-size:.9375rem;letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-hud-need{gap:10px;padding:8px 0}
:where(.dc-root[data-look=console]) .dc-hud-need-i{width:26px;height:26px;border-radius:0}
:where(.dc-root[data-look=console]) .dc-hud-nlist b{font-family:var(--dc-num);font-weight:500;font-size:1.25rem}

/* --- Schedule --- */
:where(.dc-root[data-look=console]) .dc-sch-board{border-radius:0;border-color:var(--cs-mod-edge);box-shadow:none}
:where(.dc-root[data-look=console]) :is(.dc-sch-corner,.dc-sch-ch){background:var(--cs-strip)}
:where(.dc-root[data-look=console]) .dc-sch-ch{padding:6px 10px}
:where(.dc-root[data-look=console]) .dc-sch-ch b{font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.13em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-sch-block{margin:1px 3px;padding:3px 7px;border-radius:0;border-left-width:3px}
:where(.dc-root[data-look=console]) .dc-sch-b2{font-family:var(--cs-din);letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-sch-now span{left:-8px;top:-5px;width:9px;height:12px;border-radius:0;clip-path:polygon(0 0,100% 50%,0 100%)}
:where(.dc-root[data-look=console]) .dc-sch-item{border-radius:0;border-left-width:3px;padding:8px 10px}
:where(.dc-root[data-look=console]) :is(.dc-sch-lh,.dc-sch-dl dt){font-family:var(--cs-din);letter-spacing:.13em}
:where(.dc-root[data-look=console]) .dc-sch-legend{font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.1em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-sch-alertlink{border-radius:0;box-shadow:inset 3px 0 0 var(--dc-alert)}
:where(.dc-root[data-look=console]) .dc-sch-side-acts{border-top-style:solid}
:where(.dc-root[data-look=console]) .dc-sch-dialog{border-radius:0;border:1px solid var(--cs-edge);border-top:2px solid var(--dc-brand);padding:16px}

/* --- Patients --- */
:where(.dc-root[data-look=console]) .dc-pts-name a{font-family:var(--cs-din);font-size:.9375rem;letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-pts-card{border-radius:0;border-color:var(--cs-mod-edge);box-shadow:none;padding:10px 12px}
@container dc-pts (width < 760px){
 :where(.dc-root[data-look=console]) .dc-pts-table tr>*{padding:0}
 :where(.dc-root[data-look=console]) .dc-pts-table tbody tr:nth-child(even)>*{background:none}
 :where(.dc-root[data-look=console]) .dc-pts-table tbody tr:nth-child(even){background:var(--cs-zebra)}
 :where(.dc-root[data-look=console]) .dc-pts-table td::before{font-family:var(--cs-din);letter-spacing:.13em}
}

/* --- Chart --- */
:where(.dc-root[data-look=console]) .dc-ch{gap:14px}
:where(.dc-root[data-look=console]) .dc-ch-banner{border-radius:0;border-color:var(--cs-mod-edge);box-shadow:none;padding:14px 16px;gap:12px 24px}
:where(.dc-root[data-look=console]) .dc-ch-id{gap:12px}
:where(.dc-root[data-look=console]) .dc-ch-pref{font-family:var(--dc-font);font-size:.875rem;font-weight:500;letter-spacing:0;text-transform:none}
:where(.dc-root[data-look=console]) .dc-ch-facts{gap:8px 0}
:where(.dc-root[data-look=console]) .dc-ch-facts>div{padding:0 14px;border-left:1px solid var(--dc-line)}
:where(.dc-root[data-look=console]) .dc-ch-facts dt{font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.13em}
:where(.dc-root[data-look=console]) .dc-ch-facts dd{font-family:var(--cs-din);font-size:.875rem;letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-ch-facts :is(.dc-num,.dc-id){font-family:var(--dc-num);letter-spacing:0}
:where(.dc-root[data-look=console]) .dc-ch-alerts{border-top-color:var(--dc-line);padding-top:10px}
:where(.dc-root[data-look=console]) .dc-ch-kind{border-radius:0;font-family:var(--cs-din);letter-spacing:.12em}
:where(.dc-root[data-look=console]) .dc-ch-nfoot{border-top-style:solid}
:where(.dc-root[data-look=console]) .dc-odo-t{border-radius:0}
:where(.dc-root[data-look=console]) .dc-odo-n{font-family:var(--dc-num);font-weight:600}
:where(.dc-root[data-look=console]) .dc-odo-sides{font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.13em;text-transform:uppercase}
:where(.dc-root[data-look=console]) :is(.dc-odo-ai,.dc-odo-sw){border-radius:0}
:where(.dc-root[data-look=console]) .dc-odo-legend{font-family:var(--cs-din);letter-spacing:.06em;text-transform:uppercase;font-size:var(--cs-micro)}
:where(.dc-root[data-look=console]) :is(.dc-ch-crow,.dc-ch-dlist>li){border-radius:0}
:where(.dc-root[data-look=console]) .dc-ch-ch{font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.13em}
:where(.dc-root[data-look=console]) .dc-perio-facts>div{border-left-width:2px}
:where(.dc-root[data-look=console]) .dc-perio-facts dt{font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.13em}
:where(.dc-root[data-look=console]) .dc-perio-facts dd b{font-family:var(--dc-num);font-size:1.5rem;font-weight:500}
:where(.dc-root[data-look=console]) .dc-perio-t th,:where(.dc-root[data-look=console]) .dc-perio-t td{padding:5px 4px}
:where(.dc-root[data-look=console]) .dc-perio-t thead th{font-family:var(--dc-num);letter-spacing:0;text-transform:none}
:where(.dc-root[data-look=console]) .dc-perio-sub th{background:var(--dc-surface);padding:3px 4px}
:where(.dc-root[data-look=console]) .dc-perio-t .dc-perio-rh{font-family:var(--cs-din);letter-spacing:.08em;text-transform:uppercase;font-size:var(--cs-micro)}
:where(.dc-root[data-look=console]) .dc-perio-v{font-family:var(--dc-num);border-radius:0}
:where(.dc-root[data-look=console]) :is(.dc-perio-bar,.dc-perio-kv){border-radius:0}
:where(.dc-root[data-look=console]) .dc-plan-phn{border-radius:0;font-family:var(--dc-num)}
:where(.dc-root[data-look=console]) .dc-plan-it{border-radius:0;padding:10px 12px}
:where(.dc-root[data-look=console]) .dc-plan-surf{border-radius:0}
:where(.dc-root[data-look=console]) .dc-plan-what b{font-family:var(--cs-din);letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-plan-sums dt{font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.13em}
:where(.dc-root[data-look=console]) .dc-plan-sums dd{font-family:var(--dc-num);font-weight:500}
:where(.dc-root[data-look=console]) .dc-plan-sub{font-family:var(--dc-num)}
:where(.dc-root[data-look=console]) .dc-plan-split{position:relative;height:10px;border-radius:0}
:where(.dc-root[data-look=console]) .dc-plan-split::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 6px,var(--dc-surface) 6px 8px)}
:where(.dc-root[data-look=console]) .dc-plan-legend i{border-radius:0}

/* --- Imaging --- */
:where(.dc-root[data-look=console]) .dc-img-tools{padding:4px;gap:6px 12px;border-radius:0;border-color:var(--cs-mod-edge);background:var(--cs-well);box-shadow:inset 0 1px 3px var(--cs-well-shade)}
:where(.dc-root[data-look=console]) .dc-img-zoomv{min-width:4.2em;padding:3px 4px;border:1px solid var(--cs-mod-edge);background:var(--dc-viewer);color:var(--cs-finder);font-family:var(--dc-num)}
:where(.dc-root[data-look=console]) .dc-viewer{border-radius:0;border-color:var(--cs-edge-2)}
:where(.dc-root[data-look=console]) .dc-viewer::after{content:"";position:absolute;inset:10px;z-index:2;pointer-events:none;color:var(--cs-finder);
 background:linear-gradient(currentColor,currentColor) 0 0/22px 2px no-repeat,linear-gradient(currentColor,currentColor) 0 0/2px 22px no-repeat,
  linear-gradient(currentColor,currentColor) 100% 0/22px 2px no-repeat,linear-gradient(currentColor,currentColor) 100% 0/2px 22px no-repeat,
  linear-gradient(currentColor,currentColor) 0 100%/22px 2px no-repeat,linear-gradient(currentColor,currentColor) 0 100%/2px 22px no-repeat,
  linear-gradient(currentColor,currentColor) 100% 100%/22px 2px no-repeat,linear-gradient(currentColor,currentColor) 100% 100%/2px 22px no-repeat}
:where(.dc-root[data-look=console]) .dc-img-zoomtag{border-radius:0;background:var(--dc-viewer);color:var(--cs-finder);font-family:var(--dc-num);right:14px;bottom:14px;z-index:3}
:where(.dc-root[data-look=console]) :is(.dc-img-film-pic,.dc-img-thumb-pic,.dc-img-stage-btn,.dc-img-hbtn,.dc-viewer-unset,.dc-frow,.dc-frow-n,.dc-img-count){border-radius:0}
:where(.dc-root[data-look=console]) .dc-img-count{font-family:var(--dc-num);font-size:var(--cs-micro)}
:where(.dc-root[data-look=console]) .dc-img-bar{height:8px;border:0;border-radius:0;background:repeating-linear-gradient(90deg,var(--cs-seg-off) 0 5px,transparent 5px 7px)}
:where(.dc-root[data-look=console]) .dc-img-bar span{border-radius:0;background:repeating-linear-gradient(90deg,var(--dc-ok) 0 5px,transparent 5px 7px)}
:where(.dc-root[data-look=console]) .dc-frow{padding:9px 11px}
:where(.dc-root[data-look=console]) .dc-img-fhead{margin:-14px -14px 0;padding:8px 12px 10px;gap:8px;background:var(--cs-strip);border-bottom:1px solid var(--cs-mod-edge)}
:where(.dc-root[data-look=console]) .dc-img-ftitle{font-size:.75rem;letter-spacing:.15em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-img-ftitle::before{content:"";flex:none;width:6px;height:6px;border-radius:50%;background:var(--dc-ai);box-shadow:0 0 var(--cs-glow) var(--dc-ai)}
:where(.dc-root[data-look=console]) .dc-img-ftitle .dc-icon{width:15px;height:15px}
/* Sliders: a fader cap on a slotted track. */
:where(.dc-root[data-look=console]) .dc-img-range input{-webkit-appearance:none;appearance:none;height:20px;background:transparent;cursor:pointer}
:where(.dc-root[data-look=console]) .dc-img-range input::-webkit-slider-runnable-track{height:4px;background:var(--cs-field);border:1px solid var(--cs-key-edge);box-shadow:inset 0 1px 1px var(--cs-field-shade)}
:where(.dc-root[data-look=console]) .dc-img-range input::-moz-range-track{height:4px;background:var(--cs-field);border:1px solid var(--cs-key-edge)}
:where(.dc-root[data-look=console]) .dc-img-range input::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:10px;height:18px;margin-top:-8px;border:1px solid var(--cs-key-edge-hi);border-radius:1px;
 background:linear-gradient(90deg,transparent 4px,var(--dc-brand) 4px 6px,transparent 6px),var(--cs-key);box-shadow:var(--cs-bevel)}
:where(.dc-root[data-look=console]) .dc-img-range input::-moz-range-thumb{width:10px;height:18px;border:1px solid var(--cs-key-edge-hi);border-radius:1px;
 background:linear-gradient(90deg,transparent 4px,var(--dc-brand) 4px 6px,transparent 6px),var(--cs-key);box-shadow:var(--cs-bevel)}
:where(.dc-root[data-look=console]) .dc-frow-n{font-family:var(--dc-num)}
:where(.dc-root[data-look=console]) .dc-frow-t{font-size:var(--dc-fs-md)}
:where(.dc-root[data-look=console]) .dc-thumb{border-radius:0;box-shadow:none;padding:6px;border-color:var(--cs-mod-edge)}
:where(.dc-root[data-look=console]) .dc-img-thumb-t b{font-family:var(--cs-din);letter-spacing:.01em}
:where(.dc-root[data-look=console]) :is(.dc-img-home .dc-img-qrow,.dc-img-home .dc-img-prow){border-radius:0}
:where(.dc-root[data-look=console]) .dc-img-qmain b{font-family:var(--cs-din);letter-spacing:.01em}
:where(.dc-root[data-look=console]) :is(.dc-img-rej,.dc-img-hist) summary{font-family:var(--cs-din);letter-spacing:.1em;text-transform:uppercase;font-size:var(--cs-micro)}

/* --- Claims --- */
:where(.dc-root[data-look=console]) .dc-clm-item{border-radius:0;padding:10px 12px}
:where(.dc-root[data-look=console]) .dc-clm-item-t b{font-family:var(--cs-din);letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-clm-steps li{font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.09em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-clm-steps li::before{top:12px;left:28px;height:1px;border-radius:0}
:where(.dc-root[data-look=console]) .dc-clm-step-i{width:24px;height:24px;border-radius:0;border-width:1px}
:where(.dc-root[data-look=console]) .dc-clm-row{border-bottom-style:solid}
:where(.dc-root[data-look=console]) :is(.dc-clm-packet,.dc-clm-wait){border-radius:0}

/* --- Messages --- */
:where(.dc-root[data-look=console]) .dc-msg-row{border-radius:0;padding:9px 10px}
:where(.dc-root[data-look=console]) .dc-msg-ri{width:26px;height:26px;border-radius:0}
:where(.dc-root[data-look=console]) .dc-msg-r1 b{font-family:var(--cs-din);letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-msg-due{font-family:var(--dc-num)}
:where(.dc-root[data-look=console]) :is(.dc-msg-gh,.dc-msg-facts dt){font-family:var(--cs-din);letter-spacing:.14em}
:where(.dc-root[data-look=console]) :is(.dc-msg-ai,.dc-msg-pick){border-radius:0}

/* --- Ask Kiro --- */
:where(.dc-root[data-look=console]) :is(.dc-ask-ctx,.dc-ask-none,.dc-ask-q,.dc-ask-prev,.dc-ask-ni){border-radius:0}
:where(.dc-root[data-look=console]) .dc-ask-cb b{font-family:var(--cs-din);letter-spacing:.01em}
:where(.dc-root[data-look=console]) .dc-ask-sugg{border-radius:1px;border-color:var(--dc-ai-line);background:var(--cs-key);box-shadow:var(--cs-bevel);min-height:34px;padding:6px 11px}
:where(.dc-root[data-look=console]) .dc-ask-ans{border-radius:0;background:var(--dc-surface);border-top:2px solid var(--dc-ai)}
:where(.dc-root[data-look=console]) .dc-ask-ans[data-state=failed],:where(.dc-root[data-look=console]) .dc-ask-ans[data-state=cancelled]{background:var(--dc-surface);border-top-color:var(--dc-alert)}
:where(.dc-root[data-look=console]) .dc-ask-ql{font-family:var(--cs-din);font-size:var(--cs-micro);letter-spacing:.13em;text-transform:uppercase}

/* --- About and debug --- */
:where(.dc-root[data-look=console]) .dc-about-is-i{border-radius:0}
:where(.dc-root[data-look=console]) :is(.dc-about-dl dt,.dc-debug-dl dt){font-family:var(--cs-din);letter-spacing:.06em}
:where(.dc-root[data-look=console]) .dc-lk-opt{border-radius:0;border-color:var(--cs-mod-edge)}
:where(.dc-root[data-look=console]) .dc-lk-opt.is-on{border-color:var(--dc-brand);box-shadow:inset 0 2px 0 var(--dc-brand)}
:where(.dc-root[data-look=console]) .dc-lk-on{border-radius:0;box-shadow:none}
:where(.dc-root[data-look=console]) .dc-lk-t b{font-family:var(--cs-din);letter-spacing:.12em;text-transform:uppercase}
:where(.dc-root[data-look=console]) .dc-debug-pre{border-radius:0;background:var(--cs-well)}

/* --- side rail: the equipment side panel --- */
.dc-root[data-layout=rail][data-look=console]{--dc-rail-bg:var(--cs-bezel);--dc-rail-line:var(--cs-edge-2);--dc-rail-pick:var(--cs-key-on)}
.dc-root[data-layout=rail][data-look=console] .dc-head{background:repeating-linear-gradient(180deg,var(--cs-rule) 0 1px,transparent 1px 8px) calc(100% - 3px) 0/4px 100% no-repeat,var(--cs-bezel)}
.dc-root[data-layout=rail][data-look=console] .dc-head-in{padding:12px 14px 12px 10px;gap:10px}
.dc-root[data-layout=rail][data-look=console] .dc-brand{margin:0;padding:6px 10px 6px 6px;border:1px solid var(--cs-mod-edge)}
.dc-root[data-layout=rail][data-look=console] .dc-nav{flex:0 1 auto;gap:3px;padding:3px;background:var(--cs-well);border:1px solid var(--cs-mod-edge);box-shadow:inset 0 1px 3px var(--cs-well-shade)}
.dc-root[data-layout=rail][data-look=console] .dc-nav a{min-height:38px;padding:0 10px 0 18px;letter-spacing:.12em;border:1px solid var(--cs-key-edge);border-radius:1px;background:var(--cs-key);box-shadow:var(--cs-bevel);color:var(--dc-muted);font-size:var(--cs-micro)}
.dc-root[data-layout=rail][data-look=console] .dc-nav a:hover{background:var(--cs-key-hi);color:var(--dc-text)}
.dc-root[data-layout=rail][data-look=console] .dc-nav a::before{top:50%;left:7px;width:3px;height:14px;margin:-7px 0 0}
.dc-root[data-layout=rail][data-look=console] .dc-nav a[aria-current=page]{background:var(--cs-key-on);box-shadow:var(--cs-press-soft);color:var(--dc-text)}
.dc-root[data-layout=rail][data-look=console] .dc-nav a[aria-current=page]::after{display:block;inset:50% auto auto 7px;width:3px;height:14px;margin:-7px 0 0;border:0;border-radius:0;background:var(--dc-brand);box-shadow:0 0 var(--cs-glow) var(--dc-brand)}
.dc-root[data-layout=rail][data-look=console] .dc-head-tools{margin-top:auto;gap:6px}
.dc-root[data-layout=rail][data-look=console] .dc-ask-head{justify-content:flex-start;border-color:var(--dc-ai-line);background:var(--cs-key)}

/* --- phones --- */
@media (max-width:640px){
 :where(.dc-root[data-look=console]) .dc-panel{padding:12px}
 :where(.dc-root[data-look=console]) .dc-panel>.dc-panel-h{margin:-12px -12px 0}
 :where(.dc-root[data-look=console]) .dc-h1{font-size:1.75rem}
 :where(.dc-root[data-look=console]) .dc-head-in{min-height:52px}
 :where(.dc-root[data-look=console]) .dc-brand{margin-block:6px}
 :where(.dc-root[data-look=console]) .dc-bottom{gap:3px;padding:4px 4px calc(4px + env(safe-area-inset-bottom,0px));background:var(--cs-bezel);border-top:1px solid var(--cs-edge-2);-webkit-backdrop-filter:none;backdrop-filter:none}
 :where(.dc-root[data-look=console]) .dc-bottom>*{position:relative;min-height:54px;padding:8px 2px 4px;border:1px solid var(--cs-key-edge);border-radius:1px;background:var(--cs-key);box-shadow:var(--cs-bevel);
  color:var(--dc-muted);font-family:var(--cs-din);font-size:.6875rem;letter-spacing:.06em;text-transform:uppercase}
 :where(.dc-root[data-look=console]) .dc-bottom>*::before{content:"";position:absolute;top:4px;left:50%;width:16px;height:2px;margin-left:-8px;background:var(--cs-led-off)}
 :where(.dc-root[data-look=console]) .dc-bottom>[aria-current=page],:where(.dc-root[data-look=console]) .dc-bottom>[aria-expanded=true],:where(.dc-root[data-look=console]) .dc-bottom>.is-here{color:var(--dc-text);background:var(--cs-key-on);box-shadow:var(--cs-press-soft)}
 :where(.dc-root[data-look=console]) .dc-bottom>[aria-current=page]::before,:where(.dc-root[data-look=console]) .dc-bottom>[aria-expanded=true]::before,:where(.dc-root[data-look=console]) .dc-bottom>.is-here::before{background:var(--dc-brand);box-shadow:0 0 var(--cs-glow) var(--dc-brand)}
 :where(.dc-root[data-look=console]) .dc-bottom>[aria-current=page] .dc-icon{color:var(--dc-brand)}
 :where(.dc-root[data-look=console]) .dc-bottom .dc-bottom-ask{color:var(--dc-ai)}
 :where(.dc-root[data-look=console]) .dc-sheet:popover-open{gap:2px;border-radius:0;border:1px solid var(--cs-edge);border-top:2px solid var(--dc-brand);background:var(--dc-raised);box-shadow:var(--dc-shadow-lg);padding:4px}
 :where(.dc-root[data-look=console]) .dc-sheet::backdrop{background:rgb(2 6 10 / .55)}
 :where(.dc-root[data-look=console]) .dc-sheet a.dc-menu-i{min-height:44px;font-family:var(--cs-din);font-size:.75rem;letter-spacing:.12em;text-transform:uppercase}
 :where(.dc-root[data-look=console]) .dc-sheet .dc-menu-i[aria-current=page]{background:var(--dc-brand-soft);box-shadow:inset 2px 0 0 var(--dc-brand)}
 :where(.dc-root[data-look=console]) .dc-btn{min-height:44px}
 :where(.dc-root[data-look=console]) .dc-btn-sm{min-height:40px}
 :where(.dc-root[data-look=console]) .dc-seg-b{min-height:40px}
}
/* Touch screens keep 44px targets at any width (the base rules, named again after the ones above). */
@media (pointer:coarse){
 :where(.dc-root[data-look=console]) :is(.dc-btn,.dc-btn-sm,.dc-seg-b,.dc-preset,.dc-menu-i,.dc-switch,.dc-input,.dc-subnav-a){min-height:44px}
 :where(.dc-root[data-look=console]) :is(.dc-seg-sm .dc-seg-b,.dc-select select,.dc-search input){min-height:44px}
 :where(.dc-root[data-look=console]) :is(.dc-btn-icon,.dc-btn-icon.dc-btn-sm){min-width:44px}
 :where(.dc-root[data-look=console]) .dc-nav a{min-width:44px;justify-content:center}
 .dc-root[data-layout=rail][data-look=console] .dc-nav a{min-height:44px;justify-content:flex-start}
}

/* --- motion: one light breathes while a run is in progress --- */
@media (prefers-reduced-motion:no-preference){
 :where(.dc-root[data-look=console]) .dc-steps .now i{animation:dc-cs-led 1.6s ease-in-out infinite}
 @keyframes dc-cs-led{50%{opacity:.3}}
}
@media (forced-colors:active){
 .dc-root[data-look=console]{background-image:none}
 :where(.dc-root[data-look=console]) :is(.dc-panel,.dc-ch-banner,.dc-hud-sum)::before,:where(.dc-root[data-look=console]) .dc-viewer::after,:where(.dc-root[data-look=console]) .dc-plan-split::after{display:none}
 :where(.dc-root[data-look=console]) :is(.dc-chip,.dc-btn,.dc-panel,.dc-run){border:1px solid CanvasText}
 :where(.dc-root[data-look=console]) :is(.dc-nav a,.dc-subnav-a,.dc-seg-b)[aria-current=page]::after,:where(.dc-root[data-look=console]) .dc-seg-b[aria-checked=true]::after{forced-color-adjust:none;background:Highlight}
 :where(.dc-root[data-look=console]) .dc-switch-t{forced-color-adjust:none;background:Canvas;border:1px solid CanvasText}
 :where(.dc-root[data-look=console]) .dc-switch-t::after{background:CanvasText}
 :where(.dc-root[data-look=console]) .dc-switch input:checked+.dc-switch-t{background:Highlight;border-color:Highlight}
 :where(.dc-root[data-look=console]) .dc-switch input:checked+.dc-switch-t::after{background:HighlightText}
 :where(.dc-root[data-look=console]) .dc-switch input:disabled+.dc-switch-t{border-color:GrayText}
 :where(.dc-root[data-look=console]) .dc-switch input:disabled+.dc-switch-t::after{background:GrayText}
 :where(.dc-root[data-look=console]) .dc-menu-i input[type=radio]{appearance:auto;-webkit-appearance:auto}
 :where(.dc-root[data-look=console]) .dc-hud-sum>li{outline:1px solid CanvasText}
}

/* --- the picture of this look in About and settings: shown from any look, so not under the Console root --- */
.dc-lk-thumb[data-look=console]{border-radius:0;background-color:#e2e7eb;
 background-image:linear-gradient(rgb(20 50 75 / .08) 1px,transparent 1px),linear-gradient(90deg,rgb(20 50 75 / .08) 1px,transparent 1px);background-size:12px 12px}
.dc-lk-thumb[data-look=console] i:nth-child(1){background:#f6f8fa;box-shadow:inset 0 -1px 0 #7d8b97}
.dc-lk-thumb[data-look=console] i:nth-child(1)::after{content:"";position:absolute;left:30%;top:28%;width:12%;height:44%;background:#e3e8ec;border:1px solid #7d8b97;box-shadow:inset 0 2px 0 #006f7f}
.dc-lk-thumb[data-look=console] i:nth-child(n+2){color:#2b3843;border:1px solid #c3cdd5;
 background:linear-gradient(currentColor,currentColor) 0 0/6px 1.5px no-repeat,linear-gradient(currentColor,currentColor) 0 0/1.5px 6px no-repeat,
  linear-gradient(currentColor,currentColor) 100% 100%/6px 1.5px no-repeat,linear-gradient(currentColor,currentColor) 100% 100%/1.5px 6px no-repeat,
  linear-gradient(#f2f5f7,#f2f5f7) 0 0/100% 24% no-repeat,#ffffff}
.dc-lk-thumb[data-look=console] i:nth-child(2)::after{content:"";position:absolute;left:8%;top:7%;width:5px;height:5px;border-radius:50%;background:#006f7f}
.dc-dark .dc-lk-thumb[data-look=console]{background-color:#090d11;
 background-image:linear-gradient(rgb(130 175 205 / .07) 1px,transparent 1px),linear-gradient(90deg,rgb(130 175 205 / .07) 1px,transparent 1px)}
.dc-dark .dc-lk-thumb[data-look=console] i:nth-child(1){background:#0d1216;box-shadow:inset 0 -1px 0 #2c3843}
.dc-dark .dc-lk-thumb[data-look=console] i:nth-child(1)::after{background:#141a20;border-color:#5b6b78;box-shadow:inset 0 2px 0 #38d6e6}
.dc-dark .dc-lk-thumb[data-look=console] i:nth-child(n+2){color:#6f8291;border-color:#25303a;
 background:linear-gradient(currentColor,currentColor) 0 0/6px 1.5px no-repeat,linear-gradient(currentColor,currentColor) 0 0/1.5px 6px no-repeat,
  linear-gradient(currentColor,currentColor) 100% 100%/6px 1.5px no-repeat,linear-gradient(currentColor,currentColor) 100% 100%/1.5px 6px no-repeat,
  linear-gradient(#0d1318,#0d1318) 0 0/100% 24% no-repeat,#11171d}
.dc-dark .dc-lk-thumb[data-look=console] i:nth-child(2)::after{background:#38d6e6;box-shadow:0 0 4px #38d6e6}
`;
// src/look-paper.ts
var css$3 = `
/* --- Paper chart --- */
.dc-root[data-look=paper]{
 --pp-serif:"Iowan Old Style","Charter","Bitstream Charter","Sitka Text","Palatino","Palatino Linotype","Book Antiqua",Georgia,ui-serif,serif;
 --pp-type:"American Typewriter","Courier Prime","Courier New",ui-monospace,monospace;
 --pp-mono:"Atkinson Hyperlegible Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;
 --pp-stamp:"Atkinson Hyperlegible Next","Atkinson Hyperlegible",system-ui,-apple-system,"Segoe UI",sans-serif;
 --dc-font:var(--pp-serif);--dc-num:var(--pp-type);
 --dc-r-sm:2px;--dc-r-md:2px;--dc-r-lg:3px;
 --dc-fs-xs:.78rem;--dc-fs-sm:.875rem;--dc-fs-md:1rem;--dc-fs-lg:1.125rem;--dc-fs-xl:1.375rem;--dc-fs-2xl:2.125rem;
 --dc-pad:clamp(14px,2.4vw,34px);
 --dc-rail-r:0;--dc-rail-bar:none;--dc-rail-me-r:2px;
 --pp-holes:radial-gradient(circle at 17px 40px,var(--pp-hole) 0 5px,var(--pp-hole-rim) 5.5px 6.5px,transparent 7px),radial-gradient(circle at 17px calc(100% - 40px),var(--pp-hole) 0 5px,var(--pp-hole-rim) 5.5px 6.5px,transparent 7px);
 --pp-margin-rule:linear-gradient(90deg,transparent 33px,var(--pp-margin) 33px 34px,transparent 34px 36px,var(--pp-margin) 36px 37px,transparent 37px);
 --pp-grain:repeating-linear-gradient(97deg,var(--pp-fiber) 0 1px,transparent 1px 5px),repeating-linear-gradient(8deg,var(--pp-fiber-2) 0 1px,transparent 1px 7px);
 line-height:1.6;background-color:var(--dc-bg);background-image:var(--pp-grain)}
.dc-root[data-look=paper]:not(.dc-dark){
 --pp-desk:#c5a272;--pp-tab:#e2cc98;--pp-tab-hover:#ead8ab;--pp-tab-line:#8c6f43;--pp-edge-ink:#4a3a26;--pp-ink-rule:#3a3026;
 --pp-label:#fffdf8;--pp-label-line:#b39a6e;--pp-card:#fffefb;--pp-edge:#d5c39f;--pp-sheet2:#f5ecd8;
 --pp-rule:#cbd8ee;--pp-rule-strong:#a7bce0;--pp-col-rule:#eee2c9;--pp-margin:#e6a29a;--pp-margin-ink:#cf4f45;
 --pp-hl:#ffe45c;--pp-hl-ink:#1d1812;--pp-hl-soft:#fff5c2;--pp-note:#fff09a;--pp-note-top:#f7e27a;--pp-note-rule:#e7cf63;
 --pp-field:#f9f2e2;--pp-hole:#d8c393;--pp-hole-rim:#bfa678;--pp-binding:#7d2b22;--pp-pad:#fdf7d2;--pp-mount:#d9d1c0;--pp-mount-line:#a59a84;
 --pp-fiber:rgb(116 78 28 / .035);--pp-fiber-2:rgb(255 255 255 / .07);--pp-paper-on-ink:#fffaf0;
 --pp-demo-bg:#f8eed6;--pp-demo-ink:#a1261c;--pp-demo-fg:#3a2c1c;
 --pp-sheet:3px 3px 0 -1px var(--pp-sheet2),3px 3px 0 0 var(--pp-edge),0 1px 2px rgb(84 58 20 / .14),0 10px 22px -14px rgb(84 58 20 / .45);
 --pp-card-shadow:0 1px 1px rgb(84 58 20 / .12),0 3px 6px -2px rgb(84 58 20 / .22);
 --pp-note-shadow:0 1px 1px rgb(110 85 0 / .22),0 14px 18px -14px rgb(90 66 0 / .55),12px 18px 14px -16px rgb(90 66 0 / .5);
 --dc-bg:#ecdbb1;--dc-surface:#fffcf3;--dc-raised:#fffdf7;--dc-sunk:#f5ecd9;--dc-hover:#f7edd2;
 --dc-text:#1d1812;--dc-body:#2f281e;--dc-muted:#66563f;--dc-line:#e0d1b2;--dc-line-strong:#85704f;
 --dc-shadow-sm:0 1px 2px rgb(84 58 20 / .16);--dc-shadow-md:0 2px 4px rgb(84 58 20 / .14),0 10px 22px -12px rgb(84 58 20 / .4);
 --dc-shadow-lg:0 4px 8px rgb(60 40 10 / .14),0 24px 48px -16px rgb(60 40 10 / .5);
 --dc-brand:#1f45a8;--dc-brand-strong:#163486;--dc-brand-fg:#fffaf0;--dc-brand-soft:#e6ecf8;--dc-brand-line:#9fb2de;
 --dc-alert:#b3261e;--dc-alert-bg:#fbe4de;--dc-alert-line:#e2a097;
 --dc-ai:#5b2e9a;--dc-ai-bg:#fff4b8;--dc-ai-line:#a68bd4;
 --dc-ok:#1f6b38;--dc-ok-bg:#e3f0e1;--dc-ok-line:#94c3a0;
 --dc-warn:#8d4b00;--dc-warn-bg:#fbeacd;--dc-warn-line:#deb06a;
 --dc-treat:#b23b0d;--dc-treat-bg:#fbe3d4;--dc-treat-line:#e7a27e;
 --dc-done:#22386f;--dc-done-bg:#e3e8f3;--dc-done-line:#a3b1d2;
 --dc-info:#0e5f69;--dc-info-bg:#ddefee;--dc-info-line:#8cc2c3;
 --dc-p-teal:#2a7a6c;--dc-p-violet:#8d3a99;--dc-p-amber:#b8680f;--dc-p-grey:#7d7262;
 --dc-demo-bg:var(--pp-demo-bg);--dc-demo-fg:var(--pp-demo-fg);--dc-demo-line:#d9c39a;
 --dc-viewer:#12100d;--dc-viewer-2:#1d1a15;--dc-viewer-line:#3b352b;--dc-viewer-text:#efe8da;
 --dc-rail-bg:var(--pp-desk);--dc-rail-line:var(--pp-edge-ink);--dc-rail-pick:var(--dc-bg)}
.dc-root.dc-dark[data-look=paper]{
 --pp-desk:#1c1510;--pp-tab:#3a3022;--pp-tab-hover:#45392a;--pp-tab-line:#6f5c41;--pp-edge-ink:#a99673;--pp-ink-rule:#cbbca2;
 --pp-label:#3a352d;--pp-label-line:#6e624f;--pp-card:#3b372f;--pp-edge:#504739;--pp-sheet2:#2f2a23;
 --pp-rule:#414c61;--pp-rule-strong:#55647f;--pp-col-rule:#403a31;--pp-margin:#7d4540;--pp-margin-ink:#d0695f;
 --pp-hl:#e3c63c;--pp-hl-ink:#1b150f;--pp-hl-soft:#3f3820;--pp-note:#544419;--pp-note-top:#5f4e1d;--pp-note-rule:#76642e;
 --pp-field:#2e2a24;--pp-hole:#1f1912;--pp-hole-rim:#4a3f30;--pp-binding:#6e2820;--pp-pad:#36321f;--pp-mount:#4b4539;--pp-mount-line:#6b6252;
 --pp-fiber:rgb(0 0 0 / .14);--pp-fiber-2:rgb(255 240 210 / .025);--pp-paper-on-ink:#1b150f;
 --pp-demo-bg:#2c2519;--pp-demo-ink:#ff8f80;--pp-demo-fg:#f1e6d2;
 --pp-sheet:3px 3px 0 -1px var(--pp-sheet2),3px 3px 0 0 var(--pp-edge),0 1px 2px rgb(0 0 0 / .4),0 12px 24px -14px rgb(0 0 0 / .7);
 --pp-card-shadow:0 1px 1px rgb(0 0 0 / .35),0 3px 6px -2px rgb(0 0 0 / .5);
 --pp-note-shadow:0 1px 1px rgb(0 0 0 / .4),0 14px 18px -14px rgb(0 0 0 / .7),12px 18px 14px -16px rgb(0 0 0 / .6);
 --dc-bg:#2a2319;--dc-surface:#35312b;--dc-raised:#3d3831;--dc-sunk:#2d2924;--dc-hover:#433d34;
 --dc-text:#f3ebdc;--dc-body:#e0d6c4;--dc-muted:#b6a993;--dc-line:#4b4439;--dc-line-strong:#8f826c;
 --dc-shadow-sm:0 1px 2px rgb(0 0 0 / .4);--dc-shadow-md:0 2px 4px rgb(0 0 0 / .35),0 10px 22px -12px rgb(0 0 0 / .7);
 --dc-shadow-lg:0 4px 8px rgb(0 0 0 / .35),0 24px 48px -16px rgb(0 0 0 / .8);
 --dc-brand:#a3b8ff;--dc-brand-strong:#c0ceff;--dc-brand-fg:#141a2e;--dc-brand-soft:#2b3150;--dc-brand-line:#55649c;
 --dc-alert:#ff8f80;--dc-alert-bg:#4a2420;--dc-alert-line:#8d4037;
 --dc-ai:#cfb3ff;--dc-ai-bg:#403a1c;--dc-ai-line:#7d67b3;
 --dc-ok:#8ad7a3;--dc-ok-bg:#1f3526;--dc-ok-line:#407752;
 --dc-warn:#f0b55c;--dc-warn-bg:#3d2f15;--dc-warn-line:#7c5c27;
 --dc-treat:#ffa06e;--dc-treat-bg:#43261a;--dc-treat-line:#8b4b2d;
 --dc-done:#adc0f4;--dc-done-bg:#272f48;--dc-done-line:#4d5e8d;
 --dc-info:#82d2d8;--dc-info-bg:#193435;--dc-info-line:#366d70;
 --dc-p-teal:#5cc2b1;--dc-p-violet:#d78ae6;--dc-p-amber:#f0a54a;--dc-p-grey:#a89d8a;
 --dc-demo-bg:var(--pp-demo-bg);--dc-demo-fg:var(--pp-demo-fg);--dc-demo-line:#4f4331;
 --dc-viewer:#0c0b09;--dc-viewer-2:#171511;--dc-viewer-line:#36312a;--dc-viewer-text:#efe8da;
 --dc-rail-bg:var(--pp-desk);--dc-rail-line:var(--pp-tab-line);--dc-rail-pick:var(--dc-bg)}

/* type: printed serif, typed data, tracked capitals for printed labels */
.dc-root[data-look=paper] :focus-visible{border-radius:2px}
:where(.dc-root[data-look=paper]) ::selection{background:var(--pp-hl);color:var(--pp-hl-ink)}
:where(.dc-root[data-look=paper]) .dc-icon{stroke-width:1.6}
:where(.dc-root[data-look=paper]) :is(.dc-num,.dc-time,.dc-money,.dc-id,.dc-tooth){letter-spacing:0;word-spacing:normal}
:where(.dc-root[data-look=paper]) .dc-tooth{font-weight:700}
:where(.dc-root[data-look=paper]) .dc-h1{font-weight:400;letter-spacing:-.012em;line-height:1.12}
:where(.dc-root[data-look=paper]) .dc-h2{letter-spacing:0;line-height:1.25}
:where(.dc-root[data-look=paper]) :is(.dc-eyebrow,.dc-menu-h,.dc-sch-lh,.dc-msg-gh,.dc-ch-facts dt,.dc-perio-facts dt,.dc-plan-sums dt,.dc-sch-dl dt,.dc-msg-facts dt,.dc-debug-dl dt){font-family:var(--pp-serif);font-size:.7rem;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:var(--dc-muted)}
:where(.dc-root[data-look=paper]) .dc-field-l{font-size:.72rem;letter-spacing:.13em;text-transform:uppercase;color:var(--dc-text)}
:where(.dc-root[data-look=paper]) :is(.dc-panel-sub,.dc-ptitle-sub){font-style:italic}
:where(.dc-root[data-look=paper]) .dc-ptitle{padding-bottom:14px;border-bottom:3px double var(--pp-ink-rule)}
:where(.dc-root[data-look=paper]) .dc-ptitle-main{gap:6px}
:where(.dc-root[data-look=paper]) .dc-ptitle-sub{font-size:var(--dc-fs-md);color:var(--dc-body)}
:where(.dc-root[data-look=paper]) .dc-meta{font-size:var(--dc-fs-sm)}

/* --- the stamped banner --- */
:where(.dc-root[data-look=paper]) .dc-demo{gap:4px 20px;padding:7px var(--dc-edge-x) 9px;border-bottom:0;font-family:var(--pp-type);font-size:.78rem;line-height:1.4;color:var(--pp-demo-fg);
 background-color:var(--pp-demo-bg);background-image:radial-gradient(circle at 5px 100%,var(--pp-desk) 0 2px,transparent 2.5px),repeating-linear-gradient(-45deg,transparent 0 14px,color-mix(in oklab,var(--pp-demo-ink) 6%,transparent) 14px 16px);
 background-size:10px 4px,auto;background-position:0 100%,0 0;background-repeat:repeat-x,repeat}
:where(.dc-root[data-look=paper]) .dc-synth{gap:2px 10px}
:where(.dc-root[data-look=paper]) .dc-demo .dc-icon{color:var(--pp-demo-ink)}
:where(.dc-root[data-look=paper]) :is(.dc-synth strong,.dc-demo .dc-fact-k){display:inline-block;padding:0 7px;border:2px solid var(--pp-demo-ink);box-shadow:inset 0 0 0 1px var(--pp-demo-bg),inset 0 0 0 2px var(--pp-demo-ink);color:var(--pp-demo-ink);
 font-family:var(--pp-stamp);font-size:.72rem;font-weight:800;letter-spacing:.16em;line-height:1.55;transform:rotate(-1.2deg)}
:where(.dc-root[data-look=paper]) .dc-demo .dc-fact{color:var(--pp-demo-fg);font-weight:400;gap:4px 10px}

/* --- the folder: kraft desk, folder label, tabs on the top edge --- */
:where(.dc-root[data-look=paper]) .dc-head{border-bottom:0;-webkit-backdrop-filter:none;backdrop-filter:none;background-color:var(--pp-desk);
 background-image:linear-gradient(var(--pp-edge-ink),var(--pp-edge-ink)),var(--pp-grain);background-size:100% 1px,auto;background-position:0 100%,0 0;background-repeat:no-repeat,repeat}
:where(.dc-root[data-look=paper]) .dc-head-in{min-height:64px;gap:12px}
:where(.dc-root[data-look=paper]) .dc-brand{align-self:center;gap:9px;padding:5px 12px 5px 5px;background:var(--pp-label);border:1px solid var(--pp-label-line);border-radius:2px;
 box-shadow:inset 0 3px 0 var(--dc-brand),0 1px 2px rgb(60 40 10 / .22)}
:where(.dc-root[data-look=paper]) .dc-brand-mark{width:32px;height:32px;border-radius:50%;background:transparent;color:var(--dc-brand);border:1.5px solid var(--dc-brand);box-shadow:inset 0 0 0 2px var(--pp-label),inset 0 0 0 3px var(--dc-brand)}
:where(.dc-root[data-look=paper]) .dc-brand-t{gap:1px}
:where(.dc-root[data-look=paper]) .dc-brand-t b{font-size:.8rem;letter-spacing:.13em;text-transform:uppercase}
:where(.dc-root[data-look=paper]) .dc-brand-t span{font-size:.75rem;font-style:italic}
:where(.dc-root[data-look=paper]) .dc-nav{align-items:flex-end;gap:2px;margin-left:4px;padding:0 4px}
:where(.dc-root[data-look=paper]) .dc-nav a{isolation:isolate;gap:6px;height:42px;padding:0 16px;border-radius:0;background:none;color:var(--dc-text);font-size:.9375rem;font-weight:400}
:where(.dc-root[data-look=paper]) .dc-nav a::before,:where(.dc-root[data-look=paper]) .dc-nav a::after{content:"";display:block;position:absolute;top:0;bottom:0;width:60%;z-index:-1;
 background:var(--pp-tab);border:1px solid var(--pp-tab-line);border-bottom:0;border-radius:0;box-shadow:inset 0 -1px 0 var(--pp-edge-ink)}
:where(.dc-root[data-look=paper]) .dc-nav a::before{left:0;right:auto;transform:skewX(calc(var(--pp-tab-skew,14deg) * -1));transform-origin:0 100%;border-right:0;border-top-left-radius:5px}
:where(.dc-root[data-look=paper]) .dc-nav a::after{left:auto;right:0;transform:skewX(var(--pp-tab-skew,14deg));transform-origin:100% 100%;border-left:0;border-top-right-radius:5px}
:where(.dc-root[data-look=paper]) .dc-nav a:hover{background:none;color:var(--dc-text)}
:where(.dc-root[data-look=paper]) .dc-nav a:hover::before,:where(.dc-root[data-look=paper]) .dc-nav a:hover::after{background:var(--pp-tab-hover)}
:where(.dc-root[data-look=paper]) .dc-nav a[aria-current=page]{z-index:1;height:47px;font-weight:700}
:where(.dc-root[data-look=paper]) .dc-nav a[aria-current=page]::before,:where(.dc-root[data-look=paper]) .dc-nav a[aria-current=page]::after{inset-block:0;width:60%;background:var(--dc-bg);border:1.5px solid var(--pp-edge-ink);border-bottom:0;box-shadow:none}
:where(.dc-root[data-look=paper]) .dc-nav a[aria-current=page]::before{left:0;right:auto;border-right:0;border-radius:6px 0 0 0}
:where(.dc-root[data-look=paper]) .dc-nav a[aria-current=page]::after{left:auto;right:0;border-left:0;border-radius:0 6px 0 0}
:where(.dc-root[data-look=paper]) .dc-nav a .dc-icon{color:currentColor}
:where(.dc-root[data-look=paper]) .dc-nav a[aria-current=page] .dc-icon{color:var(--dc-brand)}
@container dc-head (min-width:1px){:where(.dc-root[data-look=paper]) .dc-nav a{height:44px}:where(.dc-root[data-look=paper]) .dc-nav a[aria-current=page]{height:48px}}
@container dc-head (max-width:1440px){:where(.dc-root[data-look=paper]) .dc-nav a{padding:0 12px;font-size:.875rem}}
/* 1081 to 1360 wide, six labelled tabs, two-digit counts, the folder label and the tools share one row: trim spacing, never words */
@container dc-head (min-width:1081px) and (max-width:1360px){
 :where(.dc-root[data-look=paper]) .dc-head-in{gap:10px}
 :where(.dc-root[data-look=paper]) .dc-brand{gap:7px;padding-right:10px}
 :where(.dc-root[data-look=paper]) .dc-brand-mark{width:28px;height:28px}
 :where(.dc-root[data-look=paper]) .dc-brand-t b{letter-spacing:.1em}
 :where(.dc-root[data-look=paper]) .dc-nav{margin-left:0;--pp-tab-skew:12deg}
 :where(.dc-root[data-look=paper]) .dc-nav a{gap:5px;padding:0 10px}
 :where(.dc-root[data-look=paper]) .dc-nav .dc-count{min-width:19px;padding:0 3px}}
@container dc-head (max-width:1279px){:where(.dc-root[data-look=paper]) .dc-nav a{gap:4px;padding:0 9px;font-size:.84rem}}
@container dc-head (max-width:1080px){:where(.dc-root[data-look=paper]) .dc-nav a{padding:0 13px}}
:where(.dc-root[data-look=paper]) .dc-head-tools{gap:10px}
:where(.dc-root[data-look=paper]) .dc-me-b{gap:9px;border:1px solid var(--pp-label-line);background:var(--pp-label);border-radius:2px;padding:4px 12px 4px 4px;box-shadow:0 1px 2px rgb(60 40 10 / .22)}
:where(.dc-root[data-look=paper]) .dc-me-b:hover{border-color:var(--dc-text)}
:where(.dc-root[data-look=paper]) .dc-me-t span{font-style:italic}
@container dc-head (max-width:1279px){:where(.dc-root[data-look=paper]) .dc-me-b{padding:4px}}
@container dc-head (min-width:1081px) and (max-width:1360px){:where(.dc-root[data-look=paper]) .dc-head-tools{gap:8px}}
@container dc-head (min-width:1280px) and (max-width:1360px){:where(.dc-root[data-look=paper]) .dc-me-b{gap:7px;padding-right:9px}}

/* the user menu and the phone's More sheet: an index card */
:where(.dc-root[data-look=paper]) .dc-menu{min-width:290px;padding:0 0 8px;background:var(--pp-card);border:1px solid var(--pp-edge);border-radius:2px;box-shadow:var(--dc-shadow-lg)}
:where(.dc-root[data-look=paper]) .dc-menu-set>.dc-menu-h{display:block;width:100%;padding:12px 16px 6px;margin-bottom:2px;border-bottom:2px solid var(--pp-margin-ink);color:var(--dc-text)}
:where(.dc-root[data-look=paper]) .dc-menu-i{border-radius:0;padding:8px 16px;border-bottom:1px solid var(--pp-rule)}
:where(.dc-root[data-look=paper]) .dc-menu-i:hover,:where(.dc-root[data-look=paper]) .dc-menu-i:focus-visible{background:var(--pp-hl-soft)}
:where(.dc-root[data-look=paper]) .dc-menu-i:has(input:checked){background:var(--dc-brand-soft);color:var(--dc-text);font-weight:700}
:where(.dc-root[data-look=paper]) .dc-menu-i small{font-style:italic;font-weight:400}
:where(.dc-root[data-look=paper]) .dc-menu-note{padding:8px 16px;font-style:italic}
:where(.dc-root[data-look=paper]) .dc-menu-sep{height:0;background:none;border-top:3px double var(--pp-rule-strong);margin:4px 0}
:where(.dc-root[data-look=paper]) .dc-menu-look{padding:0 16px 8px}
:where(.dc-root[data-look=paper]) .dc-menu-look .dc-menu-h{padding:8px 0 0}

/* footer, the folder's back edge */
:where(.dc-root[data-look=paper]) .dc-foot{border-top:3px double var(--pp-ink-rule);font-family:var(--pp-type);font-size:.75rem;color:var(--dc-muted)}
:where(.dc-root[data-look=paper]) .dc-foot-b b{font-family:var(--pp-serif);letter-spacing:.12em;text-transform:uppercase;font-size:.72rem}
:where(.dc-root[data-look=paper]) .dc-mockchip{border-radius:2px;border:1.5px solid var(--dc-warn);background:transparent;font-family:var(--pp-stamp);font-size:.66rem;letter-spacing:.12em;text-transform:uppercase;padding:1px 7px;transform:rotate(-2deg)}
:where(.dc-root[data-look=paper]) .dc-degraded{font-family:var(--pp-type)}

/* --- Ask Kiro: a legal pad --- */
:where(.dc-root[data-look=paper]) .dc-asst{background-color:var(--pp-pad);background-image:linear-gradient(90deg,transparent 25px,var(--pp-margin) 25px 26px,transparent 26px 28px,var(--pp-margin) 28px 29px,transparent 29px);
 border-left:1px solid var(--pp-edge);box-shadow:-4px 0 10px -6px rgb(60 40 10 / .35)}
:where(.dc-root[data-look=paper]) .dc-asst-h{padding:20px 14px 12px 40px;background:var(--pp-pad);border-bottom:1px solid var(--pp-rule-strong);box-shadow:inset 0 9px 0 var(--pp-binding)}
:where(.dc-root[data-look=paper]) .dc-asst-h .dc-h2{font-size:.9rem;letter-spacing:.16em;text-transform:uppercase}
:where(.dc-root[data-look=paper]) .dc-asst-b{padding:16px 16px 24px 40px}
:where(.dc-root[data-look=paper]) .dc-asst:popover-open{border-left:1px solid var(--pp-edge);box-shadow:var(--dc-shadow-lg)}
:where(.dc-root[data-look=paper]) .dc-asst::backdrop{background:rgb(40 26 8 / .5)}

/* --- kit: sheets with a printed header rule --- */
:where(.dc-root[data-look=paper]) .dc-panel{padding:20px 24px 24px;gap:16px;background:var(--dc-surface);border:1px solid var(--pp-edge);border-radius:2px;box-shadow:var(--pp-sheet)}
:where(.dc-root[data-look=paper]) .dc-panel.is-flush{padding:0;gap:0}
:where(.dc-root[data-look=paper]) .dc-panel.is-flush>.dc-panel-h{padding:18px 22px 12px}
:where(.dc-root[data-look=paper]) .dc-panel-h{position:relative;padding-bottom:10px;border-bottom:2px solid var(--pp-ink-rule);margin-bottom:3px}
:where(.dc-root[data-look=paper]) .dc-panel-h::after{content:"";position:absolute;left:0;right:0;bottom:-5px;border-top:1px solid var(--pp-ink-rule)}
:where(.dc-root[data-look=paper]) .dc-panel-t{gap:10px;align-items:center}
:where(.dc-root[data-look=paper]) .dc-panel-h .dc-h2{font-size:.84rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--dc-text)}
:where(.dc-root[data-look=paper]) .dc-panel-sub{margin-top:1px;text-transform:none}
:where(.dc-root[data-look=paper]) .dc-panel-i{width:24px;height:24px;margin:0;border-radius:2px;background:transparent;color:var(--dc-text)}
/* main sheets: punched holes and a red margin */
:where(.dc-root[data-look=paper]) :is(.dc-hud-day,.dc-ch-banner,.dc-ch-odo-p,.dc-clm-detail,.dc-msg-detail){padding-left:56px;background-image:var(--pp-holes),var(--pp-margin-rule)}

/* index cards and stamps */
:where(.dc-root[data-look=paper]) .dc-chip{gap:5px;padding:1px 7px;border:1.5px solid currentColor;border-radius:2px;background:color-mix(in oklab,currentColor 6%,transparent);
 font-family:var(--pp-stamp);font-size:.68rem;font-weight:800;letter-spacing:.08em;line-height:1.5;text-transform:uppercase}
:where(.dc-root[data-look=paper]) .dc-chip.dc-tone-alert{text-transform:none;letter-spacing:.01em;font-size:.76rem;font-weight:700}
:where(.dc-root[data-look=paper]) .dc-chip.is-solid.dc-tone-alert{background:var(--dc-alert);border-color:var(--dc-alert);color:var(--pp-paper-on-ink);box-shadow:0 1px 1px rgb(60 10 5 / .25)}
.dc-root.dc-dark[data-look=paper] .dc-chip.is-solid.dc-tone-alert{color:#2a0905}
:where(.dc-root[data-look=paper]) .dc-count{border-radius:2px;border:1px solid currentColor;font-family:var(--pp-type);font-size:.72rem;font-weight:700;min-width:21px;height:20px;padding:0 5px}
:where(.dc-root[data-look=paper]) .dc-count.dc-tone-neutral{background:var(--dc-surface)}
:where(.dc-root[data-look=paper]) .dc-count.dc-tone-ai{background:var(--pp-hl);color:var(--pp-hl-ink);border-color:color-mix(in oklab,var(--pp-hl-ink) 55%,var(--pp-hl))}
:where(.dc-root[data-look=paper]) .dc-ai-tag{gap:5px;padding:1px 7px;border:1.5px dashed var(--dc-ai);border-radius:2px;background:var(--dc-ai-bg);font-family:var(--pp-stamp);font-size:.66rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
:where(.dc-root[data-look=paper]) .dc-kbd{border-radius:3px;font-family:var(--pp-type);background:var(--pp-card)}
:where(.dc-root[data-look=paper]) .dc-avatar{background:var(--pp-card);border:1.5px solid var(--dc-text);color:var(--dc-text);font-family:var(--pp-type);font-weight:700;letter-spacing:0}
:where(.dc-root[data-look=paper]) .dc-avatar.dc-prov-teal{background:color-mix(in oklab,var(--dc-p-teal) 12%,var(--pp-card));border-color:var(--dc-p-teal)}
:where(.dc-root[data-look=paper]) .dc-avatar.dc-prov-violet{background:color-mix(in oklab,var(--dc-p-violet) 12%,var(--pp-card));border-color:var(--dc-p-violet)}
:where(.dc-root[data-look=paper]) .dc-avatar.dc-prov-amber{background:color-mix(in oklab,var(--dc-p-amber) 12%,var(--pp-card));border-color:var(--dc-p-amber)}
:where(.dc-root[data-look=paper]) .dc-pdot{box-shadow:0 0 0 1.5px var(--dc-surface),0 0 0 2.5px currentColor}
:where(.dc-root[data-look=paper]) .dc-conf-bars i{border-radius:0}

/* buttons: printed labels, ink outline, ink fill on hover */
:where(.dc-root[data-look=paper]) .dc-btn{gap:7px;border:1.5px solid var(--dc-text);border-radius:2px;background:var(--dc-surface);color:var(--dc-text);box-shadow:none;transition:none;
 font-family:var(--pp-serif);font-size:.75rem;font-weight:700;letter-spacing:.09em;text-transform:uppercase;padding:7px 15px;max-width:100%;white-space:normal;text-align:center}
:where(.dc-root[data-look=paper]) .dc-btn:hover{background:var(--dc-text);border-color:var(--dc-text);color:var(--dc-surface)}
:where(.dc-root[data-look=paper]) .dc-btn:active{transform:none}
:where(.dc-root[data-look=paper]) .dc-btn-sm{font-size:.69rem;padding:4px 10px;border-radius:2px}
:where(.dc-root[data-look=paper]) .dc-btn-lg{font-size:.82rem;padding:10px 22px;border-radius:2px}
:where(.dc-root[data-look=paper]) .dc-btn-icon{padding:7px}
:where(.dc-root[data-look=paper]) .dc-btn-icon.dc-btn-sm{padding:5px}
:where(.dc-root[data-look=paper]) .dc-btn-primary{background:var(--dc-brand);border-color:var(--dc-brand);color:var(--dc-brand-fg)}
:where(.dc-root[data-look=paper]) .dc-btn-primary:hover{background:var(--dc-brand-strong);border-color:var(--dc-brand-strong);color:var(--dc-brand-fg)}
:where(.dc-root[data-look=paper]) .dc-btn-ai{background:var(--dc-ai);border-color:var(--dc-ai);color:var(--pp-paper-on-ink)}
:where(.dc-root[data-look=paper]) .dc-btn-ai:hover{background:color-mix(in oklab,var(--dc-ai) 80%,black);border-color:color-mix(in oklab,var(--dc-ai) 80%,black);color:var(--pp-paper-on-ink)}
.dc-root.dc-dark[data-look=paper] .dc-btn-ai:hover{background:color-mix(in oklab,var(--dc-ai) 84%,white);border-color:transparent;color:#160f33}
:where(.dc-root[data-look=paper]) .dc-btn-danger{color:var(--dc-alert);border-color:var(--dc-alert);background:var(--dc-surface)}
:where(.dc-root[data-look=paper]) .dc-btn-danger:hover{background:var(--dc-alert);border-color:var(--dc-alert);color:var(--dc-surface)}
:where(.dc-root[data-look=paper]) .dc-btn-ghost{border-color:transparent;background:transparent;color:var(--dc-body)}
:where(.dc-root[data-look=paper]) .dc-btn-ghost:hover{background:color-mix(in oklab,var(--dc-text) 9%,transparent);border-color:transparent;color:var(--dc-text)}
:where(.dc-root[data-look=paper]) .dc-btn-quiet{background:var(--dc-sunk);border-color:var(--dc-line-strong);border-style:dashed;color:var(--dc-text)}
:where(.dc-root[data-look=paper]) .dc-btn-quiet:hover{background:var(--dc-text);border-style:solid;color:var(--dc-surface)}
:where(.dc-root[data-look=paper]) .dc-img-page a.dc-btn-secondary:hover{color:var(--dc-surface)}
:where(.dc-root[data-look=paper]) .dc-btn.dc-ask-head{padding-inline:12px;letter-spacing:.07em;background:var(--pp-label);border:1.5px dashed var(--dc-ai);color:var(--dc-ai)}
:where(.dc-root[data-look=paper]) .dc-btn.dc-ask-head:hover{background:var(--dc-ai);border-style:solid;border-color:var(--dc-ai);color:var(--pp-label)}
:where(.dc-root[data-look=paper]) .dc-btn.dc-ask-head.is-on{background:var(--dc-ai-bg);border-style:solid;color:var(--dc-ai)}
@container dc-head (min-width:1081px) and (max-width:1360px){:where(.dc-root[data-look=paper]) .dc-btn.dc-ask-head{padding-inline:10px;letter-spacing:.05em}}

/* circle one: segmented choices are printed options, the chosen one circled in blue ink */
:where(.dc-root[data-look=paper]) .dc-seg{gap:4px;padding:4px 6px;border:0;border-radius:0;background:none}
:where(.dc-root[data-look=paper]) .dc-seg-b{position:relative;border:0;border-radius:0;padding:4px 11px;color:var(--dc-body);font-weight:400;font-size:var(--dc-fs-sm)}
:where(.dc-root[data-look=paper]) .dc-seg-b:hover{color:var(--dc-text);text-decoration:underline;text-decoration-color:var(--dc-line-strong);text-underline-offset:4px}
:where(.dc-root[data-look=paper]) .dc-seg-b[aria-checked=true]{background:none;border-color:transparent;box-shadow:none;color:var(--dc-text);font-weight:700;text-decoration:none}
:where(.dc-root[data-look=paper]) .dc-seg-b[aria-checked=true]::before{content:"";position:absolute;inset:-1px -2px;border:2px solid var(--dc-brand);border-radius:50%;transform:rotate(-2.5deg);pointer-events:none}
:where(.dc-root[data-look=paper]) .dc-seg-sm .dc-seg-b{font-size:var(--dc-fs-xs);padding:3px 10px}
:where(.dc-root[data-look=paper]) .dc-seg-n{font-family:var(--pp-type);font-size:.72rem;color:var(--dc-muted)}

/* section links inside a page: index dividers */
:where(.dc-root[data-look=paper]) .dc-subnav{border-bottom:0}
:where(.dc-root[data-look=paper]) .dc-subnav-row{gap:3px;align-items:flex-end;padding:6px 4px 0;background:linear-gradient(var(--pp-edge-ink),var(--pp-edge-ink)) 0 100%/100% 1px no-repeat}
:where(.dc-root[data-look=paper]) .dc-subnav-a{padding:8px 15px 8px;border:1px solid var(--pp-tab-line);border-bottom:0;border-radius:5px 5px 0 0;background:var(--pp-tab);box-shadow:inset 0 -1px 0 var(--pp-edge-ink);color:var(--dc-body)}
:where(.dc-root[data-look=paper]) .dc-subnav-a:hover{background:var(--pp-tab-hover);color:var(--dc-text)}
:where(.dc-root[data-look=paper]) .dc-subnav-a[aria-current=page]{background:var(--dc-bg);border:1.5px solid var(--pp-edge-ink);border-bottom:0;box-shadow:none;color:var(--dc-text);font-weight:700}
:where(.dc-root[data-look=paper]) .dc-subnav-a[aria-current=page]::after{display:none}
:where(.dc-root[data-look=paper]) .dc-ch-nav .dc-subnav-a{color:var(--dc-body)}

/* form fields: typed on a printed line */
:where(.dc-root[data-look=paper]) :is(.dc-input,.dc-select select,.dc-search input){border:0;border-bottom:1.5px solid var(--dc-line-strong);border-radius:0;background-color:var(--pp-field);color:var(--dc-text);font-family:var(--pp-type)}
:where(.dc-root[data-look=paper]) :is(.dc-input,.dc-search input)::placeholder{font-family:var(--pp-serif);font-style:italic;color:var(--dc-muted);opacity:1}
:where(.dc-root[data-look=paper]) :is(.dc-input,.dc-search input):focus-visible{border-bottom-color:var(--dc-brand)}
:where(.dc-root[data-look=paper]) .dc-textarea{border:1px solid var(--dc-line-strong);background-color:var(--dc-surface);line-height:1.6;padding:9px 12px;
 background-image:repeating-linear-gradient(transparent 0 calc(1.6em - 1px),var(--pp-rule) calc(1.6em - 1px) 1.6em);background-position:0 9px;background-attachment:local}
:where(.dc-root[data-look=paper]) .dc-switch-t{width:40px;height:22px;border-radius:2px;background:var(--dc-surface);border:1.5px solid var(--dc-text);transition:none}
:where(.dc-root[data-look=paper]) .dc-switch-t::after{top:2px;left:2px;width:15px;height:15px;border-radius:1px;background:var(--dc-text);box-shadow:none;transition:none}
:where(.dc-root[data-look=paper]) .dc-switch input:checked+.dc-switch-t{background:var(--dc-brand);border-color:var(--dc-brand)}
:where(.dc-root[data-look=paper]) .dc-switch input:checked+.dc-switch-t::after{background:var(--dc-brand-fg);transform:translateX(18px)}

/* ledgers */
:where(.dc-root[data-look=paper]) .dc-table-wrap{border:1px solid var(--pp-edge);border-radius:2px;background:var(--dc-surface);box-shadow:var(--pp-sheet)}
:where(.dc-root[data-look=paper]) .dc-table :is(th,td){border-bottom:1px solid var(--pp-rule)}
:where(.dc-root[data-look=paper]) .dc-table :is(th,td)+:is(th,td){border-left:1px solid var(--pp-col-rule)}
:where(.dc-root[data-look=paper]) .dc-table thead th{background:var(--dc-surface);color:var(--dc-text);font-family:var(--pp-serif);font-size:.7rem;letter-spacing:.14em;border-bottom:3px double var(--pp-ink-rule)}
:where(.dc-root[data-look=paper]) .dc-table tbody tr.is-link:hover>*{background:var(--pp-hl-soft)}
:where(.dc-root[data-look=paper]) .dc-linkbtn{font-family:var(--pp-type)}

/* states */
:where(.dc-root[data-look=paper]) .dc-sk{border-radius:0;animation:none;background:var(--dc-surface) repeating-linear-gradient(transparent 0 13px,var(--pp-rule) 13px 14px);border:1px dashed var(--pp-edge)}
:where(.dc-root[data-look=paper]) .dc-empty-i{border-radius:50%;border:1.5px dashed var(--dc-line-strong);background:transparent;color:var(--dc-muted)}
:where(.dc-root[data-look=paper]) .dc-empty-t{font-size:var(--dc-fs-lg);font-weight:400;font-style:italic}
:where(.dc-root[data-look=paper]) .dc-errcard-i{border-radius:2px;background:var(--dc-alert);color:var(--pp-paper-on-ink);border-color:var(--dc-alert)}
:where(.dc-root[data-look=paper]) .dc-code{font-family:var(--pp-mono)}
:where(.dc-root[data-look=paper]) .dc-note{border:0;border-left:3px solid var(--dc-line-strong);border-radius:0;background:var(--dc-sunk);font-size:var(--dc-fs-sm)}
:where(.dc-root[data-look=paper]) .dc-note-ai{background:var(--dc-ai-bg);border-left-color:var(--dc-ai)}
:where(.dc-root[data-look=paper]) .dc-note-warn{background:var(--dc-warn-bg);border-left-color:var(--dc-warn)}
:where(.dc-root[data-look=paper]) .dc-unset-note{border-radius:0;border:1.5px dashed var(--dc-warn)}
:where(.dc-root[data-look=paper]) .dc-alerts{border-radius:2px;border:2px solid var(--dc-alert);background:var(--dc-surface);box-shadow:inset 0 0 0 2px var(--dc-surface),inset 0 0 0 3px var(--dc-alert)}
:where(.dc-root[data-look=paper]) .dc-fact-line{border-top:1px dashed var(--dc-line-strong)}
:where(.dc-root[data-look=paper]) .dc-decided{font-family:var(--pp-type);font-weight:400}
:where(.dc-root[data-look=paper]) .dc-preset{border-radius:2px;font-family:var(--pp-serif);font-size:var(--dc-fs-xs)}
:where(.dc-root[data-look=paper]) .dc-preset[aria-pressed=true]{background:var(--dc-surface);border:2px solid var(--dc-alert);font-weight:700}
/* the AI run slip */
:where(.dc-root[data-look=paper]) .dc-run{border:1.5px dashed var(--dc-ai);border-radius:2px;background:var(--dc-ai-bg)}
:where(.dc-root[data-look=paper]) .dc-run[data-state=succeeded]{border-color:var(--dc-ok);border-style:solid;background:var(--dc-ok-bg)}
:where(.dc-root[data-look=paper]) :is(.dc-run[data-state=failed],.dc-run[data-state=cancelled]){border-color:var(--dc-alert);border-style:solid;background:var(--dc-alert-bg)}
:where(.dc-root[data-look=paper]) .dc-run-confirm{background:var(--dc-surface)}
:where(.dc-root[data-look=paper]) .dc-run-s{font-size:.78rem;letter-spacing:.12em;text-transform:uppercase}
:where(.dc-root[data-look=paper]) .dc-notice{border-radius:0;border:1px solid var(--pp-edge);background:var(--dc-surface)}
:where(.dc-root[data-look=paper]) .dc-steps i{width:11px;height:11px;border-radius:1px;border:1.5px solid var(--dc-line-strong);position:relative}
:where(.dc-root[data-look=paper]) .dc-steps .on i{background:transparent;border-color:var(--dc-ai)}
:where(.dc-root[data-look=paper]) .dc-steps .on i::before{content:"✓";position:absolute;left:0;top:-6px;font:800 14px/1 var(--pp-stamp);color:var(--dc-ai)}
:where(.dc-root[data-look=paper]) .dc-steps .now i{background:var(--pp-hl);box-shadow:none}
:where(.dc-root[data-look=paper]) .dc-progress{height:7px;border-radius:0;background:var(--dc-surface);border:1px solid var(--dc-ai-line)}
:where(.dc-root[data-look=paper]) .dc-progress span{width:100%;border-radius:0;animation:none;transform:none;background:repeating-linear-gradient(-45deg,var(--dc-ai) 0 1.5px,transparent 1.5px 5px)}
:where(.dc-root[data-look=paper]) .dc-sends li::before{border-radius:0;width:6px;height:1.5px;margin-top:10px}

/* --- Today: index cards, a sticky note, the alert form, visit cards --- */
:where(.dc-root[data-look=paper]) .dc-hud-sum{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}
:where(.dc-root[data-look=paper]) .dc-hud-sum>li{display:flex;min-width:0}
:where(.dc-root[data-look=paper]) .dc-hud-stat{flex:1;min-width:0;position:relative;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:0 9px;padding:9px 13px 8px;
 border:1px solid var(--pp-edge);border-radius:2px;background:var(--pp-card);box-shadow:var(--pp-card-shadow);font-size:var(--dc-fs-sm);font-weight:400;text-align:left}
:where(.dc-root[data-look=paper]) .dc-hud-stat b{justify-self:start;font-family:var(--pp-type);font-size:1.75rem;line-height:1.15;color:var(--dc-text)}
:where(.dc-root[data-look=paper]) .dc-hud-stat>span{grid-column:1/-1;margin-top:5px;padding:3px 0 2px;border-top:1.5px solid var(--pp-margin-ink);border-bottom:1px solid var(--pp-rule);line-height:1.35;color:var(--dc-body)}
:where(.dc-root[data-look=paper]) .dc-hud-stat::before{content:"";position:absolute;top:-1px;right:14px;width:16px;height:10px;background:var(--dc-hud-c,var(--dc-muted));border-radius:0 0 2px 2px}
:where(.dc-root[data-look=paper]) .dc-hud-stat:is(a,button):hover{background:var(--pp-hl-soft);border-color:var(--dc-line-strong);color:var(--dc-text)}
:where(.dc-root[data-look=paper]) .dc-hud-stat:not(.is-zero):is([data-tone=alert],[data-tone=warn],[data-tone=ai]){border-color:var(--pp-edge);border-style:solid;background:var(--pp-card)}
:where(.dc-root[data-look=paper]) .dc-hud-stat:not(.is-zero):is([data-tone=alert],[data-tone=warn],[data-tone=ai]):hover{background:var(--pp-hl-soft)}
:where(.dc-root[data-look=paper]) .dc-hud-stat:not(.is-zero)[data-tone=alert] b{color:var(--dc-alert)}
:where(.dc-root[data-look=paper]) .dc-hud-stat:not(.is-zero)[data-tone=ai] b{background:linear-gradient(transparent 20%,var(--pp-hl) 20% 88%,transparent 88%);padding:0 5px;margin-left:-4px;color:var(--pp-hl-ink)}
:where(.dc-root[data-look=paper]) .dc-hud-stat.is-zero{background:transparent;border-style:dashed;border-color:var(--dc-line-strong);box-shadow:none}
:where(.dc-root[data-look=paper]) .dc-hud-stat.is-zero::before{display:none}
:where(.dc-root[data-look=paper]) .dc-hud-stat.is-zero>span{border-top-color:var(--dc-line-strong);border-bottom-color:transparent}
:where(.dc-root[data-look=paper]) .dc-hud-sum .dc-hud-stat{border-radius:2px}
:where(.dc-root[data-look=paper]) .dc-hud-alerts{border:2px solid var(--dc-alert);background:var(--dc-surface);box-shadow:inset 0 0 0 3px var(--dc-surface),inset 0 0 0 4px var(--dc-alert),var(--pp-sheet)}
:where(.dc-root[data-look=paper]) .dc-hud-alerts .dc-panel-h{border-bottom-color:var(--dc-alert)}
:where(.dc-root[data-look=paper]) .dc-hud-alerts .dc-panel-h::after{border-top-color:var(--dc-alert)}
:where(.dc-root[data-look=paper]) .dc-hud-alerts .dc-panel-h .dc-h2{color:var(--dc-alert)}
:where(.dc-root[data-look=paper]) .dc-hud-alerts .dc-panel-i{background:var(--dc-alert);color:var(--pp-paper-on-ink)}
:where(.dc-root[data-look=paper]) .dc-hud-alist li{border-top:1px solid var(--dc-alert-line)}
:where(.dc-root[data-look=paper]) .dc-hud-alist .dc-time{font-weight:400}
:where(.dc-root[data-look=paper]) .dc-hud-alert{font-weight:700}
:where(.dc-root[data-look=paper]) .dc-hud-chairs{gap:18px}
:where(.dc-root[data-look=paper]) .dc-hud-chair-h{padding-bottom:5px;border-bottom:3px double var(--pp-ink-rule);font-size:.76rem;letter-spacing:.14em;text-transform:uppercase}
:where(.dc-root[data-look=paper]) .dc-hud-chair-h .dc-meta{font-size:.76rem;font-style:italic;letter-spacing:0;text-transform:none}
:where(.dc-root[data-look=paper]) .dc-hud-visits{gap:12px}
:where(.dc-root[data-look=paper]) .dc-hud-visit{gap:4px;padding:0 13px 11px;border:1px solid var(--pp-edge);border-radius:2px;background:var(--pp-card);box-shadow:var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) .dc-hud-vtop{padding:8px 0 6px;margin-bottom:3px;border-bottom:2px solid var(--dc-hud-p)}
:where(.dc-root[data-look=paper]) .dc-hud-vtop .dc-time{font-weight:400;font-size:var(--dc-fs-md)}
:where(.dc-root[data-look=paper]) .dc-hud-vname{font-size:1.0625rem}
:where(.dc-root[data-look=paper]) .dc-hud-flags{gap:5px;margin-top:4px}
:where(.dc-root[data-look=paper]) .dc-hud-needp{--dc-surface:var(--pp-note);background-color:var(--pp-note);background-image:linear-gradient(var(--pp-note-top),var(--pp-note));background-size:100% 14px;background-repeat:no-repeat;
 border:0;border-radius:0 0 2px 2px;box-shadow:var(--pp-note-shadow)}
.dc-root.dc-dark[data-look=paper] .dc-hud-needp{--dc-muted:#d1c4a3}
:where(.dc-root[data-look=paper]) .dc-hud-needp .dc-panel-h{border-bottom:1.5px solid var(--pp-note-rule);margin-bottom:0}
:where(.dc-root[data-look=paper]) .dc-hud-needp .dc-panel-h::after{display:none}
:where(.dc-root[data-look=paper]) .dc-hud-need{border-top:1px solid var(--pp-note-rule)}
:where(.dc-root[data-look=paper]) .dc-hud-need:first-child{border-top:0}
:where(.dc-root[data-look=paper]) :is(.dc-hud-need-i,.dc-hud-need-i[data-tone]){width:26px;height:26px;border-radius:50%;background:transparent;border:1.5px solid currentColor}
:where(.dc-root[data-look=paper]) .dc-hud-need-i[data-tone=ai]{border-style:dashed}
:where(.dc-root[data-look=paper]) .dc-need-ids{font-size:.74rem}
:where(.dc-root[data-look=paper]) .dc-hud-nlist b{font-family:var(--pp-type);font-weight:700;font-size:1.375rem}

/* --- Schedule: the appointment book --- */
:where(.dc-root[data-look=paper]) .dc-sch-board{border:1px solid var(--pp-edge);border-radius:2px;background:var(--dc-surface);box-shadow:var(--pp-sheet)}
:where(.dc-root[data-look=paper]) :is(.dc-sch-corner,.dc-sch-ch){background:var(--dc-surface);border-bottom:3px double var(--pp-ink-rule)}
:where(.dc-root[data-look=paper]) .dc-sch-ch{border-left:1px solid var(--pp-col-rule);padding:9px 12px}
:where(.dc-root[data-look=paper]) .dc-sch-ch b{font-size:.78rem;letter-spacing:.14em;text-transform:uppercase}
:where(.dc-root[data-look=paper]) .dc-sch-ch span{font-style:italic}
:where(.dc-root[data-look=paper]) .dc-sch-hour{border-top:1px solid var(--pp-rule-strong);background:linear-gradient(var(--pp-rule),var(--pp-rule)) no-repeat 3.75rem 50%/calc(100% - 3.75rem) 1px}
:where(.dc-root[data-look=paper]) .dc-sch-hour .dc-time{font-size:.75rem;color:var(--dc-body)}
:where(.dc-root[data-look=paper]) .dc-sch-col{border-left:1px solid var(--pp-col-rule)}
:where(.dc-root[data-look=paper]) .dc-sch-hour+.dc-sch-col{border-left:3px double var(--pp-margin)}
:where(.dc-root[data-look=paper]) :is(.dc-sch-block,.dc-sch-item){border:0;border-left:6px solid var(--dc-sch-p);border-radius:0;background:color-mix(in oklab,var(--dc-sch-p) 15%,var(--dc-surface));color:var(--dc-text);box-shadow:0 1px 1px rgb(60 40 10 / .18)}
:where(.dc-root[data-look=paper]) :is(.dc-sch-block,.dc-sch-item):hover{background:color-mix(in oklab,var(--dc-sch-p) 24%,var(--dc-surface))}
:where(.dc-root[data-look=paper]) .dc-sch-block.is-sel{box-shadow:0 0 0 2px var(--dc-text)}
:where(.dc-root[data-look=paper]) :is(.dc-sch-block,.dc-sch-item):is(.is-cancelled,.is-no_show){border-left-style:double;background:repeating-linear-gradient(-45deg,var(--dc-surface) 0 5px,var(--dc-sunk) 5px 7px);color:var(--dc-muted)}
:where(.dc-root[data-look=paper]) .dc-sch-b1 .dc-time{font-weight:700}
:where(.dc-root[data-look=paper]) .dc-sch-b2{font-size:.84rem}
:where(.dc-root[data-look=paper]) .dc-sch-st{font-style:italic;font-weight:400}
:where(.dc-root[data-look=paper]) .dc-sch-now{background:var(--dc-alert);height:1.5px}
:where(.dc-root[data-look=paper]) .dc-sch-now span{border-radius:0;width:9px;height:9px;transform:rotate(45deg)}
:where(.dc-root[data-look=paper]) .dc-sch-dl dd{font-family:var(--pp-type);font-size:.875rem}
:where(.dc-root[data-look=paper]) .dc-sch-alertlink{border-radius:2px;border:2px solid var(--dc-alert);background:var(--dc-surface)}
:where(.dc-root[data-look=paper]) .dc-sch-dialog{border-radius:2px;border-color:var(--pp-edge);background:var(--pp-card)}
:where(.dc-root[data-look=paper]) .dc-sch-legend{font-style:italic}

/* --- Patients: a ledger, or index cards --- */
:where(.dc-root[data-look=paper]) .dc-pts-name a{font-size:var(--dc-fs-md)}
:where(.dc-root[data-look=paper]) .dc-pts-sub{font-family:var(--pp-type);font-size:.74rem}
:where(.dc-root[data-look=paper]) .dc-pts-card{border:1px solid var(--pp-edge);border-radius:2px;background:var(--pp-card);box-shadow:var(--pp-card-shadow);
 background-image:linear-gradient(transparent 33px,var(--pp-margin-ink) 33px 34.5px,transparent 34.5px)}
:where(.dc-root[data-look=paper]) .dc-pts-card:hover{border-color:var(--dc-line-strong);background-color:var(--pp-hl-soft)}

/* --- Chart: the face sheet, dividers, the printed tooth chart --- */
:where(.dc-root[data-look=paper]) .dc-ch-banner{border:1px solid var(--pp-edge);border-radius:2px;box-shadow:var(--pp-sheet);padding-block:18px}
:where(.dc-root[data-look=paper]) .dc-ch-who .dc-h1{font-family:var(--pp-type);font-size:1.9rem;letter-spacing:0}
:where(.dc-root[data-look=paper]) .dc-ch-pref{font-family:var(--pp-serif);font-style:italic}
:where(.dc-root[data-look=paper]) .dc-ch-facts{gap:10px 0}
:where(.dc-root[data-look=paper]) .dc-ch-facts>div{padding:0 16px;border-left:1px solid var(--pp-col-rule)}
:where(.dc-root[data-look=paper]) .dc-ch-facts dd{font-family:var(--pp-type);font-weight:400;font-size:.875rem}
:where(.dc-root[data-look=paper]) .dc-ch-alerts{border-top:1px dashed var(--dc-line-strong)}
:where(.dc-root[data-look=paper]) .dc-ch-kind{border-radius:2px;border:1.5px solid currentColor;font-family:var(--pp-stamp);font-weight:800;background:transparent}
:where(.dc-root[data-look=paper]) .dc-ch-note.is-rejected{background:var(--dc-sunk)}
:where(.dc-root[data-look=paper]) .dc-ch-nfoot{border-top:1px dashed var(--dc-line-strong)}
:where(.dc-root[data-look=paper]) .dc-ch-dlist>li{border-radius:0;border:0;border-left:3px solid var(--dc-line-strong);background:var(--dc-sunk)}
:where(.dc-root[data-look=paper]) .dc-ch-dlist>li.is-ai{border:0;border-left:3px dashed var(--dc-ai);background:var(--dc-ai-bg)}
:where(.dc-root[data-look=paper]) .dc-ch-crow{border-radius:0;border:0;border-bottom:1px solid var(--pp-rule);background:transparent;padding:9px 4px}
:where(.dc-root[data-look=paper]) .dc-ch-crow.is-ai{border:1.5px dashed var(--dc-ai-line);background:var(--dc-ai-bg);padding:9px 10px}
:where(.dc-root[data-look=paper]) .dc-ch-crow.is-sel{border:2px solid var(--dc-brand);background:var(--dc-brand-soft);padding:9px 10px}
:where(.dc-root[data-look=paper]) .dc-ch-ch{font-family:var(--pp-serif);letter-spacing:.14em}
:where(.dc-root[data-look=paper]) .dc-odo-t{border-radius:0;color:var(--dc-body)}
:where(.dc-root[data-look=paper]) .dc-odo-t:hover{background:var(--pp-hl-soft)}
:where(.dc-root[data-look=paper]) .dc-odo-t.is-ai{border:1.5px dashed var(--dc-ai);background:var(--dc-ai-bg)}
:where(.dc-root[data-look=paper]) .dc-odo-t.is-sel{border:2px solid var(--dc-brand);border-radius:50%/34%;background:transparent}
:where(.dc-root[data-look=paper]) .dc-odo-n{font-family:var(--pp-type);font-weight:700;font-size:.8rem}
:where(.dc-root[data-look=paper]) .dc-odo-crown{stroke:color-mix(in oklab,var(--dc-text) 78%,var(--dc-surface));stroke-width:1.3}
:where(.dc-root[data-look=paper]) .dc-odo-root{fill:var(--dc-surface);stroke:color-mix(in oklab,var(--dc-text) 55%,var(--dc-surface));stroke-width:1.1}
:where(.dc-root[data-look=paper]) .dc-odo:not(.is-quad) .dc-odo-grid::before{border-left:1px dashed var(--pp-ink-rule)}
:where(.dc-root[data-look=paper]) .dc-odo:not(.is-quad) .dc-odo-grid::after{border-top:1px dashed var(--pp-ink-rule)}
:where(.dc-root[data-look=paper]) .dc-odo-sides{font-style:italic;font-weight:400}
:where(.dc-root[data-look=paper]) .dc-odo-legend{border-top:3px double var(--pp-rule-strong)}
:where(.dc-root[data-look=paper]) :is(.dc-odo-sw,.dc-odo-ai){border-radius:0}
/* perio: a printed grid, deep pockets circled in red */
:where(.dc-root[data-look=paper]) .dc-perio-facts>div{border-left:1px solid var(--pp-col-rule)}
:where(.dc-root[data-look=paper]) .dc-perio-facts>div.is-warn{border-left:3px solid var(--dc-warn)}
:where(.dc-root[data-look=paper]) .dc-perio-facts>div.is-alert{border-left:3px solid var(--dc-alert)}
:where(.dc-root[data-look=paper]) .dc-perio-facts dd b{font-family:var(--pp-type)}
:where(.dc-root[data-look=paper]) .dc-perio-v{font-family:var(--pp-mono);border-radius:0}
:where(.dc-root[data-look=paper]) :is(.dc-perio-d.is-5 .dc-perio-v,.dc-perio-kv.is-5){background:transparent;border:1.5px solid var(--dc-alert);border-radius:50%;padding:0 4px}
:where(.dc-root[data-look=paper]) .dc-perio-bar{border-radius:0;width:5px}
:where(.dc-root[data-look=paper]) .dc-perio-kv{border-radius:0;font-family:var(--pp-mono)}
/* plan: a ledger with a double rule under the totals */
:where(.dc-root[data-look=paper]) .dc-plan-phn{border-radius:50%;background:transparent;border:1.5px solid var(--dc-brand);font-family:var(--pp-type)}
:where(.dc-root[data-look=paper]) .dc-plan-phh .dc-h3{font-size:.8rem;letter-spacing:.14em;text-transform:uppercase}
:where(.dc-root[data-look=paper]) .dc-plan-sub{font-family:var(--pp-type)}
:where(.dc-root[data-look=paper]) .dc-plan-it{border:0;border-bottom:1px solid var(--pp-rule);border-radius:0;background:transparent;padding:12px 6px}
:where(.dc-root[data-look=paper]) .dc-plan-it.is-existing{background:repeating-linear-gradient(-45deg,transparent 0 6px,color-mix(in oklab,var(--dc-sunk) 80%,transparent) 6px 8px)}
:where(.dc-root[data-look=paper]) .dc-plan-surf{border-radius:0;font-family:var(--pp-type)}
:where(.dc-root[data-look=paper]) .dc-plan-tot{border-top:2px solid var(--pp-ink-rule)}
:where(.dc-root[data-look=paper]) .dc-plan-sums dd{font-family:var(--pp-type);border-bottom:3px double currentColor;width:fit-content}
:where(.dc-root[data-look=paper]) .dc-plan-split{border-radius:0;border:1px solid var(--dc-text)}
:where(.dc-root[data-look=paper]) .dc-plan-legend i{border-radius:0}

/* --- Imaging: films in cardboard mounts --- */
:where(.dc-root[data-look=paper]) .dc-viewer{border:10px solid var(--pp-mount);border-radius:2px;box-shadow:inset 0 0 0 1px #000,0 0 0 1px var(--pp-mount-line),var(--dc-shadow-md)}
:where(.dc-root[data-look=paper]) .dc-img-tools{border-radius:2px;border:1px solid var(--pp-edge);background:var(--dc-surface);box-shadow:var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) .dc-img-tools .dc-btn[aria-pressed=true]{background:var(--dc-text);border-color:var(--dc-text);color:var(--dc-surface)}
:where(.dc-root[data-look=paper]) .dc-img-zoomv{font-family:var(--pp-type)}
:where(.dc-root[data-look=paper]) .dc-thumb{padding:8px 8px 10px;border:1px solid var(--pp-edge);border-radius:0;background:var(--pp-card);box-shadow:var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) .dc-thumb.has-drafts{border-color:var(--pp-edge);box-shadow:inset 0 -3px 0 var(--pp-hl),var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) :is(.dc-img-thumb-pic,.dc-img-film-pic){border-radius:0;border:4px solid var(--pp-mount)}
:where(.dc-root[data-look=paper]) .dc-img-film .dc-img-film-a[aria-current=page] .dc-img-film-pic{border-color:var(--dc-brand)}
:where(.dc-root[data-look=paper]) .dc-img-count{border-radius:2px;border:1.5px dashed var(--dc-ai);background:var(--dc-ai-bg);font-family:var(--pp-stamp);font-size:.68rem;letter-spacing:.08em;text-transform:uppercase}
:where(.dc-root[data-look=paper]) .dc-img-count.is-done{border:1.5px solid var(--dc-ok);background:transparent}
:where(.dc-root[data-look=paper]) .dc-img-bar{border-radius:0;border-color:var(--dc-line-strong)}
:where(.dc-root[data-look=paper]) .dc-img-bar span{border-radius:0}
:where(.dc-root[data-look=paper]) .dc-frow{border-radius:0;border:0;border-bottom:1px solid var(--pp-rule);background:transparent;padding:10px 2px}
:where(.dc-root[data-look=paper]) .dc-frow.dc-frow-draft{border:1.5px dashed var(--dc-ai-line);background:var(--dc-ai-bg);padding:10px 12px}
:where(.dc-root[data-look=paper]) .dc-frow.dc-frow-rejected{background:transparent}
:where(.dc-root[data-look=paper]) .dc-frow-n{border-radius:50%;background:transparent;border:1.5px solid currentColor;font-family:var(--pp-type)}
:where(.dc-root[data-look=paper]) .dc-frow-draft .dc-frow-n{background:transparent}
:where(.dc-root[data-look=paper]) .dc-frow-t{font-size:var(--dc-fs-md)}
:where(.dc-root[data-look=paper]) .dc-img-hbtn{border-radius:0}
:where(.dc-root[data-look=paper]) :is(.dc-img-home .dc-img-qrow,.dc-img-home .dc-img-prow){border-radius:2px;border:1px solid var(--pp-edge);background:var(--pp-card);box-shadow:var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) .dc-img-home .dc-img-qrow{border:1px solid var(--pp-edge);box-shadow:inset 4px 0 0 var(--pp-hl),var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) .dc-viewer-unset{border-radius:2px}

/* --- Claims: a stack of claim forms --- */
:where(.dc-root[data-look=paper]) .dc-clm-item{border:1px solid var(--pp-edge);border-radius:2px;background:var(--pp-card);box-shadow:var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) .dc-clm-item:hover{border-color:var(--dc-line-strong);background:var(--pp-hl-soft)}
:where(.dc-root[data-look=paper]) .dc-clm-item[aria-current=page]{border:3px double var(--dc-brand);background:var(--pp-card);box-shadow:var(--pp-card-shadow);padding:10px 12px}
:where(.dc-root[data-look=paper]) .dc-clm-item-m{font-family:var(--pp-type);font-size:.78rem}
:where(.dc-root[data-look=paper]) .dc-clm-item-f .dc-money{font-size:var(--dc-fs-md)}
:where(.dc-root[data-look=paper]) .dc-clm-head .dc-h2{font-weight:400}
:where(.dc-root[data-look=paper]) .dc-clm-steps li::before{top:12px;height:0;border-radius:0;background:none;border-top:2px dotted var(--dc-line-strong)}
:where(.dc-root[data-look=paper]) .dc-clm-steps li.is-done::before{background:none;border-top:2px solid var(--dc-ok)}
:where(.dc-root[data-look=paper]) .dc-clm-step-i{border-radius:50%;background:var(--dc-surface);font-family:var(--pp-type)}
:where(.dc-root[data-look=paper]) .dc-clm-steps li.is-done .dc-clm-step-i{background:var(--dc-surface);border-color:var(--dc-ok);color:var(--dc-ok);box-shadow:inset 0 0 0 2px var(--dc-surface),inset 0 0 0 3px var(--dc-ok)}
:where(.dc-root[data-look=paper]) .dc-clm-steps li.is-now .dc-clm-step-i{box-shadow:none;background:var(--pp-hl);border-color:var(--pp-hl-ink);color:var(--pp-hl-ink)}
:where(.dc-root[data-look=paper]) .dc-clm-steps li.is-warn .dc-clm-step-i{box-shadow:none}
:where(.dc-root[data-look=paper]) .dc-clm-step-l{font-size:.76rem;letter-spacing:.06em;text-transform:uppercase}
:where(.dc-root[data-look=paper]) .dc-clm-sec{border-top:2px solid var(--pp-ink-rule)}
:where(.dc-root[data-look=paper]) .dc-clm-sec>.dc-h3{font-size:.8rem;letter-spacing:.14em;text-transform:uppercase}
:where(.dc-root[data-look=paper]) .dc-clm-row{border-bottom:1px solid var(--pp-rule)}
:where(.dc-root[data-look=paper]) .dc-clm-packet{border-radius:0;border:1px solid var(--pp-edge);background:var(--pp-card);box-shadow:var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) .dc-clm-packet.dc-draft{background:var(--pp-card);box-shadow:inset 0 4px 0 var(--pp-hl),var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) .dc-clm-wait{border-radius:0;border:1.5px dashed var(--dc-warn)}

/* --- Messages: memo slips and a letter --- */
:where(.dc-root[data-look=paper]) .dc-msg-gh{padding-bottom:4px;border-bottom:1px solid var(--pp-ink-rule)}
:where(.dc-root[data-look=paper]) .dc-msg-row{border:1px solid var(--pp-edge);border-radius:2px;background:var(--pp-card);box-shadow:var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) .dc-msg-row:hover{background:var(--pp-hl-soft);border-color:var(--dc-line-strong)}
:where(.dc-root[data-look=paper]) .dc-msg-row.is-on{border:3px double var(--dc-brand);background:var(--pp-card);box-shadow:var(--pp-card-shadow);padding:9px 10px}
:where(.dc-root[data-look=paper]) :is(.dc-msg-ri,.dc-msg-ri[data-kind]){border-radius:50%;background:transparent;border:1.5px solid currentColor;box-shadow:inset 0 0 0 2px var(--pp-card),inset 0 0 0 3px currentColor}
:where(.dc-root[data-look=paper]) .dc-msg-due{font-family:var(--pp-type)}
:where(.dc-root[data-look=paper]) .dc-msg-r3{font-style:italic}
:where(.dc-root[data-look=paper]) .dc-msg-facts dd{font-family:var(--pp-type)}
:where(.dc-root[data-look=paper]) .dc-msg-ai{border-radius:0;border:1.5px dashed var(--dc-ai)}
:where(.dc-root[data-look=paper]) .dc-msg-pick{border:1.5px dashed var(--dc-line-strong);border-radius:2px;box-shadow:none;background:transparent}
:where(.dc-root[data-look=paper]) .dc-msg-detail.is-ai{border-color:var(--pp-edge)}

/* --- Ask Kiro contents --- */
:where(.dc-root[data-look=paper]) .dc-ask-ctx{border-radius:0;border:1px solid var(--pp-edge);background:var(--pp-card);box-shadow:var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) .dc-ask-cb b{font-family:var(--pp-type);font-weight:700}
:where(.dc-root[data-look=paper]) .dc-ask-none{border-radius:0;border:1.5px dashed var(--dc-line-strong);background:var(--pp-card)}
:where(.dc-root[data-look=paper]) .dc-ask-ni{border-radius:50%;background:transparent;border:1.5px dashed var(--dc-ai)}
:where(.dc-root[data-look=paper]) .dc-ask-sugg{border-radius:0;border:1px solid var(--pp-edge);background:var(--pp-card);box-shadow:0 1px 1px rgb(60 40 10 / .15);font-style:italic}
:where(.dc-root[data-look=paper]) .dc-ask-sugg:hover{background:var(--pp-hl-soft);border-color:var(--dc-ai)}
:where(.dc-root[data-look=paper]) .dc-ask-ans{border-radius:0;border:1px solid var(--pp-edge);background:var(--pp-card);box-shadow:var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) :is(.dc-ask-ans[data-state=failed],.dc-ask-ans[data-state=cancelled]){border:2px solid var(--dc-alert);background:var(--pp-card)}
:where(.dc-root[data-look=paper]) .dc-ask-q{border-radius:0;border:0;border-left:3px solid var(--dc-ai);background:var(--dc-ai-bg)}
:where(.dc-root[data-look=paper]) .dc-ask-q p{font-style:italic}
:where(.dc-root[data-look=paper]) .dc-ask-prev{border-radius:0;border:1px solid var(--pp-edge);background:var(--pp-card)}

/* --- About and debug --- */
:where(.dc-root[data-look=paper]) .dc-about-is-i{border-radius:1px}
:where(.dc-root[data-look=paper]) .dc-about-dl dt{font-size:.72rem;letter-spacing:.12em;text-transform:uppercase}
:where(.dc-root[data-look=paper]) .dc-about-dl dd{font-family:var(--pp-type)}
:where(.dc-root[data-look=paper]) .dc-lk-opt{border-radius:2px;border-color:var(--pp-edge);background:var(--pp-card);box-shadow:var(--pp-card-shadow)}
:where(.dc-root[data-look=paper]) .dc-lk-opt.is-on{border:3px double var(--dc-brand);box-shadow:var(--pp-card-shadow);padding:6px 6px 8px}
:where(.dc-root[data-look=paper]) .dc-lk-on{border-radius:50%;background:var(--pp-card);color:var(--dc-brand);border:1.5px solid var(--dc-brand);box-shadow:none}
:where(.dc-root[data-look=paper]) .dc-debug-pre{border-radius:0;border:1px solid var(--pp-edge);font-family:var(--pp-mono);line-height:1.6;
 background:var(--pp-card) repeating-linear-gradient(transparent 0 3.2em,color-mix(in oklab,var(--dc-ok-bg) 80%,transparent) 3.2em 6.4em);background-position:0 12px;background-attachment:local}

/* --- side rail: tabs on the folder's side edge --- */
.dc-root[data-layout=rail][data-look=paper] .dc-head{background-color:var(--pp-desk);background-image:var(--pp-grain);background-size:auto;background-position:0 0;background-repeat:repeat;border-right:1px solid var(--pp-edge-ink)}
.dc-root[data-layout=rail][data-look=paper] .dc-head-in{padding:16px 0 14px 14px;gap:14px}
.dc-root[data-layout=rail][data-look=paper] .dc-brand{margin-right:14px;padding:8px 10px;border:1px solid var(--pp-label-line)}
.dc-root[data-layout=rail][data-look=paper] .dc-nav{gap:5px;padding:4px 0}
.dc-root[data-layout=rail][data-look=paper] .dc-nav a{margin-left:10px;margin-right:0;padding:0 14px 0 17px;min-height:46px;border:0;border-radius:0;background:none;box-shadow:none;color:var(--dc-text);font-size:var(--dc-fs-md);font-weight:600}
.dc-root[data-layout=rail][data-look=paper] .dc-nav a::before,.dc-root[data-layout=rail][data-look=paper] .dc-nav a::after{content:"";display:block;position:absolute;inset:auto 0;width:auto;height:58%;z-index:-1;
 background:var(--pp-tab);border:1px solid var(--pp-tab-line);border-right:0;box-shadow:inset -1px 0 0 var(--pp-edge-ink)}
.dc-root[data-layout=rail][data-look=paper] .dc-nav a::before{top:0;border-bottom:0;border-radius:6px 0 0 0;transform:skewY(-2deg);transform-origin:100% 0}
.dc-root[data-layout=rail][data-look=paper] .dc-nav a::after{bottom:0;border-top:0;border-radius:0 0 0 6px;transform:skewY(2deg);transform-origin:100% 100%}
.dc-root[data-layout=rail][data-look=paper] .dc-nav a:hover{background:none;color:var(--dc-text)}
.dc-root[data-layout=rail][data-look=paper] .dc-nav a:hover::before,.dc-root[data-layout=rail][data-look=paper] .dc-nav a:hover::after{background:var(--pp-tab-hover)}
.dc-root[data-layout=rail][data-look=paper] .dc-nav a[aria-current=page]{margin-left:0;margin-right:-1px;background:none;box-shadow:none;font-weight:700}
.dc-root[data-layout=rail][data-look=paper] .dc-nav a[aria-current=page]::before,.dc-root[data-layout=rail][data-look=paper] .dc-nav a[aria-current=page]::after{background:var(--dc-bg);border-color:var(--pp-edge-ink);border-width:1.5px;box-shadow:none}
.dc-root[data-layout=rail][data-look=paper] .dc-head-tools{margin-right:14px;padding-top:14px;border-top:3px double var(--pp-edge-ink)}
.dc-root[data-layout=rail][data-look=paper] .dc-ask-head{justify-content:flex-start;background:var(--pp-label);border:1.5px dashed var(--dc-ai);color:var(--dc-ai)}
.dc-root[data-layout=rail][data-look=paper] .dc-ask-head:hover{background:var(--dc-ai);border-style:solid;color:var(--pp-label)}
.dc-root[data-layout=rail][data-look=paper] .dc-ask-head.is-on{background:var(--dc-ai-bg);border-style:solid;color:var(--dc-ai)}
.dc-root[data-layout=rail][data-look=paper] .dc-me-b{padding:4px 10px 4px 4px;border-radius:2px}

/* --- phone: tabs hang from the bottom edge, the More sheet is an index card --- */
@media (max-width:640px){
 :where(.dc-root[data-look=paper]) .dc-demo{padding:7px var(--dc-edge-x) 9px;gap:3px 12px}
 :where(.dc-root[data-look=paper]) .dc-head-in{min-height:56px}
 :where(.dc-root[data-look=paper]) .dc-brand{padding:4px 10px 4px 5px}
 :where(.dc-root[data-look=paper]) .dc-brand-mark{width:30px;height:30px}
 :where(.dc-root[data-look=paper]) .dc-panel{padding:16px 16px 18px}
 :where(.dc-root[data-look=paper]) .dc-panel.is-flush{padding:0}
 :where(.dc-root[data-look=paper]) :is(.dc-hud-day,.dc-ch-banner,.dc-ch-odo-p,.dc-clm-detail,.dc-msg-detail){padding-left:34px;background-image:linear-gradient(90deg,transparent 19px,var(--pp-margin) 19px 20px,transparent 20px 22px,var(--pp-margin) 22px 23px,transparent 23px)}
 :where(.dc-root[data-look=paper]) .dc-h1{font-size:1.625rem}
 :where(.dc-root[data-look=paper]) .dc-hud-sum{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 :where(.dc-root[data-look=paper]) .dc-bottom{gap:3px;padding:0 6px calc(6px + env(safe-area-inset-bottom,0px));border-top:0;-webkit-backdrop-filter:none;backdrop-filter:none;
  background-color:var(--pp-desk);background-image:linear-gradient(var(--pp-edge-ink),var(--pp-edge-ink)),var(--pp-grain);background-size:100% 1px,auto;background-position:0 0,0 0;background-repeat:no-repeat,repeat}
 :where(.dc-root[data-look=paper]) .dc-bottom>*{border:1px solid var(--pp-tab-line);border-top:0;border-radius:0 0 5px 5px;background:var(--pp-tab);box-shadow:inset 0 1px 0 var(--pp-edge-ink);color:var(--dc-body);font-family:var(--pp-serif);font-size:.72rem;font-weight:700}
 :where(.dc-root[data-look=paper]) .dc-bottom>:is([aria-current=page],[aria-expanded=true],.is-here){background:var(--dc-bg);border:1.5px solid var(--pp-edge-ink);border-top:0;box-shadow:none;color:var(--dc-text)}
 :where(.dc-root[data-look=paper]) .dc-bottom>:is([aria-current=page],[aria-expanded=true],.is-here) .dc-icon{color:var(--dc-brand)}
 :where(.dc-root[data-look=paper]) .dc-bottom .dc-bottom-ask{color:var(--dc-ai)}
 :where(.dc-root[data-look=paper]) .dc-bottom-dot{border-radius:0;background:var(--pp-hl);box-shadow:0 0 0 1.5px var(--dc-text)}
 :where(.dc-root[data-look=paper]) .dc-sheet:popover-open{gap:0;padding:0 0 12px;background:var(--pp-card);border:1px solid var(--pp-edge);border-radius:2px;box-shadow:var(--dc-shadow-lg);
  background-image:linear-gradient(transparent 0 7px,var(--pp-margin-ink) 7px 9px,transparent 9px)}
 :where(.dc-root[data-look=paper]) .dc-sheet::backdrop{background:rgb(40 26 8 / .5)}
 :where(.dc-root[data-look=paper]) .dc-sheet .dc-menu-i:first-child{margin-top:12px;border-top:1px solid var(--pp-rule)}
 :where(.dc-root[data-look=paper]) .dc-sheet .dc-menu-i[aria-current=page]{background:var(--dc-brand-soft);font-weight:700}
 :where(.dc-root[data-look=paper]) .dc-you-sheet{padding:4px 16px}
 :where(.dc-root[data-look=paper]) .dc-sheet .dc-demo-roles{padding:0 16px}
}

/* Halloween keeps its own night colors: the paper parts inside it follow them. */
:where(.dc-root[data-look=paper]) .dc-booth{--pp-card:var(--dc-surface);--pp-edge:var(--dc-line);--pp-field:var(--dc-sunk);--pp-rule:var(--dc-line);--pp-hl-soft:var(--dc-hover);--pp-label:var(--dc-surface);--pp-paper-on-ink:#21121a}

/* The reader's settings win. */
@media (prefers-reduced-transparency:reduce){
 :where(.dc-root[data-look=paper]) .dc-chip{background:var(--dc-surface)}
 :where(.dc-root[data-look=paper]) .dc-chip.is-solid.dc-tone-alert{background:var(--dc-alert)}
 .dc-root[data-look=paper]:not(.dc-dark) :is(.dc-asst,.dc-sheet)::backdrop{background:#c5a272}
 .dc-root.dc-dark[data-look=paper] :is(.dc-asst,.dc-sheet)::backdrop{background:#120d09}
}
@media (forced-colors:active){
 .dc-root[data-look=paper],.dc-root[data-look=paper] :is(.dc-head,.dc-demo,.dc-panel,.dc-asst,.dc-bottom,.dc-sch-grid){background-image:none}
 .dc-root[data-look=paper] .dc-nav a[aria-current=page]{text-decoration:underline}
}

/* About > Look and layout: the paper picture, seen from any look. */
.dc-lk-thumb[data-look=paper]{background:#ecdbb1;border-color:#b39a6e;border-radius:2px}
.dc-lk-thumb[data-look=paper] i:nth-child(1){background:#c5a272;box-shadow:inset 0 -1px 0 #4a3a26}
.dc-lk-thumb[data-look=paper] i:nth-child(1)::after{content:"";position:absolute;left:30%;bottom:0;width:16%;height:62%;background:#ecdbb1;border:1px solid #4a3a26;border-bottom:0;border-radius:3px 3px 0 0}
.dc-lk-thumb[data-look=paper] i:nth-child(2),.dc-lk-thumb[data-look=paper] i:nth-child(4){background:#fffcf3 linear-gradient(90deg,transparent 11%,#e6a29a 11% 13%,transparent 13%);box-shadow:2px 2px 0 -1px #f5ecd8,2px 2px 0 0 #d5c39f,0 2px 3px #54381433}
.dc-lk-thumb[data-look=paper] i:nth-child(3){background:#fff09a linear-gradient(#f7e27a 0 0) 0 0/100% 14% no-repeat;box-shadow:3px 4px 4px -3px #5a420066}
.dc-dark .dc-lk-thumb[data-look=paper]{background:#2a2319;border-color:#6f5c41}
.dc-dark .dc-lk-thumb[data-look=paper] i:nth-child(1){background:#1c1510;box-shadow:inset 0 -1px 0 #a99673}
.dc-dark .dc-lk-thumb[data-look=paper] i:nth-child(1)::after{background:#2a2319;border-color:#a99673}
.dc-dark .dc-lk-thumb[data-look=paper] i:nth-child(2),.dc-dark .dc-lk-thumb[data-look=paper] i:nth-child(4){background:#35312b linear-gradient(90deg,transparent 11%,#7d4540 11% 13%,transparent 13%);box-shadow:2px 2px 0 -1px #2f2a23,2px 2px 0 0 #504739,0 2px 3px #0008}
.dc-dark .dc-lk-thumb[data-look=paper] i:nth-child(3){background:#4b4322 linear-gradient(#564c27 0 0) 0 0/100% 14% no-repeat}
`;
// src/looks.tsx
var LOOKS = [
	{
		key: "soft",
		label: "Soft",
		hint: "Calm and rounded: the everyday look."
	},
	{
		key: "console",
		label: "Console",
		hint: "An instrument panel: read-outs, keys and signal lights."
	},
	{
		key: "paper",
		label: "Paper chart",
		hint: "The paper chart: folder tabs, ink, index cards, stamps."
	}
];
var LAYOUTS = [{
	key: "top",
	label: "Top bar",
	hint: "Screen links across the top."
}, {
	key: "rail",
	label: "Side rail",
	hint: "Screen links down the left. Wide screens only."
}];
var LOOK_KEYS = LOOKS.map((x) => x.key);
var LAYOUT_KEYS = LAYOUTS.map((x) => x.key);
function stored(name, ok, d) {
	let v = flag(name);
	if (v === null) try {
		v = localStorage.getItem(`dc-${name}`);
	} catch {
		v = null;
	}
	return ok.includes(v) ? v : d;
}
function save(name, v) {
	try {
		localStorage.setItem(`dc-${name}`, v);
	} catch {}
}
function useLookPrefs() {
	const [look, setL] = useState(() => stored("look", LOOK_KEYS, "soft"));
	const [layout, setY] = useState(() => stored("layout", LAYOUT_KEYS, "top"));
	const setLook = useCallback((v) => {
		setL(v);
		save("look", v);
	}, []);
	const setLayout = useCallback((v) => {
		setY(v);
		save("layout", v);
	}, []);
	useEffect(() => {
		const f = (e) => {
			if (e.key === "dc-look" && LOOK_KEYS.includes(e.newValue)) setL(e.newValue);
			if (e.key === "dc-layout" && LAYOUT_KEYS.includes(e.newValue)) setY(e.newValue);
		};
		window.addEventListener("storage", f);
		return () => window.removeEventListener("storage", f);
	}, []);
	return useMemo(() => ({
		look,
		layout,
		setLook,
		setLayout
	}), [
		look,
		layout,
		setLook,
		setLayout
	]);
}
var RAIL_MIN = 1024;
function scrollPaneOf(root) {
	let pane = root.parentElement;
	while (pane && pane !== document.body && !/(auto|scroll|overlay)/.test(getComputedStyle(pane).overflowY)) pane = pane.parentElement;
	return pane === document.body ? null : pane;
}
function useLookFrame(rootRef, ready) {
	const [wide, setWide] = useState(() => typeof window !== "undefined" && window.innerWidth >= RAIL_MIN);
	useLayoutEffect(() => {
		const root = rootRef.current;
		if (!root) return;
		const pane = scrollPaneOf(root);
		const demo = root.querySelector(".dc-demo");
		const last = {};
		const put = (k, n) => {
			const v = `${Math.round(n)}px`;
			if (last[k] !== v) {
				last[k] = v;
				root.style.setProperty(k, v);
			}
		};
		const read = () => {
			const w = root.getBoundingClientRect().width;
			put("--dc-app-w", w);
			if (demo) put("--dc-demo-px", demo.getBoundingClientRect().height);
			put("--dc-view-h", pane ? pane.clientHeight : window.innerHeight);
			setWide(w >= RAIL_MIN);
		};
		read();
		window.addEventListener("resize", read);
		const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(read);
		if (ro) {
			ro.observe(root);
			if (demo) ro.observe(demo);
			if (pane) ro.observe(pane);
		}
		return () => {
			ro?.disconnect();
			window.removeEventListener("resize", read);
		};
	}, [rootRef, ready]);
	return wide;
}
var LookCtx = createContext(null);
function useLooks() {
	const c = useContext(LookCtx);
	if (!c) throw new Error("LookCtx is missing");
	return c;
}
var RAIL_NOTE = "Side rail shows when the app is 1024 px wide or more. Until then the top bar stays.";
function LookMenu() {
	const { look, layout, setLook, setLayout, wide } = useLooks();
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-menu-look",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "dc-menu-h",
				children: "Look"
			}),
			/* @__PURE__ */ jsx(Segmented, {
				label: "Look",
				size: "sm",
				options: LOOKS.map((o) => ({
					key: o.key,
					label: o.label,
					title: o.hint
				})),
				value: look,
				onChange: setLook
			}),
			/* @__PURE__ */ jsx("span", {
				className: "dc-menu-h",
				children: "Layout"
			}),
			/* @__PURE__ */ jsx(Segmented, {
				label: "Layout",
				size: "sm",
				options: LAYOUTS.map((o) => ({
					key: o.key,
					label: o.label,
					title: o.hint
				})),
				value: layout,
				onChange: setLayout
			}),
			!wide && /* @__PURE__ */ jsx("p", {
				className: "dc-menu-note",
				children: RAIL_NOTE
			})
		]
	});
}
function LookPanel() {
	const { look, layout, setLook, setLayout, wide } = useLooks();
	const id = useId();
	return /* @__PURE__ */ jsx(Panel, {
		title: "Look and layout",
		icon: "contrast",
		className: "dc-about-look",
		subtitle: "Saved on this device. Light or dark still follows the dashboard.",
		children: /* @__PURE__ */ jsxs("div", {
			className: "dc-lk-sets",
			children: [/* @__PURE__ */ jsxs("fieldset", {
				className: "dc-lk-set",
				children: [/* @__PURE__ */ jsx("legend", {
					className: "dc-field-l",
					children: "Look"
				}), /* @__PURE__ */ jsx("div", {
					className: "dc-lk-opts is-3",
					children: LOOKS.map((o) => /* @__PURE__ */ jsx(Choice, {
						name: `${id}-look`,
						on: look === o.key,
						pick: () => setLook(o.key),
						label: o.label,
						hint: o.hint,
						children: /* @__PURE__ */ jsxs("span", {
							className: "dc-lk-thumb",
							"data-look": o.key,
							"aria-hidden": "true",
							children: [
								/* @__PURE__ */ jsx("i", {}),
								/* @__PURE__ */ jsx("i", {}),
								/* @__PURE__ */ jsx("i", {}),
								/* @__PURE__ */ jsx("i", {})
							]
						})
					}, o.key))
				})]
			}), /* @__PURE__ */ jsxs("fieldset", {
				className: "dc-lk-set",
				children: [
					/* @__PURE__ */ jsx("legend", {
						className: "dc-field-l",
						children: "Layout"
					}),
					/* @__PURE__ */ jsx("div", {
						className: "dc-lk-opts is-2",
						children: LAYOUTS.map((o) => /* @__PURE__ */ jsx(Choice, {
							name: `${id}-layout`,
							on: layout === o.key,
							pick: () => setLayout(o.key),
							label: o.label,
							hint: o.hint,
							children: /* @__PURE__ */ jsxs("span", {
								className: "dc-lk-thumb",
								"data-layout": o.key,
								"aria-hidden": "true",
								children: [
									/* @__PURE__ */ jsx("i", {}),
									/* @__PURE__ */ jsx("i", {}),
									/* @__PURE__ */ jsx("i", {}),
									/* @__PURE__ */ jsx("i", {})
								]
							})
						}, o.key))
					}),
					!wide && /* @__PURE__ */ jsx("p", {
						className: "dc-meta",
						children: RAIL_NOTE
					})
				]
			})]
		})
	});
}
function Choice({ name, on, pick, label, hint, children }) {
	return /* @__PURE__ */ jsxs("label", {
		className: cx("dc-lk-opt", on && "is-on"),
		children: [
			/* @__PURE__ */ jsx("input", {
				type: "radio",
				name,
				checked: on,
				onChange: pick
			}),
			children,
			/* @__PURE__ */ jsxs("span", {
				className: "dc-lk-t",
				children: [/* @__PURE__ */ jsx("b", { children: label }), /* @__PURE__ */ jsx("span", { children: hint })]
			}),
			on && /* @__PURE__ */ jsx("span", {
				className: "dc-lk-on",
				"aria-hidden": "true",
				children: /* @__PURE__ */ jsx(Icon, {
					name: "check",
					size: 13
				})
			})
		]
	});
}
var css$2 = `
/* --- looks (0.6). Soft is the 0.5 design and needs no rules here. Console and Paper chart come after this file's
   CSS, from look-console.ts and look-paper.ts. --- */
@media (min-width:1024px){.dc-asst{max-height:calc(var(--dc-view-h,100dvh) - var(--dc-top-h,86px))}}

/* --- layouts: the side rail. index.tsx sets data-layout=rail only when the app itself is 1024 px or wider, so
   narrower apps keep the top bar and the phone bar. --dc-top-h is important here: the 0.5 code measures the top
   bar, which the rail turns into display:contents. The rail is no container: header width rules skip it. --- */
.dc-root[data-layout=rail]{--dc-rail-w:clamp(208px,calc(var(--dc-app-w,1280px) * .18),232px);--dc-top-h:var(--dc-demo-px,28px) !important;--dc-edge-x:var(--dc-pad);display:grid;grid-template-columns:var(--dc-rail-w) minmax(0,1fr);
 grid-template-rows:auto auto 1fr auto;grid-template-areas:"rail demo" "rail warn" "rail body" "rail foot"}
.dc-root[data-layout=rail] .dc-top{display:contents}
.dc-root[data-layout=rail] .dc-demo{grid-area:demo;position:sticky;top:0;z-index:30;max-width:none}
.dc-root[data-layout=rail] .dc-degraded{grid-area:warn}
.dc-root[data-layout=rail] .dc-body{grid-area:body;max-width:none}
.dc-root[data-layout=rail] .dc-foot{grid-area:foot}
.dc-root[data-layout=rail] .dc-head{grid-area:rail;position:sticky;top:0;align-self:start;z-index:31;height:var(--dc-view-h,100dvh);max-width:none;margin:0;container:none;
 border:0;border-right:1px solid var(--dc-rail-line,var(--dc-line));border-radius:0;background:var(--dc-rail-bg,var(--dc-surface));box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}
.dc-root[data-layout=rail] .dc-head-in{flex-direction:column;align-items:stretch;height:100%;max-width:none;min-height:0;margin:0;padding:14px 12px;gap:12px}
.dc-root[data-layout=rail] .dc-brand{align-self:stretch;padding:4px 6px 14px;border-bottom:1px solid var(--dc-rail-line,var(--dc-line))}
.dc-root[data-layout=rail] .dc-brand-t span{display:block;max-width:none;white-space:normal}
.dc-root[data-layout=rail] .dc-nav{flex:1 1 auto;flex-direction:column;align-items:stretch;align-self:stretch;gap:2px;margin:0;padding:0;overflow:visible;border:0;border-radius:0;background:none}
.dc-root[data-layout=rail] .dc-nav a{flex:none;align-self:stretch;height:auto;min-height:40px;margin:0;padding:0 12px;border:1px solid transparent;border-radius:var(--dc-rail-r,8px);
 background:none;box-shadow:none;color:var(--dc-muted);font-size:var(--dc-fs-md)}
.dc-root[data-layout=rail] .dc-nav a:hover{background:var(--dc-hover);color:var(--dc-text)}
.dc-root[data-layout=rail] .dc-nav a .dc-nav-l{display:inline}
.dc-root[data-layout=rail] .dc-nav a .dc-count{margin-left:auto}
.dc-root[data-layout=rail] .dc-nav a[aria-current=page]{background:var(--dc-rail-pick,var(--dc-brand-soft));color:var(--dc-text)}
.dc-root[data-layout=rail] .dc-nav a[aria-current=page]::after{display:var(--dc-rail-bar,block);inset:9px auto 9px -1px;border:0;border-left:3px solid var(--dc-brand);border-radius:0 3px 3px 0}
.dc-root[data-layout=rail] .dc-head-tools{align-self:stretch;flex-direction:column;align-items:stretch;gap:8px;margin:0;padding-top:12px;border-top:1px solid var(--dc-rail-line,var(--dc-line))}
.dc-root[data-layout=rail] .dc-ask-head{justify-content:flex-start;border-color:var(--dc-ai-line);background:var(--dc-ai-bg)}
.dc-root[data-layout=rail] .dc-me-b{width:100%;max-width:none;padding:3px 10px 3px 3px;border-radius:var(--dc-rail-me-r,10px)}
.dc-root[data-layout=rail] .dc-me-b>.dc-icon{margin-left:auto}
.dc-root[data-layout=rail] .dc-me-t{display:flex}
.dc-root[data-layout=rail] .dc-menu{top:auto;bottom:calc(100% + 6px);left:0;right:auto}

/* --- pickers --- */
.dc-menu-look{display:flex;flex-direction:column;gap:6px;padding:0 10px 8px}
.dc-menu-look .dc-menu-h{padding:6px 0 0}
.dc-menu-look .dc-seg{width:100%}
.dc-menu-look .dc-seg-b{flex:1;justify-content:center}
.dc-lk-sets{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:16px 28px}
.dc-lk-set{border:0;margin:0;padding:0;min-width:0}
.dc-lk-set legend{padding:0;margin-bottom:8px}
.dc-lk-opts{display:grid;gap:10px}
.dc-lk-opts.is-3{grid-template-columns:repeat(3,minmax(0,1fr))}
.dc-lk-opts.is-2{grid-template-columns:repeat(2,minmax(0,1fr))}
.dc-lk-opt{position:relative;display:flex;flex-direction:column;gap:8px;padding:8px 8px 10px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-surface);cursor:pointer;min-width:0}
.dc-lk-opt:hover{border-color:var(--dc-line-strong)}
.dc-lk-opt.is-on{border-color:var(--dc-brand);box-shadow:0 0 0 1px var(--dc-brand)}
.dc-lk-opt:has(input:focus-visible){outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-lk-opt input{position:absolute;opacity:0;width:1px;height:1px;margin:0;pointer-events:none}
.dc-lk-t{display:flex;flex-direction:column;gap:2px;padding:0 2px;min-width:0}
.dc-lk-t b{font-size:var(--dc-fs-sm);color:var(--dc-text)}
.dc-lk-t span{font-size:var(--dc-fs-xs);color:var(--dc-muted);text-wrap:pretty}
.dc-lk-on{position:absolute;top:13px;right:13px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--dc-brand);color:var(--dc-brand-fg);box-shadow:0 1px 3px #0003}
@media (max-width:900px){.dc-lk-sets{grid-template-columns:minmax(0,1fr)}}
@media (max-width:520px){.dc-lk-opts.is-3{grid-template-columns:repeat(2,minmax(0,1fr))}}

/* Small pictures. Each look's picture keeps its own colors, so it shows that look from any other one. */
.dc-lk-thumb{position:relative;display:block;aspect-ratio:16/10;overflow:hidden;border-radius:4px;border:1px solid var(--dc-line);background:var(--dc-bg)}
.dc-lk-thumb i{position:absolute;display:block}
.dc-lk-thumb i:nth-child(1){left:0;right:0;top:0;height:17%}
.dc-lk-thumb i:nth-child(2){left:6%;top:27%;width:56%;height:30%}
.dc-lk-thumb i:nth-child(3){left:66%;top:27%;width:28%;height:63%}
.dc-lk-thumb i:nth-child(4){left:6%;top:62%;width:56%;height:28%}
.dc-lk-thumb[data-look=soft]{background:#f6f7f9}
.dc-lk-thumb[data-look=soft] i:nth-child(1){background:#fff;box-shadow:0 1px 0 #e2e5ea}
.dc-lk-thumb[data-look=soft] i:nth-child(n+2){background:#fff;border:1px solid #e2e5ea;border-radius:4px;box-shadow:0 1px 3px #0000001a}
.dc-dark .dc-lk-thumb[data-look=soft]{background:#101216}
.dc-dark .dc-lk-thumb[data-look=soft] i:nth-child(1){background:#171a20;box-shadow:0 1px 0 #2a2f38}
.dc-dark .dc-lk-thumb[data-look=soft] i:nth-child(n+2){background:#171a20;border-color:#2a2f38}
/* Layout pictures use the look in use. */
.dc-lk-thumb[data-layout] i{background:var(--dc-surface);border:1px solid var(--dc-line);border-radius:min(var(--dc-r-md),4px)}
.dc-lk-thumb[data-layout] i:nth-child(1){border-width:0 0 1px;border-radius:0}
.dc-lk-thumb[data-layout] i:nth-child(1)::after{content:"";position:absolute;background:var(--dc-brand);border-radius:2px}
.dc-lk-thumb[data-layout=top] i:nth-child(1)::after{left:30%;bottom:0;width:12%;height:2px}
.dc-lk-thumb[data-layout=rail] i:nth-child(1){right:auto;bottom:0;width:22%;height:auto;border-width:0 1px 0 0}
.dc-lk-thumb[data-layout=rail] i:nth-child(1)::after{left:14%;right:14%;top:24%;height:8%;background:var(--dc-brand-soft);box-shadow:inset 2px 0 0 var(--dc-brand)}
.dc-lk-thumb[data-layout=rail] i:nth-child(2){left:28%;top:10%;width:40%;height:38%}
.dc-lk-thumb[data-layout=rail] i:nth-child(3){left:72%;top:10%;width:22%;height:80%}
.dc-lk-thumb[data-layout=rail] i:nth-child(4){left:28%;top:54%;width:40%;height:36%}
` + css$4 + css$3;
// src/about.tsx
var credits = MANIFEST_default.slice(MANIFEST_default.indexOf("Attribution (CC-BY):"), MANIFEST_default.indexOf("## Not downloaded"));
var IS = [
	[true, "Shows the day, the schedule, charts, images, plans, claims and messages of one practice."],
	[true, "Asks Kiro for drafts: image reads, chart notes, claim packets and messages."],
	[true, "Records who accepted or rejected each draft, and when."],
	[false, "Not FDA-cleared. Not for clinical decisions."],
	[false, "Sends nothing: no texts, no emails, no claims. Status changes are labels."],
	[false, "No login. The person picker is for the demo only."]
];
var ROLES = [
	["Dentist", "Accepts or rejects AI findings and claim packets."],
	["Hygienist", "Accepts or rejects chart notes and messages, and starts AI reads."],
	["Front desk and office manager", "Schedule, patients and messages. Sees drafts but does not decide them."]
];
function About() {
	const { api, mock, rootOk, recheckRoot, health } = useApp();
	const info = useAppInfo();
	const notes = healthNotes(health);
	const s = useLoad(() => api.config(), []);
	const cr = useLoad(() => rootOk ? api.credits() : Promise.resolve(null), [rootOk]);
	const [root, setRoot] = useState(null);
	const [msg, setMsg] = useState(null);
	const [saving, setSaving] = useState(false);
	const rid = useId();
	const rootRef = useRef(null);
	const rootCheck = useFieldCheck(rootRef, (raw) => {
		const v = raw.trim();
		return !v ? "Paste the full path of the test-data folder first." : !v.startsWith("/") ? "Use a full path that starts with /." : "";
	});
	const save = async (value) => {
		const v = value.trim();
		setSaving(true);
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
				field: true,
				t: "Saved, but this folder did not pass the check. Pick the folder named test-data from this repo."
			});
		} catch (e) {
			const x = toApiError(e);
			setMsg({
				ok: false,
				t: x.code === "owner_only" || x.status === 403 ? "Only the Kiro Crew owner can change settings." : `${errText(x.code, x.message)} (${x.code})`
			});
		} finally {
			setSaving(false);
		}
	};
	const version = info?.version ?? "—";
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack dc-about",
		children: [
			/* @__PURE__ */ jsx(PageTitle, {
				eyebrow: `Dental Crew ${version}`,
				title: "About and settings",
				sub: "What this app is, what it is not, and the one setting it needs."
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-about-row",
				children: [/* @__PURE__ */ jsxs(Panel, {
					title: "What this is",
					icon: "tooth",
					className: "dc-about-what",
					children: [
						/* @__PURE__ */ jsx("p", {
							className: "dc-about-p",
							children: "A front office demo that holds your practice's data. It starts empty; any test data is synthetic. Kiro reads images and drafts notes. People decide. The app only shows, asks and records who accepted what."
						}),
						/* @__PURE__ */ jsx("ul", {
							className: "dc-about-is",
							children: IS.map(([yes, t]) => /* @__PURE__ */ jsxs("li", {
								className: yes ? "is-yes" : "is-no",
								children: [/* @__PURE__ */ jsx("span", {
									className: "dc-about-is-i",
									"aria-hidden": "true",
									children: /* @__PURE__ */ jsx(Icon, {
										name: yes ? "check" : "x",
										size: 14
									})
								}), /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("span", {
									className: "dc-sr",
									children: yes ? "It does: " : "It does not: "
								}), t] })]
							}, t))
						}),
						/* @__PURE__ */ jsx(FactLine, {})
					]
				}), /* @__PURE__ */ jsxs(Panel, {
					title: "Settings",
					icon: "settings",
					className: "dc-about-settings",
					subtitle: "One setting: where the test data lives.",
					children: [mock && /* @__PURE__ */ jsx("p", {
						className: "dc-meta",
						children: "Mock data: changes stay in this browser tab."
					}), /* @__PURE__ */ jsx(Loaded, {
						s,
						rows: 3,
						children: (st) => {
							const saved = typeof st.test_data_root === "string" ? st.test_data_root : "";
							return /* @__PURE__ */ jsxs(Fragment, { children: [
								/* @__PURE__ */ jsxs("form", {
									className: "dc-field",
									onSubmit: (e) => {
										e.preventDefault();
										if (rootCheck.ok()) save(root ?? saved);
									},
									children: [/* @__PURE__ */ jsx("label", {
										className: "dc-field-l",
										htmlFor: rid,
										children: "Test-data folder (full path)"
									}), /* @__PURE__ */ jsxs("div", {
										className: "dc-about-rootrow",
										children: [/* @__PURE__ */ jsx(TextInput, {
											ref: rootRef,
											id: rid,
											className: "dc-root-input",
											value: root ?? saved,
											placeholder: "/Users/you/Developer/kiroween2026/test-data",
											spellCheck: false,
											autoComplete: "off",
											required: true,
											"aria-invalid": rootCheck.bad || !!msg?.field,
											onInvalid: rootCheck.onInvalid,
											"aria-describedby": msg && !msg.ok ? `${rid}-msg ${rid}-rule` : `${rid}-rule`,
											onChange: (e) => {
												rootCheck.changed(e.target);
												setRoot(e.target.value);
												if (msg && !msg.ok) setMsg(null);
											}
										}), /* @__PURE__ */ jsx(Button, {
											type: "submit",
											variant: "primary",
											busy: saving,
											children: "Save"
										})]
									})]
								}),
								msg && /* @__PURE__ */ jsxs("div", {
									id: `${rid}-msg`,
									className: cx(msg.ok ? "dc-ok" : "dc-inline-err", "dc-about-msg"),
									role: "status",
									children: [msg.ok ? /* @__PURE__ */ jsx(Icon, {
										name: "check",
										size: 15
									}) : /* @__PURE__ */ jsx(Icon, {
										name: "alert",
										size: 15
									}), /* @__PURE__ */ jsx("span", { children: msg.t })]
								}),
								!saved ? /* @__PURE__ */ jsxs("div", {
									className: "dc-unset-note dc-root-unset",
									role: "note",
									children: [/* @__PURE__ */ jsx(Icon, {
										name: "info",
										size: 16
									}), /* @__PURE__ */ jsx("span", { children: "Not set yet. Images and AI runs wait for this folder." })]
								}) : !rootOk ? /* @__PURE__ */ jsxs("div", {
									className: "dc-unset-note dc-root-bad",
									role: "note",
									children: [/* @__PURE__ */ jsx(Icon, {
										name: "alert",
										size: 16
									}), /* @__PURE__ */ jsx("span", { children: "This folder did not pass the check. Images and AI runs wait for a good folder." })]
								}) : /* @__PURE__ */ jsxs("p", {
									className: "dc-about-good",
									children: [/* @__PURE__ */ jsx(Icon, {
										name: "check",
										size: 15
									}), /* @__PURE__ */ jsx("span", { children: "Folder OK. Images and AI runs can use it." })]
								}),
								/* @__PURE__ */ jsx("p", {
									className: "dc-meta dc-root-rule",
									id: `${rid}-rule`,
									children: "Only a folder named test-data with this app's manifest.json is accepted. The app reads, attaches and sends only files inside it. Only the Kiro Crew owner can save this."
								})
							] });
						}
					})]
				})]
			}),
			/* @__PURE__ */ jsx(LookPanel, {}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-about-row",
				children: [/* @__PURE__ */ jsxs(Panel, {
					title: "Version and health",
					icon: "refresh",
					className: "dc-about-version",
					children: [
						/* @__PURE__ */ jsxs("p", {
							className: "dc-about-p",
							children: [
								"Dental Crew ",
								/* @__PURE__ */ jsx("span", {
									className: "dc-num",
									children: version
								}),
								info?.update?.available ? /* @__PURE__ */ jsxs(Fragment, { children: [
									" · version ",
									/* @__PURE__ */ jsx("span", {
										className: "dc-num",
										children: info.update.latestVersion
									}),
									" is ready in Apps > Library"
								] }) : ""
							]
						}),
						health && !health.ok && /* @__PURE__ */ jsxs("div", {
							className: "dc-inline-err",
							role: "status",
							children: [/* @__PURE__ */ jsx(Icon, {
								name: "alert",
								size: 15
							}), /* @__PURE__ */ jsxs("span", { children: ["Backend not fully ready: ", health.degraded ?? "the demo data is not loaded yet."] })]
						}),
						notes.map((t) => /* @__PURE__ */ jsxs("div", {
							className: "dc-inline-err",
							role: "status",
							children: [/* @__PURE__ */ jsx(Icon, {
								name: "alert",
								size: 15
							}), /* @__PURE__ */ jsx("span", { children: t })]
						}, t)),
						health?.ok && notes.length === 0 && /* @__PURE__ */ jsxs("p", {
							className: "dc-about-good",
							children: [/* @__PURE__ */ jsx(Icon, {
								name: "check",
								size: 15
							}), /* @__PURE__ */ jsx("span", { children: "The Dental backend answers and is ready." })]
						}),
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
				}), /* @__PURE__ */ jsxs(Panel, {
					title: "Demo roles",
					icon: "users",
					className: "dc-about-roles",
					children: [/* @__PURE__ */ jsxs("p", {
						className: "dc-about-p",
						children: [/* @__PURE__ */ jsxs("strong", { children: [DEMO_ROLES, "."] }), " “You are” in the header is a picker for the demo. Anyone can pick any person. There is no login."]
					}), /* @__PURE__ */ jsx("dl", {
						className: "dc-about-dl",
						children: ROLES.map(([r, t]) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: r }), /* @__PURE__ */ jsx("dd", { children: t })] }, r))
					})]
				})]
			}),
			/* @__PURE__ */ jsx(Panel, {
				title: "Fact label",
				icon: "shield",
				className: "dc-about-fact",
				subtitle: "The full label for the AI reads, from the app's own files.",
				children: /* @__PURE__ */ jsx("div", {
					className: "dc-about-md",
					children: /* @__PURE__ */ jsx(MarkdownRenderer, {
						content: plainPaths(FACT_LABEL_default),
						readOnlyCode: true
					})
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-about-row",
				children: [/* @__PURE__ */ jsxs(Panel, {
					title: "Data notice",
					icon: "info",
					className: "dc-about-data",
					children: [/* @__PURE__ */ jsx("p", {
						className: "dc-about-p",
						children: NOTICE
					}), /* @__PURE__ */ jsx("p", {
						className: "dc-about-p",
						children: "Every patient here is SYNTHETIC. Test images are public test images. A face photo you add in the Halloween corner is your own. No message is ever really sent."
					})]
				}), /* @__PURE__ */ jsxs(Panel, {
					title: "Image credits",
					icon: "image",
					className: "dc-about-credits dc-credits",
					subtitle: cr.data ? `From manifest.json in your test-data folder. ${cr.data.note}` : "Credits show once the test-data folder passes the check.",
					children: [
						cr.data && cr.data.credits.length > 0 && /* @__PURE__ */ jsx("div", {
							className: "dc-table-wrap",
							tabIndex: 0,
							role: "region",
							"aria-label": "Image credits",
							children: /* @__PURE__ */ jsxs("table", {
								className: "dc-table dc-about-table",
								children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
									/* @__PURE__ */ jsx("th", {
										scope: "col",
										children: "Author"
									}),
									/* @__PURE__ */ jsx("th", {
										scope: "col",
										children: "License"
									}),
									/* @__PURE__ */ jsx("th", {
										scope: "col",
										children: "Images"
									})
								] }) }), /* @__PURE__ */ jsx("tbody", { children: cr.data.credits.map((c) => {
									const href = safeHref(c.license_url);
									return /* @__PURE__ */ jsxs("tr", { children: [
										/* @__PURE__ */ jsx("td", { children: authorOf(c.author) || "Author not given" }),
										/* @__PURE__ */ jsx("td", { children: href ? /* @__PURE__ */ jsx("a", {
											href,
											target: "_blank",
											rel: "noreferrer",
											children: c.license
										}) : c.license }),
										/* @__PURE__ */ jsx("td", {
											className: "dc-num",
											children: c.images
										})
									] }, `${c.author}|${c.license}`);
								}) })]
							})
						}),
						cr.error && /* @__PURE__ */ jsxs("p", {
							className: "dc-meta",
							children: ["The credits list did not load: ", errText(cr.error.code, cr.error.message)]
						}),
						/* @__PURE__ */ jsxs("details", {
							className: "dc-about-src",
							children: [
								/* @__PURE__ */ jsx("summary", { children: "Test image sources" }),
								/* @__PURE__ */ jsx("div", {
									className: "dc-about-md",
									children: /* @__PURE__ */ jsx(MarkdownRenderer, {
										content: plainPaths(credits),
										readOnlyCode: true
									})
								}),
								/* @__PURE__ */ jsx("p", {
									className: "dc-meta",
									children: "Mock mode shows 480 px copies of these images."
								})
							]
						})
					]
				})]
			}),
			/* @__PURE__ */ jsxs("p", {
				className: "dc-about-debug",
				children: [
					/* @__PURE__ */ jsx("a", {
						href: "#/debug",
						children: "Debug view (owner only)"
					}),
					" ",
					/* @__PURE__ */ jsx("span", {
						className: "dc-meta",
						children: "Read-only list of AI runs, and the test practice loader."
					})
				]
			})
		]
	});
}
var css$1 = `
.dc-about{gap:20px}
.dc-about-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:20px;align-items:start}
.dc-about-p{max-width:72ch;text-wrap:pretty}
.dc-about-is{display:flex;flex-direction:column;gap:6px;font-size:var(--dc-fs-sm)}
.dc-about-is li{display:flex;gap:9px;align-items:flex-start}
.dc-about-is-i{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;flex:none;margin-top:1px}
.dc-about-is .is-yes .dc-about-is-i{background:var(--dc-ok-bg);color:var(--dc-ok);border:1px solid var(--dc-ok-line)}
.dc-about-is .is-no .dc-about-is-i{background:var(--dc-sunk);color:var(--dc-muted);border:1px solid var(--dc-line)}
.dc-about-rootrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
/* No smaller font here: under 16px, Safari on iPhone zooms the page when the field is tapped. */
.dc-about-rootrow .dc-input{flex:1 1 260px;font-family:var(--dc-num)}
.dc-about-msg{display:flex;gap:6px;align-items:flex-start}
.dc-about-msg .dc-icon{margin-top:2px;flex:none}
.dc-about-good{display:flex;gap:6px;align-items:flex-start;color:var(--dc-ok);font-size:var(--dc-fs-sm);font-weight:600}
.dc-about-good .dc-icon{margin-top:2px;flex:none}
.dc-about-dl{display:flex;flex-direction:column;gap:8px;margin:0}
.dc-about-dl div{display:grid;grid-template-columns:minmax(120px,190px) minmax(0,1fr);gap:4px 12px;font-size:var(--dc-fs-sm)}
.dc-about-dl dt{font-weight:700;color:var(--dc-text)}
.dc-about-dl dd{margin:0;color:var(--dc-body)}
.dc-about-md{max-width:80ch;min-width:0;overflow-wrap:anywhere}
.dc-about-md :where(h1){font-size:var(--dc-fs-lg);color:var(--dc-text);margin:4px 0 8px}
.dc-about-md :where(h2,h3){font-size:var(--dc-fs-md);color:var(--dc-text);margin:16px 0 6px}
.dc-about-md :where(p,li){font-size:var(--dc-fs-sm);line-height:1.6}
.dc-about-md :where(table){display:block;max-width:100%;overflow-x:auto;font-size:var(--dc-fs-xs)}
.dc-about-src summary{cursor:pointer;font-weight:600;font-size:var(--dc-fs-sm);color:var(--dc-text);min-height:32px;display:flex;align-items:center}
.dc-about-src[open] summary{margin-bottom:8px}
.dc-about-table td{overflow-wrap:anywhere}
.dc-about-debug{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;padding:4px 2px 0;font-size:var(--dc-fs-sm)}
.dc-about-debug a{font-weight:600}
@media (max-width:640px){.dc-about-dl div{grid-template-columns:minmax(0,1fr)}}
`;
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
var size = (v) => num(v) === null ? "—" : `${chars(v)} chars`;
var t = (s) => s ? new Date(s).toLocaleTimeString("en-US", {
	hour: "numeric",
	minute: "2-digit",
	second: "2-digit",
	timeZone: TZ
}) : "—";
function CostLine({ runs }) {
	const timed = runs.filter((r) => num(r.timing?.total_ms) !== null);
	const sum = (f) => runs.reduce((a, r) => a + (num(f(r)) ?? 0), 0);
	const classes = /* @__PURE__ */ new Map();
	for (const r of runs) if (r.error_class) classes.set(r.error_class, (classes.get(r.error_class) ?? 0) + 1);
	const items = [
		[runs.length === 1 ? "run" : "runs", String(runs.length)],
		["timed", String(timed.length)],
		["average total", timed.length ? ms(sum((r) => r.timing?.total_ms) / timed.length) : "—"],
		["average turn", timed.length ? ms(timed.reduce((a, r) => a + (num(r.timing?.turn_ms) ?? 0), 0) / timed.length) : "—"],
		["sent chars", chars(sum((r) => r.size?.message_chars))],
		["reply chars", chars(sum((r) => r.size?.result_chars))],
		["errors", classes.size ? [...classes].map(([k, n]) => `${k} ${n}`).join(", ") : "0"]
	];
	return /* @__PURE__ */ jsx("p", {
		className: "dc-debug-cost",
		"aria-label": "Run cost summary",
		children: items.map(([k, v], i) => /* @__PURE__ */ jsxs("span", { children: [
			i > 0 && /* @__PURE__ */ jsx("span", {
				className: "dc-dot",
				"aria-hidden": "true",
				children: "·"
			}),
			/* @__PURE__ */ jsx("b", {
				className: "dc-num",
				children: v
			}),
			" ",
			k
		] }, k))
	});
}
function DebugView() {
	const { api, notify, mock, reboot, health } = useApp();
	const [busy, setBusy] = useState(false);
	const s = useLoad(() => api.debugRuns(), []);
	const [sel, setSel] = useState(null);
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
	const notes = healthNotes(health);
	if (s.error?.code === "owner_only" || s.error?.status === 403) return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack dc-debug",
		children: [/* @__PURE__ */ jsx(PageTitle, {
			eyebrow: "Owner only",
			title: "Debug view"
		}), /* @__PURE__ */ jsx("div", {
			className: "dc-panel dc-error dc-errcard dc-debug-denied",
			role: "alert",
			children: /* @__PURE__ */ jsxs("div", {
				className: "dc-errcard-h",
				children: [/* @__PURE__ */ jsx("span", {
					className: "dc-errcard-i",
					children: /* @__PURE__ */ jsx(Icon, {
						name: "shield",
						size: 18
					})
				}), /* @__PURE__ */ jsxs("div", {
					className: "dc-stack dc-errcard-b",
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
			})
		})]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-stack dc-debug",
		children: [
			/* @__PURE__ */ jsx(PageTitle, {
				eyebrow: "Owner only · read-only",
				title: "Debug view",
				sub: "The last AI runs as the backend stored them, with private text removed.",
				actions: /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Button, {
					icon: "refresh",
					onClick: s.reload,
					children: "Refresh"
				}), /* @__PURE__ */ jsx(Button, {
					icon: "users",
					busy,
					onClick: load,
					children: "Load test practice"
				})] })
			}),
			health && !health.ok || notes.length > 0 ? /* @__PURE__ */ jsxs("div", {
				className: "dc-note dc-note-warn",
				role: "status",
				children: [/* @__PURE__ */ jsx(Icon, {
					name: "alert",
					size: 16
				}), /* @__PURE__ */ jsxs("div", {
					className: "dc-stack dc-debug-notes",
					children: [health && !health.ok && /* @__PURE__ */ jsxs("span", { children: ["Backend not fully ready: ", health.degraded ?? "the demo data is not loaded yet."] }), notes.map((x) => /* @__PURE__ */ jsx("span", { children: x }, x))]
				})]
			}) : null,
			/* @__PURE__ */ jsxs("ul", {
				className: "dc-debug-facts",
				children: [/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Icon, {
					name: "info",
					size: 15
				}), /* @__PURE__ */ jsxs("span", { children: [
					"Supported agent backends: ",
					SUPPORTED_BACKENDS,
					". On other backends model pins and tool limits may not apply."
				] })] }), /* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Icon, {
					name: "users",
					size: 15
				}), /* @__PURE__ */ jsx("span", { children: "Load test practice copies the fake practice from the test-data folder set in About into an empty app. Owner only. Synthetic data." })] })]
			}),
			/* @__PURE__ */ jsx(Loaded, {
				s,
				rows: 5,
				children: (d) => d.runs.length === 0 ? /* @__PURE__ */ jsx("div", {
					className: "dc-panel",
					children: /* @__PURE__ */ jsx(Empty, {
						icon: "history",
						title: "No runs yet.",
						sub: "Runs show here after someone presses an AI button."
					})
				}) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(CostLine, { runs: d.runs }), /* @__PURE__ */ jsx("div", {
					className: "dc-table-wrap dc-debug-wrap",
					tabIndex: 0,
					role: "region",
					"aria-label": "AI runs",
					children: /* @__PURE__ */ jsxs("table", {
						className: "dc-table dc-debug-table",
						children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Run"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Action"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "State"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Runner"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Agent"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Model"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Total"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Created"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Started"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Finished"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Error"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Job"
							})
						] }) }), /* @__PURE__ */ jsx("tbody", { children: d.runs.map((r) => /* @__PURE__ */ jsxs("tr", {
							className: sel === r.id ? "is-sel" : void 0,
							children: [
								/* @__PURE__ */ jsx("th", {
									scope: "row",
									children: /* @__PURE__ */ jsx("button", {
										type: "button",
										className: "dc-linkbtn",
										"aria-pressed": sel === r.id,
										"aria-controls": sel === r.id ? "dc-debug-detail" : void 0,
										onClick: () => setSel(sel === r.id ? null : r.id),
										children: r.id
									})
								}),
								/* @__PURE__ */ jsx("td", { children: r.action }),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx(Status, {
									s: r.state,
									label: r.state
								}) }),
								/* @__PURE__ */ jsx("td", { children: r.runner ?? "—" }),
								/* @__PURE__ */ jsx("td", { children: r.agent ?? "—" }),
								/* @__PURE__ */ jsx("td", { children: r.model ?? "—" }),
								/* @__PURE__ */ jsx("td", {
									className: "dc-num",
									children: ms(r.timing?.total_ms)
								}),
								/* @__PURE__ */ jsxs("td", {
									className: "dc-time",
									title: r.created_at,
									children: [
										fmtShort(r.created_at),
										" ",
										t(r.created_at)
									]
								}),
								/* @__PURE__ */ jsx("td", {
									className: "dc-time",
									title: r.started_at ?? void 0,
									children: t(r.started_at)
								}),
								/* @__PURE__ */ jsx("td", {
									className: "dc-time",
									title: r.finished_at ?? void 0,
									children: t(r.finished_at)
								}),
								/* @__PURE__ */ jsx("td", { children: r.error ? /* @__PURE__ */ jsxs("span", {
									className: "dc-debug-err",
									title: errText(r.error.code, r.error.message),
									children: [r.error.code, r.error_class ? ` (${r.error_class})` : ""]
								}) : "—" }),
								/* @__PURE__ */ jsx("td", { children: r.job_status ?? "—" })
							]
						}, r.id)) })]
					})
				})] })
			}),
			sel && /* @__PURE__ */ jsx(RunDetail, {
				id: sel,
				close: () => setSel(null)
			}, sel)
		]
	});
}
function RunDetail({ id, close }) {
	const { api } = useApp();
	const { openChat } = useChatLauncher();
	const s = useLoad(() => api.debugRun(id), [id]);
	const ref = useRef(null);
	useEffect(() => {
		ref.current?.scrollIntoView({ block: "nearest" });
	}, [s.data]);
	if (s.error) return /* @__PURE__ */ jsx(ErrorCard, {
		e: s.error,
		retry: s.reload
	});
	if (!s.data) return /* @__PURE__ */ jsx(Loading, { rows: 3 });
	const { run, reply, prompt } = s.data;
	return /* @__PURE__ */ jsxs("section", {
		ref,
		id: "dc-debug-detail",
		className: "dc-panel dc-debug-detail",
		"aria-labelledby": "dc-debug-detail-h",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "dc-panel-h",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dc-panel-t",
					children: [/* @__PURE__ */ jsx("span", {
						className: "dc-panel-i",
						children: /* @__PURE__ */ jsx(Icon, {
							name: "bug",
							size: 17
						})
					}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("h2", {
						className: "dc-h2",
						id: "dc-debug-detail-h",
						children: ["Run ", /* @__PURE__ */ jsx("span", {
							className: "dc-num",
							children: run.id
						})]
					}), /* @__PURE__ */ jsxs("p", {
						className: "dc-panel-sub",
						children: [
							run.action,
							" · ",
							run.state,
							run.repaired ? " · repaired" : ""
						]
					})] })]
				}), /* @__PURE__ */ jsx("div", {
					className: "dc-panel-a",
					children: /* @__PURE__ */ jsx(IconButton, {
						icon: "x",
						label: "Close run detail",
						size: "sm",
						onClick: close
					})
				})]
			}),
			run.error && /* @__PURE__ */ jsxs("div", {
				className: "dc-inline-err",
				role: "note",
				children: [
					/* @__PURE__ */ jsx(Icon, {
						name: "alert",
						size: 15
					}),
					/* @__PURE__ */ jsx("span", { children: errText(run.error.code, run.error.message) }),
					" ",
					/* @__PURE__ */ jsx("code", {
						className: "dc-code",
						children: run.error.code
					})
				]
			}),
			/* @__PURE__ */ jsxs("dl", {
				className: "dc-debug-dl",
				children: [
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Agent" }), /* @__PURE__ */ jsx("dd", { children: run.agent ?? "—" })] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Model" }), /* @__PURE__ */ jsx("dd", { children: run.model ?? "—" })] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Queued" }), /* @__PURE__ */ jsx("dd", {
						className: "dc-num",
						children: ms(run.timing?.queued_ms)
					})] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Turn" }), /* @__PURE__ */ jsx("dd", {
						className: "dc-num",
						children: ms(run.timing?.turn_ms)
					})] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Save" }), /* @__PURE__ */ jsx("dd", {
						className: "dc-num",
						children: ms(run.timing?.save_ms)
					})] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Total" }), /* @__PURE__ */ jsx("dd", {
						className: "dc-num",
						children: ms(run.timing?.total_ms)
					})] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Sent" }), /* @__PURE__ */ jsx("dd", {
						className: "dc-num",
						children: size(run.size?.message_chars)
					})] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Reply" }), /* @__PURE__ */ jsx("dd", {
						className: "dc-num",
						children: size(run.size?.result_chars)
					})] }),
					run.error_class && /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", { children: "Error class" }), /* @__PURE__ */ jsx("dd", { children: run.error_class })] })
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-debug-io",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dc-debug-io-c",
					children: [/* @__PURE__ */ jsx("h3", {
						className: "dc-h3",
						children: "Prompt"
					}), /* @__PURE__ */ jsx("pre", {
						className: "dc-pre dc-debug-pre",
						tabIndex: 0,
						"aria-label": "Prompt",
						children: prompt ?? "(none stored)"
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "dc-debug-io-c",
					children: [/* @__PURE__ */ jsx("h3", {
						className: "dc-h3",
						children: "Reply"
					}), /* @__PURE__ */ jsx("pre", {
						className: "dc-pre dc-debug-pre",
						tabIndex: 0,
						"aria-label": "Reply",
						children: reply ?? "(none stored)"
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-actions",
				children: [/* @__PURE__ */ jsx(Button, {
					variant: "primary",
					icon: "message",
					onClick: () => openChat({
						agent: DEBUG_AGENT,
						message: `Look at run ${run.id}`,
						autoSend: false
					}),
					children: "Open debug chat"
				}), /* @__PURE__ */ jsx("span", {
					className: "dc-meta",
					children: "Opens a chat with the dental-debug agent. You press send."
				})]
			})
		]
	});
}
// src/index.tsx
var ALL_CSS = FONT_CSS + CORE_CSS + css$13 + css$12 + css$11 + css$10 + css$9 + css$8 + css$7 + css$6 + css$5 + css$1 + `
.dc-debug-facts{display:flex;flex-direction:column;gap:6px;font-size:var(--dc-fs-sm);color:var(--dc-muted)}
.dc-debug-facts li{display:flex;gap:8px;align-items:flex-start}
.dc-debug-facts .dc-icon{margin-top:3px;flex:none}
.dc-debug-notes{gap:4px}
.dc-debug-cost{display:block;font-size:var(--dc-fs-sm);color:var(--dc-muted);line-height:1.7}
.dc-debug-cost b{color:var(--dc-text)}
.dc-debug-table td,.dc-debug-table th{white-space:nowrap}
.dc-debug-table tbody th{font-weight:400;background:none}
.dc-debug-table tbody tr.is-sel>*{background:color-mix(in oklab,var(--dc-brand-soft) 70%,var(--dc-surface))}
.dc-debug-table .dc-linkbtn{font-weight:700;min-height:32px}
.dc-debug-err{color:var(--dc-alert);font-weight:600}
.dc-debug-dl{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px 16px;margin:0}
.dc-debug-dl div{display:flex;flex-direction:column;gap:2px;min-width:0}
.dc-debug-dl dt{font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted)}
.dc-debug-dl dd{margin:0;color:var(--dc-text);overflow-wrap:anywhere}
.dc-debug-io{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:14px}
.dc-debug-io-c{display:flex;flex-direction:column;gap:6px;min-width:0}
.dc-debug-pre{margin:0;padding:12px;border-radius:var(--dc-r-md);background:var(--dc-sunk);border:1px solid var(--dc-line);font-family:var(--dc-num);font-size:var(--dc-fs-xs);line-height:1.55;max-height:360px;overflow:auto}
` + css$2;
var html = (a) => a;
var NAV = [
	{
		key: "today",
		label: "Today",
		icon: "today"
	},
	{
		key: "schedule",
		label: "Schedule",
		icon: "calendar"
	},
	{
		key: "patients",
		label: "Patients",
		icon: "users"
	},
	{
		key: "imaging",
		label: "Imaging",
		icon: "scan",
		count: "findings_draft"
	},
	{
		key: "claims",
		label: "Claims",
		icon: "claim",
		count: "claims_draft"
	},
	{
		key: "messages",
		label: "Messages",
		icon: "message",
		count: "messages_draft"
	}
];
var BAR = NAV.slice(0, 3);
var MORE = [
	...NAV.slice(3),
	{
		key: "halloween",
		label: "Halloween corner",
		icon: "pumpkin"
	},
	{
		key: "about",
		label: "About and settings",
		icon: "info"
	}
];
var COUNT_LABEL = {
	findings_draft: "AI findings to review",
	claims_draft: "claim drafts",
	messages_draft: "message drafts",
	runs_active: "runs"
};
var SECTIONS = [
	"chart",
	"perio",
	"notes",
	"images",
	"plan"
];
var SCREENS = [
	"today",
	"schedule",
	"patients",
	"imaging",
	"plans",
	"claims",
	"messages",
	"halloween",
	"about",
	"debug"
];
function parse(hash) {
	const [path] = hash.replace(/^#\/?/, "").split("?");
	const [a = "today", b = null, c = null] = path.split("/").filter(Boolean);
	if (a === "patients" && b) return {
		screen: "chart",
		id: b,
		sub: c
	};
	return {
		screen: SCREENS.includes(a) ? a : "today",
		id: b,
		sub: c
	};
}
var navKeyOf = (screen) => screen === "chart" || screen === "plans" ? "patients" : screen === "halloween" ? "messages" : screen === "debug" ? "about" : screen;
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
	const looks = useLookPrefs();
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
	const [more, setMore] = useState(false);
	const [live, setLive] = useState("");
	const [n, setN] = useState(0);
	const [rootOk, setRootOk] = useState(true);
	const [counts, setCounts] = useState(null);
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
		ready?.api.counts().then((c) => {
			setCounts(c);
			setBadge(c.findings_draft + c.claims_draft + c.messages_draft);
		}, () => void 0);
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
	const patientScreen = route.screen === "chart" || (route.screen === "imaging" || route.screen === "plans") && !!route.id;
	useEffect(() => {
		if (!patientScreen) setFocus({
			patient_id: null,
			image_id: null
		});
	}, [
		patientScreen,
		route.screen,
		setFocus
	]);
	const sheetRef = useRef(null);
	const closeMore = useCallback(() => {
		const el = sheetRef.current;
		if (el?.matches(":popover-open")) el.hidePopover();
	}, []);
	const go = useCallback((h) => {
		window.location.hash = h;
		closeMore();
	}, [closeMore]);
	const pickUser = (id) => {
		setUserId(id);
		localStorage.setItem("dc-user", id);
	};
	const dark = theme.mode === "dark";
	const askBtn = useRef(null);
	const bottomAsk = useRef(null);
	const asstRef = useRef(null);
	const opener = useRef(null);
	const openAsk = useCallback(() => {
		const a = document.activeElement;
		opener.current = a instanceof HTMLElement && a !== document.body ? a : null;
		setAsst(true);
		closeMore();
		requestAnimationFrame(() => {
			const a = asstRef.current;
			(a?.querySelector("input:not(:disabled), textarea:not(:disabled)") ?? a?.querySelector("button"))?.focus();
		});
	}, [closeMore]);
	const closeAsk = useCallback(() => {
		setAsst(false);
		requestAnimationFrame(() => [
			opener.current,
			askBtn.current,
			bottomAsk.current
		].find((b) => b?.isConnected && b.getClientRects().length > 0)?.focus());
	}, []);
	const navKey = navKeyOf(route.screen);
	const headRef = useRef(null);
	const rootRef = useRef(null);
	const [overlay, setOverlay] = useState(false);
	useLayoutEffect(() => {
		const head = headRef.current, root = rootRef.current;
		if (!head || !root) return;
		const bar = root.querySelector(".dc-bottom");
		const pane = scrollPaneOf(root) ?? (document.scrollingElement instanceof HTMLElement ? document.scrollingElement : null);
		const was = pane ? [pane.style.scrollPaddingTop, pane.style.scrollPaddingBottom] : ["", ""];
		const read = () => {
			root.style.setProperty("--dc-top-h", `${Math.round(head.getBoundingClientRect().height)}px`);
			setOverlay(root.getBoundingClientRect().width < 1024);
			if (!pane) return;
			const top = parseFloat(getComputedStyle(root).getPropertyValue("--dc-top-h")) || 0;
			pane.style.scrollPaddingTop = `${Math.round(top + 8)}px`;
			pane.style.scrollPaddingBottom = `${Math.round((bar?.getBoundingClientRect().height ?? 0) + 8)}px`;
		};
		read();
		const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(read);
		if (ro) {
			ro.observe(head);
			ro.observe(root);
			if (bar) ro.observe(bar);
		}
		return () => {
			ro?.disconnect();
			if (pane) {
				pane.style.scrollPaddingTop = was[0];
				pane.style.scrollPaddingBottom = was[1];
			}
		};
	}, [!!ready]);
	const mainRef = useRef(null);
	const routeKey = `${route.screen}/${route.id ?? ""}/${route.sub ?? ""}`;
	const lastRoute = useRef(routeKey);
	useLayoutEffect(() => {
		if (lastRoute.current === routeKey) return;
		lastRoute.current = routeKey;
		const m = mainRef.current, a = document.activeElement;
		if (!m) return;
		if (a instanceof HTMLElement && a !== document.body && a.isConnected && (m.contains(a) || asstRef.current?.contains(a))) return;
		m.focus({ preventScroll: true });
	}, [routeKey]);
	const modal = asst && overlay;
	useLayoutEffect(() => {
		const root = rootRef.current, el = asstRef.current;
		if (!root || !el) return;
		if (modal && !el.matches(":popover-open")) el.showPopover();
		if (!modal) {
			if (el.matches(":popover-open")) el.hidePopover();
			return;
		}
		const rest = [...root.querySelectorAll(":scope > :not(.dc-body, style, [aria-live]), :scope > .dc-body > :not(.dc-asst)")];
		rest.forEach((x) => {
			x.inert = true;
		});
		const key = (e) => {
			if (e.key === "Escape" && !e.defaultPrevented && !e.isComposing && e.keyCode !== 229) {
				e.preventDefault();
				closeAsk();
			}
		};
		let out = false;
		const down = (e) => {
			out = !el.contains(e.target);
		};
		const up = (e) => {
			if (out && !el.contains(e.target)) closeAsk();
			out = false;
		};
		document.addEventListener("keydown", key);
		document.addEventListener("pointerdown", down);
		document.addEventListener("pointerup", up);
		return () => {
			rest.forEach((x) => {
				x.inert = false;
			});
			document.removeEventListener("keydown", key);
			document.removeEventListener("pointerdown", down);
			document.removeEventListener("pointerup", up);
		};
	}, [modal, closeAsk]);
	useEffect(() => {
		const el = sheetRef.current;
		if (!el) return;
		const f = (e) => setMore(e.newState === "open");
		el.addEventListener("toggle", f);
		return () => el.removeEventListener("toggle", f);
	}, [!!ready]);
	const wide = useLookFrame(rootRef, !!ready);
	const lookCtx = useMemo(() => ({
		...looks,
		wide
	}), [looks, wide]);
	const lookAttrs = {
		"data-look": looks.look,
		"data-layout": looks.layout === "rail" && wide ? "rail" : "top"
	};
	if (!ready) return /* @__PURE__ */ jsxs("div", {
		ref: rootRef,
		className: cx("dc-root", dark && "dc-dark"),
		...lookAttrs,
		children: [
			/* @__PURE__ */ jsx("style", { children: ALL_CSS }),
			/* @__PURE__ */ jsxs("div", {
				className: "dc-top",
				children: [/* @__PURE__ */ jsx(DemoStrip, {}), /* @__PURE__ */ jsx("header", {
					className: "dc-head",
					ref: headRef,
					children: /* @__PURE__ */ jsx("div", {
						className: "dc-head-in",
						children: /* @__PURE__ */ jsx(Brand, {})
					})
				})]
			}),
			/* @__PURE__ */ jsx("main", {
				className: "dc-main dc-boot",
				children: boot && "error" in boot ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(ErrorCard, {
					e: boot.error,
					retry: () => {
						setBoot(null);
						setN(n + 1);
					},
					title: boot.error.code === "backend_missing" ? "Dental is not reachable" : void 0
				}), boot.error.code === "backend_missing" && /* @__PURE__ */ jsx(LibraryButton, {})] }) : /* @__PURE__ */ jsx(Loading, { rows: 6 })
			})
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
		reboot,
		counts,
		openAsk
	};
	const countOf = (k) => k && counts ? counts[k] : 0;
	const asstKey = (e) => {
		if (e.key === "Escape" && !e.nativeEvent.isComposing && e.keyCode !== 229) {
			e.stopPropagation();
			closeAsk();
		}
	};
	const badge = (k) => {
		const c = countOf(k);
		return c > 0 && k ? /* @__PURE__ */ jsxs("span", {
			className: "dc-count dc-tone-ai",
			children: [/* @__PURE__ */ jsx("span", {
				"aria-hidden": "true",
				children: c
			}), /* @__PURE__ */ jsxs("span", {
				className: "dc-sr",
				children: [
					", ",
					c,
					" ",
					COUNT_LABEL[k]
				]
			})]
		}) : null;
	};
	const moreN = MORE.reduce((s, x) => s + countOf(x.count), 0);
	return /* @__PURE__ */ jsx(AppCtx.Provider, {
		value: ctx,
		children: /* @__PURE__ */ jsx(LookCtx.Provider, {
			value: lookCtx,
			children: /* @__PURE__ */ jsxs("div", {
				ref: rootRef,
				className: cx("dc-root", dark && "dc-dark"),
				...lookAttrs,
				children: [
					/* @__PURE__ */ jsx("style", { children: ALL_CSS }),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-top",
						children: [/* @__PURE__ */ jsx(DemoStrip, { booth: route.screen === "halloween" }), /* @__PURE__ */ jsx("header", {
							className: "dc-head",
							ref: headRef,
							children: /* @__PURE__ */ jsxs("div", {
								className: "dc-head-in",
								children: [
									/* @__PURE__ */ jsx(Brand, { practice: ready.practice.practice.name }),
									/* @__PURE__ */ jsx("nav", {
										className: "dc-nav",
										"aria-label": "Dental screens",
										children: NAV.map((x) => /* @__PURE__ */ jsxs("a", {
											href: `#/${x.key}`,
											"aria-current": navKey === x.key ? "page" : void 0,
											title: x.label,
											children: [
												/* @__PURE__ */ jsx(Icon, {
													name: x.icon,
													size: 18
												}),
												/* @__PURE__ */ jsx("span", {
													className: "dc-nav-l",
													children: x.label
												}),
												badge(x.count)
											]
										}, x.key))
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "dc-head-tools",
										children: [/* @__PURE__ */ jsx(Button, {
											ref: askBtn,
											variant: "ghost",
											className: cx("dc-ask-head", asst && "is-on"),
											icon: "sparkle",
											"aria-expanded": asst,
											"aria-controls": "dc-asst",
											onClick: () => asst ? closeAsk() : openAsk(),
											children: "Ask Kiro"
										}), /* @__PURE__ */ jsx(UserMenu, {
											user,
											people,
											pick: pickUser
										})]
									})
								]
							})
						})]
					}),
					ready.health && !ready.health.ok && /* @__PURE__ */ jsxs("div", {
						className: "dc-degraded",
						role: "alert",
						children: [/* @__PURE__ */ jsx(Icon, {
							name: "alert",
							size: 18
						}), /* @__PURE__ */ jsxs("div", { children: [
							/* @__PURE__ */ jsx("strong", { children: "The Dental backend is not fully ready." }),
							" ",
							ready.health.degraded ?? "The demo data is not loaded yet.",
							" AI runs may fail. ",
							/* @__PURE__ */ jsx("a", {
								href: "#/about",
								children: "See the reason in About"
							}),
							"."
						] })]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-body",
						children: [/* @__PURE__ */ jsx("main", {
							className: "dc-main",
							id: "dc-main",
							ref: mainRef,
							tabIndex: -1,
							children: /* @__PURE__ */ jsx(Screen, { r: route })
						}), /* @__PURE__ */ jsxs("aside", {
							ref: asstRef,
							id: "dc-asst",
							className: cx("dc-asst", asst && "open"),
							"aria-label": "Ask Kiro",
							onKeyDown: asstKey,
							...html(overlay ? {
								popover: "manual",
								role: "dialog",
								"aria-modal": asst ? "true" : void 0
							} : {}),
							children: [/* @__PURE__ */ jsxs("div", {
								className: "dc-asst-h",
								children: [/* @__PURE__ */ jsxs("h2", {
									className: "dc-h2",
									children: [/* @__PURE__ */ jsx(Icon, {
										name: "sparkle",
										size: 18
									}), "Ask Kiro"]
								}), /* @__PURE__ */ jsx(IconButton, {
									icon: "x",
									label: "Close Ask Kiro",
									size: "sm",
									onClick: closeAsk
								})]
							}), /* @__PURE__ */ jsx("div", {
								className: "dc-asst-b",
								children: /* @__PURE__ */ jsx(AskKiro, { screen: route.screen })
							})]
						})]
					}),
					/* @__PURE__ */ jsxs("footer", {
						className: "dc-foot",
						children: [
							/* @__PURE__ */ jsxs("span", {
								className: "dc-foot-b",
								children: [
									/* @__PURE__ */ jsx("b", { children: "Dental Crew" }),
									" · ",
									ready.practice.practice.name
								]
							}),
							/* @__PURE__ */ jsx("a", {
								href: "#/about",
								children: "Fact label"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "#/about",
								children: "Data notice"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "#/about",
								children: "About and settings"
							}),
							ready.mock && /* @__PURE__ */ jsx("span", {
								className: "dc-mockchip",
								children: "Mock data"
							})
						]
					}),
					/* @__PURE__ */ jsxs("nav", {
						className: "dc-bottom",
						"aria-label": "Dental screens",
						children: [
							BAR.map((x) => /* @__PURE__ */ jsxs("a", {
								href: `#/${x.key}`,
								"aria-current": navKey === x.key ? "page" : void 0,
								onClick: closeMore,
								children: [/* @__PURE__ */ jsx(Icon, {
									name: x.icon,
									size: 20
								}), /* @__PURE__ */ jsx("span", { children: x.label })]
							}, x.key)),
							/* @__PURE__ */ jsxs("button", {
								type: "button",
								"aria-expanded": more,
								"aria-controls": "dc-sheet",
								...html({ popovertarget: "dc-sheet" }),
								className: cx(MORE.some((x) => x.key === navKey) && "is-here"),
								children: [
									/* @__PURE__ */ jsxs("span", {
										className: "dc-bottom-i",
										children: [/* @__PURE__ */ jsx(Icon, {
											name: "menu",
											size: 20
										}), moreN > 0 && /* @__PURE__ */ jsx("span", {
											className: "dc-bottom-dot",
											"aria-hidden": "true"
										})]
									}),
									/* @__PURE__ */ jsx("span", { children: "More" }),
									moreN > 0 && /* @__PURE__ */ jsxs("span", {
										className: "dc-sr",
										children: [
											", ",
											moreN,
											" drafts to review"
										]
									})
								]
							}),
							/* @__PURE__ */ jsxs("button", {
								ref: bottomAsk,
								type: "button",
								className: "dc-bottom-ask",
								onClick: openAsk,
								children: [/* @__PURE__ */ jsx(Icon, {
									name: "sparkle",
									size: 20
								}), /* @__PURE__ */ jsx("span", { children: "Ask Kiro" })]
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						ref: sheetRef,
						className: "dc-sheet",
						id: "dc-sheet",
						role: "group",
						"aria-label": "More screens",
						...html({ popover: "auto" }),
						children: [
							MORE.map((x) => /* @__PURE__ */ jsxs("a", {
								href: `#/${x.key}`,
								className: "dc-menu-i",
								"aria-current": navKey === x.key ? "page" : void 0,
								onClick: closeMore,
								children: [
									/* @__PURE__ */ jsx(Icon, {
										name: x.icon,
										size: 19
									}),
									/* @__PURE__ */ jsx("span", { children: x.label }),
									badge(x.count)
								]
							}, x.key)),
							/* @__PURE__ */ jsx("hr", { className: "dc-menu-sep" }),
							/* @__PURE__ */ jsxs("label", {
								className: "dc-field dc-you dc-you-sheet",
								children: [/* @__PURE__ */ jsx("span", {
									className: "dc-field-l",
									children: "You are"
								}), /* @__PURE__ */ jsxs("span", {
									className: "dc-select",
									children: [/* @__PURE__ */ jsx("select", {
										value: user.id,
										onChange: (e) => pickUser(e.target.value),
										children: people.length ? people.map((p) => /* @__PURE__ */ jsxs("option", {
											value: p.id,
											children: [
												cleanName(p.name),
												" · ",
												roleLabel(p.role)
											]
										}, p.id)) : /* @__PURE__ */ jsx("option", {
											value: "",
											children: "No staff yet"
										})
									}), /* @__PURE__ */ jsx(Icon, {
										name: "down",
										size: 15
									})]
								})]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "dc-demo-roles",
								children: DEMO_ROLES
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
		})
	});
}
function DemoStrip({ booth = false }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-demo",
		children: [booth ? /* @__PURE__ */ jsxs("div", {
			className: "dc-synth",
			role: "note",
			children: [
				/* @__PURE__ */ jsx(Icon, {
					name: "pumpkin",
					size: 14
				}),
				/* @__PURE__ */ jsx("strong", { children: "DEMO PRACTICE" }),
				/* @__PURE__ */ jsx("span", { children: "The booth uses the photos you choose." })
			]
		}) : /* @__PURE__ */ jsxs("div", {
			className: "dc-synth",
			role: "note",
			children: [
				/* @__PURE__ */ jsx(Icon, {
					name: "flag",
					size: 14
				}),
				/* @__PURE__ */ jsx("strong", { children: "SYNTHETIC DEMO" }),
				/* @__PURE__ */ jsx("span", { children: "Made-up patients, public test images" })
			]
		}), /* @__PURE__ */ jsx(FactLine, { compact: true })]
	});
}
function Brand({ practice }) {
	return /* @__PURE__ */ jsxs("a", {
		className: "dc-brand",
		href: "#/today",
		"aria-label": "Dental Crew, Today",
		children: [/* @__PURE__ */ jsx("span", {
			className: "dc-brand-mark",
			"aria-hidden": "true",
			children: /* @__PURE__ */ jsx(Icon, {
				name: "tooth",
				size: 18
			})
		}), /* @__PURE__ */ jsxs("span", {
			className: "dc-brand-t",
			children: [/* @__PURE__ */ jsx("b", { children: "Dental Crew" }), practice && /* @__PURE__ */ jsx("span", { children: cleanName(practice) })]
		})]
	});
}
function UserMenu({ user, people, pick }) {
	const [open, setOpen] = useState(false);
	const id = useId();
	const btn = useRef(null);
	const box = useRef(null);
	useEffect(() => {
		if (!open) return;
		const el = box.current;
		const down = (e) => {
			if (!el?.contains(e.target)) setOpen(false);
		};
		const key = (e) => {
			if (e.key === "Escape" && !e.isComposing && el?.contains(document.activeElement)) {
				setOpen(false);
				btn.current?.focus();
			}
		};
		const out = (e) => {
			if (e.relatedTarget instanceof Node && !el?.contains(e.relatedTarget)) setOpen(false);
		};
		document.addEventListener("pointerdown", down);
		document.addEventListener("keydown", key);
		el?.addEventListener("focusout", out);
		requestAnimationFrame(() => el?.querySelector("input:checked, input")?.focus());
		return () => {
			document.removeEventListener("pointerdown", down);
			document.removeEventListener("keydown", key);
			el?.removeEventListener("focusout", out);
		};
	}, [open]);
	const done = () => {
		setOpen(false);
		btn.current?.focus();
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "dc-me dc-you-head",
		ref: box,
		children: [/* @__PURE__ */ jsxs("button", {
			ref: btn,
			type: "button",
			className: "dc-me-b",
			"aria-expanded": open,
			"aria-controls": id,
			title: `You are ${cleanName(user.name)}. ${DEMO_ROLES}.`,
			onClick: () => setOpen(!open),
			children: [
				/* @__PURE__ */ jsx(Avatar, {
					name: cleanName(user.name),
					tone: user.color,
					size: "sm"
				}),
				/* @__PURE__ */ jsxs("span", {
					className: "dc-me-t",
					children: [/* @__PURE__ */ jsx("b", { children: cleanName(user.name) }), /* @__PURE__ */ jsx("span", { children: roleLabel(user.role) })]
				}),
				/* @__PURE__ */ jsx(Icon, {
					name: "down",
					size: 15
				})
			]
		}), open && /* @__PURE__ */ jsxs("div", {
			className: "dc-menu",
			id,
			children: [
				/* @__PURE__ */ jsxs("fieldset", {
					className: "dc-menu-set",
					children: [
						/* @__PURE__ */ jsx("legend", {
							className: "dc-menu-h",
							children: "You are"
						}),
						people.length === 0 && /* @__PURE__ */ jsx("p", {
							className: "dc-menu-note",
							children: "No staff yet. Load the test practice from the debug view."
						}),
						people.map((p) => /* @__PURE__ */ jsxs("label", {
							className: "dc-menu-i",
							onClick: (e) => {
								if (e.detail > 0) requestAnimationFrame(done);
							},
							children: [
								/* @__PURE__ */ jsx("input", {
									type: "radio",
									name: `${id}-you`,
									checked: p.id === user.id,
									onChange: () => pick(p.id),
									onKeyDown: (e) => {
										if (e.key === "Enter") done();
									}
								}),
								/* @__PURE__ */ jsx(Avatar, {
									name: cleanName(p.name),
									tone: p.color,
									size: "sm"
								}),
								/* @__PURE__ */ jsxs("span", { children: [cleanName(p.name), /* @__PURE__ */ jsx("small", { children: roleLabel(p.role) })] })
							]
						}, p.id))
					]
				}),
				/* @__PURE__ */ jsxs("p", {
					className: "dc-menu-note dc-demo-roles",
					children: ["Demo roles, not access control", ". The role only decides which buttons show."]
				}),
				/* @__PURE__ */ jsx("div", { className: "dc-menu-sep" }),
				/* @__PURE__ */ jsx(LookMenu, {}),
				/* @__PURE__ */ jsx("div", { className: "dc-menu-sep" }),
				/* @__PURE__ */ jsxs("a", {
					className: "dc-menu-i",
					href: "#/about",
					onClick: () => setOpen(false),
					children: [/* @__PURE__ */ jsx(Icon, {
						name: "info",
						size: 17
					}), "About and settings"]
				})
			]
		})]
	});
}
function Screen({ r }) {
	switch (r.screen) {
		case "today": return /* @__PURE__ */ jsx(Today, {});
		case "schedule": return /* @__PURE__ */ jsx(Schedule, {});
		case "patients": return /* @__PURE__ */ jsx(Patients, {});
		case "chart": return /* @__PURE__ */ jsx(Chart, {
			pid: r.id,
			section: SECTIONS.includes(r.sub) ? r.sub : "chart"
		});
		case "plans": return r.id ? /* @__PURE__ */ jsx(Chart, {
			pid: r.id,
			section: "plan"
		}) : /* @__PURE__ */ jsx(PatientPicker, {
			title: "Treatment plans",
			sub: "Pick a patient to see their plan.",
			to: (pid) => `#/patients/${pid}/plan`
		});
		case "imaging":
			if (r.id?.startsWith("IMG-")) return /* @__PURE__ */ jsx(Imaging, { imageId: r.id });
			if (r.id) return /* @__PURE__ */ jsx(ImagingPatient, { pid: r.id });
			return /* @__PURE__ */ jsx(ImagingHome, {});
		case "claims": return /* @__PURE__ */ jsx(Claims, { cid: r.id });
		case "messages": return /* @__PURE__ */ jsx(Messages, { mid: r.id });
		case "halloween": return /* @__PURE__ */ jsx(HalloweenCorner, {});
		case "debug": return /* @__PURE__ */ jsx(DebugView, {});
		case "about": return /* @__PURE__ */ jsx(About, {});
		default: return /* @__PURE__ */ jsx(Today, {});
	}
}
export { DentalPage as default };
