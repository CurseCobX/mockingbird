export function useLiquidGlassTheme() {
  const glassMode = useState<'dark' | 'light'>('mockingbird-glass-mode', () => 'dark')

  function applyGlassClass(mode: 'dark' | 'light') {
    if (!import.meta.client) return
    const root = document.documentElement
    if (mode === 'light') {
      root.classList.add('light-glass')
    }
    else {
      root.classList.remove('light-glass')
    }
  }

  function initGlassTheme() {
    if (!import.meta.client) return
    const saved = localStorage.getItem('mockingbird:glass-appearance')
    if (saved === 'light' || saved === 'dark') {
      glassMode.value = saved
    }
    else if (window.matchMedia?.('(prefers-color-scheme: light)').matches) {
      glassMode.value = 'light'
    }
    applyGlassClass(glassMode.value)
  }

  function toggleGlassTheme() {
    glassMode.value = glassMode.value === 'dark' ? 'light' : 'dark'
    if (import.meta.client) {
      localStorage.setItem('mockingbird:glass-appearance', glassMode.value)
      applyGlassClass(glassMode.value)
    }
  }

  return {
    glassMode,
    initGlassTheme,
    toggleGlassTheme,
  }
}
