// Dental Crew 0.5 visual primitives. Every screen builds from these, so spacing, type and states stay the same
// everywhere. Styles live in styles.ts under the same dc- class names.
import { forwardRef, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type RefObject, type SelectHTMLAttributes, type SyntheticEvent, type TextareaHTMLAttributes } from 'react'
import { Icon, type IconName } from './icons'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
export { cx }

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'ai' | 'quiet'
  size?: 'sm' | 'md' | 'lg'
  icon?: IconName
  iconRight?: IconName
  busy?: boolean
}
// busy keeps the button in the tab order (aria-disabled + aria-busy) and ignores presses, as the SDK Btn does.
export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button({ variant = 'secondary', size = 'md', icon, iconRight, busy, className, children, onClick, type = 'button', ...rest }, ref) {
  return (
    <button ref={ref} type={type} className={cx('dc-btn', `dc-btn-${variant}`, `dc-btn-${size}`, busy && 'is-busy', className)}
      aria-disabled={busy || undefined} aria-busy={busy || undefined} onClick={busy ? e => e.preventDefault() : onClick} {...rest}>
      {busy ? <span className="dc-spin" aria-hidden="true" /> : icon && <Icon name={icon} size={size === 'sm' ? 15 : 17} />}
      {children !== undefined && children !== null && children !== false && <span className="dc-btn-l">{children}</span>}
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 15 : 17} />}
    </button>
  )
})

export const IconButton = forwardRef<HTMLButtonElement, Omit<BtnProps, 'children' | 'icon'> & { icon: IconName; label: string }>(function IconButton({ icon, label, variant = 'ghost', size = 'md', className, ...rest }, ref) {
  return <Button ref={ref} variant={variant} size={size} icon={icon} aria-label={label} title={rest.title ?? label} className={cx('dc-btn-icon', className)} {...rest} />
})

export type Tone = 'neutral' | 'alert' | 'ai' | 'ok' | 'warn' | 'treat' | 'done' | 'info' | 'accent' | 'muted'
export function Chip({ tone = 'neutral', icon, dashed, solid, className, children, title }: { tone?: Tone; icon?: IconName; dashed?: boolean; solid?: boolean; className?: string; children: ReactNode; title?: string }) {
  return <span className={cx('dc-chip', `dc-tone-${tone}`, dashed && 'is-dashed', solid && 'is-solid', className)} title={title}>
    {icon && <Icon name={icon} size={13} />}<span>{children}</span>
  </span>
}

// A count bubble for nav items and section headers. A label is read instead of the bare number: aria-label does
// not name a plain span.
export const Count = ({ n, tone = 'neutral', label }: { n: number; tone?: Tone; label?: string }) =>
  n > 0 ? <span className={cx('dc-count', `dc-tone-${tone}`)}>{label ? <><span aria-hidden="true">{n}</span><span className="dc-sr">{label}</span></> : n}</span> : null

export function Panel({ title, subtitle, actions, icon, className, children, as = 'section', id, flush, labelledBy }: {
  title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; icon?: IconName; className?: string; children?: ReactNode
  as?: 'section' | 'div' | 'article' | 'aside'; id?: string; flush?: boolean; labelledBy?: string
}) {
  const hid = useId()
  const Tag = as
  return (
    <Tag className={cx('dc-panel', flush && 'is-flush', className)} id={id} aria-labelledby={title ? hid : labelledBy}>
      {(title || actions) && <header className="dc-panel-h">
        <div className="dc-panel-t">
          {icon && <span className="dc-panel-i"><Icon name={icon} size={17} /></span>}
          <div>{title && <h2 id={hid} className="dc-h2">{title}</h2>}{subtitle && <p className="dc-panel-sub">{subtitle}</p>}</div>
        </div>
        {actions && <div className="dc-panel-a">{actions}</div>}
      </header>}
      {children}
    </Tag>
  )
}

// Page title row: eyebrow, title, one line of context, actions on the right.
export function PageTitle({ eyebrow, title, sub, actions, children }: { eyebrow?: ReactNode; title: ReactNode; sub?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="dc-ptitle">
      <div className="dc-ptitle-main">
        {eyebrow && <div className="dc-eyebrow">{eyebrow}</div>}
        <h1 className="dc-h1">{title}</h1>
        {sub && <p className="dc-ptitle-sub">{sub}</p>}
        {children}
      </div>
      {actions && <div className="dc-ptitle-a">{actions}</div>}
    </div>
  )
}

