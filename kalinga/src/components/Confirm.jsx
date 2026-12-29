import { useEffect, useRef, useState } from 'react'

let show

// Use like: if (await ask('Remove this?')) { ... }
export const ask = (message) => new Promise((resolve) => show({ message, resolve }))

export function ConfirmModal() {
  const [request, setRequest] = useState(null)
  const ref = useRef(null)

  useEffect(() => {
    show = setRequest
  }, [])

  useEffect(() => {
    if (request) ref.current.showModal()
  }, [request])

  if (!request) return null

  function answer(value) {
    request.resolve(value)
    setRequest(null)
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-message"
      onCancel={() => answer(false)}
      className="confirm-modal w-[calc(100%_-_2rem)] max-w-sm rounded-3xl bg-white p-6 text-center text-ink shadow-2xl backdrop:bg-ink/60"
    >
      <img src="/kali-caring.png" alt="" className="mx-auto h-24 w-auto" />
      <p id="confirm-message" className="mt-3 break-words font-display text-xl font-semibold">
        {request.message}
      </p>
      <div className="mt-6 flex gap-3">
        <button autoFocus onClick={() => answer(false)} className="flex-1 cursor-pointer rounded-full border-2 border-ink py-3 font-semibold">
          Cancel
        </button>
        <button onClick={() => answer(true)} className="flex-1 cursor-pointer rounded-full bg-mint py-3 font-semibold">
          Confirm
        </button>
      </div>
    </dialog>
  )
}