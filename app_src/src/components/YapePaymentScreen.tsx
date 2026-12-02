import React, { useEffect, useState } from 'react';
import { CheckCircle, ChevronLeft, ShieldCheck, Sparkles } from 'lucide-react';

type PayMethod = 'yape' | 'plin';
type PayState = 'idle' | 'processing' | 'success';

function parseHashParams(): URLSearchParams {
  const hash = window.location.hash;
  const idx = hash.indexOf('?');
  return idx >= 0 ? new URLSearchParams(hash.slice(idx + 1)) : new URLSearchParams();
}

export function YapePaymentScreen() {
  const params = parseHashParams();
  const mesa = params.get('mesa') ?? '04';
  const orden = params.get('orden') ?? '#ORD-2025-084';
  const totalRaw = parseFloat(params.get('total') ?? '54.00');
  const total = isNaN(totalRaw) ? 54.0 : totalRaw;
  const restaurante = params.get('restaurante') ?? 'MISHIKO Bistro';

  const [method, setMethod] = useState<PayMethod>('yape');
  const [state, setState] = useState<PayState>('idle');
  const [countdown, setCountdown] = useState(4);

  useEffect(() => {
    if (state !== 'success') return;

    const paymentPayload = {
      type: 'ORDER_PAID',
      orderId: orden,
      mesa,
      monto: total,
      metodo: method.toUpperCase(),
      timestamp: Date.now(),
    };

    try {
      localStorage.setItem('mishiko_last_payment', JSON.stringify(paymentPayload));
    } catch (_) {}

    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('mishiko_kds_sync');
        bc.postMessage(paymentPayload);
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
    }, 1300);
  }

  /* ── PANTALLA DE ÉXITO MISHIKO ── */
  if (state === 'success') {
    return (
      <div className="min-h-[100dvh] w-full bg-[#14110F] text-white flex flex-col items-center justify-center p-5 relative overflow-hidden select-none">
        <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-amber-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-[#00D494]/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 w-full max-w-md bg-[#1D1815] border border-amber-500/30 rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white text-[#1D1D1F] mb-4 shadow">
            <img src="./assets/logo.png" alt="MISHIKO" className="h-5 w-auto object-contain" />
            <span className="text-[10px] font-black uppercase tracking-wider text-[#9E3304]">
              Pago Confirmado
            </span>
          </div>

          <div className="relative mb-3">
            <img
              src="./assets/michi/michi-macho-satisfecho.png"
              alt="Michi feliz por tu pago"
              className="w-24 h-24 object-contain drop-shadow-xl animate-bounce"
            />
            <CheckCircle
              className="w-8 h-8 text-[#00D494] bg-[#1D1815] rounded-full absolute -bottom-1 -right-1"
              strokeWidth={2.5}
            />
          </div>

          <h1 className="text-2xl font-black mb-1 tracking-tight text-white">
            ¡Pagaste con {method === 'yape' ? 'Yape' : 'Plin'}!
          </h1>
          <p className="text-xs text-stone-400 mb-5">
            Comprobante sincronizado en vivo con Mesa #{mesa} y Cocina MISHIKO.
          </p>

          <div className="w-full bg-[#14110F] border border-white/10 rounded-2xl p-4 text-left space-y-2.5 shadow-inner mb-5">
            <div className="flex justify-between items-center text-xs pb-2 border-b border-white/10">
              <span className="text-stone-400">Restaurante</span>
              <span className="font-bold text-amber-400">{restaurante}</span>
            </div>
            <div className="flex justify-between items-center text-xs pb-2 border-b border-white/10">
              <span className="text-stone-400">Mesa y Comanda</span>
              <span className="font-mono text-stone-200">Mesa #{mesa} · {orden}</span>
            </div>
            <div className="flex justify-between items-center text-xs pb-2 border-b border-white/10">
              <span className="text-stone-400">Billetera</span>
              <span className="font-bold text-[#00D494] uppercase">{method} MISHIKO</span>
            </div>
            <div className="flex justify-between items-baseline pt-1">
              <span className="text-xs text-stone-300 font-semibold">Total Pagado</span>
              <span className="text-2xl font-black text-[#00D494]">S/ {total.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              window.location.hash = '';
            }}
            className="w-full py-3.5 rounded-2xl bg-[#9E3304] hover:bg-[#822802] text-white font-extrabold text-sm shadow-xl transition-all"
          >
            Volver a Mi Pedido (en {countdown}s)
          </button>
        </div>
      </div>
    );
  }

  /* ── PANTALLA PROCESANDO ── */
  if (state === 'processing') {
    return (
      <div className="min-h-[100dvh] w-full bg-[#14110F] text-white flex flex-col items-center justify-center p-6 relative">
        <div className="relative z-10 flex flex-col items-center text-center space-y-4">
          <div className="w-16 h-16 rounded-full border-4 border-amber-500/30 border-t-[#00D494] animate-spin" />
          <h2 className="text-xl font-bold tracking-tight text-white">
            Procesando pago con {method === 'yape' ? 'Yape' : 'Plin'}…
          </h2>
          <p className="text-xs text-stone-400 max-w-xs">
            Sincronizando con <span className="text-amber-400 font-semibold">{restaurante}</span> en Mesa #{mesa}
          </p>
        </div>
      </div>
    );
  }

  /* ── PANTALLA PRINCIPAL DE PAGO MISHIKO ── */
  return (
    <div className="min-h-[100dvh] w-full bg-[#14110F] text-white flex flex-col items-center justify-center p-4 sm:p-6 relative select-none">
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-500/15 rounded-full blur-[110px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md bg-[#1D1815] border border-amber-500/25 rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col items-center text-center">
        {/* Cabecera Marca MISHIKO */}
        <div className="flex items-center justify-between w-full mb-5 pb-4 border-b border-white/10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white shadow-sm">
            <img src="./assets/logo.png" alt="MISHIKO" className="h-5 w-auto object-contain" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-extrabold tracking-widest text-amber-300 uppercase">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00D494]" />
            <span>PAGO QR MISHIKO</span>
          </div>
        </div>

        {/* Mascota + Comercio */}
        <div className="flex items-center gap-3 mb-5 bg-[#14110F] border border-white/10 rounded-2xl px-4 py-3 w-full text-left">
          <img
            src="./assets/michi/michi-macho-listo.png"
            alt="Michi Cajero"
            className="w-14 h-14 object-contain shrink-0"
          />
          <div className="min-w-0">
            <p className="text-[10px] text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Pagar a
            </p>
            <h2 className="text-base font-black tracking-tight text-white uppercase truncate">
              {restaurante} S.A.C.
            </h2>
            <p className="text-xs font-mono text-stone-400">
              Mesa #{mesa} · {orden}
            </p>
          </div>
        </div>

        {/* Tarjeta de Monto Exacto */}
        <div className="w-full bg-[#14110F] border border-amber-500/30 rounded-2xl p-5 mb-5 flex flex-col items-center justify-center shadow-inner">
          <p className="text-[11px] text-stone-400 font-semibold uppercase tracking-wider mb-1">
            Monto exacto a pagar
          </p>
          <div className="text-4xl sm:text-5xl font-black text-white tracking-tight tabular-nums">
            S/ {total.toFixed(2)}
          </div>
        </div>

        {/* Selector de Billetera (Yape / Plin) */}
        <div className="w-full grid grid-cols-2 gap-3 mb-5">
          <button
            type="button"
            onClick={() => setMethod('yape')}
            className={`py-3.5 px-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 border transition-all ${
              method === 'yape'
                ? 'bg-[#742284] border-[#B535CE] text-white shadow-lg shadow-[#742284]/40 scale-[1.02]'
                : 'bg-[#26201D] border-white/10 text-stone-300 hover:bg-[#302824]'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#00D494]" />
            <span>Yape MISHIKO</span>
          </button>

          <button
            type="button"
            onClick={() => setMethod('plin')}
            className={`py-3.5 px-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 border transition-all ${
              method === 'plin'
                ? 'bg-[#009A76] border-[#00D494] text-white shadow-lg shadow-[#009A76]/40 scale-[1.02]'
                : 'bg-[#26201D] border-white/10 text-stone-300 hover:bg-[#302824]'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#00D494]" />
            <span>Plin MISHIKO</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handlePay}
          className="w-full py-4 rounded-2xl bg-[#00D494] hover:bg-[#00be84] active:scale-[0.98] text-[#0D241C] font-black text-base shadow-xl shadow-[#00D494]/25 transition-all flex items-center justify-center gap-2"
        >
          <span>Pagar S/ {total.toFixed(2)}</span>
        </button>

        <p className="text-[11px] text-stone-400 mt-4 leading-relaxed">
          🔒 Sincronizado en tiempo real: al pagar aquí, tu mesa y la pantalla de cocina se actualizan al instante.
        </p>

        <button
          type="button"
          onClick={() => {
            window.location.hash = '';
          }}
          className="mt-4 text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Volver a Mi Pedido
        </button>
      </div>
    </div>
  );
}
