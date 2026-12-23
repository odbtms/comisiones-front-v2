// Piezas de lista agrupada al estilo de los Ajustes de iOS.

/** Grupo de filas con esquinas redondeadas y separadores finos. */
export function Grupo({ titulo, children }) {
  return (
    <section className="mb-6">
      {titulo && <h3 className="px-4 pb-1.5 text-[13px] text-tinta-2">{titulo}</h3>}
      <div className="grupo bg-tarjeta rounded-xl overflow-hidden">{children}</div>
    </section>
  )
}

/** Fila de solo lectura: etiqueta a la izquierda, valor a la derecha. */
export function Dato({ label, fuerte, children }) {
  return (
    <div className="flex items-center justify-between gap-4 min-h-11 px-4 py-2.5 text-[17px]">
      <span className={fuerte ? 'font-semibold' : ''}>{label}</span>
      <span className={`text-right tabular-nums ${fuerte ? 'font-semibold' : 'text-tinta-2'}`}>{children}</span>
    </div>
  )
}

/** Fila tocable. `peligro` la pinta en rojo (eliminar, cerrar sesión). */
export function Accion({ peligro, children, ...props }) {
  return (
    <button
      type="button"
      className={`fila-tocable w-full flex items-center justify-between gap-4 min-h-11 px-4 py-2.5 text-[17px] text-left ${peligro ? 'text-peligro' : ''}`}
      {...props}
    >
      {children}
    </button>
  )
}

/** Interruptor de iOS (solo el dibujo; el control lo pone quien lo usa). */
export function Interruptor({ activo }) {
  return (
    <span aria-hidden="true" className={`block relative shrink-0 w-[51px] h-[31px] rounded-full transition-colors duration-200 ${activo ? 'bg-acento-fondo' : 'bg-tinta-3/40'}`}>
      <span className={`absolute top-0.5 left-0.5 size-[27px] rounded-full bg-white shadow-sm transition-transform duration-250 ease-ios ${activo ? 'translate-x-5' : ''}`} />
    </span>
  )
}

/** Botón de texto para la cabecera de las hojas (Cancelar, Guardar, Listo). */
export function BotonTexto({ fuerte, ...props }) {
  return (
    <button
      type="button"
      className={`-mx-2 px-2 min-h-11 text-[17px] text-acento active:opacity-40 transition-opacity disabled:opacity-40 ${fuerte ? 'font-semibold' : ''}`}
      {...props}
    />
  )
}
