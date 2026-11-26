// Screenshot harness only: plain stand-ins for @kirocrew/app-sdk/ui. Not shipped in dist/.
// The real dashboard renders its own components; these only mimic their props.
import { forwardRef, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type HTMLAttributes } from 'react'

export function Card({ className = '', ...p }: HTMLAttributes<HTMLDivElement>) { return <div className={`kc-card ${className}`} {...p} /> }
export function CardTitle(p: HTMLAttributes<HTMLHeadingElement>) { return <h3 {...p} /> }
export const Btn = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean; danger?: boolean; busy?: boolean }>(
  // Like the SDK: busy keeps focus (aria-disabled + aria-busy) and swallows the press.
  ({ primary, danger, busy, className = '', onClick, ...p }, ref) => <button ref={ref} className={`kc-btn${primary ? ' kc-primary' : ''}${danger ? ' kc-danger' : ''} ${className}`}
    aria-disabled={busy || undefined} aria-busy={busy || undefined} onClick={busy ? e => e.preventDefault() : onClick} {...p} />)
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className = '', ...p }, ref) => <input ref={ref} className={`kc-input ${className}`} {...p} />)
export function SearchInput({ className = '', ...p }: InputHTMLAttributes<HTMLInputElement>) { return <input type="search" className={`kc-input ${className}`} {...p} /> }
export function Badge({ children }: { variant: string; children: ReactNode }) { return <span className="kc-badge">{children}</span> }
export function StatCard({ label, value, accent, onClick }: { label: string; value?: string | number | null; accent?: boolean; onClick?: () => void }) {
  return <div className={`kc-stat${accent ? ' kc-accent' : ''}`} onClick={onClick} role={onClick ? 'button' : undefined}><div className="kc-stat-v">{value}</div><div className="kc-stat-l">{label}</div></div>
}
export function Skeleton({ className = '', ...p }: HTMLAttributes<HTMLDivElement>) { return <div className={`kc-sk ${className}`} {...p} /> }
export function EmptyState({ icon, title, action }: { icon: ReactNode; title: string; action?: ReactNode }) { return <div className="kc-empty">{icon}<div className="kc-empty-t">{title}</div>{action}</div> }
export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: string; actions?: ReactNode }) {
  return <div className="kc-ph"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{actions}</div>
}
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return <label className="kc-toggle"><input type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} /><span className="kc-sw" />{label}</label>
}
export function InfoTip({ text }: { text: string }) { const [o, setO] = useState(false); return <span className="kc-tip" tabIndex={0} title={text} aria-label={text} onMouseEnter={() => setO(true)} onMouseLeave={() => setO(false)}>ⓘ{o && <span className="kc-tip-b">{text}</span>}</span> }
export function SegmentedControl<T extends string>({ segments, value, onChange, ariaLabel }: { segments: { key: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; ariaLabel?: string; wrap?: unknown }) {
  return <div className="kc-seg" role="radiogroup" aria-label={ariaLabel}>{segments.map(s => <button key={s.key} role="radio" aria-checked={s.key === value} className={s.key === value ? 'on' : ''} onClick={() => onChange(s.key)}>{s.label}{s.count !== undefined ? ` ${s.count}` : ''}</button>)}</div>
}
// Minimal markdown: headings, bullets, paragraphs, links as text.
export function MarkdownRenderer({ content }: { content: string; readOnlyCode?: boolean }) {
  const clean = (t: string) => t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`/g, '')
  return <div className="kc-md">{content.split('\n').map((l, i) => {
    if (/^#{1,6}\s/.test(l)) return <strong key={i} className="kc-md-h">{clean(l.replace(/^#+\s/, ''))}</strong>
    if (/^\s*[-*]\s/.test(l)) return <div key={i} className="kc-md-li">• {clean(l.replace(/^\s*[-*]\s/, ''))}</div>
    if (/^\|/.test(l)) return <div key={i} className="kc-md-tr">{clean(l)}</div>
    return l.trim() ? <p key={i}>{clean(l)}</p> : null
  })}</div>
}
