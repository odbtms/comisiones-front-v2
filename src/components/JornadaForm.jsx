import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { sileo } from 'sileo'
import { crearJornada, actualizarJornada } from '../api.js'
import { estimarHoras, horas, money } from '../lib/format.js'
import Sheet from './Sheet.jsx'
import { Grupo, Interruptor, BotonCabecera, BotonIcono } from './ui.jsx'

// Defaults del backend (solo para previsualizar; el total real lo calcula el servidor).
const VALOR_HORA_DEFAULT = 3208
const IVA = 0.19
const COMISION = 0.03

// Devuelve "HH:mm" o null desde un <input type=time>.
const hora = (v) => (v ? v : null)

function estadoInicial(jornada, anio, mes) {
  if (jornada) {
    return {
      fecha: jornada.fecha,
      entrada: jornada.entrada ?? '',
      salida: jornada.salida ?? '',
      valorHora: jornada.valorHora ?? '',
      ventasBrutas: jornada.ventasBrutas ?? '',
      asistio: jornada.asistio,
      nota: jornada.nota ?? '',
    }
  }
  const hoy = new Date()
  const mismoMes = hoy.getFullYear() === anio && hoy.getMonth() + 1 === mes
  const dd = mismoMes ? String(hoy.getDate()).padStart(2, '0') : '01'
  return {
    fecha: `${anio}-${String(mes).padStart(2, '0')}-${dd}`,
    entrada: '09:00',
    salida: '18:00',
    valorHora: '',
    ventasBrutas: '',
    asistio: true,
    nota: '',
  }
}

export default function JornadaForm({ jornada, anio, mes, onClose, onSaved }) {
  const [form, setForm] = useState(() => estadoInicial(jornada, anio, mes))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)

  const set = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [campo]: valor }))
  }

  // Previsualización del cálculo (estimado; el backend manda).
  const estim = useMemo(() => {
    if (!form.asistio) return { horas: 0, total: 0 }
    const h = estimarHoras(form.entrada, form.salida)
    const vh = form.valorHora === '' ? VALOR_HORA_DEFAULT : Number(form.valorHora)
    const pagoBase = h * vh
    const ventas = form.ventasBrutas === '' ? 0 : Number(form.ventasBrutas)
    const comision = Math.round(ventas / (1 + IVA)) * COMISION
    return { horas: h, total: Math.round(pagoBase + comision) }
  }, [form])

  async function enviar(e, cerrar) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    const payload = {
      fecha: form.fecha,
      entrada: form.asistio ? hora(form.entrada) : null,
      salida: form.asistio ? hora(form.salida) : null,
      valorHora: form.valorHora === '' ? null : Number(form.valorHora),
      ventasBrutas: form.asistio && form.ventasBrutas !== '' ? Number(form.ventasBrutas) : 0,
      asistio: form.asistio,
      nota: form.nota || null,
    }
    try {
      if (jornada) await actualizarJornada(jornada.id, payload)
      else await crearJornada(payload)
      sileo.success({ title: jornada ? 'Cambios guardados' : 'Día agregado' })
      onSaved() // recarga la lista mientras la hoja baja
      cerrar({ definitivo: true })
    } catch (err) {
      setError(err.message)
      sileo.error({
        title: jornada ? 'No se pudo guardar' : 'No se pudo agregar el día',
        description: err.message,
      })
      setGuardando(false)
    }
  }

  const campo = 'flex items-center justify-between gap-4 min-h-[54px] px-4 text-[16px] whitespace-nowrap'
  const input = 'w-0 grow py-2.5 bg-transparent text-right font-medium outline-none tabular-nums placeholder:text-tinta-3'
  const inputHora = 'min-w-0 h-9 px-3 rounded-full bg-relleno font-medium text-center outline-none tabular-nums'

  return (
    <Sheet
      titulo={jornada ? 'Editar día' : 'Nuevo día'}
      onClose={onClose}
      izquierda={(cerrar) => <BotonIcono icono={X} label="Cancelar" onClick={() => cerrar()} />}
      derecha={
        <BotonCabecera type="submit" form="form-jornada" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </BotonCabecera>
      }
    >
      {(cerrar) => (
        <form id="form-jornada" onSubmit={(e) => enviar(e, cerrar)}>
          <div className="px-2 pt-1 pb-5">
            <p className="text-[44px] font-semibold tracking-[-0.04em] leading-none tabular-nums">{money(estim.total)}</p>
            <p className="mt-2.5 text-[15px] text-tinta-2">
              {form.asistio ? `Estimado · ${horas(estim.horas)} con colación` : 'Los días sin asistir no se pagan'}
            </p>
          </div>

          {error && <p role="alert" className="px-4 pb-4 text-[15px] text-peligro">{error}</p>}

          <Grupo>
            <label className={campo}>
              Fecha
              <input type="date" required value={form.fecha} onChange={set('fecha')} className={inputHora} />
            </label>
            <label className={`${campo} cursor-pointer select-none`}>
              Asistí este día
              <input type="checkbox" role="switch" checked={form.asistio} onChange={set('asistio')} className="peer sr-only" />
              <span className="rounded-full peer-focus-visible:outline-2 outline-acento outline-offset-2">
                <Interruptor activo={form.asistio} />
              </span>
            </label>
          </Grupo>

          {form.asistio && (
            <>
              <Grupo>
                <label className={campo}>
                  Entrada
                  <input type="time" value={form.entrada} onChange={set('entrada')} className={inputHora} />
                </label>
                <label className={campo}>
                  Salida
                  <input type="time" value={form.salida} onChange={set('salida')} className={inputHora} />
                </label>
              </Grupo>

              <Grupo>
                <label className={campo}>
                  Ventas con IVA
                  <input
                    type="number" min="0" step="1" inputMode="numeric" placeholder="0"
                    value={form.ventasBrutas} onChange={set('ventasBrutas')} className={input}
                  />
                </label>
                <label className={campo}>
                  Valor hora
                  <input
                    type="number" min="0" step="1" inputMode="numeric" placeholder={String(VALOR_HORA_DEFAULT)}
                    value={form.valorHora} onChange={set('valorHora')} className={input}
                  />
                </label>
              </Grupo>
            </>
          )}

          <Grupo>
            <textarea
              aria-label="Nota"
              value={form.nota}
              onChange={set('nota')}
              maxLength={200}
              rows={2}
              placeholder={form.asistio ? 'Nota (opcional)' : 'Motivo: feriado, no fui…'}
              className="block w-full px-4 py-3 bg-transparent resize-none outline-none placeholder:text-tinta-3"
            />
          </Grupo>

        </form>
      )}
    </Sheet>
  )
}
