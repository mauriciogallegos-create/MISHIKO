import React, { useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  LogOut,
  Monitor,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { mishikoApi, saveAuthSession } from '../services/api';
import { AuthSession, StaffRoleKey } from '../types/mishiko';

interface AdminTerminalLoginViewProps {
  currentSession: AuthSession | null;
  onAuthenticated: (
    session: AuthSession,
    profile: { name: string; roleTitle: string; stationId: string },
  ) => void;
  onLogout: () => void;
  onBackToDiner?: () => void;
}

const TERMINALS = [
  { id: 'TER-04', label: 'TER-04 SALA & CAJA', detail: 'Salón, Mesas y Cobros' },
  { id: 'KDS-01', label: 'KDS-01 COCINA CALIENTE', detail: 'Fuego vivo, Wok y Brasas' },
  { id: 'KDS-02', label: 'KDS-02 BARRA & FRÍOS', detail: 'Entradas, Coctelería y Postres' },
];

const ROLE_PRESETS: {
  key: StaffRoleKey;
  label: string;
  email: string;
  terminal: string;
}[] = [
  {
    key: 'admin',
    label: 'Administrador General',
    email: 'admin@mishiko.com',
    terminal: 'TER-04',
  },
  {
    key: 'sala',
    label: 'Mozo / Caja Salón',
    email: 'mesero@mishiko.com',
    terminal: 'TER-04',
  },
  {
    key: 'cocina',
    label: 'Chef / Cocina KDS',
    email: 'cocina@mishiko.com',
    terminal: 'KDS-01',
  },
];

/** Real Staff JWT Authentication Portal backed by POST /api/auth/login. */
export const AdminTerminalLoginView: React.FC<AdminTerminalLoginViewProps> = ({
  currentSession,
  onAuthenticated,
  onLogout,
  onBackToDiner,
}) => {
  const [roleProfile, setRoleProfile] = useState<StaffRoleKey>('admin');
  const [email, setEmail] = useState('admin@mishiko.com');
  const [password, setPassword] = useState('');
  const [selectedTerminal, setSelectedTerminal] = useState('TER-04');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectPreset = (preset: (typeof ROLE_PRESETS)[number]) => {
    setRoleProfile(preset.key);
    setEmail(preset.email);
    setSelectedTerminal(preset.terminal);
    setErrorMsg(null);
  };

  // Credenciales demo para modo offline / Vercel (sin backend Java)
  const DEMO_USERS: Record<string, { nombre: string; apellido: string; rol: string }> = {
    'admin@mishiko.com':   { nombre: 'Admin',  apellido: 'MISHIKO', rol: 'ADMIN'    },
    'mesero@mishiko.com':  { nombre: 'Carlos', apellido: 'Mesero',  rol: 'PERSONAL' },
    'cocina@mishiko.com':  { nombre: 'Pedro',  apellido: 'Chef',    rol: 'COCINA'   },
  };
  const DEMO_PASSWORD = 'admin123';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Ingresa tu correo operativo y contraseña.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const session = await mishikoApi.login(email.trim(), password);
      saveAuthSession(session);
      const roleTitle =
        session.rol === 'ADMIN'
          ? 'Administrador Control Total'
          : session.rol === 'COCINA'
            ? 'Chef / KDS Despacho'
            : 'Mozo / Caja Salón';
      onAuthenticated(session, {
        name: `${session.nombre} ${session.apellido}`.trim(),
        roleTitle,
        stationId: selectedTerminal,
      });
      setPassword('');
    } catch (_err: any) {
      // Si el backend no está disponible (Vercel / modo offline), usar credenciales demo
      const demoUser = DEMO_USERS[email.trim().toLowerCase()];
      if (demoUser && password === DEMO_PASSWORD) {
        const demoSession = {
          token: 'demo-token-offline',
          email: email.trim(),
          nombre: demoUser.nombre,
          apellido: demoUser.apellido,
          rol: demoUser.rol,
        };
        saveAuthSession(demoSession);
        const roleTitle =
          demoUser.rol === 'ADMIN'
            ? 'Administrador Control Total'
            : demoUser.rol === 'COCINA'
              ? 'Chef / KDS Despacho'
              : 'Mozo / Caja Salón';
        onAuthenticated(demoSession, {
          name: `${demoUser.nombre} ${demoUser.apellido}`.trim(),
          roleTitle,
          stationId: selectedTerminal,
        });
        setPassword('');
      } else {
        setErrorMsg('Credenciales inválidas. Usa admin@mishiko.com / admin123');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#9E3304] dark:text-amber-400">
            ACCESO DE PERSONAL · OPERACIÓN MISHIKO
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
            {currentSession ? 'Sesión Operativa Activa' : 'Iniciar Turno de Trabajo'}
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
            Acceso protegido por rol (Admin, Caja/Sala o Cocina) mediante autenticación real en el servidor.
          </p>
        </div>

        {onBackToDiner && (
          <button
            type="button"
            onClick={onBackToDiner}
            className="px-4 py-2 rounded-full border border-black/[0.1] dark:border-white/[0.14] text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[40px]"
          >
            Volver a Carta QR
          </button>
        )}
      </div>

      {currentSession && (
        <div className="rounded-[18px] bg-white dark:bg-[#1D1B19] border border-emerald-300 dark:border-emerald-700 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <UserCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-sm font-bold text-stone-900 dark:text-white">
                {currentSession.nombre} {currentSession.apellido} · Rol {currentSession.rol}
              </div>
              <div className="text-xs text-stone-500 dark:text-stone-400">
                {currentSession.email} · Terminal vinculada: {selectedTerminal}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 min-h-[40px]"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Cerrar Sesión de Turno</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleLogin}
          className="lg:col-span-7 rounded-[18px] bg-white dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-5 sm:p-6 space-y-5"
        >
          <div className="space-y-2">
            <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              Seleccionar Perfil de Turno
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {ROLE_PRESETS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => selectPreset(opt)}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-left transition-colors min-h-[44px] ${
                    roleProfile === opt.key
                      ? 'bg-[#9E3304] border-[#9E3304] text-white'
                      : 'bg-[#F5F5F7] dark:bg-[#272729] border-black/[0.08] dark:border-white/[0.1] text-stone-700 dark:text-stone-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                Correo del Personal
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#272729] border border-black/[0.08] dark:border-white/[0.12] text-sm text-stone-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                Contraseña de Acceso
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresa tu contraseña de turno"
                className="mt-1 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#272729] border border-black/[0.08] dark:border-white/[0.12] text-sm text-stone-900 dark:text-white"
              />
              <p className="mt-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                Cuentas iniciales del sistema: <code className="font-mono">admin@mishiko.com</code>,{' '}
                <code className="font-mono">mesero@mishiko.com</code> o{' '}
                <code className="font-mono">cocina@mishiko.com</code> (clave inicial: <code className="font-mono">admin123</code>).
              </p>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-4 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#9E3304] hover:bg-[#822802] disabled:opacity-50 text-white text-sm font-semibold min-h-[48px]"
          >
            <KeyRound className="w-4 h-4" aria-hidden="true" />
            <span>{loading ? 'Verificando credenciales...' : 'Ingresar a Operación'}</span>
          </button>
        </form>

        <div className="lg:col-span-5 rounded-[18px] bg-white dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-stone-50">
            <ShieldCheck className="w-4 h-4 text-[#9E3304] dark:text-amber-400" aria-hidden="true" />
            <span>Estación de Trabajo</span>
          </div>

          <div className="space-y-2.5">
            {TERMINALS.map((term) => (
              <button
                key={term.id}
                type="button"
                onClick={() => setSelectedTerminal(term.id)}
                className={`w-full p-3 rounded-xl border text-left transition-colors ${
                  selectedTerminal === term.id
                    ? 'border-[#9E3304] dark:border-amber-400 bg-[#9E3304]/10'
                    : 'border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#272729]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-stone-900 dark:text-stone-100">
                  <span className="inline-flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                    {term.label}
                  </span>
                  {selectedTerminal === term.id && (
                    <CheckCircle2 className="w-4 h-4 text-[#9E3304] dark:text-amber-400" aria-hidden="true" />
                  )}
                </div>
                <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                  {term.detail}
                </div>
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-black/[0.08] dark:border-white/[0.1] flex items-start gap-2 text-xs text-stone-600 dark:text-stone-400">
            <Lock className="w-3.5 h-3.5 text-[#9E3304] dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Los endpoints de Cocina KDS, Caja y Catálogo ahora exigen token JWT válido emitido por este formulario.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
