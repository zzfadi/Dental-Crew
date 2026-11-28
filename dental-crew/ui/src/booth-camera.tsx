import { useLayoutEffect, useRef, useState } from 'react'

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

// File choice is the main path: the desktop app may never grant the camera, and the person cannot change that.
const NO_CAMERA = 'The camera is not available here. Choose a photo file instead.'
export async function cameraBlocked(): Promise<string | null> {
  if (!navigator.mediaDevices?.getUserMedia) return NO_CAMERA
  try {
    const st = await navigator.permissions?.query({ name: 'camera' as PermissionName })
    if (st?.state === 'denied') return NO_CAMERA
  } catch { /* the Permissions API may not know 'camera'; the open attempt decides */ }
  return null
}

export function BoothCamera({ take, close, refused }: { take: (src: string) => void; close: () => void; refused: (why: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const shot = useRef<HTMLButtonElement>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  // A layout effect: its cleanup closes the dialog before React removes it, so the browser gives focus back to the
  // button that opened it. A dialog removed while open drops focus to the page.
  useLayoutEffect(() => {
    const modal = dialog.current
    modal?.showModal()
    // Take photo is the main action. It takes focus now and stays focusable (aria-disabled) while the camera starts.
    shot.current?.focus()
    let closed = false
    let stream: MediaStream | undefined
    async function open() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error()
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
        if (closed) { stream.getTracks().forEach(t => t.stop()); return }
        if (video.current) { video.current.srcObject = stream; await video.current.play() }
      } catch { if (!closed) refused(NO_CAMERA) }
    }
    void open()
    return () => { closed = true; stream?.getTracks().forEach(t => t.stop()); modal?.close() }
  }, [])
  return <dialog ref={dialog} className="dc-booth-camera" aria-label="Take a face photo" onCancel={close}>
    <h3>Face the camera</h3><video ref={video} playsInline muted onLoadedData={() => setReady(true)} />
    {error && <p role="alert">{error}</p>}
    <div className="dc-booth-actions"><button ref={shot} type="button" aria-disabled={!ready || undefined} onClick={() => {
      const v = video.current
      if (!ready || !v) return
      setError('')
      try { take(jpeg(v, v.videoWidth, v.videoHeight)) } catch { setError('Try taking the photo again.') }
    }}>Take photo</button><button type="button" onClick={close}>Close camera</button></div>
  </dialog>
}
