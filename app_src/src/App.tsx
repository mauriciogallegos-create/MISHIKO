import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Bell,
  ChefHat,
  KeyRound,
  Maximize2,
  Minimize2,
  Music,
  PawPrint,
  QrCode,
  ReceiptText,
  Store,
  User,
  Utensils,
} from 'lucide-react';
import { YapePaymentScreen } from './components/YapePaymentScreen';
import { DinerMenuScreen } from './components/DinerMenuScreen';
import { DinerOrderScreen } from './components/DinerOrderScreen';
import { MichiHubScreen } from './components/MichiHubScreen';
import { ThemeSelector } from './components/ThemeSelector';
import { DinerAccountModal } from './components/DinerAccountModal';
import { ambientMusic } from './services/ambientMusic';
import {
  BackendMenuResponse,
  BackendMesaResponse,
  getSavedAuthSession,
  mishikoApi,
  saveAuthSession,
} from './services/api';
import {
  INITIAL_ALERTS,
  INITIAL_DISHES,
  INITIAL_MICHI_CONFIG,
  INITIAL_ORDERS,
  INITIAL_TABLES,
  PAST_VISITS,
} from './data/mishikoSeed';
import {
  AdminTab,
  ArqueoCajaBackend,
  AuthSession,
  BackendPedido,
  CartItem,
  CuentaMesaBackend,
  DinerAccount,
  DinerTab,
  DiningTable,
  Dish,
  DishCategory,
  DishModifier,
  KdsItem,
  KitchenOrder,
  MichiAlert,
  MichiConfig,
  MichiGesture,
  OrderStep,
  PastVisit,
  ThemeMode,
  WorkspaceMode,
} from './types/mishiko';

const AdminKdsView = lazy(() =>
  import('./components/AdminKdsView').then((m) => ({ default: m.AdminKdsView })),
);
const AdminCajaView = lazy(() =>
  import('./components/AdminCajaView').then((m) => ({ default: m.AdminCajaView })),
);
const AdminCatalogView = lazy(() =>
  import('./components/AdminCatalogView').then((m) => ({ default: m.AdminCatalogView })),
);
const AdminTablesView = lazy(() =>
  import('./components/AdminTablesView').then((m) => ({ default: m.AdminTablesView })),
);
const AdminTerminalLoginView = lazy(() =>
  import('./components/AdminTerminalLoginView').then((m) => ({ default: m.AdminTerminalLoginView })),
);

const isThemeMode = (val: string | null): val is ThemeMode =>
  val === 'claro' || val === 'negro' || val === 'matcha';

