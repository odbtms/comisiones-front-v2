import { useCallback, useEffect, useRef } from 'react'

const CURVA = 'cubic-bezier(0.32, 0.72, 0, 1)' // la curva de las hojas de iOS
const ABRIR_MS = 420
const CERRAR_MS = 280

const ABAJO = 'translateY(calc(100% + 24px))' // incluye el margen con el borde

// Hojas abiertas, de abajo hacia arriba: Esc solo cierra la de más arriba.
const pila = []

const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
// Desde 640px la hoja es un diálogo centrado y no se arrastra.
const esCelular = () => window.matchMedia('(max-width: 639px)').matches

/**
 * Hoja que sube desde abajo, como las de iOS. Se cierra deslizando la cabecera
 * hacia abajo, tocando el fondo o con Esc, y siempre sale por donde entró.
 *
 * Con `compacta` no lleva cabecera, solo el agarre (ej: confirmaciones).
 *
 * `children`, `izquierda` y `derecha` pueden ser funciones: reciben `cerrar`,
 * que anima la salida y recién después desmonta. Mientras baja no bloquea lo de
 * atrás y se la puede volver a agarrar, salvo con `cerrar({ definitivo: true })`
 * (ej: ya se guardó o se pasó a otra hoja).
 */
export default function Sheet({ titulo, izquierda, derecha, compacta, onClose, children }) {
  const raiz = useRef(null)
  const panel = useRef(null)
  const fondo = useRef(null)
  const arrastre = useRef(null)
  const cerrando = useRef(false)
  const definitiva = useRef(false)
  const alCerrar = useRef(onClose)
  useEffect(() => { alCerrar.current = onClose })

  // Anima desde la posición que se ve ahora, así se puede interrumpir sin saltos.
  const animar = useCallback((abrir, ms, desdeAbajo = false) => {
    const p = panel.current
    const f = fondo.current
    const quieto = sinMovimiento() || !esCelular()
    const actual = getComputedStyle(p)
    const desde = desdeAbajo
      ? { transform: quieto ? 'none' : ABAJO, opacity: quieto ? 0 : 1 }
      : { transform: actual.transform, opacity: actual.opacity }
    const hasta = abrir
      ? { transform: 'translateY(0)', opacity: 1 }
      : { transform: quieto ? 'none' : ABAJO, opacity: quieto ? 0 : 1 }
    const fondoDesde = desdeAbajo ? 0 : getComputedStyle(f).opacity
    for (const el of [p, f]) el.getAnimations().forEach((a) => a.cancel())
    const opciones = { duration: quieto ? 180 : ms, easing: CURVA, fill: 'both' }
    f.animate([{ opacity: fondoDesde }, { opacity: abrir ? 1 : 0 }], opciones)
    return p.animate([desde, hasta], opciones)
  }, [])

  const cerrar = useCallback(({ definitivo = false, ms = CERRAR_MS } = {}) => {
    if (definitivo) definitiva.current = true
    if (cerrando.current) return
    cerrando.current = true
    raiz.current.style.pointerEvents = 'none' // los toques pasan a la lista
    animar(false, ms).onfinish = () => alCerrar.current()
  }, [animar])

  useEffect(() => {
    const previo = document.activeElement
    const p = panel.current
    cerrando.current = false
    animar(true, ABRIR_MS, true)
    panel.current.focus({ preventScroll: true })
    pila.push(p)
    const onEsc = (e) => {
      if (e.key === 'Escape' && pila.at(-1) === p) cerrar()
    }
    window.addEventListener('keydown', onEsc)
    return () => {
      window.removeEventListener('keydown', onEsc)
      pila.splice(pila.indexOf(p), 1)
      // Devuelve el foco solo si otra hoja no lo tomó mientras esta bajaba.
      const foco = document.activeElement
      if (!foco || foco === document.body || p.contains(foco)) previo?.focus?.({ preventScroll: true })
    }
  }, [animar, cerrar])

  function mover(y) {
    // Hacia arriba ofrece resistencia; hacia abajo sigue al dedo 1:1.
    const visible = y < 0 ? y / (1 + Math.abs(y) / 40) : y
    panel.current.style.transform = `translateY(${visible}px)`
    fondo.current.style.opacity = String(1 - Math.max(0, y) / arrastre.current.alto)
  }

  function onPointerDown(e) {
    if (definitiva.current || !esCelular() || e.button !== 0 || e.target.closest('button')) return
    const p = panel.current
    const y0 = new DOMMatrixReadOnly(getComputedStyle(p).transform).m42
    arrastre.current = {
      inicio: e.clientY - y0, alto: p.offsetHeight, y: y0,
      puntos: [{ y: e.clientY, t: e.timeStamp }],
    }
    // Si estaba bajando, agarrarla cancela el cierre.
    cerrando.current = false
    raiz.current.style.pointerEvents = ''
    mover(y0)
    for (const el of [p, fondo.current]) el.getAnimations().forEach((a) => a.cancel())
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e) {
    const a = arrastre.current
    if (!a) return
    a.y = e.clientY - a.inicio
    a.puntos = [...a.puntos.slice(-4), { y: e.clientY, t: e.timeStamp }]
    mover(a.y)
  }

  function soltar(e) {
    const a = arrastre.current
    if (!a) return
    const p0 = a.puntos[0]
    const dt = e.timeStamp - p0.t
    const velocidad = e.type === 'pointerup' && dt > 0 ? (e.clientY - p0.y) / dt : 0 // px/ms
    // Decide según hacia dónde iba el gesto, no solo dónde se soltó.
    const seCierra = e.type === 'pointerup' && a.y + velocidad * 500 > a.alto * 0.5
    if (seCierra) {
      const resta = Math.max(0, a.alto - a.y)
      // CURVA arranca a 2,25 veces su velocidad media: con esta duración la hoja
      // sigue exactamente a la velocidad que traía el dedo.
      const ms = velocidad > 0 ? Math.min(ABRIR_MS, Math.max(120, (resta / velocidad) * 2.25)) : CERRAR_MS
      cerrar({ ms })
    } else {
      animar(true, ABRIR_MS)
    }
    arrastre.current = null
    // La animación ya partió de la posición actual: se limpia lo puesto a mano.
    panel.current.style.transform = ''
    fondo.current.style.opacity = ''
  }

  const pintar = (nodo) => (typeof nodo === 'function' ? nodo(cerrar) : nodo)

  return (
    <div ref={raiz} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4">
      <div ref={fondo} className="absolute inset-0 bg-black/40" onClick={() => cerrar()} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        className="relative w-full max-w-md max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top,0px))] flex flex-col overflow-hidden outline-none hoja bg-hoja rounded-[34px]"
      >
        <div
          className="shrink-0 touch-none select-none pointer-events-auto"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={soltar}
          onPointerCancel={soltar}
        >
          <div className="mx-auto mt-2 h-1 w-9 rounded-full bg-tinta-3/50 sm:invisible" />
          {compacta ? <div className="h-3" /> : (
            <div className="flex items-center gap-3 min-h-15 pl-4 pr-3 pt-1 pb-2">
              {izquierda && <div className="-ml-1">{pintar(izquierda)}</div>}
              <h2 className={`flex-1 min-w-0 truncate text-[18px] font-semibold tracking-tight ${izquierda ? '' : 'pl-2'}`}>{titulo}</h2>
              {pintar(derecha)}
            </div>
          )}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar px-4 pt-1 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
          {pintar(children)}
        </div>
      </div>
    </div>
  )
}
