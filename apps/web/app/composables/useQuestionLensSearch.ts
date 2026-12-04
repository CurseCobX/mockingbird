export function useQuestionLensSearch() {
  const copyingLens = ref(false)
  const lensNotice = ref('')
  const lensNeedsManualOpen = ref(false)

  async function loadAssetAsImage(url: string): Promise<HTMLImageElement> {
    const res = await fetch(url, { credentials: 'include' })
    if (!res.ok) throw new Error(`Failed loading image (${res.status})`)
    const blob = await res.blob()
    const objUrl = URL.createObjectURL(blob)
    try {
      return await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error('Failed decoding question image'))
        img.src = objUrl
      })
    }
    finally {
      URL.revokeObjectURL(objUrl)
    }
  }

  async function mergeImagesToPngBlob(urls: string[]): Promise<Blob> {
    const images = await Promise.all(urls.map(loadAssetAsImage))
    const width = Math.max(...images.map(img => img.naturalWidth || 1))
    const height = images.reduce((sum, img) => sum + (img.naturalHeight || 1), 0)

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)

    let offsetY = 0
    for (const img of images) {
      ctx.drawImage(img, 0, offsetY)
      offsetY += img.naturalHeight || 0
    }

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Failed exporting PNG blob'))
      }, 'image/png')
    })
  }

  async function copyQuestionAndOpenLens(testId: string, filenames: string[]) {
    lensNotice.value = ''
    lensNeedsManualOpen.value = false
    if (!import.meta.client) return
    const urls = filenames.map(f => `/api/asset/${testId}/${encodeURIComponent(f)}`)

    if (urls.length === 0) {
      window.open('https://lens.google.com/', '_blank', 'noopener,noreferrer')
      lensNotice.value = 'No question image found — opened Google Lens.'
      return
    }

    copyingLens.value = true
    let copied = false
    try {
      const pngBlob = await mergeImagesToPngBlob(urls)
      if (navigator.clipboard && 'ClipboardItem' in window) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })])
        copied = true
      }
    }
    catch {
      copied = false
    }
    finally {
      copyingLens.value = false
    }

    const lensWin = window.open('https://lens.google.com/', '_blank', 'noopener,noreferrer')
    if (copied && lensWin) {
      lensNotice.value = 'Question image copied! Press Ctrl+V (or Cmd+V) inside Google Lens.'
    }
    else if (copied && !lensWin) {
      lensNeedsManualOpen.value = true
      lensNotice.value = 'Question image copied to clipboard! Click "Open Google Lens" below, then press Ctrl+V.'
    }
    else if (!copied && lensWin) {
      lensNotice.value = 'Opened Google Lens (browser blocked auto-copy — right-click "Copy image" on the question, then paste in Lens).'
    }
    else {
      lensNeedsManualOpen.value = true
      lensNotice.value = 'Browser blocked clipboard & popup — right-click "Copy image" on the question and click "Open Google Lens" below.'
    }
  }

  function buildCleanGoogleSearchUrl(subject: string, keywords: string): string {
    const cleanKeywords = keywords.trim()
    const query = cleanKeywords ? `JEE ${subject} ${cleanKeywords}` : `JEE ${subject} question`
    return `https://www.google.com/search?q=${encodeURIComponent(query)}`
  }

  return {
    copyingLens,
    lensNotice,
    lensNeedsManualOpen,
    copyQuestionAndOpenLens,
    buildCleanGoogleSearchUrl,
  }
}
