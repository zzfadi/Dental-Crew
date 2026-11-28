// Console: an instrument panel. Its whole CSS, scoped to .dc-root[data-look=console]. Loads after looks.tsx.
// Graphite (dark) or clinical white (light) modules on a measured chassis, one cyan signal light and LED colors,
// DIN labels, mono readouts, square hairline modules with corner ticks, keys with lit indicators.
// Component rules sit under :where() so they weigh the same as the rule they replace and win by order; where a
// screen rule of the same weight must still win, it is named again below the generic rule.
export const css = `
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
`
