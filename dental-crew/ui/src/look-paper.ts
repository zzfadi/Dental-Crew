// Paper chart: paper and ink. Its whole CSS, scoped to .dc-root[data-look=paper]. Loads after look-console.ts.
// The patient's paper file on a clinic desk: a kraft desk, a manila folder with real tabs, cream sheets with a red
// margin and punched holes, index cards, a sticky note, rubber stamps and a ledger. A book serif for print, a
// typewriter for typed data, tracked capitals for printed labels. Nothing moves.
export const css = `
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
`