const getInitialThemeMode = (): ThemeMode => {
  if (typeof window === 'undefined') return 'claro';
  try {
    const stored = window.localStorage.getItem('mishiko-theme');
    if (isThemeMode(stored)) return stored;
  } catch {
    // Ignore storage read blocks
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'negro' : 'claro';
};

const normalizeName = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const mapCategoryName = (catName?: string): Exclude<DishCategory, 'Todos'> => {
  const n = normalizeName(catName || '');
  if (n.includes('bebida') || n.includes('coctel')) return 'Bebidas & Cocteles';
  if (n.includes('postre')) return 'Postres';
  if (n.includes('entrada')) return 'Entradas';
  if (n.includes('hamburg')) return 'Hamburguesas';
  if (n.includes('nikkei') || n.includes('fusion')) return 'Nikkei & Fusión';
  return 'Especialidades';
};

const mapEstadoToStep = (estado?: string): OrderStep => {
  switch (estado) {
    case 'ENTREGADO':
      return 5;
    case 'LISTO':
      return 4;
    case 'EN_PREPARACION':
      return 3;
    case 'CONFIRMADO':
      return 2;
    default:
      return 1;
  }
};

const mapStepToEstado = (step: OrderStep): string => {
  switch (step) {
    case 5:
      return 'ENTREGADO';
    case 4:
      return 'LISTO';
    case 3:
      return 'EN_PREPARACION';
    case 2:
      return 'CONFIRMADO';
    default:
      return 'PENDIENTE';
  }
};

const mapBackendPedidoToKitchenOrder = (
  p: BackendPedido,
  dishesRef: Dish[],
): KitchenOrder => {
  const tableNum = String(p.mesaNumero || 4).padStart(2, '0');
  const code = p.numeroPedido || `PED-${p.id}`;
  return {
    id: code.startsWith('#') ? code : `#${code}`,
    backendId: p.id,
    shortCode: `#${code}`,
    ticketControl: `#TK-${p.id}-2026`,
    tableNumber: tableNum,
    tableLabel: `Mesa ${tableNum}`,
    zone: 'Salón Principal',
    dinerName: p.nombreCliente || 'Comensal en Mesa',
    waiterName: 'Carlos V.',
    createdAtLabel: p.createdAt ? p.createdAt.slice(11, 16) : 'En vivo',
    minutesAgo: 0,
    step: mapEstadoToStep(p.estado),
    verificationId: `VERIF-M${tableNum}-${8900 + p.id}`,
    pagado: Boolean(p.pagado),
    pagoSolicitado: Boolean(p.pagoSolicitado),
    metodoPago: p.metodoPago,
    propina: p.propina,
    tipoComprobante: p.tipoComprobante,
    documentoCliente: p.documentoCliente,
    razonSocialCliente: p.razonSocialCliente,
    items: (p.detalles || []).map((d) => {
      const matchedDish = dishesRef.find(
        (x) =>
          x.backendId === d.productoId ||
          normalizeName(x.name) === normalizeName(d.productoNombre),
      );
      return {
        id: `k-${p.id}-${d.id}`,
        name: d.productoNombre,
        quantity: d.cantidad,
        station: matchedDish?.station || 'Estación Caliente',
        observation: d.observaciones || undefined,
        subNote: d.observaciones || undefined,
        completed: p.estado === 'LISTO' || p.estado === 'ENTREGADO',
        unitPrice: Number(d.precioUnitario),
      };
    }),
  };
};

function getUrlBootParams(): {
  initialTable: string;
  tableLockedByQr: boolean;
  startInAdmin: boolean;
} {
  if (typeof window === 'undefined') {
    return { initialTable: '04', tableLockedByQr: false, startInAdmin: false };
  }
  const params = new URLSearchParams(window.location.search);
  const mesaParam = params.get('mesa');
  const modoParam = params.get('modo');
  const hashAdmin = window.location.hash.startsWith('#admin');
  const parsedNum = mesaParam ? parseInt(mesaParam, 10) : NaN;
  const hasValidMesa = !Number.isNaN(parsedNum) && parsedNum > 0;
  return {
    initialTable: hasValidMesa ? String(parsedNum).padStart(2, '0') : '04',
    tableLockedByQr: hasValidMesa,
    startInAdmin: hashAdmin || modoParam === 'admin',
  };
}

function MainApp() {
  const boot = useMemo(() => getUrlBootParams(), []);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(
    boot.startInAdmin ? 'admin' : 'diner',
  );
  const [dinerTab, setDinerTab] = useState<DinerTab>('menu');
  const [michiSubView, setMichiSubView] = useState<'voz' | 'apariencia' | 'gestos'>('voz');
  const [adminTab, setAdminTab] = useState<AdminTab>('kds');

  // Auth & live backend state
  const [authSession, setAuthSession] = useState<AuthSession | null>(() => getSavedAuthSession());
  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialThemeMode);
  const isNightMode = themeMode === 'negro';
  const [branch, setBranch] = useState('Mishiko Bistro - Miraflores');
  const [activeTableNumber, setActiveTableNumber] = useState(boot.initialTable);
  const [dishes, setDishes] = useState<Dish[]>(INITIAL_DISHES);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<KitchenOrder[]>(INITIAL_ORDERS);
  const [tables, setTables] = useState<DiningTable[]>(INITIAL_TABLES);
  const [cuentaMesa, setCuentaMesa] = useState<CuentaMesaBackend | null>(null);
  const [resumenCaja, setResumenCaja] = useState<ArqueoCajaBackend | null>(null);
  const [cajaLoading, setCajaLoading] = useState(false);
  const [alerts, setAlerts] = useState<MichiAlert[]>(INITIAL_ALERTS);
  const unreadAlertsCount = useMemo(() => alerts.filter((a) => a.unread).length, [alerts]);
  const [waitlistDishIds, setWaitlistDishIds] = useState<string[]>([]);
  const [michiConfig, setMichiConfig] = useState<MichiConfig>(INITIAL_MICHI_CONFIG);
  const [dinerUser, setDinerUser] = useState<DinerAccount | null>(() => {
    try {
      const saved = localStorage.getItem('mishiko_diner_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const buildWelcomeGreeting = useCallback(
    (user: DinerAccount | null, table: string) =>
      user
        ? `¡Miau! ¡Bienvenido, ${user.name.split(' ')[0]}, a Mesa #${table}! ¿Qué vamos a disfrutar hoy?`
        : `¡Miau! Bienvenido a Mesa #${table}. ¿Qué vamos a disfrutar hoy?`,
    [],
  );
  const [michiGreeting, setMichiGreeting] = useState(() => {
    try {
      const saved = localStorage.getItem('mishiko_diner_user');
      const parsed = saved ? (JSON.parse(saved) as DinerAccount) : null;
      return parsed
        ? `¡Miau! ¡Bienvenido, ${parsed.name.split(' ')[0]}, a Mesa #${boot.initialTable}! ¿Qué vamos a disfrutar hoy?`
        : `¡Miau! Bienvenido a Mesa #${boot.initialTable}. ¿Qué vamos a disfrutar hoy?`;
    } catch {
      return `¡Miau! Bienvenido a Mesa #${boot.initialTable}. ¿Qué vamos a disfrutar hoy?`;
    }
  });
  const [operatorBadge, setOperatorBadge] = useState({
    name: 'Chef Admin',
    roleTitle: 'Gerente General',
    stationId: 'TER-04',
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isMusicOn, setIsMusicOn] = useState(false);

  const toggleMusic = () => {
    const next = ambientMusic.toggle();
    setIsMusicOn(next);
    showToast(next ? '🎵 Música ambiental MISHIKO activada' : '🔇 Música ambiental pausada');
  };

  const handleDinerLogin = (acc: DinerAccount) => {
    setDinerUser(acc);
    setMichiGreeting(buildWelcomeGreeting(acc, activeTableNumber));
    showToast(`¡Bienvenido, ${acc.name.split(' ')[0]}! Tienes ${acc.points} Puntos Mishiko.`);
  };

  const handleDinerLogout = () => {
    setDinerUser(null);
    setMichiGreeting(buildWelcomeGreeting(null, activeTableNumber));
    showToast('Has cerrado sesión como comensal.');
  };
  const [isFullscreen, setIsFullscreen] = useState(false);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const canFullscreen =
    typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (_) {
      // Ignore if browser blocks fullscreen gesture
    }
  };

  const handleChangeTheme = (next: ThemeMode) => {
    setThemeMode(next);
    try {
      window.localStorage.setItem('mishiko-theme', next);
    } catch {
      // Ignore storage write blocks; theme still updates in DOM
    }
  };

  // Sync theme attributes, Tailwind .dark class, and <meta name="color-scheme">
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = themeMode;
    if (themeMode === 'negro') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaColorScheme) {
      let hasManualChoice = false;
      try {
        hasManualChoice = isThemeMode(window.localStorage.getItem('mishiko-theme'));
      } catch {
        hasManualChoice = false;
      }
      metaColorScheme.setAttribute(
        'content',
        hasManualChoice ? (themeMode === 'negro' ? 'dark' : 'light') : 'light dark',
      );
    }
  }, [themeMode]);

  // Keep OS theme changes (when unpinned) and cross-tab theme updates synced
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onSystemChange = (event: MediaQueryListEvent) => {
      try {
        if (isThemeMode(window.localStorage.getItem('mishiko-theme'))) return;
      } catch {
        // Proceed with system theme update
      }
      setThemeMode(event.matches ? 'negro' : 'claro');
    };

    const onStorageChange = (event: StorageEvent) => {
      if (event.key === 'mishiko-theme') {
        if (isThemeMode(event.newValue)) {
          setThemeMode(event.newValue);
        } else {
          setThemeMode(media?.matches ? 'negro' : 'claro');
        }
      }
    };

    media?.addEventListener('change', onSystemChange);
    window.addEventListener('storage', onStorageChange);
    return () => {
      media?.removeEventListener('change', onSystemChange);
      window.removeEventListener('storage', onStorageChange);
    };
  }, []);

  const playToastSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.25);
    } catch (_) {}
  };

  const showToast = useCallback((msg: string) => {
    playToastSound();
    setToastMessage(msg);
    setAlerts((prev) => [
      {
        id: `al-${Date.now()}`,
        title: 'Notificación MISHIKO',
        detail: msg,
        time: 'Ahora',
        unread: true,
      },
      ...prev.slice(0, 14),
    ]);
    window.setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 4200);
  }, []);

  const syncMenuAndTables = useCallback(async () => {
    try {
      const [menuData, mesasData]: [BackendMenuResponse, BackendMesaResponse[]] =
        await Promise.all([mishikoApi.fetchMenu(1), mishikoApi.fetchMesas(1)]);

      if (menuData?.productos?.length) {
        setDishes((prevDishes) => {
          const baseList = prevDishes.length > 0 ? prevDishes : INITIAL_DISHES;
          const byName = new Map(baseList.map((d) => [normalizeName(d.name), d]));
          const byId = new Map(
            baseList.filter((d) => d.backendId != null).map((d) => [d.backendId!, d]),
          );

          const syncedBackendDishes: Dish[] = menuData.productos.map((bp) => {
            const match = byId.get(bp.id) ?? byName.get(normalizeName(bp.nombre));
            const rawImg = bp.imagenUrl
              ? bp.imagenUrl.startsWith('http') || bp.imagenUrl.startsWith('/')
                ? bp.imagenUrl
                : `./${bp.imagenUrl}`
              : undefined;
            const validStation = (bp.estacion || match?.station || 'Estación Caliente') as Dish['station'];
            return {
              id: match?.id ?? `dish-db-${bp.id}`,
              backendId: bp.id,
              categoryId: bp.categoriaId,
              name: bp.nombre,
              description: bp.descripcion || match?.description || 'Preparación MISHIKO al momento.',
              category: match?.category ?? mapCategoryName(bp.categoriaNombre),
              price: Number(bp.precio),
              cost: bp.costo != null ? Number(bp.costo) : (match?.cost ?? Number(bp.precio) * 0.35),
              prepMinutes: bp.tiempoPreparacion ? `${bp.tiempoPreparacion} min` : (match?.prepMinutes ?? '12 min'),
              image: rawImg || match?.image || INITIAL_DISHES[0].image,
              available: Boolean(bp.disponible),
              stockPorciones: bp.stockPorciones ?? null,
              allergens: bp.alergenos || undefined,
              highlightLabel: match?.highlightLabel,
              pairing: match?.pairing,
              station: validStation,
              modifiers: match?.modifiers ?? [],
              nightSpecial: match?.nightSpecial,
              rating: match?.rating ?? 4.9,
            };
          });

          const backendNames = new Set(syncedBackendDishes.map((d) => normalizeName(d.name)));
          const extras = baseList.filter((d) => !d.backendId && !backendNames.has(normalizeName(d.name)));
          return [...syncedBackendDishes, ...extras];
        });
      }

      if (Array.isArray(mesasData) && mesasData.length > 0) {
        setTables((prevTables) =>
          prevTables.map((t) => {
            const num = parseInt(t.number, 10);
            const bm = mesasData.find((m) => m.numero === num);
            return bm ? { ...t, backendId: bm.id } : t;
          }),
        );
      }
    } catch {
      // Preserve seed state gracefully when offline
    }
  }, []);

  const refreshDinerCuenta = useCallback(async () => {
    const num = parseInt(activeTableNumber, 10);
    if (Number.isNaN(num) || num <= 0) return;
    try {
      const cuenta = await mishikoApi.fetchCuentaMesa(num, 1);
      setCuentaMesa(cuenta);
    } catch {
      // Ignore if table not mapped yet
    }
  }, [activeTableNumber]);

  const refreshAdminOperations = useCallback(async () => {
    if (!authSession?.token) return;
    try {
      setCajaLoading(true);
      const [cocinaPedidos, cajaResumen] = await Promise.all([
        mishikoApi.fetchCocinaPedidos(),
        mishikoApi.fetchResumenCaja(1),
      ]);
      if (Array.isArray(cocinaPedidos)) {
        setOrders((prev) => {
          const mapped = cocinaPedidos.map((p) => mapBackendPedidoToKitchenOrder(p, dishes));
          const backendIds = new Set(mapped.map((m) => m.backendId));
          const localOnly = prev.filter((o) => !o.backendId || !backendIds.has(o.backendId));
          return mapped.length > 0 ? [...mapped, ...localOnly] : prev;
        });
      }
      setResumenCaja(cajaResumen);
    } catch {
      // Session might be expired or role restricted
    } finally {
      setCajaLoading(false);
    }
  }, [authSession?.token, dishes]);

  // Initial backend boot + URL hash navigation (#admin)
  useEffect(() => {
    syncMenuAndTables();
    refreshDinerCuenta();
  }, [syncMenuAndTables, refreshDinerCuenta]);

  useEffect(() => {
    if (workspaceMode === 'admin' && authSession?.token) {
      refreshAdminOperations();
    }
  }, [workspaceMode, authSession?.token, refreshAdminOperations]);

  useEffect(() => {
    const onHashNav = () => {
      if (window.location.hash.startsWith('#admin')) {
        setWorkspaceMode('admin');
      }
    };
    window.addEventListener('hashchange', onHashNav);
    return () => window.removeEventListener('hashchange', onHashNav);
  }, []);

  // Multi-device real-time Server-Sent Events (/api/eventos/stream) + BroadcastChannel fallback
  useEffect(() => {
    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/eventos/stream');
      es.addEventListener('NEW_ORDER', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          showToast(`🔔 Nueva comanda ${data.numeroPedido || ''} en Mesa #${String(data.mesaNumero || 0).padStart(2, '0')}`);
        } catch {
          showToast('🔔 Nueva comanda recibida en cocina');
        }
        refreshDinerCuenta();
        refreshAdminOperations();
      });
      es.addEventListener('ORDER_STATUS', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          if (String(data.mesaNumero || '').padStart(2, '0') === activeTableNumber) {
            showToast(`👨‍🍳 Pedido ${data.numeroPedido || ''} ahora está: ${data.estado}`);
          }
        } catch {
          // Ignore parse
        }
        refreshDinerCuenta();
        refreshAdminOperations();
      });
      es.addEventListener('STOCK_UPDATE', () => {
        syncMenuAndTables();
      });
      es.addEventListener('PAYMENT_REQUESTED', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          if (authSession?.token) {
            showToast(`💳 Mesa #${String(data.mesaNumero || 0).padStart(2, '0')} solicita cuenta (${data.metodoPago})`);
          }
        } catch {
          // Ignore parse
        }
        refreshDinerCuenta();
        refreshAdminOperations();
      });
      es.addEventListener('TABLE_PAID', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          showToast(`✅ Cuenta cerrada en Mesa #${String(data.mesaNumero || 0).padStart(2, '0')} (${data.metodoPago})`);
        } catch {
          // Ignore parse
        }
        refreshDinerCuenta();
        refreshAdminOperations();
      });
      es.addEventListener('CALL_WAITER', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          if (authSession?.token) {
            showToast(`🙋 Mesa #${String(data.mesaNumero || 0).padStart(2, '0')} llama al mozo: ${data.motivo || 'Asistencia'}`);
          }
        } catch {
          // Ignore parse
        }
      });
    } catch {
      // Fallback to BroadcastChannel
    }

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        bc = new BroadcastChannel('mishiko_kds_sync');
        bc.onmessage = (event) => {
          if (event.data?.type === 'NEW_ORDER') {
            const incoming: KitchenOrder = event.data.order;
            setOrders((prev) => {
              if (prev.some((o) => o.id === incoming.id)) return prev;
              return [incoming, ...prev];
            });
          } else if (event.data?.type === 'ORDER_PAID') {
            const paidInfo = event.data;
            const montoNum = Number(paidInfo.monto || 0);
            setOrders((prev) =>
              prev.map((o) =>
                o.id === paidInfo.orderId || o.tableNumber === paidInfo.mesa
                  ? { ...o, step: 5, statusLabel: 'Pagado ✅' }
                  : o,
              ),
            );
            setTables((prev) =>
              prev.map((t) =>
                t.number === paidInfo.mesa ? { ...t, status: 'libre', activeTotal: 0 } : t,
              ),
            );
            ambientMusic.playPurchaseMelody();
            showToast(
              `✅ ¡Pagaste S/ ${montoNum.toFixed(2)} con ${String(paidInfo.metodo || 'Yape').toUpperCase()} en Mesa #${paidInfo.mesa}!`,
            );
            refreshDinerCuenta();
            refreshAdminOperations();
          }
        };
      }
    } catch (_) {}

    return () => {
      es?.close();
      bc?.close();
    };
  }, [activeTableNumber, authSession?.token, refreshAdminOperations, refreshDinerCuenta, showToast, syncMenuAndTables]);

  // Sincronización automática cuando se confirma un pago en la pasarela móvil (misma pestaña o vía QR)
  useEffect(() => {
    const processLastPayment = () => {
      try {
        const raw = localStorage.getItem('mishiko_last_payment');
        if (!raw) return;
        const paid = JSON.parse(raw);
        if (!paid || Date.now() - Number(paid.timestamp || 0) > 120000) return;
        localStorage.removeItem('mishiko_last_payment');

        const montoNum = Number(paid.monto || 0);
        setOrders((prev) =>
          prev.map((o) =>
            o.id === paid.orderId || o.tableNumber === paid.mesa
              ? { ...o, step: 5 }
              : o,
          ),
        );
        setTables((prev) =>
          prev.map((t) =>
            t.number === paid.mesa ? { ...t, status: 'libre', activeTotal: 0 } : t,
          ),
        );
        setDinerTab('pedido');
        ambientMusic.playPurchaseMelody();
        showToast(
          `✅ ¡Pagaste S/ ${montoNum.toFixed(2)} con ${String(paid.metodo || 'YAPE')} en Mesa #${paid.mesa}!`,
        );

        const storedUser = localStorage.getItem('mishiko_diner_user');
        if (storedUser) {
          const parsedUser: DinerAccount = JSON.parse(storedUser);
          const earnedPts = Math.max(15, Math.round(montoNum));
          const updatedUser = { ...parsedUser, points: parsedUser.points + earnedPts };
          localStorage.setItem('mishiko_diner_user', JSON.stringify(updatedUser));
          setDinerUser(updatedUser);
        }
      } catch {
        // ignore storage parse error
      }
    };

    processLastPayment();
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'mishiko_last_payment' && e.newValue) {
        processLastPayment();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [showToast]);

  // Active order for the current diner table (prefer live backend open round)
  const activeDinerOrder = useMemo(() => {
    if (cuentaMesa?.pedidos && cuentaMesa.pedidos.length > 0) {
      return mapBackendPedidoToKitchenOrder(cuentaMesa.pedidos[0], dishes);
    }
    const forTable = orders.find((o) => o.tableNumber === activeTableNumber);
    return forTable ?? orders[0];
  }, [cuentaMesa, dishes, orders, activeTableNumber]);

  const outOfStockCount = useMemo(
    () => dishes.filter((d) => !d.available).length,
    [dishes],
  );

  // Cart Handlers
  const handleAddToCart = (
    dish: Dish,
    quantity: number,
    modifiers: DishModifier[],
    note?: string,
  ) => {
    if (!dish.available) {
      showToast(`${dish.name} está agotado actualmente`);
      return;
    }
    const cleanNote = note?.trim() || undefined;
    const modCost = modifiers.reduce((s, m) => s + m.priceDelta, 0);
    const unitPrice = dish.price + modCost;
    const modKey = modifiers
      .map((m) => m.id)
      .sort()
      .join(',');

    setCart((prev) => {
      const existing = prev.find(
        (c) =>
          c.dishId === dish.id &&
          (c.note || '') === (cleanNote || '') &&
          c.selectedModifiers
            .map((m) => m.id)
            .sort()
            .join(',') === modKey,
      );
      if (existing) {
        return prev.map((c) =>
          c.cartItemId === existing.cartItemId
            ? { ...c, quantity: c.quantity + quantity }
            : c,
        );
      }
      return [
        ...prev,
        {
          cartItemId: `${dish.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          dishId: dish.id,
          name: dish.name,
          image: dish.image,
          unitPrice,
          quantity,
          selectedModifiers: modifiers,
          note: cleanNote,
        },
      ];
    });
    ambientMusic.playPurchaseMelody();
    showToast(`Agregado: ${quantity}x ${dish.name}`);
  };

  const handleUpdateCartQuantity = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.cartItemId === cartItemId
            ? { ...c, quantity: c.quantity + delta }
            : c,
        )
        .filter((c) => c.quantity > 0),
    );
  };

  const handleRemoveCartItem = (cartItemId: string) => {
    setCart((prev) => prev.filter((c) => c.cartItemId !== cartItemId));
  };

  const handleSubmitCartOrder = async () => {
    if (cart.length === 0) return;
    ambientMusic.playPurchaseMelody();

    const newKdsItems: KdsItem[] = cart.map((item) => {
      const dish = dishes.find((d) => d.id === item.dishId);
      const modsText = item.selectedModifiers.map((m) => m.label).join(', ');
      const combinedObs = [modsText, item.note].filter(Boolean).join(' · ') || undefined;
      return {
        id: `kds-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: item.name,
        quantity: item.quantity,
        station: dish?.station ?? 'Estación Caliente',
        subNote: modsText || undefined,
        observation: item.note || combinedObs,
        completed: false,
        unitPrice: item.unitPrice,
      };
    });

    const addedTotal = cart.reduce(
      (s, it) => s + it.unitPrice * it.quantity,
      0,
    );
    const tableObj = tables.find((t) => t.number === activeTableNumber);
    const fallbackProdId = dishes.find((d) => d.backendId != null)?.backendId ?? 1;

    let createdOrder: KitchenOrder | null = null;
    try {
      const backendItems = cart.map((it) => {
        const matchedDish = dishes.find((d) => d.id === it.dishId);
        const obs = [
          ...it.selectedModifiers.map((m) => m.label),
          ...(it.note ? [`NOTA: ${it.note}`] : []),
        ].join(' · ');
        return {
          productoId: matchedDish?.backendId ?? fallbackProdId,
          cantidad: it.quantity,
          observaciones: obs || undefined,
        };
      });

      const saved = await mishikoApi.createPedido({
        mesaId: tableObj?.backendId ?? (parseInt(activeTableNumber, 10) || 4),
        restauranteId: 1,
        solicitudId: crypto.randomUUID().replace(/-/g, '').slice(0, 32),
        nombreCliente: 'Comensal QR',
        observaciones: `Ronda de Mesa #${activeTableNumber}`,
        items: backendItems,
      });

      createdOrder = mapBackendPedidoToKitchenOrder(saved, dishes);
      syncMenuAndTables();
      refreshDinerCuenta();
    } catch (err: any) {
      showToast(err?.message || 'Pedido enviado en modo local');
    }

    const nextCodeNum = 86 + orders.length;
    const finalOrder: KitchenOrder = createdOrder ?? {
      id: `#ORD-2026-0${nextCodeNum}`,
      shortCode: `#0${nextCodeNum}`,
      ticketControl: `#TK-0${nextCodeNum}-2026`,
      tableNumber: activeTableNumber,
      tableLabel: tableObj?.label ?? `Mesa ${activeTableNumber}`,
      zone: tableObj?.zone ?? 'Salón Principal',
      dinerName: 'Comensal QR',
      waiterName: 'Carlos V.',
      createdAtLabel: 'Ahora mismo',
      minutesAgo: 0,
      step: 1,
      verificationId: `VERIF-M${activeTableNumber}-${8900 + nextCodeNum}`,
      items: newKdsItems,
    };

    setOrders((prev) => [
      finalOrder,
      ...prev.filter((o) => o.id !== finalOrder.id),
    ]);
    setTables((prev) =>
      prev.map((t) =>
        t.number === activeTableNumber
          ? {
              ...t,
              status: 'ocupada',
              activeTotal: t.activeTotal + addedTotal,
              activeMinutes: t.activeMinutes || 1,
            }
          : t,
      ),
    );
    setAlerts((prev) => [
      {
        id: `al-${Date.now()}`,
        title: `Comanda ${finalOrder.shortCode} recibida en cocina`,
        detail: `${newKdsItems.length} platos enviados a cocina para Mesa #${activeTableNumber}.`,
        time: 'Ahora',
        unread: true,
      },
      ...prev,
    ]);
    setCart([]);
    setDinerTab('pedido');
    showToast(`Comanda ${finalOrder.shortCode} enviada a Cocina KDS`);

    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('mishiko_kds_sync');
        bc.postMessage({ type: 'NEW_ORDER', order: finalOrder });
        bc.close();
      }
    } catch (_) {}
  };

  const handleRepeatVisit = (visit: PastVisit) => {
    const matchedDishes = dishes.filter(
      (d) => visit.dishIds.includes(d.id) && d.available,
    );
    if (matchedDishes.length === 0) {
      showToast('Los platillos de esta visita están agotados actualmente.');
      return;
    }
    matchedDishes.forEach((dish) => handleAddToCart(dish, 1, []));
    setDinerTab('menu');
    showToast(`Platillos de ${visit.tableLabel} agregados a tu bandeja`);
  };

  const handleToggleWaitlist = (dishId: string) => {
    setWaitlistDishIds((prev) =>
      prev.includes(dishId)
        ? prev.filter((id) => id !== dishId)
        : [...prev, dishId],
    );
    showToast('Preferencia de aviso actualizada');
  };

  // KDS Handlers
  const handleToggleKdsItemDone = (orderId: string, itemId: string) => {
    setOrders((prev) =>
      prev.map((ord) =>
        ord.id === orderId
          ? {
              ...ord,
              items: ord.items.map((it) =>
                it.id === itemId ? { ...it, completed: !it.completed } : it,
              ),
            }
          : ord,
      ),
    );
  };

  const handleAdvanceOrderStep = async (
    orderId: string,
    nextStep: KitchenOrder['step'],
  ) => {
    const target = orders.find((o) => o.id === orderId);
    if (target?.backendId) {
      try {
        await mishikoApi.updatePedidoEstado(
          target.backendId,
          mapStepToEstado(nextStep),
          `Avance desde KDS por ${operatorBadge.name}`,
        );
      } catch (err: any) {
        showToast(err?.message || 'Inicia sesión para actualizar pedidos en el servidor');
        return;
      }
    }

    setOrders((prev) =>
      prev.map((ord) => (ord.id === orderId ? { ...ord, step: nextStep } : ord)),
    );
    const stepText =
      nextStep === 2
        ? 'Confirmado por Cocina'
        : nextStep === 3
          ? 'En Preparación'
          : nextStep === 4
            ? 'Listo en Pase'
            : 'Entregado en Mesa';
    showToast(`Comanda actualizada: ${stepText}`);
    refreshDinerCuenta();
    refreshAdminOperations();
  };

  const handleRejectOrder = async (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (target?.backendId) {
      try {
        await mishikoApi.updatePedidoEstado(target.backendId, 'CANCELADO', 'Cancelado desde KDS');
      } catch (err: any) {
        showToast(err?.message || 'Inicia sesión para cancelar pedidos en el servidor');
        return;
      }
    }
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    showToast('Comanda cancelada del tablero KDS');
    refreshAdminOperations();
  };

  // Catalog Handlers (persisted in BD when authenticated)
  const handleToggleDishAvailability = async (dishId: string) => {
    const target = dishes.find((d) => d.id === dishId);
    if (!target) return;
    const nextAvail = !target.available;
    if (target.backendId && authSession?.token) {
      try {
        await mishikoApi.updateAdminProducto(target.backendId, { disponible: nextAvail });
      } catch (err: any) {
        showToast(err?.message || 'No se pudo actualizar disponibilidad en BD');
        return;
      }
    }
    setDishes((prev) =>
      prev.map((d) => (d.id === dishId ? { ...d, available: nextAvail } : d)),
    );
    showToast('Disponibilidad actualizada en Menú QR');
  };

  const handleUpdateDishStock = async (dishId: string, stockPorciones: number | null) => {
    const target = dishes.find((d) => d.id === dishId);
    if (!target) return;
    if (target.backendId && authSession?.token) {
      try {
        await mishikoApi.updateAdminProducto(target.backendId, {
          stockPorciones: stockPorciones === null ? '' : stockPorciones,
        });
      } catch (err: any) {
        showToast(err?.message || 'No se pudo guardar el stock');
        return;
      }
    }
    setDishes((prev) =>
      prev.map((d) =>
        d.id === dishId
          ? {
              ...d,
              stockPorciones,
              available: stockPorciones === 0 ? false : stockPorciones != null && stockPorciones > 0 ? true : d.available,
            }
          : d,
      ),
    );
    showToast(
      stockPorciones === null
        ? `${target.name}: stock ilimitado`
        : `${target.name}: ${stockPorciones} porciones disponibles`,
    );
  };

  const handleAddDish = async (dish: Dish) => {
    let created = dish;
    if (authSession?.token) {
      try {
        const res: any = await mishikoApi.createAdminProducto({
          restauranteId: 1,
          categoriaId: dish.categoryId ?? 2,
          nombre: dish.name,
          descripcion: dish.description,
          precio: dish.price,
          costo: dish.cost,
          stockPorciones: dish.stockPorciones ?? null,
          estacion: dish.station,
          disponible: dish.available,
        });
        created = { ...dish, backendId: res.id, categoryId: res.categoriaId };
      } catch (err: any) {
        showToast(err?.message || 'Guardado solo localmente');
      }
    }
    setDishes((prev) => [created, ...prev]);
    showToast(`${created.name} publicado en Menú QR`);
  };

  // Table & Caja Handlers
  const handleReleaseTable = (tableId: string) => {
    setTables((prev) =>
      prev.map((t) =>
        t.id === tableId
          ? { ...t, status: 'libre', activeTotal: 0, activeMinutes: 0, note: undefined }
          : t,
      ),
    );
    showToast('Mesa liberada y sesión QR cerrada');
  };

  const handleSelectActiveDinerTable = (tableNumber: string) => {
    setActiveTableNumber(tableNumber);
    setMichiGreeting(
      `¡Miau! Bienvenido a Mesa #${tableNumber}. ¿Qué vamos a disfrutar hoy?`,
    );
    setWorkspaceMode('diner');
    setDinerTab('menu');
    showToast(`Vista Comensal cambiada a Mesa #${tableNumber}`);
  };

  const handleCallWaiter = async () => {
    const num = parseInt(activeTableNumber, 10) || 4;
    try {
      await mishikoApi.llamarMozo(num, `Asistencia solicitada en Mesa #${activeTableNumber}`);
    } catch {
      // Ignore network fallback
    }
    showToast(`Mozo notificado para Mesa #${activeTableNumber}`);
  };

  const handleRequestTablePayment = async (payload: {
    metodoPago: string;
    propina: number;
    tipoComprobante: string;
    documentoCliente?: string;
    razonSocialCliente?: string;
  }) => {
    const num = parseInt(activeTableNumber, 10) || 4;
    try {
      const updated = await mishikoApi.solicitarPagoMesa(num, payload);
      setCuentaMesa(updated);
      setTables((prev) =>
        prev.map((t) => (t.number === activeTableNumber ? { ...t, status: 'cuenta' } : t)),
      );
      showToast(`Solicitud de cuenta (${payload.metodoPago}) enviada a Caja`);
    } catch (err: any) {
      showToast(err?.message || 'No hay consumos abiertos en el servidor para esta mesa');
    }
  };

  const handleConfirmTablePayment = async (
    mesaNumero: number,
    payload: {
      metodoPago: string;
      montoRecibido?: number;
      propina: number;
      tipoComprobante: string;
      documentoCliente?: string;
      razonSocialCliente?: string;
    },
  ) => {
    try {
      const res = await mishikoApi.registrarPagoMesa(mesaNumero, payload);
      const tableCode = String(mesaNumero).padStart(2, '0');
      setTables((prev) =>
        prev.map((t) =>
          t.number === tableCode
            ? { ...t, status: 'libre', activeTotal: 0, activeMinutes: 0, note: undefined }
            : t,
        ),
      );
      await Promise.all([refreshAdminOperations(), refreshDinerCuenta()]);
      showToast(
        `Cobro confirmado Mesa #${tableCode}: S/ ${res.totalCobrado.toFixed(2)} (${res.metodoPago})`,
      );
      return res;
    } catch (err: any) {
      showToast(err?.message || 'Error al registrar el cobro en caja');
      return null;
    }
  };

  // Michi Handlers
  const handleApplyGestureToMenu = (gesture: MichiGesture) => {
    setMichiConfig((prev) => ({ ...prev, activeGestureId: gesture.id }));
    setMichiGreeting(gesture.speechLine);
    setDinerTab('menu');
    showToast(`Gesto "${gesture.title}" aplicado al Menú en Vivo`);
  };

  const handleAddParsedItemsToCart = (
    items: { dish: Dish; quantity: number; modifiers: DishModifier[] }[],
  ) => {
    items.forEach((item) =>
      handleAddToCart(item.dish, item.quantity, item.modifiers),
    );
    showToast(`${items.length} ítems de voz agregados a tu bandeja`);
  };

  const openMichiTab = (view: 'voz' | 'apariencia' | 'gestos') => {
    setMichiSubView(view);
    setWorkspaceMode('diner');
    setDinerTab('michi');
  };

  const ADMIN_NAV: { key: AdminTab; label: string; icon: React.ReactNode }[] = [
    { key: 'kds', label: 'Cocina KDS', icon: <ChefHat className="w-4 h-4" /> },
    { key: 'caja', label: 'Caja & Cierre', icon: <Banknote className="w-4 h-4" /> },
    { key: 'catalogo', label: 'Catálogo & Menú', icon: <Utensils className="w-4 h-4" /> },
    { key: 'mesas', label: 'Mesas & QR', icon: <QrCode className="w-4 h-4" /> },
    { key: 'acceso', label: 'Acceso Turno', icon: <KeyRound className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-[100dvh] w-full flex flex-col bg-[var(--mishiko-canvas)] text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors">
      {/* DINER WORKSPACE */}
      {workspaceMode === 'diner' ? (
        <>
          {/* Row 1: Apple Global Nav (True Black 44px) */}
          <header className="sticky top-0 z-40 safe-top-bar">
            <div className="w-full bg-black text-white min-h-[44px] fluid-shell-pad flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setDinerTab('menu')}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 my-1 px-2.5 py-1 rounded-full bg-white hover:opacity-90 transition-opacity"
              >
                <img
                  src="./assets/logo.png"
                  alt="MISHIKO - Smart Dining & Michi"
                  className="h-6 sm:h-7 w-auto object-contain"
                />
              </button>

              <nav
                className="hidden md:flex items-center gap-6 lg:gap-8 text-xs font-normal tracking-[-0.01em] flex-wrap"
                aria-label="Navegación principal"
              >
                <button
                  type="button"
                  aria-current={dinerTab === 'menu' ? 'page' : undefined}
                  onClick={() => setDinerTab('menu')}
                  className={`min-h-[44px] inline-flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    dinerTab === 'menu'
                      ? 'border-[#F59E0B] text-white font-semibold'
                      : 'border-transparent text-white/80 hover:text-white'
                  }`}
                >
                  Menú
                </button>
                <button
                  type="button"
                  aria-current={dinerTab === 'pedido' ? 'page' : undefined}
                  onClick={() => setDinerTab('pedido')}
                  className={`min-h-[44px] inline-flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    dinerTab === 'pedido'
                      ? 'border-[#F59E0B] text-white font-semibold'
                      : 'border-transparent text-white/80 hover:text-white'
                  }`}
                >
                  Mi Pedido
                </button>
                <button
                  type="button"
                  aria-current={dinerTab === 'michi' ? 'page' : undefined}
                  onClick={() => openMichiTab('voz')}
                  className={`min-h-[44px] inline-flex items-center border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    dinerTab === 'michi'
                      ? 'border-[#F59E0B] text-white font-semibold'
                      : 'border-transparent text-white/80 hover:text-white'
                  }`}
                >
                  {michiConfig.name} AI
                </button>
              </nav>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-[8px] bg-[#1D1D1F] text-white/90 text-xs tabular-nums whitespace-nowrap">
                  Mesa #{activeTableNumber}
                </span>
                {canFullscreen && (
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Ver en pantalla completa'}
                    title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-[#1D1D1F] text-white/90 hover:text-white transition-colors shrink-0"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Apple Sub-Nav Frosted (52px) */}
            <div className="w-full min-h-[52px] bg-[#F5F5F7]/80 dark:bg-[#191614]/80 apple-frosted border-b border-black/[0.08] dark:border-white/[0.08] fluid-shell-pad py-1.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-baseline gap-3 min-w-0">
                <span className="text-[19px] sm:text-[21px] font-semibold tracking-[-0.012em] text-[#1D1D1F] dark:text-white truncate">
                  {dinerTab === 'menu'
                    ? 'Carta MISHIKO'
                    : dinerTab === 'pedido'
                      ? 'Mi Comanda'
                      : `${michiConfig.name} AI`}
                </span>
                <span className="hidden sm:inline text-xs text-[#6E6E73] dark:text-[#A1A1A6] truncate">
                  {branch}
                </span>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="hidden lg:block">
                  <ThemeSelector theme={themeMode} onChange={handleChangeTheme} compact />
                </div>
                {cartCount > 0 && dinerTab !== 'pedido' && (
                  <button
                    type="button"
                    onClick={() => setDinerTab('pedido')}
                    className="hidden sm:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white dark:bg-[#272729] border border-black/[0.08] dark:border-white/[0.12] text-xs font-semibold text-[#1D1D1F] dark:text-white min-h-[36px] whitespace-nowrap"
                  >
                    <ReceiptText className="w-3.5 h-3.5 text-[#9E3304] dark:text-amber-400" aria-hidden="true" />
                    <span className="tabular-nums">Bandeja ({cartCount})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleMusic}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold min-h-[36px] whitespace-nowrap shrink-0 border transition-colors ${
                    isMusicOn
                      ? 'bg-amber-100 dark:bg-amber-950/60 text-[#9E3304] dark:text-amber-300 border-amber-300 dark:border-amber-700'
                      : 'bg-white dark:bg-[#272729] border-black/[0.08] dark:border-white/[0.12] text-[#1D1D1F] dark:text-white'
                  }`}
                  title={isMusicOn ? 'Pausar música ambiental' : 'Activar música japonesa al comprar'}
                >
                  <Music className={`w-3.5 h-3.5 ${isMusicOn ? 'animate-pulse text-[#9E3304] dark:text-amber-400' : 'text-stone-500'}`} aria-hidden="true" />
                  <span className="hidden sm:inline">{isMusicOn ? 'Música ON' : 'Música'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDinerTab('pedido')}
                  className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-white dark:bg-[#272729] border border-black/[0.08] dark:border-white/[0.12] text-[#1D1D1F] dark:text-white shrink-0"
                  title="Ver notificaciones y estado de pedido"
                  aria-label="Notificaciones"
                >
                  <Bell className="w-4 h-4 text-[#9E3304] dark:text-amber-400" aria-hidden="true" />
                  {unreadAlertsCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#9E3304] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadAlertsCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsAccountModalOpen(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold min-h-[36px] whitespace-nowrap shrink-0 border transition-colors ${
                    dinerUser
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700/50'
                      : 'bg-white dark:bg-[#272729] border-black/[0.08] dark:border-white/[0.12] text-[#1D1D1F] dark:text-white'
                  }`}
                  title={dinerUser ? `Cuenta: ${dinerUser.name}` : 'Crear cuenta o Iniciar sesión'}
                >
                  <User className="w-3.5 h-3.5 text-[#9E3304] dark:text-amber-400" aria-hidden="true" />
                  {dinerUser ? (
                    <span className="max-w-[110px] truncate">{dinerUser.name.split(' ')[0]} · {dinerUser.points} pts</span>
                  ) : (
                    <span>Crear Cuenta</span>
                  )}
                </button>
                {dinerTab !== 'michi' && (
                  <button
                    type="button"
                    onClick={() => openMichiTab('voz')}
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#9E3304] hover:bg-[#822802] text-white text-xs sm:text-sm font-normal min-h-[36px] whitespace-nowrap shrink-0 transition-colors"
                  >
                    <PawPrint className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hablar con {michiConfig.name}</span>
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Active Diner Screen */}
          <main className="flex-1 w-full min-w-0 flex flex-col">
            {dinerTab === 'menu' && (
              <DinerMenuScreen
                dishes={dishes}
                cart={cart}
                tableNumber={activeTableNumber}
                isNightMode={isNightMode}
                themeMode={themeMode}
                onChangeTheme={handleChangeTheme}
                michiConfig={michiConfig}
                michiGreeting={michiGreeting}
                waitlistDishIds={waitlistDishIds}
                onToggleWaitlist={handleToggleWaitlist}
                onAddToCart={handleAddToCart}
                onUpdateCartQuantity={handleUpdateCartQuantity}
                onRemoveCartItem={handleRemoveCartItem}
                onSubmitCartOrder={handleSubmitCartOrder}
                onOpenMichiVoice={() => openMichiTab('voz')}
                onGoToOrder={() => setDinerTab('pedido')}
              />
            )}

            {dinerTab === 'pedido' && (
              <DinerOrderScreen
                activeOrder={activeDinerOrder}
                cuentaMesa={cuentaMesa}
                tableNumber={activeTableNumber}
                pastVisits={PAST_VISITS}
                alerts={alerts}
                dishes={dishes}
                onRepeatVisit={handleRepeatVisit}
                onCallWaiter={handleCallWaiter}
                onRequestPayment={handleRequestTablePayment}
                onMarkAlertsRead={() =>
                  setAlerts((prev) => prev.map((a) => ({ ...a, unread: false })))
                }
                onGoToMenu={() => setDinerTab('menu')}
              />
            )}

            {dinerTab === 'michi' && (
              <MichiHubScreen
                dishes={dishes}
                tableNumber={activeTableNumber}
                dinerName={dinerUser?.name}
                config={michiConfig}
                initialSubView={michiSubView}
                activeOrder={activeDinerOrder}
                onUpdateConfig={setMichiConfig}
                onApplyGestureToMenu={handleApplyGestureToMenu}
                onAddParsedItemsToCart={handleAddParsedItemsToCart}
                onGoToOrder={() => setDinerTab('pedido')}
              />
            )}
          </main>

          <footer className="hidden md:flex items-center justify-between fluid-shell-pad py-4 border-t border-black/[0.06] dark:border-white/[0.08] text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
            <span>
              MISHIKO Bistro · Mesa #{activeTableNumber}
              {boot.tableLockedByQr ? ' (Vinculada por QR)' : ''}
            </span>
            <a
              href="#admin"
              onClick={(e) => {
                e.preventDefault();
                window.location.hash = 'admin';
                setWorkspaceMode('admin');
              }}
              className="hover:underline"
            >
              Acceso Personal
            </a>
          </footer>

          {/* Mobile Bottom Tab Bar (Menú · Mi Pedido · Michi) */}
          <nav
            aria-label="Navegación móvil"
            className="md:hidden fixed bottom-0 left-0 right-0 z-40 min-h-16 safe-bottom-bar bg-[#F5F5F7]/90 dark:bg-[#191614]/90 apple-frosted border-t border-black/[0.08] dark:border-white/[0.08] grid grid-cols-3 items-center"
          >
            <button
              type="button"
              aria-current={dinerTab === 'menu' ? 'page' : undefined}
              onClick={() => setDinerTab('menu')}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1.5 text-[11px] ${
                dinerTab === 'menu'
                  ? 'font-semibold text-[#9E3304] dark:text-amber-400'
                  : 'font-normal text-[#6E6E73] dark:text-[#A1A1A6]'
              }`}
            >
              <Utensils className="w-5 h-5 mb-0.5" aria-hidden="true" />
              <span>Menú</span>
            </button>
            <button
              type="button"
              aria-current={dinerTab === 'pedido' ? 'page' : undefined}
              onClick={() => setDinerTab('pedido')}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1.5 text-[11px] ${
                dinerTab === 'pedido'
                  ? 'font-semibold text-[#9E3304] dark:text-amber-400'
                  : 'font-normal text-[#6E6E73] dark:text-[#A1A1A6]'
              }`}
            >
              <ReceiptText className="w-5 h-5 mb-0.5" aria-hidden="true" />
              <span>Mi Pedido</span>
            </button>
            <button
              type="button"
              aria-current={dinerTab === 'michi' ? 'page' : undefined}
              onClick={() => openMichiTab('voz')}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1.5 text-[11px] ${
                dinerTab === 'michi'
                  ? 'font-semibold text-[#9E3304] dark:text-amber-400'
                  : 'font-normal text-[#6E6E73] dark:text-[#A1A6]'
              }`}
            >
              <PawPrint className="w-5 h-5 mb-0.5" aria-hidden="true" />
              <span>{michiConfig.name}</span>
            </button>
          </nav>
        </>
      ) : !authSession ? (
        /* PROTECTED ADMIN AUTH GATE */
        <div className="min-h-[100dvh] w-full bg-[#F5F5F7] dark:bg-[#12100E] fluid-shell-pad py-10">
          <Suspense
            fallback={
              <div className="py-20 text-center text-sm text-stone-500">
                Cargando portal de acceso...
              </div>
            }
          >
            <AdminTerminalLoginView
              currentSession={null}
              onAuthenticated={(session, profile) => {
                setAuthSession(session);
                setOperatorBadge(profile);
                if (session.rol === 'COCINA') setAdminTab('kds');
                showToast(`Sesión iniciada: ${profile.name} (${session.rol})`);
              }}
              onLogout={() => {
                saveAuthSession(null);
                setAuthSession(null);
              }}
              onBackToDiner={() => {
                window.location.hash = '';
                setWorkspaceMode('diner');
              }}
            />
          </Suspense>
        </div>
      ) : (
        /* ADMIN & OPERATIONS SMART DINING OS WORKSPACE */
        <div className="min-h-[100dvh] w-full flex flex-col lg:flex-row bg-[#F5F5F7] dark:bg-[#12100E]">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:flex lg:w-64 xl:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-[#191614] border-r border-black/[0.08] dark:border-white/[0.08] p-6 justify-between">
            <div className="space-y-6">
              <div className="flex items-center px-1">
                <img
                  src="./assets/logo.png"
                  alt="MISHIKO - Operación & KDS"
                  className="h-9 w-auto object-contain"
                />
              </div>

              <div className="space-y-1">
                <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-[#6E6E73] dark:text-[#A1A1A6]">
                  OPERACIÓN & SISTEMA
                </div>
                {ADMIN_NAV.map((item) => {
                  const active = adminTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setAdminTab(item.key)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-xs font-semibold transition-colors min-h-[42px] whitespace-nowrap ${
                        active
                          ? 'bg-[#9E3304] text-white'
                          : 'text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#272729]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[18px] bg-[#F5F5F7] dark:bg-[#252220] border border-black/[0.08] dark:border-white/[0.08] p-4 space-y-1">
              <div className="text-xs font-semibold text-[#1D1D1F] dark:text-white">
                Servicio en Vivo
              </div>
              <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] tabular-nums">
                {tables.filter((t) => t.status === 'ocupada').length} Mesas Activas · KDS Sincronizado
              </div>
            </div>
          </aside>

          {/* Main Admin Area */}
          <div className="flex-1 lg:pl-64 xl:pl-72 flex flex-col min-w-0 w-full">
            {/* Admin Top Bar (Frosted) */}
            <header className="sticky top-0 z-30 min-h-[52px] safe-top-bar bg-[#F5F5F7]/80 dark:bg-[#191614]/80 apple-frosted border-b border-black/[0.08] dark:border-white/[0.08] fluid-shell-pad py-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#272729] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold max-w-full">
                  <Store className="w-3.5 h-3.5 text-[#9E3304] dark:text-amber-400 shrink-0" aria-hidden="true" />
                  <select
                    aria-label="Seleccionar sucursal"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="bg-transparent focus:outline-none text-[#1D1D1F] dark:text-white min-w-0 max-w-[180px] sm:max-w-none"
                  >
                    <option value="Mishiko Bistro - Miraflores">
                      Mishiko Bistro - Miraflores
                    </option>
                    <option value="Sucursal Principal - Polanco">
                      Sucursal Principal - Polanco
                    </option>
                  </select>
                </div>
                <span className="hidden sm:inline text-xs text-[#6E6E73] dark:text-[#A1A1A6] truncate">
                  {operatorBadge.name} · {operatorBadge.roleTitle}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <ThemeSelector theme={themeMode} onChange={handleChangeTheme} compact />
                {canFullscreen && (
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Ver en pantalla completa'}
                    title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-white dark:bg-[#272729] text-[#1D1D1F] dark:text-white hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors shrink-0"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    window.location.hash = '';
                    setWorkspaceMode('diner');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#9E3304] hover:bg-[#822802] text-white text-xs font-normal min-h-[40px] whitespace-nowrap shrink-0"
                >
                  <QrCode className="w-4 h-4" aria-hidden="true" />
                  <span>Vista Comensal QR</span>
                </button>
              </div>
            </header>

            {/* Mobile Admin Horizontal Tabs */}
            <div className="lg:hidden fluid-shell-pad py-2.5 bg-white dark:bg-[#191614] border-b border-black/[0.08] dark:border-white/[0.08] flex items-center gap-2 overflow-x-auto no-scrollbar">
              {ADMIN_NAV.map((item) => {
                const active = adminTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setAdminTab(item.key)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 min-h-[40px] ${
                      active
                        ? 'bg-[#9E3304] text-white'
                        : 'bg-[#F5F5F7] dark:bg-[#272729] text-[#1D1D1F] dark:text-[#F5F5F7]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <main className="flex-1 fluid-shell-pad py-6 sm:py-8 w-full min-w-0">
              <Suspense
                fallback={
                  <div className="py-16 text-center text-sm text-stone-500">
                    Cargando módulo operativo...
                  </div>
                }
              >
                {adminTab === 'kds' && (
                  <AdminKdsView
                    orders={orders}
                    outOfStockCount={outOfStockCount}
                    onToggleItemDone={handleToggleKdsItemDone}
                    onAdvanceOrderStep={handleAdvanceOrderStep}
                    onRejectOrder={handleRejectOrder}
                  />
                )}

                {adminTab === 'caja' && (
                  <AdminCajaView
                    resumen={resumenCaja}
                    loading={cajaLoading}
                    onRefresh={refreshAdminOperations}
                    onConfirmTablePayment={handleConfirmTablePayment}
                  />
                )}

                {adminTab === 'catalogo' && (
                  <AdminCatalogView
                    dishes={dishes}
                    onToggleAvailability={handleToggleDishAvailability}
                    onUpdateStock={handleUpdateDishStock}
                    onAddDish={handleAddDish}
                  />
                )}

                {adminTab === 'mesas' && (
                  <AdminTablesView
                    tables={tables}
                    orders={orders}
                    activeTableNumber={activeTableNumber}
                    onSelectActiveDinerTable={handleSelectActiveDinerTable}
                    onReleaseTable={handleReleaseTable}
                  />
                )}

                {adminTab === 'acceso' && (
                  <AdminTerminalLoginView
                    currentSession={authSession}
                    onAuthenticated={(session, profile) => {
                      setAuthSession(session);
                      setOperatorBadge(profile);
                      showToast(`Sesión iniciada: ${profile.name} (${session.rol})`);
                    }}
                    onLogout={() => {
                      saveAuthSession(null);
                      setAuthSession(null);
                      showToast('Sesión cerrada');
                    }}
                  />
                )}
              </Suspense>
            </main>
          </div>
        </div>
      )}

      {/* Modal de Cuenta de Comensal */}
      <DinerAccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        currentUser={dinerUser}
        onLogin={handleDinerLogin}
        onLogout={handleDinerLogout}
        onRedeemReward={(rewardTitle, pointsCost) => {
          showToast(`🎁 Canjeado: ${rewardTitle} (-${pointsCost} pts)`);
        }}
        tableNumber={activeTableNumber}
      />

      {/* Non-blocking Live Toast Feedback con Branding MISHIKO */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-4 right-4 sm:bottom-auto sm:top-[7rem] sm:left-auto sm:right-4 z-50 flex items-start gap-3 p-3.5 pr-5 rounded-[18px] bg-[#1D1D1F]/95 text-white border border-amber-500/40 shadow-2xl apple-frosted sm:max-w-sm"
        >
          <div className="w-8 h-8 rounded-[10px] bg-[#9E3304]/25 border border-[#9E3304]/40 flex items-center justify-center shrink-0">
            <img src="./assets/logo.png" alt="MISHIKO" className="w-5 h-5 object-contain" />
          </div>
          <div className="space-y-0.5">
            <div className="text-[11px] font-semibold tracking-wider text-amber-400 flex items-center gap-1.5">
              <span>MISHIKO Notificación</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            </div>
            <div className="text-xs font-normal text-stone-200 leading-snug">
              {toastMessage}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [hashRoute, setHashRoute] = useState(() =>
    typeof window !== 'undefined' ? window.location.hash.startsWith('#pago') : false
  );

  useEffect(() => {
    const onHash = () => setHashRoute(window.location.hash.startsWith('#pago'));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return hashRoute ? <YapePaymentScreen /> : <MainApp />;
}
