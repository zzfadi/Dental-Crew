// Dental Crew 0.5 design system: tokens, base, app shell and primitives. Screen styles sit beside each screen
// (export const css) and index.tsx joins them. Neutrals follow the dashboard theme (--bg, --card, --text, --border);
// brand, clinical and AI colors are fixed per light/dark so their meaning never changes with the host theme.
export const CORE_CSS = `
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
`
