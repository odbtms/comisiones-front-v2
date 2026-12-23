import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { sileo } from 'sileo'
import { login, register } from '../api.js'
import { setSesion } from '../auth.js'

/**
 * Pantalla de acceso. Alterna entre iniciar sesión y crear cuenta.
 * Al autenticar guarda la sesión (dispara 'auth-changed' y App muestra la app).
 */
export default function Login() {
  const [modo, setModo] = useState('login') // 'login' | 'registro'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nombre, setNombre] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

  const esRegistro = modo === 'registro'

  async function enviar(e) {
    e.preventDefault()
    setError(null)
    setCargando(true)
    try {
      const r = esRegistro
        ? await register(email.trim(), password, nombre.trim())
        : await login(email.trim(), password)
      const quien = (r.nombre || '').trim()
      sileo.success({
        title: esRegistro ? '¡Cuenta creada!' : `¡Hola${quien ? `, ${quien}` : ' de nuevo'}!`,
      })
      setSesion(r) // dispara 'auth-changed' y desmonta el login (el toast vive en App)
    } catch (err) {
      setError(err.message)
      sileo.error({ title: 'No se pudo continuar', description: err.message })
      setCargando(false)
    }
  }

  function cambiarModo() {
    setModo(esRegistro ? 'login' : 'registro')
    setError(null)
  }

  const input = 'block w-full min-h-14 px-5 py-3 bg-transparent outline-none placeholder:text-tinta-3'

  return (
    <div className="min-h-dvh flex flex-col justify-center px-5 pt-[max(2rem,env(safe-area-inset-top,0px))] pb-[max(2rem,env(safe-area-inset-bottom,0px))]">
      <div className="w-full max-w-sm mx-auto">
        <h1 className="text-[40px] font-semibold tracking-[-0.035em] leading-tight">
          {esRegistro ? 'Crear cuenta' : 'Comisiones'}
        </h1>
        <p className="mt-1 mb-8 text-[17px] text-tinta-2">
          {esRegistro ? 'Registrate para empezar a fichar.' : 'Iniciá sesión para continuar.'}
        </p>

        <form onSubmit={enviar}>
          <div className="grupo bg-tarjeta rounded-[24px] overflow-hidden">
            {esRegistro && (
              <div>
                <input
                  type="text" value={nombre} onChange={(e) => setNombre(e.target.value)}
                  placeholder="Nombre (opcional)" aria-label="Nombre (opcional)"
                  autoComplete="name" maxLength={80} className={input}
                />
              </div>
            )}
            <div>
              <input
                type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="Correo electrónico" aria-label="Correo electrónico"
                required autoComplete="email" inputMode="email" autoCapitalize="none" className={input}
              />
            </div>
            <div className="flex items-center">
              <input
                type={showPassword ? 'text' : 'password'} value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña" aria-label="Contraseña"
                required minLength={esRegistro ? 6 : undefined}
                autoComplete={esRegistro ? 'new-password' : 'current-password'} className={input}
              />
              {password && (
                <button
                  type="button" onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="size-12 shrink-0 grid place-items-center text-tinta-2 active:opacity-40"
                >
                  {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              )}
            </div>
          </div>

          {error && <p role="alert" className="px-4 pt-3 text-[15px] text-peligro">{error}</p>}

          <button
            type="submit" disabled={cargando}
            className="mt-6 w-full min-h-14 rounded-full bg-acento-fondo text-white text-[17px] font-semibold transition-[scale,opacity] duration-150 active:scale-[0.98] active:opacity-80 disabled:opacity-50"
          >
            {cargando ? 'Un momento…' : esRegistro ? 'Crear cuenta' : 'Ingresar'}
          </button>
        </form>

        <button
          type="button" onClick={cambiarModo}
          className="mt-3 w-full min-h-11 text-[15px] text-acento active:opacity-40 transition-opacity"
        >
          {esRegistro ? '¿Ya tenés cuenta? Iniciá sesión' : '¿No tenés cuenta? Registrate'}
        </button>
      </div>
    </div>
  )
}
