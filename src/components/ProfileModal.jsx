import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { sileo } from 'sileo'
import { money, horas, nombreMes } from '../lib/format.js'
import { getTema, alternarTema } from '../theme.js'
import Sheet from './Sheet.jsx'
import { Grupo, Dato, Accion, Interruptor, BotonTexto } from './ui.jsx'

/** Perfil del usuario: cuenta, resumen del mes que se está viendo y ajustes. */
export default function ProfileModal({ usuario, resumen, anio, mes, esAdmin, onOpenAdmin, onClose, onLogout }) {
  const [tema, setTemaLocal] = useState(() => getTema())
  const oscuro = tema === 'dark'
  const nombre = usuario?.nombre || usuario?.email || 'Cuenta'

  // Total facturado del mes (ventas brutas). Lo manda el backend en el resumen;
  // si por algún motivo no viniera, lo calculamos sumando las jornadas.
  const totalVentas =
    resumen?.totalVentasBrutas != null
      ? Number(resumen.totalVentasBrutas)
      : (resumen?.jornadas ?? []).reduce((acc, j) => acc + Number(j.ventasBrutas || 0), 0)

  return (
    <Sheet
      titulo="Cuenta"
      onClose={onClose}
      derecha={(cerrar) => <BotonTexto fuerte onClick={() => cerrar()}>Listo</BotonTexto>}
    >
      {(cerrar) => (
        <>
          <Grupo>
            <div className="flex items-center gap-3 px-4 py-3">
              <span className="size-12 shrink-0 rounded-full bg-tinta-3/30 text-xl font-medium grid place-items-center">
                {nombre.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-[17px] font-semibold truncate">{nombre}</p>
                {usuario?.email && <p className="text-[15px] text-tinta-2 truncate">{usuario.email}</p>}
              </div>
            </div>
          </Grupo>

          <Grupo titulo={<span className="inline-block first-letter:uppercase">{nombreMes(mes)} {anio}</span>}>
            <Dato label="Ventas">{money(totalVentas)}</Dato>
            <Dato label="Días trabajados">{resumen?.diasTrabajados ?? 0}</Dato>
            <Dato label="Horas">{resumen ? horas(resumen.totalHoras) : '—'}</Dato>
            {resumen?.diasTrabajados > 0 && (
              <Dato label="Promedio por día">
                {money(Math.round(Number(resumen.totalGeneral) / resumen.diasTrabajados))}
              </Dato>
            )}
          </Grupo>

          <Grupo>
            <Dato label="Pago base">{money(resumen?.totalPagoBase)}</Dato>
            <Dato label="Comisión">{money(resumen?.totalComision)}</Dato>
            <Dato label="Total" fuerte>{money(resumen?.totalGeneral)}</Dato>
          </Grupo>

          <Grupo>
            <Accion role="switch" aria-checked={oscuro} onClick={() => setTemaLocal(alternarTema())}>
              Modo oscuro
              <Interruptor activo={oscuro} />
            </Accion>
            {esAdmin && (
              <Accion onClick={() => { cerrar({ definitivo: true }); onOpenAdmin() }}>
                Administración
                <ChevronRight className="size-5 text-tinta-3" />
              </Accion>
            )}
          </Grupo>

          <Grupo>
            <Accion peligro onClick={() => { sileo.info({ title: 'Sesión cerrada' }); onLogout() }}>
              Cerrar sesión
            </Accion>
          </Grupo>
        </>
      )}
    </Sheet>
  )
}
