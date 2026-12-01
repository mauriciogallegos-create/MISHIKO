import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Gift,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  Sparkles,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { DinerAccount } from '../types/mishiko';

interface DinerAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: DinerAccount | null;
  onLogin: (user: DinerAccount) => void;
  onLogout: () => void;
  currentTable?: string;
  tableNumber?: string;
}

export const DinerAccountModal: React.FC<DinerAccountModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onLogin,
  onLogout,
  currentTable,
  tableNumber,
}) => {
  const displayTable = currentTable || tableNumber || '04';
  const [tab, setTab] = useState<'login' | 'register'>('register');

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setFeedback('Por favor completa tu nombre y correo electrónico.');
      return;
    }
    const newUser: DinerAccount = {
      id: `usr-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || '987 654 321',
      tier: 'VIP Platino',
      points: 150, // 100 de bienvenida + 50 de cortesía
      joinedDate: 'Hoy',
    };
    onLogin(newUser);
    setFeedback(null);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setFeedback('Ingresa tu correo para iniciar sesión.');
      return;
    }
    const loggedUser: DinerAccount = {
      id: `usr-demo`,
      name: email.split('@')[0],
      email: email.trim(),
      phone: '987 654 321',
      tier: 'VIP Platino',
      points: 120,
      joinedDate: 'Nov 2026',
    };
    onLogin(loggedUser);
    setFeedback(null);
  };

  const handleDemoLogin = () => {
    const demoUser: DinerAccount = {
      id: 'usr-demo-1',
      name: 'Mauricio Gallegos',
      email: 'mauricio@mishiko.pe',
      phone: '984 123 456',
      tier: 'VIP Platino',
      points: 240,
      joinedDate: 'Nov 2026',
    };
    onLogin(demoUser);
    setFeedback(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#1A1614] border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden text-stone-900 dark:text-stone-100">
        
        {/* Header con gradiente MISHIKO */}
        <div className="relative px-6 pt-6 pb-4 bg-gradient-to-br from-[#9E3304] to-[#7B2400] text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-black/20 hover:bg-black/30 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shadow-inner">
              <img src="./assets/logo.png" alt="MISHIKO" className="w-8 h-8 object-contain" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-200 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Club MISHIKO
              </div>
              <h2 className="text-xl font-black">
                {currentUser ? 'Mi Perfil de Comensal' : 'Cuenta de Comensal'}
              </h2>
            </div>
          </div>
        </div>

        {/* CONTENIDO: Si ya está logueado, mostrar Perfil */}
        {currentUser ? (
          <div className="p-6 space-y-5">
            {/* Tarjeta de Usuario VIP */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#9E3304] text-white font-black text-xl flex items-center justify-center shadow-md shrink-0">
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-extrabold truncate">{currentUser.name}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-black uppercase tracking-wider">
                    {currentUser.tier}
                  </span>
                </div>
                <div className="text-xs text-stone-500 truncate">{currentUser.email}</div>
                <div className="text-[11px] text-stone-400 mt-0.5">Mesa actual: #{displayTable} (Salón)</div>
              </div>
            </div>

            {/* Tarjeta de Puntos Fidelidad */}
            <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700/60 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-stone-500 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-500" /> Puntos Acumulados
                </span>
                <span className="text-xl font-black text-[#9E3304] dark:text-amber-400">
                  {currentUser.points} pts
                </span>
              </div>
              <p className="text-[11px] text-stone-500 leading-snug">
                🎁 Tienes equivalente a <strong>S/ {(currentUser.points / 10).toFixed(2)}</strong> de descuento en tu cuenta o 1x Té Verde Jazmín gratis.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="w-full py-3 rounded-xl border border-red-300 dark:border-red-900/40 text-red-600 dark:text-red-400 font-bold text-xs hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        ) : (
          /* CONTENIDO: Formulario de Registro / Login */
          <div className="p-6 space-y-4">
            {/* Selector de Pestañas */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-stone-100 dark:bg-stone-800 text-xs font-bold">
              <button
                type="button"
                onClick={() => { setTab('register'); setFeedback(null); }}
                className={`py-2 rounded-lg transition-all ${
                  tab === 'register'
                    ? 'bg-white dark:bg-stone-900 text-[#9E3304] dark:text-amber-400 shadow-sm'
                    : 'text-stone-500 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                Crear Cuenta (Gratis)
              </button>
              <button
                type="button"
                onClick={() => { setTab('login'); setFeedback(null); }}
                className={`py-2 rounded-lg transition-all ${
                  tab === 'login'
                    ? 'bg-white dark:bg-stone-900 text-[#9E3304] dark:text-amber-400 shadow-sm'
                    : 'text-stone-500 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                Iniciar Sesión
              </button>
            </div>

            {feedback && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-medium">
                {feedback}
              </div>
            )}

            {tab === 'register' ? (
              <form onSubmit={handleRegister} className="space-y-3">
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                  <Gift className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>¡Gana <strong>150 Puntos de Bienvenida</strong> al registrarte hoy en Mesa #{displayTable}!</span>
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-600 dark:text-stone-300">Nombre Completo</label>
                  <div className="relative mt-1">
                    <User className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      placeholder="Ej: Mauricio Gallegos"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50 text-xs focus:outline-none focus:ring-2 focus:ring-[#9E3304]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-600 dark:text-stone-300">Correo Electrónico</label>
                  <div className="relative mt-1">
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      placeholder="tu@correo.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50 text-xs focus:outline-none focus:ring-2 focus:ring-[#9E3304]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-600 dark:text-stone-300">Teléfono Celular</label>
                  <div className="relative mt-1">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="tel"
                      placeholder="Ej: 987654321"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50 text-xs focus:outline-none focus:ring-2 focus:ring-[#9E3304]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-600 dark:text-stone-300">Contraseña</label>
                  <div className="relative mt-1">
                    <KeyRound className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="password"
                      required
                      placeholder="Crea una contraseña segura"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50 text-xs focus:outline-none focus:ring-2 focus:ring-[#9E3304]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-[#9E3304] hover:bg-[#822802] text-white font-black text-xs shadow-lg transition-all flex items-center justify-center gap-2 mt-4"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Crear Cuenta y Ganar Puntos</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-stone-600 dark:text-stone-300">Correo Electrónico</label>
                  <div className="relative mt-1">
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      placeholder="tu@correo.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50 text-xs focus:outline-none focus:ring-2 focus:ring-[#9E3304]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-600 dark:text-stone-300">Contraseña</label>
                  <div className="relative mt-1">
                    <KeyRound className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50 text-xs focus:outline-none focus:ring-2 focus:ring-[#9E3304]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-[#9E3304] hover:bg-[#822802] text-white font-black text-xs shadow-lg transition-all mt-4"
                >
                  Iniciar Sesión
                </button>

                <div className="pt-3 border-t border-stone-200 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={handleDemoLogin}
                    className="w-full py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-200 text-xs font-bold transition-colors"
                  >
                    ⚡ Acceso Rápido: Mauricio Gallegos (Demo)
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
