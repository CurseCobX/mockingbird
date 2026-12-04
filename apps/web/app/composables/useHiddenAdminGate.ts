export function useHiddenAdminGate() {
  const modalOpen = useState<boolean>('mockingbird-admin-gate-open', () => false)
  let holdTimer: ReturnType<typeof setTimeout> | null = null

  function startHold() {
    cancelHold()
    holdTimer = setTimeout(() => {
      holdTimer = null
      modalOpen.value = true
    }, 10000)
  }

  function cancelHold() {
    if (holdTimer) {
      clearTimeout(holdTimer)
      holdTimer = null
    }
  }

  return {
    modalOpen,
    startHold,
    cancelHold,
  }
}
