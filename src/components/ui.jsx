// Piezas compartidas de la interfaz.

/** Grupo de filas en una tarjeta. */
export function Grupo({ titulo, children }) {
  return (
    <section className="mb-3">
      {titulo && <h3 className="px-4 pt-3 pb-2 text-[14px] font-medium text-tinta-2">{titulo}</h3>}
      <div className="grupo bg-tarjeta rounded-[22px] overflow-hidden">{children}</div>
    </section>
  )
}

/** Fila de solo lectura: etiqueta a la izquierda, valor a la derecha. */
export function Dato({ label, fuerte, children }) {
  return (
    <div className="flex items-center justify-between gap-4 min-h-12 px-4 py-3 text-[16px]">
      <span className={fuerte ? 'font-semibold' : 'text-tinta-2'}>{label}</span>
      <span className={`text-right tabular-nums ${fuerte ? 'font-semibold' : 'font-medium'}`}>{children}</span>
    </div>
  )
}

/** Fila tocable. `peligro` la pinta en rojo (eliminar, cerrar sesión). */
export function Accion({ peligro, children, ...props }) {
  return (
    <button
      type="button"
      className={`fila-tocable w-full flex items-center justify-between gap-4 min-h-[52px] px-4 py-2.5 text-[16px] font-medium text-left ${peligro ? 'text-peligro' : ''}`}
      {...props}
    >
      {children}
    </button>
  )
}

/** Interruptor (solo el dibujo; el control lo pone quien lo usa). */
export function Interruptor({ activo }) {
  return (
    <span aria-hidden="true" className={`block relative shrink-0 w-[58px] h-8 rounded-full transition-colors duration-200 ${activo ? 'bg-acento-fondo' : 'bg-tinta-3/40'}`}>
      <span className={`absolute top-[3px] left-[3px] w-8 h-[26px] rounded-full bg-white shadow-sm transition-transform duration-250 ease-ios ${activo ? 'translate-x-5' : ''}`} />
    </span>
  )
}

const TONOS = {
  neutro: 'bg-relleno',
  acento: 'bg-acento-fondo text-white',
  peligro: 'bg-peligro-fondo text-white',
}
const PULSAR = 'transition-[scale,opacity] duration-150 active:scale-[0.96] active:opacity-80 disabled:opacity-50'

/** Botón cápsula de ancho completo. */
export function Boton({ tono = 'neutro', ...props }) {
  return (
    <button
      type="button"
      className={`w-full min-h-[52px] px-5 flex items-center justify-center gap-2 rounded-full text-[16px] font-semibold ${TONOS[tono]} ${PULSAR}`}
      {...props}
    />
  )
}

/** Cápsula chica para la cabecera de las hojas (Guardar). */
export function BotonCabecera(props) {
  return (
    <button
      type="button"
      className={`h-11 px-5 rounded-full text-[16px] font-semibold ${TONOS.acento} ${PULSAR}`}
      {...props}
    />
  )
}

/** Botón redondo con ícono. `label` es el nombre accesible. */
export function BotonIcono({ icono: Icono, label, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`size-11 grid place-items-center rounded-full ${TONOS.neutro} ${PULSAR}`}
      {...props}
    >
      <Icono className="size-5" />
    </button>
  )
}
