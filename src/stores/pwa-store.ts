import { create } from 'zustand'

export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type InstallResult = 'accepted' | 'dismissed' | 'manual'

interface PwaState {
  installPrompt: InstallPromptEvent | null
  installed: boolean
  setInstallPrompt: (prompt: InstallPromptEvent | null) => void
  markInstalled: () => void
  requestInstall: () => Promise<InstallResult>
}

export const usePwaStore = create<PwaState>((set, get) => ({
  installPrompt: null,
  installed: false,
  setInstallPrompt: (installPrompt) => set({ installPrompt }),
  markInstalled: () => set({ installed: true, installPrompt: null }),
  requestInstall: async () => {
    const prompt = get().installPrompt
    if (!prompt) return 'manual'
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    set({ installPrompt: null, installed: outcome === 'accepted' })
    return outcome
  },
}))
