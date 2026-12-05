import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type InstallPromptEvent, usePwaStore } from '../src/stores/pwa-store'

describe('PWA install state', () => {
  beforeEach(() => {
    usePwaStore.setState({ installPrompt: null, installed: false })
  })

  it('provides manual installation guidance when no native prompt is available', async () => {
    await expect(usePwaStore.getState().requestInstall()).resolves.toBe('manual')
  })

  it('uses the captured browser prompt and records an accepted installation', async () => {
    const prompt = vi.fn().mockResolvedValue(undefined)
    const event: InstallPromptEvent = Object.assign(new Event('beforeinstallprompt'), {
      prompt: async () => { await prompt() },
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
    })

    usePwaStore.getState().setInstallPrompt(event)

    await expect(usePwaStore.getState().requestInstall()).resolves.toBe('accepted')
    expect(prompt).toHaveBeenCalledOnce()
    expect(usePwaStore.getState().installed).toBe(true)
    expect(usePwaStore.getState().installPrompt).toBeNull()
  })
})
