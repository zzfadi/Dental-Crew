// Tokens from spec §8: dashboard theme variables with fallbacks; .dc-dark switches the fallbacks.
export const CSS = `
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
`
