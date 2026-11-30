import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  FileText,
  Printer,
  RefreshCw,
  Smartphone,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { ArqueoCajaBackend, CuentaMesaBackend } from '../types/mishiko';

interface AdminCajaViewProps {
  resumen: ArqueoCajaBackend | null;
  loading: boolean;
  onRefresh: () => void;
  onConfirmTablePayment: (
    mesaNumero: number,
    payload: {
      metodoPago: string;
      montoRecibido?: number;
      propina: number;
      tipoComprobante: string;
      documentoCliente?: string;
      razonSocialCliente?: string;
    },
  ) => Promise<{
    mesaNumero: number;
    pedidosCerrados: number;
    totalCobrado: number;
    vuelto: number;
    metodoPago: string;
  } | null>;
}

const METODOS = [
  { id: 'YAPE', label: 'Yape', Icon: Smartphone },
  { id: 'PLIN', label: 'Plin', Icon: Wallet },
  { id: 'TARJETA', label: 'POS Tarjeta', Icon: CreditCard },
  { id: 'EFECTIVO', label: 'Efectivo', Icon: Banknote },
];

/** Real Cashier, Table Checkout, Cash Change, and Daily P&L Summary View. */
export const AdminCajaView: React.FC<AdminCajaViewProps> = ({
  resumen,
  loading,
  onRefresh,
  onConfirmTablePayment,
}) => {
  const [selectedMesa, setSelectedMesa] = useState<number | null>(null);
  const [metodoPago, setMetodoPago] = useState<string>('YAPE');
  const [propinaInput, setPropinaInput] = useState<string>('0');
  const [montoRecibidoInput, setMontoRecibidoInput] = useState<string>('');
  const [tipoComprobante, setTipoComprobante] = useState<'BOLETA' | 'FACTURA'>('BOLETA');
  const [docCliente, setDocCliente] = useState<string>('');
  const [razonCliente, setRazonCliente] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<{
    mesaNumero: number;
    totalCobrado: number;
    vuelto: number;
    metodoPago: string;
  } | null>(null);

  const cuentasAbiertas = resumen?.cuentasAbiertasMesas ?? [];

  const activeCuenta: CuentaMesaBackend | null = useMemo(() => {
    if (cuentasAbiertas.length === 0) return null;
    return (
      cuentasAbiertas.find((c) => c.mesaNumero === selectedMesa) ??
      cuentasAbiertas[0]
    );
  }, [cuentasAbiertas, selectedMesa]);

  const handleSelectCuenta = (c: CuentaMesaBackend) => {
    setSelectedMesa(c.mesaNumero);
    setLastReceipt(null);
    if (c.metodoPagoSolicitado) {
      setMetodoPago(c.metodoPagoSolicitado);
    }
    const existingProp = c.pedidos.reduce((acc, p) => acc + (p.propina || 0), 0);
    setPropinaInput(existingProp > 0 ? existingProp.toFixed(2) : '0');
    setMontoRecibidoInput('');
    const firstWithDoc = c.pedidos.find((p) => p.documentoCliente || p.tipoComprobante);
    if (firstWithDoc?.tipoComprobante === 'FACTURA') {
      setTipoComprobante('FACTURA');
    } else {
      setTipoComprobante('BOLETA');
    }
    setDocCliente(firstWithDoc?.documentoCliente ?? '');
    setRazonCliente(firstWithDoc?.razonSocialCliente ?? '');
  };

  const consumoTotal = activeCuenta?.totalConsumo ?? 0;
  const propina = Math.max(0, parseFloat(propinaInput) || 0);
  const totalConPropina = consumoTotal + propina;
  const montoRecibido = parseFloat(montoRecibidoInput) || totalConPropina;
  const vueltoCalculado =
    metodoPago === 'EFECTIVO' ? Math.max(0, montoRecibido - totalConPropina) : 0;

  const handleCobrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCuenta || submitting) return;
    setSubmitting(true);
    try {
      const result = await onConfirmTablePayment(activeCuenta.mesaNumero, {
        metodoPago,
        montoRecibido: metodoPago === 'EFECTIVO' ? montoRecibido : totalConPropina,
        propina,
        tipoComprobante,
        documentoCliente: docCliente.trim() || undefined,
        razonSocialCliente: razonCliente.trim() || undefined,
      });
      if (result) {
        setLastReceipt(result);
        setMontoRecibidoInput('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const marginPct =
    resumen && resumen.totalVentas > 0
      ? ((resumen.margenBruto / resumen.totalVentas) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#9E3304] dark:text-amber-400">
            CAJA & FACTURACIÓN DE SALÓN
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
            Cobro de Mesas & Arqueo Diario
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
            Valida pagos de Yape/Plin, POS o efectivo con vuelto, emite boleta/factura y controla la rentabilidad real.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-white dark:bg-[#272729] text-xs font-semibold text-[#1D1D1F] dark:text-white min-h-[42px]"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Actualizar Caja</span>
        </button>
      </div>

      {/* KPIs Financieros Reales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[18px] bg-white dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-4">
          <div className="text-xs text-stone-500 dark:text-stone-400">Ventas Cobradas</div>
          <div className="text-2xl font-bold tabular-nums text-[#9E3304] dark:text-amber-400 mt-1">
            S/ {(resumen?.totalVentas ?? 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-stone-500 mt-1">
            {resumen?.pedidosPagadosCount ?? 0} comandas pagadas
          </div>
        </div>

        <div className="rounded-[18px] bg-white dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-4">
          <div className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
            <span>Margen Bruto ({marginPct}%)</span>
          </div>
          <div className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            S/ {(resumen?.margenBruto ?? 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-stone-500 mt-1">
            Costo insumos: S/ {(resumen?.costoEstimado ?? 0).toFixed(2)}
          </div>
        </div>

        <div className="rounded-[18px] bg-white dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-4">
          <div className="text-xs text-stone-500 dark:text-stone-400">Propinas Acumuladas</div>
          <div className="text-2xl font-bold tabular-nums text-stone-900 dark:text-white mt-1">
            S/ {(resumen?.totalPropinas ?? 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-stone-500 mt-1">Turno actual</div>
        </div>

        <div className="rounded-[18px] bg-white dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-4">
          <div className="text-xs text-stone-500 dark:text-stone-400">Mesas Por Cobrar</div>
          <div className="text-2xl font-bold tabular-nums text-stone-900 dark:text-white mt-1">
            {cuentasAbiertas.length}
          </div>
          <div className="text-[11px] text-stone-500 mt-1">
            {resumen?.pedidosAbiertosCount ?? 0} rondas abiertas
          </div>
        </div>
      </div>

      {/* Arqueo por Método de Pago */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {METODOS.map(({ id, label, Icon }) => (
          <div
            key={id}
            className="rounded-[14px] bg-[#F5F5F7] dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] px-4 py-3 flex items-center justify-between"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-stone-300">
              <Icon className="w-4 h-4 text-[#9E3304] dark:text-amber-400" aria-hidden="true" />
              <span>{label}</span>
            </div>
            <span className="text-sm font-bold tabular-nums text-stone-900 dark:text-white">
              S/ {(resumen?.porMetodoPago?.[id] ?? 0).toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      {lastReceipt && (
        <div
          role="status"
          className="rounded-[16px] border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-sm text-emerald-900 dark:text-emerald-200"
        >
          <div className="flex items-center gap-2.5 font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>
              Cobro confirmado en Mesa #{String(lastReceipt.mesaNumero).padStart(2, '0')} · S/{' '}
              {lastReceipt.totalCobrado.toFixed(2)} ({lastReceipt.metodoPago})
              {lastReceipt.vuelto > 0 ? ` · Vuelto: S/ ${lastReceipt.vuelto.toFixed(2)}` : ''}
            </span>
          </div>
        </div>
      )}

      {/* Cuentas Abiertas & Panel de Cobro */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-sm font-bold text-stone-900 dark:text-white">
            Cuentas Abiertas en Salón ({cuentasAbiertas.length})
          </h2>

          {cuentasAbiertas.length === 0 ? (
            <div className="rounded-[18px] bg-white dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-8 text-center text-xs text-stone-500">
              No hay cuentas abiertas pendientes de cobro en este momento.
            </div>
          ) : (
            <div className="space-y-3">
              {cuentasAbiertas.map((cuenta) => {
                const isSelected = activeCuenta?.mesaNumero === cuenta.mesaNumero;
                return (
                  <button
                    key={cuenta.mesaId}
                    type="button"
                    onClick={() => handleSelectCuenta(cuenta)}
                    className={`w-full text-left rounded-[18px] p-4 border transition-colors ${
                      isSelected
                        ? 'bg-white dark:bg-[#252220] border-2 border-[#9E3304] dark:border-amber-400'
                        : 'bg-white dark:bg-[#1D1B19] border-black/[0.08] dark:border-white/[0.1] hover:border-[#9E3304]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-stone-900 dark:text-white">
                        Mesa #{String(cuenta.mesaNumero).padStart(2, '0')}
                      </span>
                      {cuenta.pagoSolicitado && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-[#9E3304] dark:text-amber-300">
                          Solicita cuenta · {cuenta.metodoPagoSolicitado || 'YAPE'}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                      <span>{cuenta.pedidos.length} ronda(s) · {cuenta.pedidos.map((p) => p.numeroPedido).join(', ')}</span>
                      <span className="font-bold text-base tabular-nums text-[#9E3304] dark:text-amber-400">
                        S/ {cuenta.totalConsumo.toFixed(2)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Detalle & Caja de Cobro */}
        <div className="lg:col-span-7">
          {activeCuenta ? (
            <form
              onSubmit={handleCobrar}
              className="rounded-[18px] bg-white dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-5 sm:p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-black/[0.08] dark:border-white/[0.1]">
                <div>
                  <h3 className="text-lg font-bold text-stone-900 dark:text-white">
                    Liquidar Cuenta · Mesa #{String(activeCuenta.mesaNumero).padStart(2, '0')}
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {activeCuenta.pedidos.length} ronda(s) acumuladas en esta mesa
                  </p>
                </div>
                {activeCuenta.pedidos[0] && (
                  <a
                    href={`/api/comprobantes/${activeCuenta.pedidos[0].id}/pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-black/[0.1] dark:border-white/[0.14] text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>PDF Precuenta</span>
                  </a>
                )}
              </div>

              {/* Resumen de rondas */}
              <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                {activeCuenta.pedidos.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-xl bg-[#F5F5F7] dark:bg-[#272729] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-semibold text-stone-800 dark:text-stone-200">
                      <span>
                        {ord.numeroPedido} · {ord.estado}
                      </span>
                      <span className="tabular-nums">S/ {Number(ord.total).toFixed(2)}</span>
                    </div>
                    {ord.detalles.map((d) => (
                      <div key={d.id} className="flex justify-between text-stone-600 dark:text-stone-400">
                        <span>
                          {d.cantidad}x {d.productoNombre}
                          {d.observaciones ? ` (${d.observaciones})` : ''}
                        </span>
                        <span className="tabular-nums">S/ {Number(d.subtotal).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              {/* Método de pago */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Método de Pago Validado
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {METODOS.map(({ id, label, Icon }) => {
                    const active = metodoPago === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setMetodoPago(id)}
                        className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors min-h-[42px] ${
                          active
                            ? 'bg-[#9E3304] border-[#9E3304] text-white'
                            : 'bg-[#F5F5F7] dark:bg-[#272729] border-black/[0.08] dark:border-white/[0.1] text-stone-800 dark:text-stone-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Propina + Efectivo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Propina (S/)
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    min="0"
                    value={propinaInput}
                    onChange={(e) => setPropinaInput(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F5F5F7] dark:bg-[#272729] text-sm text-stone-900 dark:text-white"
                  />
                </div>

                {metodoPago === 'EFECTIVO' && (
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                      Efectivo Recibido (S/) · Vuelto: S/ {vueltoCalculado.toFixed(2)}
                    </label>
                    <input
                      type="number"
                      step="0.50"
                      min={totalConPropina}
                      placeholder={totalConPropina.toFixed(2)}
                      value={montoRecibidoInput}
                      onChange={(e) => setMontoRecibidoInput(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F5F5F7] dark:bg-[#272729] text-sm text-stone-900 dark:text-white"
                    />
                  </div>
                )}
              </div>

              {/* Tipo de Comprobante (Boleta / Factura) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Comprobante
                  </label>
                  <div className="flex gap-2">
                    {(['BOLETA', 'FACTURA'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTipoComprobante(t)}
                        className={`flex-1 py-2 rounded-xl text-xs font-semibold border min-h-[42px] ${
                          tipoComprobante === t
                            ? 'bg-[#9E3304] border-[#9E3304] text-white'
                            : 'bg-[#F5F5F7] dark:bg-[#272729] border-black/[0.08] dark:border-white/[0.1] text-stone-700 dark:text-stone-200'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5 inline mr-1" aria-hidden="true" />
                        {t === 'BOLETA' ? 'Boleta' : 'Factura'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    {tipoComprobante === 'FACTURA' ? 'RUC (11 dígitos)' : 'DNI (Opcional)'}
                  </label>
                  <input
                    type="text"
                    value={docCliente}
                    onChange={(e) => setDocCliente(e.target.value)}
                    placeholder={tipoComprobante === 'FACTURA' ? '20601234567' : '71234567'}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F5F5F7] dark:bg-[#272729] text-xs text-stone-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    {tipoComprobante === 'FACTURA' ? 'Razón Social' : 'Nombre Cliente'}
                  </label>
                  <input
                    type="text"
                    value={razonCliente}
                    onChange={(e) => setRazonCliente(e.target.value)}
                    placeholder={tipoComprobante === 'FACTURA' ? 'Empresa S.A.C.' : 'Cliente'}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F5F5F7] dark:bg-[#272729] text-xs text-stone-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.1] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">Total Final a Cobrar</div>
                  <div className="text-2xl font-bold tabular-nums text-[#9E3304] dark:text-amber-400">
                    S/ {totalConPropina.toFixed(2)}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#9E3304] hover:bg-[#822802] disabled:opacity-50 text-white text-sm font-semibold min-h-[46px]"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Registrando cobro...' : 'Confirmar Cobro & Cerrar Mesa'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="rounded-[18px] bg-white dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-10 text-center text-sm text-stone-500">
              Selecciona una mesa con cuenta abierta a la izquierda para registrar su pago.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
