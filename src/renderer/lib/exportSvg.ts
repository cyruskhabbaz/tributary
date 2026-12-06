export function serializeSvg(svgEl: SVGSVGElement, backgroundColor: string): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink')

  const width = Number(clone.getAttribute('width')) || svgEl.clientWidth || 1000
  const height = Number(clone.getAttribute('height')) || svgEl.clientHeight || 640

  const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  bgRect.setAttribute('x', '0')
  bgRect.setAttribute('y', '0')
  bgRect.setAttribute('width', String(width))
  bgRect.setAttribute('height', String(height))
  bgRect.setAttribute('fill', backgroundColor)

  clone.insertBefore(bgRect, clone.firstChild)

  const serializer = new XMLSerializer()
  return `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(clone)}`
}

export function svgToPngDataUrl(
  svgMarkup: string,
  width: number,
  height: number,
  scale = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(width * scale)
        canvas.height = Math.round(height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          URL.revokeObjectURL(url)
          reject(new Error('Unable to acquire 2D canvas context'))
          return
        }
        ctx.scale(scale, scale)
        ctx.drawImage(img, 0, 0, width, height)
        URL.revokeObjectURL(url)
        resolve(canvas.toDataURL('image/png'))
      } catch (err) {
        URL.revokeObjectURL(url)
        reject(err)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to render SVG to PNG'))
    }
    img.src = url
  })
}
