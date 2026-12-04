export interface IdealTimeBenchmarks {
  Chemistry: number
  Physics: number
  Mathematics: number
}

const STORAGE_KEY = 'mockingbird:ideal-times'

export const DEFAULT_IDEAL_TIMES: IdealTimeBenchmarks = {
  Chemistry: 90,
  Physics: 150,
  Mathematics: 180,
}

export function useIdealTimePreferences() {
  const idealTimes = useState<IdealTimeBenchmarks>('mockingbird-ideal-times', () => ({ ...DEFAULT_IDEAL_TIMES }))

  function loadIdealTimes() {
    if (!import.meta.client) return
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Partial<IdealTimeBenchmarks>
      if (typeof parsed.Chemistry === 'number') idealTimes.value.Chemistry = Math.max(30, Math.min(360, parsed.Chemistry))
      if (typeof parsed.Physics === 'number') idealTimes.value.Physics = Math.max(30, Math.min(360, parsed.Physics))
      if (typeof parsed.Mathematics === 'number') idealTimes.value.Mathematics = Math.max(30, Math.min(360, parsed.Mathematics))
    }
    catch {}
  }

  function saveIdealTimes(next?: Partial<IdealTimeBenchmarks>) {
    if (next) {
      idealTimes.value = {
        ...idealTimes.value,
        ...next,
      }
    }
    if (!import.meta.client) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(idealTimes.value))
    }
    catch {}
  }

  function resetIdealTimes() {
    idealTimes.value = { ...DEFAULT_IDEAL_TIMES }
    saveIdealTimes()
  }

  return {
    idealTimes,
    loadIdealTimes,
    saveIdealTimes,
    resetIdealTimes,
  }
}
