import React, { useState } from 'react';
import { X, Mail, Lock, User, Phone, Sparkles, Gift, LogOut, Award, ArrowUpRight } from 'lucide-react';
import { DinerAccount } from '../types/mishiko';

interface DinerAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: DinerAccount | null;
  onLogin: (user: DinerAccount) => void;
  onLogout: () => void;
  onRedeemReward?: (rewardTitle: string, pointsCost: number) => void;
  currentTable?: string;
  tableNumber?: string;
}

const REWARD_OPTIONS = [
  { id: 'rew-200', points: 200, title: 'Té Verde Jazmín Frío Gratis', emoji: '🍵', badge: 'Bebida' },
  { id: 'rew-500', points: 500, title: 'S/ 15.00 de Descuento en tu Cuenta', emoji: '💸', badge: 'Descuento' },
  { id: 'rew-800', points: 800, title: '1x Onigiri de Salmón o Atún Gratis', emoji: '🍙', badge: 'Japonés' },
  { id: 'rew-1000', points: 1000, title: '1x Plato a tu Elección Gratis (Ramen, Makis o Godzilla)', emoji: '🍜', badge: 'Gran Premio' },
];

export const DinerAccountModal: React.FC<DinerAccountModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onLogin,
  onLogout,
  onRedeemReward,
  currentTable,
  tableNumber,
}) => {
  const displayTable = currentTable || tableNumber || '04';
  const [tab, setTab] = useState<'login' | 'register'>('register');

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
    const newAccount: DinerAccount = {
      id: `usr-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || '999 000 000',
      tier: 'Comensal',
      points: 150,
      joinedDate: new Date().toLocaleDateString('es-PE', { month: 'short', year: 'numeric' }),
    };
    localStorage.setItem('mishiko_diner_user', JSON.stringify(newAccount));
    onLogin(newAccount);
    setFeedback(null);
    onClose();
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setFeedback('Ingresa tu correo electrónico.');
      return;
    }
    const stored = localStorage.getItem('mishiko_diner_user');
    if (stored) {
      const parsed: DinerAccount = JSON.parse(stored);
      if (parsed.email.toLowerCase() === email.trim().toLowerCase()) {
        onLogin(parsed);
        setFeedback(null);
        onClose();
        return;
      }
    }
    const fallbackUser: DinerAccount = {
      id: `usr-${Date.now()}`,
      name: email.split('@')[0].replace(/[._]/g, ' '),
      email: email.trim(),
      phone: '987 654 321',
      tier: 'VIP Gold',
      points: 180,
      joinedDate: 'Nov 2026',
    };
    localStorage.setItem('mishiko_diner_user', JSON.stringify(fallbackUser));
    onLogin(fallbackUser);
    setFeedback(null);
    onClose();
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
    localStorage.setItem('mishiko_diner_user', JSON.stringify(demoUser));
    onLogin(demoUser);
    setFeedback(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <style>{`
        @keyframes mishikoFloat {
          0%, 100% { transform: translateY(0px) rotate(-1deg); }
          50% { transform: translateY(-10px) rotate(2deg); }
        }
        @keyframes mishikoPulseRing {
          0%, 100% { transform: scale(1); opacity: 0.35; }
          50% { transform: scale(1.1); opacity: 0.65; }
        }
      `}</style>

      <div className="relative w-full max-w-3xl rounded-[28px] bg-[#FFFDF9] dark:bg-[#1A1614] border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden text-stone-900 dark:text-stone-100 grid grid-cols-1 md:grid-cols-12 my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ventana"
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full border border-stone-300 dark:border-stone-700 bg-white/90 dark:bg-stone-900/90 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center transition-colors shadow-sm"
        >
          <X className="w-4 h-4 text-stone-700 dark:text-stone-200" />
        </button>

        {/* PANEL IZQUIERDO: Estilo vibrante amarillo/dorado MISHIKO con logo animado */}
        <div className="md:col-span-5 bg-gradient-to-br from-[#FACC15] via-[#F59E0B] to-[#D97706] text-[#1D1D1F] p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="space-y-2 relative z-10">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/85 backdrop-blur-sm shadow-sm">
              <img src="./assets/logo.png" alt="MISHIKO" className="h-5 w-auto object-contain" />
              <span className="text-[10px] font-black uppercase tracking-wider text-[#9E3304]">
                Club MISHIKO
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-[1.05] uppercase pt-2">
              {currentUser ? '¡HOLA DE NUEVO!' : '¡TU MESA ESTÁ LISTA!'}
            </h2>
            <p className="text-xs sm:text-[13px] font-medium text-[#1D1D1F]/80 leading-snug">
              Trae a tus amigos. Nosotros ponemos los makis, el ramen y a Michi.
            </p>
          </div>

          {/* Mascota Michi con movimiento continuo */}
          <div className="relative my-5 flex flex-col items-center justify-center z-10">
            <div
              className="absolute w-36 h-36 rounded-full bg-white/40 blur-xl pointer-events-none"
              style={{ animation: 'mishikoPulseRing 3s ease-in-out infinite' }}
            />
            <img
              src="./assets/michi/michi-macho-saludo.png"
              alt="Michi MISHIKO animado"
              className="w-36 h-36 sm:w-44 sm:h-44 object-contain drop-shadow-xl relative z-10"
              style={{ animation: 'mishikoFloat 3.2s ease-in-out infinite' }}
            />
            <div className="-mt-2 px-3.5 py-1.5 bg-[#FFFDF9] border-2 border-[#1D1D1F] rounded-md shadow-md -rotate-2 relative z-20">
              <span className="text-[11px] font-black tracking-wide uppercase text-[#1D1D1F]">
                ¡MESA #{displayTable} SERVIDA!
              </span>
            </div>
          </div>

          <div className="text-[11px] font-bold text-[#1D1D1F]/75 relative z-10">
            ✨ 150 Puntos de bienvenida al instante
          </div>
        </div>

        {/* PANEL DERECHO: Formulario limpio estilo crema */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          {currentUser ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-2xl font-black tracking-tight uppercase">MI PERFIL MISHIKO</h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Sesión activa en Mesa #{displayTable}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F5EFE6] dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#9E3304] text-white font-black text-lg flex items-center justify-center shrink-0">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold truncate">{currentUser.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-black uppercase">
                      {currentUser.tier}
                    </span>
                  </div>
                  <div className="text-xs text-stone-500 truncate">{currentUser.email}</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#F5EFE6] dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700 space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-stone-600 dark:text-stone-300 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-600" /> Puntos Acumulados
                  </span>
                  <span className="text-xl font-black text-[#9E3304] dark:text-amber-400 tabular-nums">
                    {currentUser.points} pts
                  </span>
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 pt-1">
                  Canjea tus puntos en MISHIKO:
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {REWARD_OPTIONS.map((rw) => {
                    const canRedeem = currentUser.points >= rw.points;
                    const pct = Math.min(100, Math.round((currentUser.points / rw.points) * 100));
                    return (
                      <div
                        key={rw.id}
                        className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                          canRedeem
                            ? 'bg-white dark:bg-stone-900 border-amber-400/60'
                            : 'bg-white/60 dark:bg-stone-900/40 border-stone-200 dark:border-stone-700/60 opacity-85'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span>{rw.emoji}</span>
                            <span className="font-bold truncate text-[11px]">{rw.title}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-stone-200 dark:bg-stone-700 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${canRedeem ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-mono font-bold text-stone-500 shrink-0">
                              {rw.points} pts
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canRedeem}
                          onClick={() => {
                            if (!canRedeem) return;
                            const updated: DinerAccount = {
                              ...currentUser,
                              points: currentUser.points - rw.points,
                            };
                            localStorage.setItem('mishiko_diner_user', JSON.stringify(updated));
                            onLogin(updated);
                            onRedeemReward?.(rw.title, rw.points);
                            setFeedback(`🎁 ¡Canjeaste "${rw.title}" por ${rw.points} pts!`);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-[10px] font-extrabold shrink-0 transition-colors ${
                            canRedeem
                              ? 'bg-[#9E3304] hover:bg-[#822802] text-white shadow-sm'
                              : 'bg-stone-200 dark:bg-stone-700 text-stone-400 cursor-not-allowed'
                          }`}
                        >
                          {canRedeem ? 'Canjear' : `Faltan ${rw.points - currentUser.points}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
                {feedback && (
                  <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                    {feedback}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem('mishiko_diner_user');
                  onLogout();
                  onClose();
                }}
                className="w-full py-3.5 rounded-2xl bg-[#1D1D1F] hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between pr-8">
                  <h3 className="text-xl sm:text-2xl font-black tracking-tight uppercase">
                    {tab === 'register' ? '¿ARMAMOS TU CUENTA?' : '¡BIENVENIDO DE VUELTA!'}
                  </h3>
                  <ArrowUpRight className="w-4 h-4 text-stone-400 hidden sm:block" />
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Completa tus datos y acumula puntos en MISHIKO.
                </p>
              </div>

              <div className="flex p-1 rounded-xl bg-[#F3EDE2] dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                <button
                  type="button"
                  onClick={() => { setTab('register'); setFeedback(null); }}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                    tab === 'register'
                      ? 'bg-white dark:bg-stone-900 text-[#1D1D1F] dark:text-white shadow-sm'
                      : 'text-stone-500'
                  }`}
                >
                  Crear Cuenta (Gratis)
                </button>
                <button
                  type="button"
                  onClick={() => { setTab('login'); setFeedback(null); }}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                    tab === 'login'
                      ? 'bg-white dark:bg-stone-900 text-[#1D1D1F] dark:text-white shadow-sm'
                      : 'text-stone-500'
                  }`}
                >
                  Iniciar Sesión
                </button>
              </div>

              {feedback && (
                <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-semibold">
                  {feedback}
                </div>
              )}

              {tab === 'register' ? (
                <form onSubmit={handleRegister} className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-stone-700 dark:text-stone-300">Tu nombre</label>
                    <div className="relative mt-1">
                      <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        placeholder="¿Cómo te llamas?"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5EFE6] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-stone-700 dark:text-stone-300">Correo electrónico</label>
                      <div className="relative mt-1">
                        <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                        <input
                          type="email"
                          required
                          placeholder="tu@correo.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#F5EFE6] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-stone-700 dark:text-stone-300">Tu WhatsApp</label>
                      <div className="relative mt-1">
                        <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                        <input
                          type="tel"
                          placeholder="999 888 777"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#F5EFE6] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-stone-700 dark:text-stone-300">Contraseña</label>
                    <div className="relative mt-1">
                      <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                      <input
                        type="password"
                        required
                        placeholder="Mínimo 4 caracteres"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5EFE6] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#F5EFE6] dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-[11px] text-stone-600 dark:text-stone-300 flex items-center gap-2">
                    <Gift className="w-4 h-4 text-[#9E3304] dark:text-amber-400 shrink-0" />
                    <span>
                      Tu registro incluye <strong>150 Puntos de Bienvenida</strong> para usar en Mesa #{displayTable}.
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-2xl bg-[#1D1D1F] hover:bg-black text-white font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Crear Cuenta en MISHIKO</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-stone-700 dark:text-stone-300">Correo electrónico</label>
                    <div className="relative mt-1">
                      <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                      <input
                        type="email"
                        required
                        placeholder="tu@correo.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5EFE6] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-stone-700 dark:text-stone-300">Contraseña</label>
                    <div className="relative mt-1">
                      <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5EFE6] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-2xl bg-[#1D1D1F] hover:bg-black text-white font-bold text-xs shadow-lg transition-all"
                  >
                    Ingresar a mi Cuenta
                  </button>

                  <button
                    type="button"
                    onClick={handleDemoLogin}
                    className="w-full py-2.5 rounded-2xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 text-[#9E3304] dark:text-amber-300 text-xs font-bold hover:bg-amber-100 transition-colors"
                  >
                    ⚡ Acceso Rápido Demo (Mauricio · 240 pts)
                  </button>
                </form>
              )}

              <div className="text-center text-[11px] text-stone-400 pt-1">
                Atención todos los días · Mesa #{displayTable} conectada
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
