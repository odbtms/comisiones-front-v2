import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Plus, RefreshCw, Search, X } from 'lucide-react'
import { sileo } from 'sileo'
import { getResumen, eliminarJornada } from '../api.js'
import { cerrarSesion } from '../auth.js'
import { money, horas, nombreMes, fechaCorta, lunesDeSemana, rangoSemana, diaFecha, diaSemana, hoyIso } from '../lib/format.js'
import JornadaForm from './JornadaForm.jsx'
import DetailModal from './DetailModal.jsx'
import ProfileModal from './ProfileModal.jsx'
import AdminModal from './AdminModal.jsx'
import { useConfirmar } from './Confirmar.jsx'
import { Grupo, Accion } from './ui.jsx'

// El usuario admin (el primero) tiene acceso al panel de administración.
const ADMIN_ID = 1

const hoy = new Date()

/** La app en sí (días + resumen del mes). Se muestra solo si hay sesión. */
export default function Panel({ usuario }) {
  const [anio, setAnio] = useState(hoy.getFullYear())
  const [mes, setMes] = useState(hoy.getMonth() + 1)
  const [resumen, setResumen] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  // Hojas en pantalla. Es una lista porque una puede estar bajando mientras ya
  // se abrió la siguiente: { id, tipo: 'perfil'|'admin'|'detalle'|'form', jornada }.
  const [hojas, setHojas] = useState([])
  const proximaHoja = useRef(0)
  const [confirmar, confirmacion] = useConfirmar()
  // Semanas que se abrieron/cerraron a mano: { lunesIso: bool }. Las que no
  // están acá siguen la regla: solo la semana de hoy aparece desplegada.
  const [abiertas, setAbiertas] = useState({})
  const [tituloOculto, setTituloOculto] = useState(false) // el título grande salió de pantalla
  const pedido = useRef(0)
  const scroll = useRef(null)
  const titulo = useRef(null)

  const esAdmin = usuario?.id === ADMIN_ID

  const cargar = useCallback(async () => {
    // Al pasar meses rápido, solo cuenta la respuesta del último pedido.
    const n = ++pedido.current
    setCargando(true)
    setError(null)
    try {
      const r = await getResumen(anio, mes)
      if (n === pedido.current) setResumen({ ...r, periodo: `${anio}-${mes}` })
    } catch (e) {
      if (n !== pedido.current) return
      setError(e.message)
      setResumen(null)
    } finally {
      if (n === pedido.current) setCargando(false)
    }
  }, [anio, mes])

  useEffect(() => { cargar() }, [cargar])

  // El mes pasa a la barra de arriba cuando el título grande se va al hacer scroll.
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => setTituloOculto(!e.isIntersecting),
      { root: scroll.current, rootMargin: '-60px 0px 0px 0px' },
    )
    obs.observe(titulo.current)
    return () => obs.disconnect()
  }, [])

  function abrirHoja(tipo, jornada = null) {
    const id = ++proximaHoja.current
    setHojas((hs) => [...hs, { id, tipo, jornada }])
  }

  function cambiarMes(delta) {
    let m = mes + delta
    let a = anio
    if (m < 1) { m = 12; a-- }
    if (m > 12) { m = 1; a++ }
    setMes(m)
    setAnio(a)
  }

  async function confirmarEliminar(j, cerrar) {
    const tramo = j.entrada && j.salida ? `, de ${j.entrada} a ${j.salida}` : ''
    const ok = await confirmar({
      titulo: '¿Eliminar este día?',
      texto: `${diaSemana(j.fecha)} ${Number(j.fecha.slice(8))}${tramo}. No se puede deshacer.`,
      accion: 'Eliminar',
    })
    if (!ok) return
    cerrar({ definitivo: true })
    try {
      // sileo.promise muestra loading y transiciona a éxito/error con la física del paquete.
      await sileo.promise(eliminarJornada(j.id), {
        loading: { title: 'Eliminando…' },
        success: { title: 'Día eliminado' },
        error: (e) => ({ title: 'No se pudo eliminar', description: e?.message || 'Error' }),
      })
      cargar()
    } catch {
      /* el toast de error ya lo muestra sileo.promise */
    }
  }

  const jornadas = resumen?.jornadas ?? []

  // Cuántos tramos hay por fecha: si un día tiene más de uno es "turno partido"
  // (ej: 10-14 y luego 15-17). Sirve para marcarlo en la lista.
  const tramosPorFecha = useMemo(() => {
    const conteo = {}
    for (const j of jornadas) conteo[j.fecha] = (conteo[j.fecha] || 0) + 1
    return conteo
  }, [jornadas])

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    if (!q) return jornadas
    return jornadas.filter((j) => {
      const fecha = fechaCorta(j.fecha).toLowerCase()
      return (
        fecha.includes(q) ||
        diaSemana(j.fecha).toLowerCase().includes(q) ||
        j.fecha.includes(q) ||
        (j.nota?.toLowerCase().includes(q)) ||
        (j.entrada?.includes(q)) ||
        (j.salida?.includes(q))
      )
    })
  }, [jornadas, busqueda])

  // Agrupa los días por semana (lunes a domingo). Cada grupo trae el rango de
  // fechas, cuántos días distintos tiene y el total de la semana. Las jornadas
  // ya llegan ordenadas por fecha ascendente desde el backend.
  const semanas = useMemo(() => {
    const grupos = new Map()
    for (const j of filtradas) {
      const key = lunesDeSemana(j.fecha)
      if (!grupos.has(key)) grupos.set(key, [])
      grupos.get(key).push(j)
    }
    return [...grupos.entries()]
      .sort(([a], [b]) => b.localeCompare(a)) // la más nueva arriba: la actual se ve al abrir
      .map(([key, items]) => ({
        key,
        rango: rangoSemana(key),
        items,
        diasSemana: new Set(items.map((j) => j.fecha)).size,
        totalSemana: items.reduce((s, j) => s + (j.total || 0), 0),
      }))
  }, [filtradas])

  const semanaActual = lunesDeSemana(hoyIso())
  const buscando = busqueda.trim() !== ''
  // Al buscar se abre todo, para que los resultados queden a la vista.
  const estaAbierta = (key) => buscando || (abiertas[key] ?? key === semanaActual)

  const inicial = (usuario?.nombre || usuario?.email || '?').charAt(0).toUpperCase()
  const mesVisible = <><span className="inline-block first-letter:uppercase">{nombreMes(mes)}</span> {anio}</>
  // Mientras llega otro mes, lo anterior queda atenuado en vez de parpadear.
  const desactualizado = resumen && resumen.periodo !== `${anio}-${mes}`
  const botonBarra = 'size-11 grid place-items-center active:opacity-40 transition-opacity'

  return (
    <div className="h-dvh overflow-hidden bg-fondo">
      <div className="relative h-full max-w-md mx-auto">
        <div ref={scroll} className="h-full overflow-y-auto overscroll-contain no-scrollbar">

          {/* Controles flotantes: cambiar de mes, recargar y cuenta */}
          <header className="sticky top-0 z-20 px-4 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pointer-events-none">
            <div
              aria-hidden="true"
              className={`absolute inset-x-0 top-0 -bottom-6 bg-linear-to-b from-fondo from-50% to-transparent transition-opacity duration-200 ${tituloOculto ? '' : 'opacity-0'}`}
            />
            <div className="relative flex items-center justify-between h-12 *:pointer-events-auto">
              <div className="vidrio flex rounded-full">
                <button onClick={() => cambiarMes(-1)} className={botonBarra} aria-label="Mes anterior">
                  <ChevronLeft className="size-5" />
                </button>
                <button onClick={() => cambiarMes(1)} className={botonBarra} aria-label="Mes siguiente">
                  <ChevronRight className="size-5" />
                </button>
              </div>
              <span
                aria-hidden="true"
                className={`absolute left-1/2 -translate-x-1/2 text-[16px] font-semibold pointer-events-none! transition-opacity duration-200 ${tituloOculto ? '' : 'opacity-0'}`}
              >
                {mesVisible}
              </span>
              <div className="vidrio flex rounded-full">
                <button onClick={cargar} className={botonBarra} aria-label="Recargar">
                  <RefreshCw className={`size-[18px] ${cargando ? 'animate-spin' : ''}`} />
                </button>
                <button onClick={() => abrirHoja('perfil')} className={botonBarra} aria-label="Ver cuenta">
                  <span className="size-8 rounded-full bg-tinta text-fondo text-[14px] font-semibold grid place-items-center">
                    {inicial}
                  </span>
                </button>
              </div>
            </div>
          </header>

          <main className="px-4 pb-[calc(7rem+env(safe-area-inset-bottom,0px))]">
            <h1 ref={titulo} className="px-2 pt-7 text-[17px] font-medium text-tinta-2">
              {mesVisible}
            </h1>

            <div className={`transition-opacity duration-200 ${desactualizado ? 'opacity-40' : ''}`}>
              {/* Total del mes */}
              <div className="px-2 pt-1.5 pb-7">
                <p className="text-[clamp(3rem,16vw,4rem)] font-semibold tracking-[-0.045em] leading-none tabular-nums">
                  {money(resumen?.totalGeneral ?? 0)}
                </p>
                <dl className="mt-6 flex gap-8">
                  <Cifra label="Horas">{resumen ? horas(resumen.totalHoras) : '—'}</Cifra>
                  <Cifra label="Días">{resumen?.diasTrabajados ?? '—'}</Cifra>
                  <Cifra label="Base">{money(resumen?.totalPagoBase)}</Cifra>
                </dl>
              </div>

              {/* Buscador */}
              <div className="relative mb-3">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-[18px] text-tinta-2 pointer-events-none" />
                <input
                  type="text"
                  enterKeyHint="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar día o nota"
                  aria-label="Buscar día o nota"
                  className="w-full h-12 pl-11 pr-12 rounded-full bg-tarjeta outline-none placeholder:text-tinta-2"
                />
                {busqueda && (
                  <button
                    onClick={() => setBusqueda('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-1 top-0 size-12 grid place-items-center active:opacity-40"
                  >
                    <span className="size-[18px] rounded-full bg-tinta-2 text-fondo grid place-items-center">
                      <X className="size-3 stroke-[3]" />
                    </span>
                  </button>
                )}
              </div>

              {error && (
                <Grupo>
                  <p className="px-4 py-3 text-[15px] text-peligro">{error}</p>
                  <Accion onClick={cargar}><span className="text-acento">Reintentar</span></Accion>
                </Grupo>
              )}

              {/* Días agrupados por semana: solo la de hoy empieza abierta */}
              <div className="space-y-2.5">
                {semanas.map((s) => (
                  <Semana
                    key={s.key}
                    semana={s}
                    actual={s.key === semanaActual}
                    abierta={estaAbierta(s.key)}
                    fija={buscando}
                    tramosPorFecha={tramosPorFecha}
                    onToggle={() => setAbiertas((prev) => ({ ...prev, [s.key]: !estaAbierta(s.key) }))}
                    onElegir={(j) => abrirHoja('detalle', j)}
                  />
                ))}
              </div>

              {resumen && semanas.length === 0 && (
                <div className="py-14 text-center">
                  <p className="text-[17px] font-semibold">{buscando ? 'Sin resultados' : 'Sin días cargados'}</p>
                  <p className="mt-1 text-[15px] text-tinta-2">
                    {buscando ? 'Probá con otro día o nota.' : 'Tocá «Nuevo día» para empezar.'}
                  </p>
                </div>
              )}
            </div>
          </main>
        </div>

        {/* Botón principal */}
        <div className="absolute bottom-0 inset-x-0 z-30 flex justify-center pointer-events-none pt-8 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] bg-linear-to-t from-fondo to-transparent">
          <button
            onClick={() => abrirHoja('form')}
            className="pointer-events-auto inline-flex items-center gap-1.5 h-14 pl-5 pr-6 rounded-full bg-acento-fondo text-white text-[17px] font-semibold shadow-[0_8px_24px_rgb(0_0_0/0.16)] transition-[scale,opacity] duration-150 active:scale-[0.96] active:opacity-85"
          >
            <Plus className="size-5 stroke-[2.5]" />
            Nuevo día
          </button>
        </div>
      </div>

      {/* Hojas */}
      {hojas.map(({ id, tipo, jornada }) => {
        const onClose = () => setHojas((hs) => hs.filter((h) => h.id !== id))
        if (tipo === 'perfil') {
          return (
            <ProfileModal
              key={id}
              usuario={usuario}
              resumen={resumen}
              anio={anio}
              mes={mes}
              esAdmin={esAdmin}
              onOpenAdmin={() => abrirHoja('admin')}
              onClose={onClose}
              onLogout={cerrarSesion}
            />
          )
        }
        if (tipo === 'admin') return <AdminModal key={id} onClose={onClose} />
        if (tipo === 'detalle') {
          return (
            <DetailModal
              key={id}
              jornada={jornada}
              onClose={onClose}
              onEditar={(j) => abrirHoja('form', j)}
              onEliminar={confirmarEliminar}
            />
          )
        }
        return <JornadaForm key={id} jornada={jornada} anio={anio} mes={mes} onClose={onClose} onSaved={cargar} />
      })}
      {confirmacion}
    </div>
  )
}

function Cifra({ label, children }) {
  return (
    <div>
      <dt className="text-[13px] text-tinta-2">{label}</dt>
      <dd className="mt-0.5 text-[17px] font-semibold tabular-nums">{children}</dd>
    </div>
  )
}

/** Una semana: encabezado que pliega/despliega y sus días en la misma tarjeta. */
function Semana({ semana: s, actual, abierta, fija, tramosPorFecha, onToggle, onElegir }) {
  const hoy = hoyIso()
  return (
    <section className="bg-tarjeta rounded-[26px] overflow-hidden">
      <button
        onClick={onToggle}
        disabled={fija}
        aria-expanded={abierta}
        className="fila-tocable w-full flex items-center gap-3 min-h-[72px] pl-5 pr-4 py-3 text-left"
      >
        <span className="flex-1 min-w-0">
          <span className="block text-[17px] font-semibold tracking-tight">{actual ? 'Esta semana' : s.rango}</span>
          <span className="block mt-0.5 text-[14px] text-tinta-2">
            {actual && `${s.rango} · `}{s.diasSemana} {s.diasSemana === 1 ? 'día' : 'días'}
          </span>
        </span>
        <span className="text-[17px] font-semibold tabular-nums">{money(s.totalSemana)}</span>
        <ChevronDown className={`size-5 shrink-0 text-tinta-3 transition-transform duration-300 ease-ios ${abierta ? 'rotate-180' : ''}`} />
      </button>

      <div className="plegable" data-abierta={abierta} inert={!abierta}>
        <div>
          <div className="px-2 pb-2">
            {s.items.map((j) => {
              const f = diaFecha(j.fecha)
              return (
                <button
                  key={j.id}
                  onClick={() => onElegir(j)}
                  aria-label={`${diaSemana(j.fecha)} ${Number(f.numero)}, ${money(j.total)}`}
                  className="fila-tocable w-full flex items-center gap-3 min-h-16 px-2 py-1.5 rounded-[20px] text-left"
                >
                  <span className={`shrink-0 w-12 h-[52px] rounded-2xl flex flex-col items-center justify-center ${j.fecha === hoy ? 'bg-acento-fondo text-white' : 'bg-fondo dark:bg-relleno'}`}>
                    <span className={`text-[12px] leading-tight ${j.fecha === hoy ? '' : 'text-tinta-2'}`}>{f.dia}</span>
                    <span className="text-[18px] font-semibold leading-tight tabular-nums">{Number(f.numero)}</span>
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[16px] font-medium tabular-nums truncate">
                      {j.asistio ? `${j.entrada ?? '—'} – ${j.salida ?? '—'}` : 'No asistió'}
                    </span>
                    <span className="block text-[14px] text-tinta-2 truncate">
                      {[
                        j.asistio && horas(j.horas),
                        tramosPorFecha[j.fecha] > 1 && 'Turno partido',
                        j.nota,
                      ].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className={`shrink-0 pr-2 text-[16px] font-medium tabular-nums ${j.asistio ? '' : 'text-tinta-2'}`}>
                    {money(j.total)}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
