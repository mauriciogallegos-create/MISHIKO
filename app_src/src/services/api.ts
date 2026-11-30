import {
  ArqueoCajaBackend,
  AuthSession,
  BackendPedido,
  CuentaMesaBackend,
} from '../types/mishiko';

const TOKEN_STORAGE_KEY = 'mishiko_staff_jwt';
const USER_STORAGE_KEY = 'mishiko_staff_user';

export function getSavedAuthSession(): AuthSession | null {
  try {
    const token = window.sessionStorage.getItem(TOKEN_STORAGE_KEY) || window.localStorage.getItem(TOKEN_STORAGE_KEY);
    const rawUser = window.sessionStorage.getItem(USER_STORAGE_KEY) || window.localStorage.getItem(USER_STORAGE_KEY);
    if (!token || !rawUser) return null;
    const parsed = JSON.parse(rawUser);
    return { token, ...parsed } as AuthSession;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession | null): void {
  try {
    if (!session) {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      window.sessionStorage.removeItem(USER_STORAGE_KEY);
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(USER_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, session.token);
    window.sessionStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({
        email: session.email,
        nombre: session.nombre,
        apellido: session.apellido,
        rol: session.rol,
      }),
    );
  } catch {
    // Ignore storage restriction
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (options.auth) {
    const session = getSavedAuthSession();
    if (session?.token) {
      headers.set('Authorization', `Bearer ${session.token}`);
    }
  }
  const response = await fetch(path, { ...options, headers });
  if (!response.ok) {
    let message = `Error HTTP ${response.status}`;
    try {
      const errBody = await response.json();
      message = errBody.message || errBody.error || message;
    } catch {
      // Ignore parse failure
    }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export interface BackendMenuResponse {
  restaurante: { id: number; nombre: string; direccion?: string };
  categorias: { id: number; nombre: string; ordenDisplay?: number }[];
  productos: {
    id: number;
    nombre: string;
    descripcion?: string;
    precio: number;
    costo?: number;
    imagenUrl?: string;
    disponible: boolean;
    stockPorciones?: number | null;
    estacion?: string;
    tiempoPreparacion?: number;
    alergenos?: string;
    categoriaId?: number;
    categoriaNombre?: string;
  }[];
}

export interface BackendMesaResponse {
  id: number;
  numero: number;
  descripcion?: string;
  capacidad: number;
  disponible: boolean;
  qrUrl?: string;
}

export const mishikoApi = {
  login(email: string, password: string): Promise<AuthSession> {
    return apiRequest<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  fetchMenu(restauranteId = 1): Promise<BackendMenuResponse> {
    return apiRequest<BackendMenuResponse>(`/api/menu?restauranteId=${restauranteId}`);
  },

  fetchMesas(restauranteId = 1): Promise<BackendMesaResponse[]> {
    return apiRequest<BackendMesaResponse[]>(`/api/mesas?restauranteId=${restauranteId}`);
  },

  createPedido(payload: {
    mesaId: number;
    restauranteId: number;
    solicitudId?: string;
    nombreCliente?: string;
    observaciones?: string;
    items: { productoId: number; cantidad: number; observaciones?: string }[];
  }): Promise<BackendPedido> {
    return apiRequest<BackendPedido>('/api/pedidos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  fetchCocinaPedidos(): Promise<BackendPedido[]> {
    return apiRequest<BackendPedido[]>('/api/cocina/pedidos', { auth: true });
  },

  updatePedidoEstado(pedidoId: number, estado: string, observacion?: string): Promise<BackendPedido> {
    return apiRequest<BackendPedido>(`/api/pedidos/${pedidoId}/estado`, {
      method: 'PUT',
      auth: true,
      body: JSON.stringify({ estado, observacion }),
    });
  },

  createAdminProducto(payload: Record<string, unknown>) {
    return apiRequest('/api/admin/productos', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    });
  },

  updateAdminProducto(id: number, payload: Record<string, unknown>) {
    return apiRequest(`/api/admin/productos/${id}`, {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(payload),
    });
  },

  fetchCuentaMesa(mesaNumero: number, restauranteId = 1): Promise<CuentaMesaBackend> {
    return apiRequest<CuentaMesaBackend>(`/api/caja/cuenta/mesa/${mesaNumero}?restauranteId=${restauranteId}`);
  },

  solicitarPagoMesa(
    mesaNumero: number,
    payload: {
      metodoPago: string;
      propina: number;
      tipoComprobante: string;
      documentoCliente?: string;
      razonSocialCliente?: string;
      restauranteId?: number;
    },
  ): Promise<CuentaMesaBackend> {
    return apiRequest<CuentaMesaBackend>(`/api/caja/mesa/${mesaNumero}/solicitar-pago`, {
      method: 'POST',
      body: JSON.stringify({ restauranteId: 1, ...payload }),
    });
  },

  registrarPagoMesa(
    mesaNumero: number,
    payload: {
      metodoPago: string;
      montoRecibido?: number;
      propina: number;
      tipoComprobante: string;
      documentoCliente?: string;
      razonSocialCliente?: string;
      restauranteId?: number;
    },
  ) {
    return apiRequest<{
      mesaNumero: number;
      pedidosCerrados: number;
      totalCobrado: number;
      vuelto: number;
      metodoPago: string;
    }>(`/api/caja/mesa/${mesaNumero}/pagar`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ restauranteId: 1, ...payload }),
    });
  },

  fetchResumenCaja(restauranteId = 1): Promise<ArqueoCajaBackend> {
    return apiRequest<ArqueoCajaBackend>(`/api/admin/caja/resumen?restauranteId=${restauranteId}`, {
      auth: true,
    });
  },

  llamarMozo(mesaNumero: number, motivo?: string) {
    return apiRequest(`/api/mesas/${mesaNumero}/llamar-mozo?restauranteId=1`, {
      method: 'POST',
      body: JSON.stringify({ motivo: motivo || 'Asistencia en mesa' }),
    });
  },
};
