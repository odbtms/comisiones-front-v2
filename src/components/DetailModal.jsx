import { money, horas, fechaCorta, diaSemana } from '../lib/format.js'
import Sheet from './Sheet.jsx'
import { Grupo, Dato, Accion, BotonTexto } from './ui.jsx'

/**
 * Detalle de un día (solo lectura) con desglose del cálculo del backend.
 * Permite editar (abre el form) o eliminar.
 */
export default function DetailModal({ jornada: j, onClose, onEditar, onEliminar }) {
  return (
    <Sheet
      titulo={fechaCorta(j.fecha)}
      onClose={onClose}
      izquierda={(cerrar) => <BotonTexto onClick={() => { cerrar({ definitivo: true }); onEditar(j) }}>Editar</BotonTexto>}
      derecha={(cerrar) => <BotonTexto fuerte onClick={() => cerrar()}>Listo</BotonTexto>}
    >
      {(cerrar) => (
        <>
          <div className="text-center pt-3 pb-7">
            <p className="text-[44px] font-bold tracking-tight leading-none tabular-nums">{money(j.total)}</p>
            <p className="mt-2 text-[15px] text-tinta-2">
              {diaSemana(j.fecha)}{!j.asistio && ' · No asistió'}
            </p>
          </div>

          {j.asistio && (
            <>
              <Grupo>
                <Dato label="Horario">{j.entrada ?? '—'} – {j.salida ?? '—'}</Dato>
                <Dato label="Horas">{horas(j.horas)}</Dato>
                <Dato label="Ventas con IVA">{money(j.ventasBrutas)}</Dato>
              </Grupo>
              <Grupo>
                <Dato label="Pago base">{money(j.pagoBase)}</Dato>
                <Dato label="Comisión">{money(j.comision)}</Dato>
                <Dato label="Total" fuerte>{money(j.total)}</Dato>
              </Grupo>
            </>
          )}

          {(j.nota || !j.asistio) && (
            <Grupo titulo={j.asistio ? 'Nota' : 'Motivo'}>
              <p className="px-4 py-3 text-[17px] whitespace-pre-wrap break-words">
                {j.nota || 'No asistió este día (paga $0).'}
              </p>
            </Grupo>
          )}

          <Grupo>
            <Accion peligro onClick={() => onEliminar(j, cerrar)}>Eliminar día</Accion>
          </Grupo>
        </>
      )}
    </Sheet>
  )
}
