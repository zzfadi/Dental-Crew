declare module '@kirocrew/app-sdk' {
  export function useChatLauncher(): {
    openChat: (opts?: { message?: string; agent?: string; autoSend?: boolean; memoryMode?: 'persistent' | 'incognito' | 'temporary' }) => void
  }
}
