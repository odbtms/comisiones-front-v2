import { Pencil, Trash2, X } from 'lucide-react'
import { money, horas, nombreMes, diaSemana } from '../lib/format.js'
import Sheet from './Sheet.jsx'
import { Grupo, Dato, Boton, BotonIcono } from './ui.jsx'

/**
 * Detalle de un día (solo lectura) con desglose del cálculo del backend.
 * Permite editar (abre el form) o eliminar.
 */
export default function DetailModal({ jornada: j, onClose, onEditar, onEliminar }) {
  const [, mes, dia] = j.fecha.split('-').map(Number)
  return (
    <Sheet
      titulo={`${diaSemana(j.fecha)} ${dia} de ${nombreMes(mes)}`}
      onClose={onClose}
      derecha={(cerrar) => <BotonIcono icono={X} label="Cerrar" onClick={() => cerrar()} />}
    >
      {(cerrar) => (
        <>
          <div className="px-2 pt-2 pb-6">
            <p className="text-[52px] font-semibold tracking-[-0.04em] leading-none tabular-nums">{money(j.total)}</p>
            <p className="mt-3 text-[16px] text-tinta-2">
              {j.asistio ? `${j.entrada ?? '—'} – ${j.salida ?? '—'} · ${horas(j.horas)}` : 'No asistió'}
            </p>
          </div>

          {j.asistio && (
            <Grupo>
              <Dato label="Ventas con IVA">{money(j.ventasBrutas)}</Dato>
              <Dato label="Pago base">{money(j.pagoBase)}</Dato>
              <Dato label="Comisión">{money(j.comision)}</Dato>
            </Grupo>
          )}

          {(j.nota || !j.asistio) && (
            <Grupo>
              <div className="px-4 py-3.5">
                <p className="text-[14px] text-tinta-2">{j.asistio ? 'Nota' : 'Motivo'}</p>
                <p className="mt-0.5 text-[16px] whitespace-pre-wrap break-words">
                  {j.nota || 'No asistió este día (paga $0).'}
                </p>
              </div>
            </Grupo>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <Boton onClick={() => onEliminar(j, cerrar)}>
              <Trash2 className="size-[18px] text-peligro" />
              <span className="text-peligro">Eliminar</span>
            </Boton>
            <Boton tono="acento" onClick={() => { cerrar({ definitivo: true }); onEditar(j) }}>
              <Pencil className="size-[18px]" />
              Editar
            </Boton>
          </div>
        </>
      )}
    </Sheet>
  )
}
