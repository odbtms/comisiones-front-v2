import { useCallback, useState } from 'react'
import Sheet from './Sheet.jsx'
import { Boton } from './ui.jsx'

/**
 * Confirmación propia de la app (en lugar de window.confirm).
 *
 *   const [confirmar, confirmacion] = useConfirmar()
 *   if (!(await confirmar({ titulo, texto, accion }))) return
 *
 * Hay que renderizar `confirmacion` en el componente que la usa. Cerrarla de
 * cualquier forma que no sea el botón de la acción cuenta como cancelar.
 */
export function useConfirmar() {
  const [pedido, setPedido] = useState(null)

  const confirmar = useCallback(
    (opciones) => new Promise((resolver) => setPedido({ ...opciones, resolver })),
    [],
  )

  const confirmacion = pedido && (
    <Sheet
      titulo={pedido.titulo}
      compacta
      onClose={() => { pedido.resolver(false); setPedido(null) }}
    >
      {(cerrar) => (
        <div className="px-2 pt-3">
          <h2 className="text-[22px] font-semibold tracking-tight leading-tight">{pedido.titulo}</h2>
          <p className="mt-2 text-[16px] leading-snug text-tinta-2">{pedido.texto}</p>
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <Boton onClick={() => cerrar()}>Cancelar</Boton>
            <Boton
              tono="peligro"
              onClick={() => { pedido.resolver(true); cerrar({ definitivo: true }) }}
            >
              {pedido.accion}
            </Boton>
          </div>
        </div>
      )}
    </Sheet>
  )

  return [confirmar, confirmacion]
}
