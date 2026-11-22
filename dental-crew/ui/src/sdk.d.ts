// Subset of the host SDK types used here, copied from the installed Crew app's
// static/dist/vendor/kirocrew-app-sdk.d.ts. The host supplies the real modules at runtime.
declare module '@kirocrew/app-sdk' {
  export interface AppApi {
    request<T = unknown>(path: string, init?: RequestInit): Promise<T>
    get<T = unknown>(path: string, init?: RequestInit): Promise<T>
    post<T = unknown>(path: string, body?: unknown, init?: RequestInit): Promise<T>
    put<T = unknown>(path: string, body?: unknown, init?: RequestInit): Promise<T>
    patch<T = unknown>(path: string, body?: unknown, init?: RequestInit): Promise<T>
    del<T = unknown>(path: string, init?: RequestInit): Promise<T>
  }
  export function useAppApi(): AppApi
  export function useTheme(): { mode: 'dark' | 'light'; accent: string; colorTheme: string }
  export function useNotify(): (message: string, opts?: { type?: 'info' | 'success' | 'error' }) => void
  export function useNavBadge(): (count: number) => void
  export function useNavigate(): (path: string) => void
  export function useChatLauncher(): {
    openChat: (opts?: { message?: string; agent?: string; slotKey?: string; autoSend?: boolean; memoryMode?: 'persistent' | 'incognito' | 'temporary' }) => void
  }
}

declare module '@kirocrew/app-sdk/ui' {
  import type React from 'react'
  type Div = Omit<React.ComponentPropsWithoutRef<'div'>, 'dangerouslySetInnerHTML'>
  export function Card(p: Div): React.JSX.Element
  export function CardTitle(p: Omit<React.ComponentPropsWithoutRef<'h3'>, 'dangerouslySetInnerHTML'>): React.JSX.Element
  export const Btn: React.ForwardRefExoticComponent<React.ButtonHTMLAttributes<HTMLButtonElement> & { danger?: boolean; primary?: boolean; busy?: boolean } & React.RefAttributes<HTMLButtonElement>>
  export const Input: React.ForwardRefExoticComponent<React.InputHTMLAttributes<HTMLInputElement> & React.RefAttributes<HTMLInputElement>>
  export function SearchInput(p: React.InputHTMLAttributes<HTMLInputElement>): React.JSX.Element
  export function Badge(p: { variant: 'ok' | 'err' | 'warn' | 'aim' | 'muted'; children: React.ReactNode } & Omit<React.ComponentPropsWithoutRef<'span'>, 'children' | 'dangerouslySetInnerHTML'>): React.JSX.Element
  export function StatCard(p: { label: string; value?: string | number | null; accent?: boolean; onClick?: () => void; active?: boolean; title?: string; className?: string }): React.JSX.Element
  export function Skeleton(p: React.ComponentProps<'div'>): React.JSX.Element
  export function EmptyState(p: { icon: React.ReactNode; title: string; subtitle?: string; action?: React.ReactNode; testId?: string }): React.JSX.Element
  export function PageHeader(p: { title: React.ReactNode; subtitle?: string; actions?: React.ReactNode }): React.JSX.Element
  export function Toggle(p: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; busy?: boolean; label?: string; describedBy?: string }): React.JSX.Element
  export function InfoTip(p: { text: string; placement?: 'auto' | 'top' }): React.JSX.Element
  export interface Segment<T extends string = string> { key: T; label: string; icon?: React.ReactNode; count?: number; tooltip?: string; disabled?: boolean }
  export function SegmentedControl<T extends string = string>(p: { segments: Segment<T>[]; value: T; onChange: (value: T) => void; ariaLabel?: string; wrap?: boolean | 'hug'; compact?: boolean }): React.JSX.Element
  export function MarkdownRenderer(p: { content: string }): React.JSX.Element
}
