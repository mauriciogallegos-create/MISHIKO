import React, { useEffect, useState } from 'react';
import { CheckCircle, ChevronLeft, ShieldCheck, Smartphone, Sparkles, Utensils, Wallet } from 'lucide-react';

/* ─────────────────────────────────────────────────────────────
   YapePaymentScreen
   Pasarela móvil de pago estilo Yape / Plin demo.
   Inspirada en el diseño de pasarela móvil interactiva con QR.
   Se activa al escanear el QR del ticket (#pago?mesa=...&orden=...&total=...).
   ───────────────────────────────────────────────────────────── */

type PayMethod = 'yape' | 'plin';
type PayState = 'idle' | 'processing' | 'success';

function parseHashParams(): URLSearchParams {
  const hash = window.location.hash; // #pago?mesa=04&orden=...
  const idx = hash.indexOf('?');
  return idx >= 0 ? new URLSearchParams(hash.slice(idx + 1)) : new URLSearchParams();
}

export function YapePaymentScreen() {
  const params = parseHashParams();
  const mesa = params.get('mesa') ?? '04';
  const orden = params.get('orden') ?? '#ORD-2025-084';
  const totalRaw = parseFloat(params.get('total') ?? '54.00');
  const total = isNaN(totalRaw) ? 54.0 : totalRaw;
  const restaurante = params.get('restaurante') ?? 'MISHIKO SMART DINING';

  const [method, setMethod] = useState<PayMethod>('yape');
  const [state, setState] = useState<PayState>('idle');
  const [countdown, setCountdown] = useState(5);

  // BroadcastChannel para sincronizar en tiempo real con la pantalla del comensal o KDS
  useEffect(() => {
    if (state !== 'success') return;

    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('mishiko_kds_sync');
        bc.postMessage({
          type: 'ORDER_PAID',
          orderId: orden,
          mesa: mesa,
          monto: total,
          metodo: method,
          timestamp: new Date().toISOString(),
        });
        bc.close();
      }
    } catch (_) {}

    const id = window.setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(id);
          window.location.hash = '';
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [state, orden, mesa, total, method]);

  function handlePay() {
    setState('processing');
    setTimeout(() => {
      setState('success');
    }, 1500);
  }

  /* ── PANTALLA DE ÉXITO ── */
  if (state === 'success') {
    return (
      <div className="min-h-[100dvh] w-full bg-[#160B24] text-white flex flex-col items-center justify-center p-6 relative overflow-hidden select-none">
        {/* Glow de fondo */}
        <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-[#742284]/30 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-[#00D494]/20 blur-3xl" />

        <div className="relative z-10 w-full max-w-sm flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-full bg-[#00D494]/20 border border-[#00D494]/50 flex items-center justify-center mb-6 animate-bounce">
            <CheckCircle className="w-14 h-14 text-[#00D494]" strokeWidth={2.5} />
          </div>

          <span className="px-3.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest bg-[#00D494]/20 text-[#00D494] border border-[#00D494]/30 mb-3">
            ¡Pago Confirmado!
          </span>

          <h1 className="text-2xl font-black mb-1 tracking-tight text-white">
            {method === 'yape' ? 'Yape realizado con éxito' : 'Plin realizado con éxito'}
          </h1>
          <p className="text-xs text-stone-400 mb-6">
            Comprobante digital transmitido en vivo al restaurante.
          </p>

          <div className="w-full bg-[#201335] border border-white/10 rounded-2xl p-5 text-left space-y-3 shadow-2xl mb-6">
            <div className="flex justify-between items-center text-xs pb-2 border-b border-white/10">
              <span className="text-stone-400">Comercio</span>
              <span className="font-bold text-white">{restaurante}</span>
            </div>
            <div className="flex justify-between items-center text-xs pb-2 border-b border-white/10">
              <span className="text-stone-400">Mesa y Comanda</span>
              <span className="font-mono text-purple-300">Mesa #{mesa} · {orden}</span>
            </div>
            <div className="flex justify-between items-center text-xs pb-2 border-b border-white/10">
              <span className="text-stone-400">Método de pago</span>
              <span className="font-semibold text-emerald-400 capitalize">{method} Demo</span>
            </div>
            <div className="flex justify-between items-baseline pt-1">
              <span className="text-xs text-stone-300 font-semibold">Total Cobrado</span>
              <span className="text-2xl font-black text-[#00D494]">S/ {total.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              window.location.hash = '';
              window.location.reload();
            }}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#742284] to-[#8F2A9E] hover:brightness-110 active:scale-98 text-white font-extrabold text-sm shadow-xl transition-all"
          >
            Volver a la Carta (en {countdown}s)
          </button>
        </div>
      </div>
    );
  }

  /* ── PANTALLA PROCESANDO ── */
  if (state === 'processing') {
    return (
      <div className="min-h-[100dvh] w-full bg-[#160B24] text-white flex flex-col items-center justify-center p-6 relative">
        <div className="relative z-10 flex flex-col items-center text-center space-y-4">
          <div className="w-16 h-16 rounded-full border-4 border-purple-500/30 border-t-[#00D494] animate-spin" />
          <h2 className="text-xl font-bold tracking-tight text-white">Conectando con {method === 'yape' ? 'Yape' : 'Plin'}…</h2>
          <p className="text-xs text-stone-400 max-w-xs">
            Validando transacción para <span className="text-purple-300 font-medium">{restaurante}</span> en Mesa #{mesa}
          </p>
        </div>
      </div>
    );
  }

  /* ── PANTALLA PRINCIPAL DE PAGO (MATCHING SCREENSHOT) ── */
  return (
    <div className="min-h-[100dvh] w-full bg-[#10071C] text-white flex flex-col items-center justify-center p-4 sm:p-6 relative select-none">
      {/* Luces y glows sutiles de fondo */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#742284]/20 rounded-full blur-[100px] pointer-events-none" />

      {/* Contenedor Mockup Celular / Pasarela */}
      <div className="relative z-10 w-full max-w-sm bg-[#1E122F] border border-purple-500/20 rounded-3xl p-6 shadow-2xl flex flex-col items-center text-center">
        
        {/* Badge superior "PASARELA MÓVIL · DEMO" */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#321B4C] border border-purple-400/30 text-[10px] font-extrabold tracking-widest text-purple-200 uppercase mb-5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#00D494]" />
          <span>PASARELA MÓVIL · DEMO</span>
        </div>

        {/* Info del comercio */}
        <p className="text-[11px] text-stone-400 font-medium uppercase tracking-wider mb-0.5">
          Pagar a
        </p>
        <h2 className="text-base sm:text-lg font-black tracking-tight text-white uppercase mb-1">
          {restaurante} S.A.C.
        </h2>
        <p className="text-xs font-mono text-purple-300/80 mb-5">
          Ref: {orden} · Mesa #{mesa}
        </p>

        {/* Tarjeta de Monto Exacto */}
        <div className="w-full bg-[#140A20] border border-purple-500/30 rounded-2xl p-4 mb-5 flex flex-col items-center justify-center shadow-inner">
          <p className="text-[11px] text-stone-400 font-semibold uppercase tracking-wider mb-1">
            Monto exacto:
          </p>
          <div className="text-4xl sm:text-5xl font-black text-white tracking-tight">
            S/ {total.toFixed(2)}
          </div>
        </div>

        {/* Selector de Métodos (Yape Demo / Plin Demo) */}
        <div className="w-full grid grid-cols-2 gap-2.5 mb-5">
          {/* Yape Demo */}
          <button
            type="button"
            onClick={() => setMethod('yape')}
            className={`py-3 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition-all ${
              method === 'yape'
                ? 'bg-[#742284] border-[#B535CE] text-white shadow-lg shadow-[#742284]/50 scale-[1.02]'
                : 'bg-[#29173F] border-purple-900/40 text-stone-300 hover:bg-[#341E50]'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#00D494]" />
            <span>Yape Demo</span>
          </button>

          {/* Plin Demo */}
          <button
            type="button"
            onClick={() => setMethod('plin')}
            className={`py-3 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition-all ${
              method === 'plin'
                ? 'bg-[#009A76] border-[#00D494] text-white shadow-lg shadow-[#009A76]/50 scale-[1.02]'
                : 'bg-[#29173F] border-purple-900/40 text-stone-300 hover:bg-[#341E50]'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#00D494]" />
            <span>Plin Demo</span>
          </button>
        </div>

        {/* Botón Pagar Verde (como en el screenshot) */}
        <button
          type="button"
          onClick={handlePay}
          className="w-full py-4 rounded-xl bg-[#00D494] hover:bg-[#00be84] active:scale-[0.98] text-[#0D241C] font-black text-base shadow-xl shadow-[#00D494]/30 transition-all flex items-center justify-center gap-2"
        >
          <span>Pagar S/ {total.toFixed(2)}</span>
        </button>

        {/* Aviso de confirmación automática */}
        <p className="text-[10px] text-stone-500 mt-4 leading-relaxed">
          🔒 Simulación de pago seguro. Al pulsar &quot;Pagar&quot;, se confirma de inmediato en el sistema del restaurante sin costo real.
        </p>

        {/* Botón volver a carta */}
        <button
          type="button"
          onClick={() => {
            window.location.hash = '';
            window.location.reload();
          }}
          className="mt-4 text-xs text-stone-400 hover:text-white flex items-center gap-1 transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Volver al menú
        </button>
      </div>
    </div>
  );
}
