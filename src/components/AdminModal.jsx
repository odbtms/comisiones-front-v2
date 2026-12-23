import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { sileo } from 'sileo'
import { getAdminUsuarios, eliminarAdminUsuario } from '../api.js'
import { money, fechaCorta } from '../lib/format.js'
import Sheet from './Sheet.jsx'
import { useConfirmar } from './Confirmar.jsx'
import { Grupo, Dato, Accion, BotonIcono } from './ui.jsx'

/**
 * Panel de administración (solo lo abre el usuario admin). Lista los usuarios
 * registrados con sus estadísticas.
 */
export default function AdminModal({ onClose }) {
  const [usuarios, setUsuarios] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [confirmar, confirmacion] = useConfirmar()
  const [borrandoId, setBorrandoId] = useState(null)

  async function cargar() {
    setCargando(true)
    setError(null)
    try {
      setUsuarios(await getAdminUsuarios())
    } catch (e) {
      setError(e.message)
      setUsuarios(null)
    } finally {
      setCargando(false)
    }
  }

  async function eliminar(u) {
    const quien = u.nombre || u.email
    const ok = await confirmar({
      titulo: `¿Eliminar a ${quien}?`,
      texto: `Se borrarán su cuenta y ${u.jornadas === 1 ? 'su jornada' : `sus ${u.jornadas} jornadas`}. No se puede deshacer.`,
      accion: 'Eliminar',
    })
    if (!ok) return
    setBorrandoId(u.id)
    setError(null)
    try {
      await eliminarAdminUsuario(u.id)
      setUsuarios((prev) => prev.filter((x) => x.id !== u.id))
      sileo.success({ title: 'Usuario eliminado' })
    } catch (e) {
      setError(e.message)
      sileo.error({ title: 'No se pudo eliminar', description: e.message })
    } finally {
      setBorrandoId(null)
    }
  }

  useEffect(() => { cargar() }, [])

  const total = usuarios?.length ?? 0

  return (
    <>
    <Sheet
      titulo="Administración"
      onClose={onClose}
      derecha={(cerrar) => <BotonIcono icono={X} label="Cerrar" onClick={() => cerrar()} />}
    >
      {cargando && <p className="text-center py-10 text-[15px] text-tinta-2">Cargando usuarios…</p>}

      {error && !cargando && (
        <Grupo>
          <p className="px-4 py-3 text-[15px] text-peligro">{error}</p>
          <Accion onClick={cargar}><span className="text-acento">Reintentar</span></Accion>
        </Grupo>
      )}

      {!cargando && !error && (
        <p className="px-4 pb-3 text-[13px] text-tinta-2">
          {total === 0 ? 'No hay usuarios.' : `${total} ${total === 1 ? 'usuario registrado' : 'usuarios registrados'}`}
        </p>
      )}

      {!cargando && !error && usuarios?.map((u) => (
        <div key={u.id} className={`transition-opacity ${borrandoId === u.id ? 'opacity-40 pointer-events-none' : ''}`}>
          <Grupo>
            <div className="px-4 py-2.5">
              <p className="text-[17px] font-semibold truncate">
                {u.nombre || u.email || 'Cuenta'}
                {u.esAdmin && <span className="font-normal text-tinta-2"> · Admin</span>}
              </p>
              <p className="text-[15px] text-tinta-2 truncate">{u.email}</p>
            </div>
            <Dato label="Jornadas">{u.jornadas}</Dato>
            <Dato label="Acumulado">{money(u.totalAcumulado)}</Dato>
            <Dato label="Último día">{u.ultimaFecha ? fechaCorta(u.ultimaFecha) : '—'}</Dato>
            {/* No se ofrece para el admin / cuenta propia */}
            {!u.esAdmin && (
              <Accion peligro disabled={borrandoId === u.id} onClick={() => eliminar(u)}>
                {borrandoId === u.id ? 'Eliminando…' : 'Eliminar usuario'}
              </Accion>
            )}
          </Grupo>
        </div>
      ))}
    </Sheet>
    {confirmacion}
    </>
  )
}
