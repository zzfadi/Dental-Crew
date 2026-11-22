// Dashboard theme variables with fallbacks, so it also renders standalone.
export const CSS = `
.dc-root{--b:var(--border,#8884);--t:var(--text,inherit);--m:var(--muted,#888);--a:var(--accent,#4f8cff);--c:var(--card,#8881);--w:var(--warn,#c77d00);
 color:var(--t);font-family:var(--font-body,inherit);padding:12px;max-width:760px;margin:0 auto;overflow-y:auto;height:100%;box-sizing:border-box;font-size:14px}
.dc-root *{box-sizing:border-box}
.dc-h{margin:0 0 8px;font-size:18px}
.dc-tabs{display:flex;gap:4px;border-bottom:1px solid var(--b);margin-bottom:10px}
.dc-tabs button{background:none;border:0;border-bottom:2px solid transparent;color:var(--m);padding:8px 10px;cursor:pointer;font:inherit}
.dc-tabs button.on{color:var(--t);border-color:var(--a)}
.dc-card{border:1px solid var(--b);background:var(--c);border-radius:8px;padding:10px;margin:8px 0;display:flex;flex-direction:column;gap:6px;min-width:0}
.dc-row{display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.dc-title{margin:0;font-size:14px;overflow-wrap:anywhere}
.dc-path,.dc-muted{color:var(--m);font-size:12px;overflow-wrap:anywhere}
.dc-chip,.dc-conf{font-size:11px;border:1px solid var(--b);border-radius:10px;padding:0 6px}
.dc-medium{color:var(--w)}.dc-high{color:var(--a)}
.dc-tooth{font-family:var(--mono,monospace);font-size:12px}
.dc-list,.dc-plain{margin:0;padding-left:0;list-style:none;display:flex;flex-direction:column;gap:6px}
.dc-plain{padding-left:16px;list-style:disc}
.dc-label{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--m)}
.dc-warn{border-left:3px solid var(--w);padding:4px 8px;margin:6px 0 0;font-size:12px;overflow-wrap:anywhere}
.dc-btn,.dc-pill,.dc-input{font:inherit;border:1px solid var(--b);background:none;color:var(--t);border-radius:6px;padding:6px 10px;cursor:pointer;min-height:36px;max-width:100%}
.dc-primary{background:var(--a);color:#fff;border-color:var(--a)}
.dc-pills{display:flex;gap:6px;flex-wrap:wrap}.dc-pill{border-radius:16px;min-height:30px;padding:2px 10px}.dc-pill.on{border-color:var(--a);color:var(--a)}
.dc-input{width:100%}
.dc-root.is-hw{background:linear-gradient(#2a1650,#1b1030);color:#fff3e0;--m:#d9c7ee;--b:#ff980066;--c:#ffffff12;--a:#ff9800;--t:#fff3e0}
.dc-hwcard{border-style:dashed}
.dc-img{width:100%;height:auto;border-radius:6px}
.dc-pre{white-space:pre-wrap;overflow-wrap:anywhere}
`
