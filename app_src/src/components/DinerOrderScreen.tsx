import React, { useState } from 'react';
import {
  Banknote,
  Bell,
  Check,
  ChefHat,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  Flame,
  Info,
  Printer,
  RotateCcw,
  Smartphone,
  Sparkles,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { CuentaMesaBackend, Dish, KitchenOrder, MichiAlert, OrderStep, PastVisit } from '../types/mishiko';
import { DishImage } from './DishImage';
import { QRCodeImage } from './QRCodeImage';

interface DinerOrderScreenProps {
  activeOrder: KitchenOrder;
  cuentaMesa?: CuentaMesaBackend | null;
  tableNumber: string;
  pastVisits: PastVisit[];
  alerts: MichiAlert[];
  dishes: Dish[];
  onRepeatVisit: (visit: PastVisit) => void;
  onCallWaiter: () => void;
  onRequestPayment?: (payload: {
    metodoPago: string;
    propina: number;
    tipoComprobante: string;
    documentoCliente?: string;
    razonSocialCliente?: string;
  }) => Promise<void>;
  onMarkAlertsRead: () => void;
  onGoToMenu: () => void;
}

const STEPS: { step: OrderStep; title: string; subtitle: string; icon: React.ReactNode }[] = [
  {
    step: 1,
    title: '1. Recibido / Pendiente',
    subtitle: 'Comanda enviada al sistema de cocina',
    icon: <Check className="w-4 h-4" />,
  },
  {
    step: 2,
    title: '2. Confirmado por Cocina',
    subtitle: 'Ingredientes seleccionados y asignados',
    icon: <Utensils className="w-4 h-4" />,
  },
  {
    step: 3,
    title: '3. En Preparación',
    subtitle: 'Fuego encendido: los cortes y sazón tradicional están en proceso.',
    icon: <Flame className="w-4 h-4" />,
  },
  {
    step: 4,
    title: '4. Listo para Entrega',
    subtitle: 'Emplatado con control de calidad térmico',
    icon: <ChefHat className="w-4 h-4" />,
  },
  {
    step: 5,
    title: '5. Entregado en Mesa',
    subtitle: '¡Buen provecho! Servicio en tu lugar',
    icon: <Sparkles className="w-4 h-4" />,
  },
];

export const DinerOrderScreen: React.FC<DinerOrderScreenProps> = ({
  activeOrder,
  cuentaMesa,
  tableNumber,
  pastVisits,
  alerts,
  onRepeatVisit,
  onCallWaiter,
  onRequestPayment,
  onMarkAlertsRead,
  onGoToMenu,
}) => {
  const [subTab, setSubTab] = useState<'pedidos' | 'alertas'>('pedidos');
  const [receiptPreviewOpen, setReceiptPreviewOpen] = useState(false);
  const [waiterCalled, setWaiterCalled] = useState(false);
  const [notificationToast, setNotificationToast] = useState<string | null>(null);
  const [splitPeople, setSplitPeople] = useState(1);
  const [tipPct, setTipPct] = useState<0 | 10 | 15>(10);
  const [payMethod, setPayMethod] = useState<'YAPE' | 'PLIN' | 'TARJETA' | 'EFECTIVO'>('YAPE');
  const [docType, setDocType] = useState<'BOLETA' | 'FACTURA'>('BOLETA');
  const [docNumber, setDocNumber] = useState('');
  const [razonSocial, setRazonSocial] = useState('');
  const [requestingPay, setRequestingPay] = useState(false);

  const playNotificationSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch (_) {}
  };

  const triggerTestNotification = () => {
    playNotificationSound();
    setNotificationToast('¡Tu pedido ha avanzado a preparación en cocina a fuego vivo! 🔥');
    setTimeout(() => setNotificationToast(null), 4000);
  };

  if (!activeOrder || !activeOrder.items) {
    return (
      <div className="w-full flex-1 fluid-shell-pad py-16 text-center flex flex-col items-center justify-center space-y-4">
        <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">No tienes una comanda activa</h2>
        <p className="text-xs text-stone-500">Agrega platillos desde el Menú para crear tu comanda.</p>
        <button
          type="button"
          onClick={onGoToMenu}
          className="px-5 py-2.5 rounded-xl bg-[#9E3304] text-white text-xs font-bold shadow-md hover:bg-[#822802]"
        >
          Ir al Menú
        </button>
      </div>
    );
  }

  const roundSubtotal = activeOrder.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const roundIgv = Number((roundSubtotal * 0.18).toFixed(2));
  const roundTotal = Number((roundSubtotal + roundIgv).toFixed(2));
  const hasCuenta = Boolean(cuentaMesa && cuentaMesa.pedidos.length > 0);
  const subtotalAfecto = hasCuenta ? cuentaMesa!.subtotalConsumo : roundSubtotal;
  const igvAmount = hasCuenta ? cuentaMesa!.igvConsumo : roundIgv;
  const totalAmount = hasCuenta ? cuentaMesa!.totalConsumo : roundTotal;
  const unreadAlerts = alerts.filter((a) => a.unread).length;

  const handleCallWaiter = () => {
    setWaiterCalled(true);
    onCallWaiter();
    setTimeout(() => setWaiterCalled(false), 4500);
  };

  const now = new Date();
  const realDate = now.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const realTime = now.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const liveTimestamp = `${realDate} · ${realTime} hrs`;

  const handleDownloadTicket = () => {
    const content = [
      '==================================================',
      '          MISHIKO - SMART DINING & MICHI',
      '                 RUC: 20608945231',
      '     Av. El Derby 254, Santiago de Surco, Lima',
      '==================================================',
      'COMPROBANTE DE CONSUMO INTERNO / TICKET CONTROL',
      `Ticket Control:  ${activeOrder.ticketControl}`,
      `Serie / Número:  B001-000089`,
      `Comanda:         ${activeOrder.id}`,
      `Mesa Asignada:   ${activeOrder.tableLabel} (${activeOrder.zone})`,
      `Mozo de Turno:   Carlos V. (Salón Principal)`,
      `Fecha Emisión:   ${realDate}`,
      `Hora Emisión:    ${realTime} hrs`,
      `Forma de Pago:   Yape / Plin / Tarjeta / Efectivo`,
      '--------------------------------------------------',
      'CANT.  DESCRIPCIÓN                   IMPORTE (S/)',
      '--------------------------------------------------',
      ...activeOrder.items.map(
        (i) => `${String(i.quantity).padEnd(6)} ${(i.name).slice(0, 28).padEnd(29)} S/ ${(i.unitPrice * i.quantity).toFixed(2).padStart(6)}`,
      ),
      '--------------------------------------------------',
      `SUBTOTAL AFECTO:                     S/ ${subtotalAfecto.toFixed(2)}`,
      `I.G.V. (18%):                        S/ ${igvAmount.toFixed(2)}`,
      `TOTAL CONSUMO:                       S/ ${totalAmount.toFixed(2)}`,
      '==================================================',
      `ID VERIFICACIÓN QR: ${activeOrder.verificationId}`,
      `URL Auditoría: http://localhost:8080/menu.html?mesa=${activeOrder.tableNumber}`,
      '--------------------------------------------------',
      '¡Gracias por su preferencia! Atendido por Michi 🐾',
      'Nota: Documento de control interno no válido para SUNAT.',
      '==================================================',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `comprobante-${activeOrder.shortCode.replace('#', '')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full flex-1 fluid-shell-pad py-7 pb-28 md:pb-12 space-y-6">
      {/* Segmented Tabs: Mis Pedidos | Michi Alertas */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F5F5F7] dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1]">
          <button
            type="button"
            onClick={() => setSubTab('pedidos')}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold transition-colors min-h-[40px] whitespace-nowrap ${
              subTab === 'pedidos'
                ? 'bg-[#9E3304] text-white'
                : 'text-[#1D1D1F] dark:text-stone-300'
            }`}
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>Mis Pedidos</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('alertas');
              onMarkAlertsRead();
              playNotificationSound();
            }}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold transition-colors min-h-[40px] whitespace-nowrap ${
              subTab === 'alertas'
                ? 'bg-[#9E3304] text-white'
                : 'text-[#1D1D1F] dark:text-stone-300'
            }`}
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            <span>MISHIKO Alertas ({unreadAlerts || alerts.length})</span>
          </button>
        </div>

        <div className="text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
          Sesión activa · {activeOrder.tableLabel} · Mozo: {activeOrder.waiterName}
        </div>
      </div>

      {/* Floating Live Notification Toast */}
      {notificationToast && (
        <div className="fixed top-[7rem] right-4 z-50 p-4 rounded-[18px] bg-[#1D1D1F]/95 text-white border border-white/[0.14] apple-frosted flex items-center gap-3 max-w-sm">
          <div className="w-10 h-10 rounded-full bg-[#9E3304]/25 text-amber-400 flex items-center justify-center text-xl shrink-0">
            🐱
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
              <span>MISHIKO Notificación</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
            </div>
            <div className="text-xs font-normal text-stone-100 mt-0.5">{notificationToast}</div>
          </div>
          <button
            type="button"
            onClick={() => setNotificationToast(null)}
            aria-label="Cerrar notificación"
            className="text-stone-400 hover:text-white ml-2 text-xs min-w-[28px] min-h-[28px]"
          >
            ✕
          </button>
        </div>
      )}

      {subTab === 'alertas' ? (
        <div className="w-full max-w-5xl space-y-4">
          <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 dark:border-stone-800 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src="./assets/logo.png"
                  alt="MISHIKO"
                  className="h-8 w-auto object-contain filter drop-shadow-sm"
                />
                <div>
                  <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50 flex items-center gap-2">
                    <span>MISHIKO Notificaciones en Vivo</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-[#9E3304] dark:bg-amber-950/60 dark:text-amber-300">
                      Mesa #{activeOrder.tableNumber}
                    </span>
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    Actualizaciones de cocina KDS y Michi transmitidas directamente a tu mesa.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={triggerTestNotification}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-xs font-semibold text-[#9E3304] dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>🔔 Probar Alerta Sonora</span>
              </button>
            </div>

            <ul className="divide-y divide-stone-100 dark:divide-stone-800">
              {alerts.map((alert) => (
                <li key={alert.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-[#9E3304] dark:text-amber-400 flex items-center justify-center shrink-0 text-sm">
                      {alert.title.includes('Ramen') ? '🍜' : alert.title.includes('Gyoza') ? '🥟' : '🍷'}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9E3304] dark:text-amber-400">
                          MISHIKO {alert.title.includes('Sommelier') ? 'Sommelier' : 'Cocina KDS'}
                        </span>
                        <span className="text-[10px] text-stone-400">· En Vivo</span>
                      </div>
                      <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        {alert.title}
                      </h3>
                      <p className="text-xs text-stone-600 dark:text-stone-400">
                        {alert.detail}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-stone-400 font-mono tabular-nums shrink-0 mt-1">
                    {alert.time}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Column: Live Order Header, 5-Step Progress, Order Detail, Past Visits */}
          <div className="lg:col-span-7 space-y-6">
            {/* Active Session & Order Header */}
            <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-[#9E3304] dark:text-amber-400">
                    Sesión Actual Activa · {activeOrder.tableLabel} · Comensal: {activeOrder.dinerName}
                  </div>
                  <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-50 mt-1 tabular-nums">
                    Pedido {activeOrder.id}
                  </h1>
                  <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400 mt-1">
                    <span>{activeOrder.tableLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {activeOrder.createdAtLabel}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-stone-500 dark:text-stone-400">
                    Total Comanda
                  </div>
                  <div className="text-2xl font-bold tabular-nums text-[#9E3304] dark:text-amber-400">
                    S/ {totalAmount.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>

            {/* 5-Step Live Timeline */}
            <section className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50">
                  Estado del Pedido
                </h2>
                <span className="text-xs font-semibold text-[#9E3304] dark:text-amber-400 tabular-nums">
                  Paso {activeOrder.step} de 5
                </span>
              </div>

              <ol className="space-y-3">
                {STEPS.map((st) => {
                  const isDone = activeOrder.step > st.step;
                  const isCurrent = activeOrder.step === st.step;
                  return (
                    <li
                      key={st.step}
                      className={`rounded-xl p-3.5 border transition-colors ${
                        isCurrent
                          ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-800'
                          : isDone
                            ? 'bg-stone-50/60 dark:bg-stone-800/40 border-stone-200/70 dark:border-stone-800'
                            : 'bg-transparent border-transparent opacity-60'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            isCurrent
                              ? 'bg-[#9E3304] text-white'
                              : isDone
                                ? 'bg-amber-400 text-stone-900'
                                : 'bg-stone-200 dark:bg-stone-800 text-stone-500'
                          }`}
                        >
                          {st.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h3
                              className={`text-sm font-bold ${
                                isCurrent
                                  ? 'text-[#9E3304] dark:text-amber-300'
                                  : 'text-stone-900 dark:text-stone-100'
                              }`}
                            >
                              {st.title}
                            </h3>
                            {isCurrent && st.step < 5 && (
                              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300 tabular-nums shrink-0">
                                12–15 min
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                            {st.subtitle}
                          </p>
                          {isCurrent && (
                            <div className="mt-2.5 h-1.5 w-full rounded-full bg-stone-200 dark:bg-stone-700 overflow-hidden">
                              <div
                                className="h-full bg-[#9E3304] dark:bg-amber-400 rounded-full transition-all duration-500"
                                style={{ width: `${(activeOrder.step / 5) * 100}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>

            {/* Detalle de Comanda */}
            <section className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50">
                  Detalle de Comanda
                </h2>
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {activeOrder.items.length} artículos
                </span>
              </div>

              <ul className="divide-y divide-stone-100 dark:divide-stone-800">
                {activeOrder.items.map((item) => (
                  <li
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-[#9E3304] dark:text-amber-300 text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
                        {item.quantity}x
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                          {item.name}
                        </div>
                        <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                          {item.subNote || item.observation || item.station}
                        </div>
                      </div>
                    </div>
                    <span className="text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100 shrink-0">
                      S/ {(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Visitas Anteriores */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50">
                  Visitas Anteriores
                </h2>
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  {pastVisits.length} registradas
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pastVisits.map((visit) => (
                  <div
                    key={visit.id}
                    className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-stone-900 dark:text-stone-100">
                          {visit.tableLabel}
                        </div>
                        <div className="text-xs text-stone-500 dark:text-stone-400">
                          {visit.dateLabel}
                        </div>
                      </div>
                      <span className="text-base font-bold tabular-nums text-stone-900 dark:text-stone-100">
                        S/ {visit.total.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60">
                      <DishImage
                        src={visit.image}
                        alt={visit.itemsSummary}
                        className="w-11 h-11 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-stone-800 dark:text-stone-200 truncate">
                          {visit.itemsSummary}
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                          {visit.receiptRef}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadTicket}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 min-h-[40px]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descargar PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRepeatVisit(visit)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-[#9E3304] dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/50 min-h-[40px]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Repetir Pedido</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right Column: Comprobante de Consumo Interno + Call Waiter */}
          <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-[7.5rem]">
            <div className="rounded-[18px] bg-[#F5F5F7] dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-6 space-y-5">
              <div className="text-center space-y-1 pb-4 border-b border-dashed border-stone-300 dark:border-stone-700">
                <div className="text-lg font-extrabold tracking-tight text-stone-900 dark:text-stone-50">
                  MISHIKO
                </div>
                <div className="text-xs font-semibold tracking-wider text-[#9E3304] dark:text-amber-400">
                  SMART DINING & MICHI
                </div>
                <div className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  RUC: 20608945231 · Av. El Derby 254, Lima
                </div>
                <div className="text-xs font-mono text-stone-700 dark:text-stone-300 pt-1">
                  Ticket Control: {activeOrder.ticketControl}
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-stone-600 dark:text-stone-400">
                  <span>Mesa Asignada</span>
                  <span className="font-semibold text-stone-900 dark:text-stone-100">
                    {activeOrder.tableLabel} ({activeOrder.zone})
                  </span>
                </div>
                <div className="flex items-center justify-between text-stone-600 dark:text-stone-400">
                  <span>Mozo Responsable</span>
                  <span className="font-medium text-stone-800 dark:text-stone-200">
                    Carlos V. (Turno Noche)
                  </span>
                </div>
                <div className="flex items-center justify-between text-stone-600 dark:text-stone-400">
                  <span>Fecha y Hora</span>
                  <span className="font-mono tabular-nums text-stone-900 dark:text-stone-100 font-semibold">
                    {liveTimestamp}
                  </span>
                </div>
                <div className="flex items-center justify-between text-stone-600 dark:text-stone-400 pt-2 border-t border-stone-100 dark:border-stone-800">
                  <span>Subtotal Afecto</span>
                  <span className="font-bold tabular-nums text-stone-900 dark:text-stone-100">
                    S/ {subtotalAfecto.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-stone-600 dark:text-stone-400">
                  <span>I.G.V. (18%)</span>
                  <span className="font-bold tabular-nums text-stone-900 dark:text-stone-100">
                    S/ {igvAmount.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold tracking-wide text-[#9E3304] dark:text-amber-300 block">
                    {cuentaMesa && cuentaMesa.pedidos.length > 0
                      ? `CUENTA ABIERTA MESA #${tableNumber} (${cuentaMesa.pedidos.length} ronda${cuentaMesa.pedidos.length > 1 ? 's' : ''})`
                      : 'TOTAL CONSUMO'}
                  </span>
                  {cuentaMesa && cuentaMesa.pedidos.length > 1 && (
                    <span className="text-[11px] text-stone-600 dark:text-stone-400">
                      Esta ronda: S/ {totalAmount.toFixed(2)}
                    </span>
                  )}
                </div>
                <span className="text-xl font-extrabold tabular-nums text-[#9E3304] dark:text-amber-300">
                  S/ {(cuentaMesa && cuentaMesa.totalConsumo > 0 ? cuentaMesa.totalConsumo : totalAmount).toFixed(2)}
                </span>
              </div>

              {/* Dividir Cuenta, Propina y Solicitud de Cobro en Mesa */}
              {(() => {
                const baseBill =
                  cuentaMesa && cuentaMesa.totalConsumo > 0 ? cuentaMesa.totalConsumo : totalAmount;
                const tipValue = Number(((baseBill * tipPct) / 100).toFixed(2));
                const grandTotal = baseBill + tipValue;
                const perPerson = grandTotal / Math.max(1, splitPeople);

                return (
                  <div className="rounded-xl bg-white dark:bg-[#272729] border border-black/[0.08] dark:border-white/[0.1] p-4 space-y-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-stone-900 dark:text-white flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#9E3304] dark:text-amber-400" aria-hidden="true" />
                        <span>Dividir cuenta</span>
                      </span>
                      <div className="inline-flex items-center gap-1.5 bg-[#F5F5F7] dark:bg-[#1D1B19] rounded-full p-0.5">
                        {[1, 2, 3, 4, 6].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setSplitPeople(n)}
                            className={`w-7 h-7 rounded-full font-bold tabular-nums transition-colors ${
                              splitPeople === n
                                ? 'bg-[#9E3304] text-white'
                                : 'text-stone-700 dark:text-stone-300'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-stone-700 dark:text-stone-300">Propina</span>
                      <div className="inline-flex items-center gap-1.5">
                        {([0, 10, 15] as const).map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setTipPct(pct)}
                            className={`px-2.5 py-1 rounded-full font-semibold border transition-colors ${
                              tipPct === pct
                                ? 'bg-[#9E3304] border-[#9E3304] text-white'
                                : 'border-black/[0.1] dark:border-white/[0.12] text-stone-700 dark:text-stone-300'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                      <span className="text-stone-600 dark:text-stone-300">
                        {splitPeople > 1
                          ? `Cuota (${splitPeople} personas, propina S/ ${tipValue.toFixed(2)}):`
                          : `Total con propina (S/ ${tipValue.toFixed(2)}):`}
                      </span>
                      <span className="text-base font-extrabold tabular-nums text-[#9E3304] dark:text-amber-400">
                        S/ {perPerson.toFixed(2)}{splitPeople > 1 ? ' c/u' : ''}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { id: 'YAPE' as const, label: 'Yape', Icon: Smartphone },
                        { id: 'PLIN' as const, label: 'Plin', Icon: Smartphone },
                        { id: 'TARJETA' as const, label: 'POS', Icon: CreditCard },
                        { id: 'EFECTIVO' as const, label: 'Efect.', Icon: Banknote },
                      ].map(({ id, label, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setPayMethod(id)}
                          className={`py-2 px-1 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1 ${
                            payMethod === id
                              ? 'bg-[#9E3304] border-[#9E3304] text-white'
                              : 'border-black/[0.08] dark:border-white/[0.1] text-stone-700 dark:text-stone-300'
                          }`}
                        >
                          <Icon className="w-3 h-3" aria-hidden="true" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDocType('BOLETA')}
                        className={`py-1.5 rounded-lg border text-[11px] font-semibold ${
                          docType === 'BOLETA'
                            ? 'border-[#9E3304] text-[#9E3304] dark:text-amber-300 bg-[#9E3304]/10'
                            : 'border-black/[0.08] dark:border-white/[0.1] text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        Boleta (DNI)
                      </button>
                      <button
                        type="button"
                        onClick={() => setDocType('FACTURA')}
                        className={`py-1.5 rounded-lg border text-[11px] font-semibold ${
                          docType === 'FACTURA'
                            ? 'border-[#9E3304] text-[#9E3304] dark:text-amber-300 bg-[#9E3304]/10'
                            : 'border-black/[0.08] dark:border-white/[0.1] text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        Factura (RUC)
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={docNumber}
                        onChange={(e) => setDocNumber(e.target.value)}
                        placeholder={docType === 'FACTURA' ? 'RUC (11 dígitos)' : 'DNI (opcional)'}
                        className="px-3 py-2 rounded-lg border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#1D1B19] text-xs text-stone-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={razonSocial}
                        onChange={(e) => setRazonSocial(e.target.value)}
                        placeholder={docType === 'FACTURA' ? 'Razón Social' : 'Nombre (opcional)'}
                        className="px-3 py-2 rounded-lg border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#1D1B19] text-xs text-stone-900 dark:text-white"
                      />
                    </div>

                    {onRequestPayment && (
                      <button
                        type="button"
                        disabled={requestingPay || Boolean(cuentaMesa?.pagoSolicitado)}
                        onClick={async () => {
                          setRequestingPay(true);
                          try {
                            await onRequestPayment({
                              metodoPago: payMethod,
                              propina: tipValue,
                              tipoComprobante: docType,
                              documentoCliente: docNumber.trim() || undefined,
                              razonSocialCliente: razonSocial.trim() || undefined,
                            });
                          } finally {
                            setRequestingPay(false);
                          }
                        }}
                        className="w-full py-2.5 rounded-full bg-[#9E3304] hover:bg-[#822802] disabled:opacity-60 text-white font-semibold min-h-[42px]"
                      >
                        {cuentaMesa?.pagoSolicitado
                          ? `Cuenta solicitada (${cuentaMesa.metodoPagoSolicitado || payMethod}) · Caja en camino`
                          : requestingPay
                            ? 'Enviando a Caja...'
                            : `Solicitar Cuenta en Mesa (S/ ${grandTotal.toFixed(2)})`}
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* Verification QR Block with Real High-Res QR */}
              <div className="rounded-xl bg-stone-50 dark:bg-stone-800/70 p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                    Verificación Interna QR
                  </div>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    Escanea para auditar la comanda en cocina, caja o mesa.
                  </p>
                  <div className="text-xs font-mono font-semibold text-[#9E3304] dark:text-amber-400">
                    ID: {activeOrder.verificationId}
                  </div>
                </div>
                {/* Real High-Resolution Scannable QR Component */}
                <QRCodeImage
                  value={`${typeof window !== 'undefined' ? window.location.origin : ''}/#pago?mesa=${activeOrder.tableNumber}&orden=${encodeURIComponent(activeOrder.id)}&total=${(cuentaMesa && cuentaMesa.totalConsumo > 0 ? cuentaMesa.totalConsumo : totalAmount).toFixed(2)}&restaurante=${encodeURIComponent('MISHIKO Bistro')}`}
                  size={84}
                  caption={`MESA #${activeOrder.tableNumber}`}
                  alt={`QR Comanda ${activeOrder.id}`}
                />
              </div>

              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-full bg-[#1D1D1F] dark:bg-[#272729] hover:bg-black text-white text-xs font-normal transition-colors min-h-[44px]"
                  >
                    <Printer className="w-4 h-4" aria-hidden="true" />
                    <span>Imprimir Ticket</span>
                  </button>
                  {activeOrder.backendId ? (
                    <a
                      href={`/api/comprobantes/${activeOrder.backendId}/pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-full bg-[#9E3304] hover:bg-[#822802] text-white text-xs font-normal transition-colors min-h-[44px]"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Comprobante PDF</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={handleDownloadTicket}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-full bg-[#9E3304] hover:bg-[#822802] text-white text-xs font-normal transition-colors min-h-[44px]"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Descargar .txt</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 px-1">
                  <span>Comanda {activeOrder.id}</span>
                  <button
                    type="button"
                    onClick={() => setReceiptPreviewOpen(true)}
                    className="inline-flex items-center gap-1 text-[#9E3304] dark:text-amber-400 font-semibold hover:underline"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Ver vista previa rápida</span>
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-stone-50 dark:bg-stone-800/60 p-3 flex items-start gap-2.5 text-[11px] text-stone-500 dark:text-stone-400">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-stone-400" />
                <p>
                  <strong>Nota:</strong> Puedes pedir más rondas desde el Menú; todas se acumulan en tu cuenta abierta de Mesa #{tableNumber} hasta cerrar pago en Caja.
                </p>
              </div>
            </div>

            {/* Call Waiter / Explore Desserts */}
            <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-[#9E3304] dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                    ¿Deseas agregar algo más?
                  </div>
                  <button
                    type="button"
                    onClick={onGoToMenu}
                    className="text-xs text-stone-500 dark:text-stone-400 hover:underline text-left"
                  >
                    Llama a un mozo o explora postres
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCallWaiter}
                className={`px-4 py-2 rounded-xl text-xs font-semibold min-h-[40px] whitespace-nowrap shrink-0 transition-colors ${
                  waiterCalled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-100 hover:bg-stone-200 dark:hover:bg-stone-700'
                }`}
              >
                {waiterCalled ? 'Mozo en camino' : 'Llamar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Thermal Receipt Quick Modal */}
      {receiptPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-stone-900 dark:text-stone-50">
                Vista Previa · Ticket {activeOrder.ticketControl}
              </h3>
              <button
                type="button"
                onClick={() => setReceiptPreviewOpen(false)}
                aria-label="Cerrar vista previa"
                className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="font-mono text-xs bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl p-4 space-y-2 text-stone-800 dark:text-stone-200">
              <div className="text-center font-bold text-sm">MISHIKO SMART DINING OS</div>
              <div className="text-center text-[11px] text-stone-500">
                RUC 20608945231 · Av. El Derby 254, Surco
              </div>
              <div className="text-center text-[11px] text-amber-600 font-semibold">
                BOLETA ELECTRÓNICA: B001-000089
              </div>
              <div className="border-t border-dashed border-stone-300 dark:border-stone-700 pt-2 text-[11px] space-y-0.5">
                <div>Mesa: {activeOrder.tableLabel} ({activeOrder.zone})</div>
                <div>Comanda: {activeOrder.id} · Mozo: Carlos V.</div>
                <div>Fecha y Hora: {liveTimestamp}</div>
              </div>
              <div className="border-t border-dashed border-stone-300 dark:border-stone-700 pt-2 space-y-1">
                {activeOrder.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span>
                      {it.quantity}x {it.name}
                    </span>
                    <span>S/ {(it.unitPrice * it.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-dashed border-stone-300 dark:border-stone-700 pt-2 space-y-1 font-bold">
                <div className="flex justify-between font-normal">
                  <span>Subtotal Gravado</span>
                  <span>S/ {subtotalAfecto.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-normal">
                  <span>IGV (18%)</span>
                  <span>S/ {igvAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>TOTAL A PAGAR</span>
                  <span>S/ {totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="border-t border-dashed border-stone-300 dark:border-stone-700 pt-3 flex flex-col items-center justify-center space-y-2 text-center">
                <QRCodeImage
                  value={`${typeof window !== 'undefined' ? window.location.origin : 'https://mishiko-2on9.vercel.app'}/#pago?mesa=${activeOrder.tableNumber}&orden=${encodeURIComponent(activeOrder.id)}&total=${totalAmount.toFixed(2)}&restaurante=${encodeURIComponent('MISHIKO Bistro')}`}
                  size={112}
                />
                <div className="text-[10px] text-stone-500">
                  Escanea este QR para pagar · {activeOrder.verificationId}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReceiptPreviewOpen(false);
                    window.location.hash = `#pago?mesa=${activeOrder.tableNumber}&orden=${encodeURIComponent(activeOrder.id)}&total=${totalAmount.toFixed(2)}&restaurante=${encodeURIComponent('MISHIKO Bistro')}`;
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#742284] to-[#00A88F] text-white font-sans text-xs font-bold shadow hover:opacity-95 transition-opacity"
                >
                  📱 Abrir Pasarela de Pago Móvil (Yape / Plin)
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 min-h-[42px]"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadTicket}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#9E3304] text-white text-xs font-semibold hover:bg-[#822802] min-h-[42px]"
              >
                <Download className="w-4 h-4" />
                <span>Descargar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
