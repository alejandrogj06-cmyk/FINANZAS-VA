import { useState } from 'react'
import { supabase } from '../lib/store'
import { Glass } from '../components/ui'

export default function Login() {
  const [modo, setModo] = useState('entrar')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [msg, setMsg] = useState(null)
  const [cargando, setCargando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    setCargando(true); setMsg(null)
    const fn = modo === 'entrar' ? supabase.auth.signInWithPassword : supabase.auth.signUp
    const { data, error } = await fn.call(supabase.auth, { email: email.trim(), password: pass })
    setCargando(false)
    if (error) setMsg(traducir(error.message))
    else if (modo === 'crear' && !data.session) setMsg('Cuenta creada. Revisa tu correo para confirmarla y luego entra.')
  }

  return (
    <div className="login">
      <div style={{ width: '100%', maxWidth: 400 }} className="anim-in">
        <div style={{ textAlign: 'center', marginBottom: 26 }}>
          <img src="./icon.svg" alt="" width="96" height="96" style={{ borderRadius: 26, boxShadow: '0 18px 50px rgba(124,77,255,.5)' }} />
          <div style={{ fontSize: 34, fontWeight: 900, letterSpacing: '.02em', marginTop: 16 }}>FINANZAS VA</div>
          <div className="muted">Vuestro dinero, claro y juntos</div>
        </div>
        <Glass pad fuerte as="form" onSubmit={enviar}>
          <label className="campo"><span>Email</span><input className="inp" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="campo"><span>Contraseña</span><input className="inp" type="password" autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} required minLength={6} value={pass} onChange={(e) => setPass(e.target.value)} /></label>
          {msg && <div className="aviso">{msg}</div>}
          <button className="btn pri" disabled={cargando}>{cargando ? '…' : modo === 'entrar' ? 'Entrar' : 'Crear cuenta'}</button>
          <button type="button" className="btn sec2" style={{ marginTop: 10, height: 46 }} onClick={() => { setModo(modo === 'entrar' ? 'crear' : 'entrar'); setMsg(null) }}>{modo === 'entrar' ? 'Primera vez · crear cuenta' : 'Ya tengo cuenta · entrar'}</button>
        </Glass>
      </div>
    </div>
  )
}

function traducir(m) {
  if (/invalid login/i.test(m)) return 'Email o contraseña incorrectos'
  if (/already registered/i.test(m)) return 'Ese email ya tiene cuenta: entra con él'
  if (/password/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres'
  return m
}