// Radio-style filter group: one tab stop, arrow keys move and select (selection follows focus).
export function Segmented<K extends string>({ label, options, value, onChange, size = 'md', className }: {
  label: string; options: { key: K; label: ReactNode; count?: number; disabled?: boolean; title?: string }[]; value: K; onChange: (k: K) => void; size?: 'sm' | 'md'; className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const live = options.filter(o => !o.disabled)
  const key = (e: KeyboardEvent) => {
    const i = live.findIndex(o => o.key === value)
    const n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? live.length - 1 : null
    if (n === null || !live.length) return
    e.preventDefault()
    const next = live[(n + live.length) % live.length]
    onChange(next.key)
    requestAnimationFrame(() => ref.current?.querySelector<HTMLButtonElement>(`[data-k="${CSS.escape(next.key)}"]`)?.focus())
  }
  return (
    <div ref={ref} role="radiogroup" aria-label={label} className={cx('dc-seg', `dc-seg-${size}`, className)} onKeyDown={key}>
      {options.map(o => (
        <button key={o.key} type="button" role="radio" data-k={o.key} aria-checked={o.key === value} tabIndex={o.key === value ? 0 : -1}
          disabled={o.disabled} title={o.title} className="dc-seg-b" onClick={() => onChange(o.key)}>
          <span>{o.label}</span>{o.count !== undefined && <span className="dc-seg-n">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

// Section navigation inside a page (chart sections, message kinds). Links, not ARIA tabs: each one is a route.
export function SubNav({ label, items, current, className }: { label: string; items: { key: string; label: ReactNode; href: string; count?: number; icon?: IconName; tone?: Tone }[]; current: string; className?: string }) {
  return (
    <nav aria-label={label} className={cx('dc-subnav', className)}>
      <div className="dc-subnav-row">
        {items.map(i => (
          <a key={i.key} href={i.href} className="dc-subnav-a" aria-current={i.key === current ? 'page' : undefined}>
            {i.icon && <Icon name={i.icon} size={16} />}<span>{i.label}</span>{i.count !== undefined && i.count > 0 && <span className={cx('dc-count', `dc-tone-${i.tone ?? 'neutral'}`)}>{i.count}</span>}
          </a>
        ))}
      </div>
    </nav>
  )
}

export function Avatar({ name, tone, size = 'md' }: { name: string; tone?: string; size?: 'sm' | 'md' | 'lg' }) {
  const ini = name.replace(/\(.*?\)/g, '').replace(/^Dr\.\s*/, '').split(/[\s,]+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('')
  return <span className={cx('dc-avatar', `dc-avatar-${size}`, tone && `dc-prov-${tone}`)} aria-hidden="true">{ini || '·'}</span>
}

export const Kbd = ({ children }: { children: ReactNode }) => <kbd className="dc-kbd">{children}</kbd>

export function Field({ label, hint, error, children, className }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; children: ReactNode; className?: string }) {
  return <label className={cx('dc-field', className)}>
    <span className="dc-field-l">{label}</span>
    {children}
    {hint && <span className="dc-field-h">{hint}</span>}
    {error && <span className="dc-field-e" role="alert">{error}</span>}
  </label>
}

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function TextInput({ className, ...p }, ref) {
  return <input ref={ref} className={cx('dc-input', className)} {...p} />
})
export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function TextArea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cx('dc-input dc-textarea', className)} {...p} />
})
// A required text field's check, shown the browser's way: submit stays enabled, and a failed submit shows the message
// on the field and focuses it. `test` returns what is wrong, or ''; text that is only spaces can fail too. Put
// `required`, `aria-invalid={f.bad}` and `onInvalid={f.onInvalid}` on the field, call f.changed in onChange and
// f.ok() first in onSubmit. aria-invalid is false (not absent) until a check fails: Safari reads an empty required
// field as invalid before anyone has typed.
export function useFieldCheck<E extends HTMLInputElement | HTMLTextAreaElement>(ref: RefObject<E>, test: (v: string) => string) {
  const [bad, setBad] = useState(false)
  return {
    bad,
    onInvalid: (e: SyntheticEvent<E>) => { const el = e.currentTarget; if (el.validity.valueMissing) el.setCustomValidity(test(el.value)); setBad(true) },
    ok: () => { const el = ref.current; if (!el) return true; const why = test(el.value); el.setCustomValidity(why); if (why) el.reportValidity(); return !why },
    // The check runs quietly as the user types and shows only on submit, so the browser can stop at the first bad
    // field in order; an empty field is left to `required`. `v` is for a value set from code (a picked suggestion).
    changed: (el: E, v = el.value) => { el.setCustomValidity(v ? test(v) : ''); if (bad && !test(v)) setBad(false) },
  }
}

export function SelectBox({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <span className={cx('dc-select', className)}><select {...p}>{children}</select><Icon name="down" size={15} /></span>
}
export const SearchField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function SearchField({ className, ...p }, ref) {
  return <span className={cx('dc-search', className)}><Icon name="search" size={17} /><input ref={ref} type="search" {...p} /></span>
})

export function Switch({ checked, onChange, label, disabled, className }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; disabled?: boolean; className?: string }) {
  return <label className={cx('dc-switch', className)}>
    <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} />
    <span className="dc-switch-t" aria-hidden="true" /><span>{label}</span>
  </label>
}

// Three-step meter for AI confidence: shape and words, never color alone.
export function Confidence({ level }: { level: 'low' | 'medium' | 'high' }) {
  const n = level === 'high' ? 3 : level === 'medium' ? 2 : 1
  return <span className={cx('dc-conf', `dc-conf-${level}`)} title={`${level} confidence`}>
    <span className="dc-conf-bars" aria-hidden="true">{[1, 2, 3].map(i => <i key={i} className={i <= n ? 'on' : ''} />)}</span>
    <span>{level} confidence</span>
  </span>
}

// A labelled group of controls. Not role=toolbar: that role promises arrow-key movement, which this does not do.
export function Toolbar({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return <div role="group" aria-label={label} className={cx('dc-toolbar', className)}>{children}</div>
}

// Divider dot for meta lines.
export const Dot = () => <span className="dc-dot" aria-hidden="true">·</span>
