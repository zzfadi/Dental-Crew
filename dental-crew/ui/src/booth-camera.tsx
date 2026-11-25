import { useEffect, useRef, useState } from 'react'

// Resize before sending through the SDK. Re-encoding also drops camera metadata.
function jpeg(frame: CanvasImageSource, width: number, height: number) {
  if (!width || !height) throw new Error('The camera is still getting ready.')
  const ratio = Math.min(1, 1280 / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * ratio))
  canvas.height = Math.max(1, Math.round(height * ratio))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not open this image.')
  ctx.fillStyle = '#18121c'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(frame, 0, 0, canvas.width, canvas.height)
  const data = canvas.toDataURL('image/jpeg', .86)
  if (data.length > 2_000_000) throw new Error('Choose a smaller image.')
  return data
}

export async function readPhoto(file: File) {
  if (file.size > 24 * 1024 * 1024) throw new Error('Choose a photo smaller than 24 MB.')
  const src = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = src
    await img.decode()
    return jpeg(img, img.naturalWidth, img.naturalHeight)
  } finally { URL.revokeObjectURL(src) }
}

export function BoothCamera({ take, close }: { take: (src: string) => void; close: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const modal = dialog.current
    modal?.showModal()
    let closed = false
    let stream: MediaStream | undefined
    async function open() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error()
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
        if (closed) { stream.getTracks().forEach(t => t.stop()); return }
        if (video.current) { video.current.srcObject = stream; await video.current.play() }
      } catch { if (!closed) setError('The camera could not open. Allow camera access or choose a photo file.') }
    }
    void open()
    return () => { closed = true; stream?.getTracks().forEach(t => t.stop()); modal?.close() }
  }, [])
  return <dialog ref={dialog} className="dc-booth-camera" aria-label="Take a face photo" onCancel={close}>
    <h3>Face the camera</h3><video ref={video} playsInline muted onLoadedData={() => setReady(true)} />
    {error && <p role="alert">{error}</p>}
    <div className="dc-booth-actions"><button disabled={!ready || !!error} onClick={() => {
      const v = video.current
      try { if (v) take(jpeg(v, v.videoWidth, v.videoHeight)) } catch { setError('Try taking the photo again.') }
    }}>Take photo</button><button onClick={close}>Close camera</button></div>
  </dialog>
}
