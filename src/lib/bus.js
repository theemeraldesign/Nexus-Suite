export const toast = (message, tone = 'ok') =>
  window.dispatchEvent(new CustomEvent('nx:toast', { detail: { message, tone } }))

export const onToast = (fn) => {
  const handler = (e) => fn(e.detail)
  window.addEventListener('nx:toast', handler)
  return () => window.removeEventListener('nx:toast', handler)
}
