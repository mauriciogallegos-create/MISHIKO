import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  Clock,
  Flame,
  Mic,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Utensils,
  Wine,
} from 'lucide-react';
import { CartItem, Dish, DishCategory, DishModifier, MichiConfig, ThemeMode } from '../types/mishiko';
import { DishImage } from './DishImage';
import { MichiAvatar } from './MichiAvatar';
import { ThemeSelector } from './ThemeSelector';
import { SplitText } from './reactbits/SplitText';
import { AmbientCanvas } from './reactbits/AmbientCanvas';

interface DinerMenuScreenProps {
  dishes: Dish[];
  cart: CartItem[];
  tableNumber: string;
  isNightMode: boolean;
  themeMode: ThemeMode;
  onChangeTheme: (next: ThemeMode) => void;
  michiConfig: MichiConfig;
  michiGreeting: string;
  waitlistDishIds: string[];
  onToggleWaitlist: (dishId: string) => void;
  onAddToCart: (dish: Dish, quantity: number, modifiers: DishModifier[], note?: string) => void;
  onUpdateCartQuantity: (cartItemId: string, delta: number) => void;
  onRemoveCartItem: (cartItemId: string) => void;
  onSubmitCartOrder: () => void;
  onOpenMichiVoice: () => void;
  onGoToOrder: () => void;
}

const CATEGORIES: DishCategory[] = [
  'Todos',
  'Especialidades',
  'Hamburguesas',
  'Nikkei & Fusión',
  'Entradas',
  'Bebidas & Cocteles',
  'Postres',
];

export const DinerMenuScreen: React.FC<DinerMenuScreenProps> = ({
  dishes,
  cart,
  tableNumber,
  isNightMode,
  themeMode,
  onChangeTheme,
  michiConfig,
  michiGreeting,
  waitlistDishIds,
  onToggleWaitlist,
  onAddToCart,
  onUpdateCartQuantity,
  onRemoveCartItem,
  onSubmitCartOrder,
  onOpenMichiVoice,
  onGoToOrder,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<DishCategory>('Todos');
  const [selectedModifiers, setSelectedModifiers] = useState<Record<string, string[]>>({
    'dish-smash-doble': [],
  });
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [dishNotes, setDishNotes] = useState<Record<string, string>>({});
  const [michiBubbleOpen, setMichiBubbleOpen] = useState(false);

  const filteredDishes = useMemo(() => {
    return dishes.filter((dish) => {
      const matchesCategory =
        activeCategory === 'Todos' || dish.category === activeCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        dish.name.toLowerCase().includes(q) ||
        dish.description.toLowerCase().includes(q) ||
        dish.category.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [dishes, activeCategory, searchQuery]);

  const nightSpecials = useMemo(
    () => dishes.filter((d) => d.nightSpecial && d.available),
    [dishes],
  );

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (acc, item) => acc + item.unitPrice * item.quantity,
    0,
  );

  const toggleModifier = (dishId: string, modId: string) => {
    setSelectedModifiers((prev) => {
      const current = prev[dishId] ?? [];
      const exists = current.includes(modId);
      return {
        ...prev,
        [dishId]: exists ? current.filter((id) => id !== modId) : [...current, modId],
      };
    });
  };

  const getDishQty = (dishId: string) => quantities[dishId] ?? 1;

  const setDishQty = (dishId: string, next: number) => {
    setQuantities((prev) => ({
      ...prev,
      [dishId]: Math.max(1, Math.min(12, next)),
    }));
  };

  const handleAddDish = (dish: Dish) => {
    if (!dish.available) return;
    const modIds = selectedModifiers[dish.id] ?? [];
    const mods = dish.modifiers.filter((m) => modIds.includes(m.id));
    const qty = getDishQty(dish.id);
    const note = (dishNotes[dish.id] ?? '').trim();
    onAddToCart(dish, qty, mods, note || undefined);
    setQuantities((prev) => ({ ...prev, [dish.id]: 1 }));
    if (note) {
      setDishNotes((prev) => ({ ...prev, [dish.id]: '' }));
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col pb-28 md:pb-12">
      {/* Hero Banner Oficial MISHIKO por Tema (Claro / Negro / Matcha) con animación viva */}
      <section
        className={`relative overflow-hidden w-full border-b transition-colors duration-500 ${
          themeMode === 'negro'
            ? 'bg-[#1D0B11] border-white/[0.08]'
            : themeMode === 'matcha'
              ? 'bg-[#E8ECD6] border-emerald-900/10'
              : 'bg-[#F9EFF2] border-black/[0.06]'
        }`}
      >
        <style>{`
          @keyframes mishikoBannerBreath {
            0%, 100% { transform: scale(1) translateY(0px); }
            50% { transform: scale(1.025) translateY(-3px); }
          }
        `}</style>

        <div className="relative w-full max-w-[1440px] mx-auto">
          <img
            key={themeMode}
            src={
              themeMode === 'negro'
                ? './assets/banners/banner_negro.jpg'
                : themeMode === 'matcha'
                  ? './assets/banners/banner_matcha.jpg'
                  : './assets/banners/banner_claro.jpg'
            }
            alt={`MISHIKO - La carta de Michi (${themeMode})`}
            className="w-full h-[180px] sm:h-[260px] md:h-[320px] lg:h-[360px] object-cover object-center transition-opacity duration-500"
            style={{ animation: 'mishikoBannerBreath 7s ease-in-out infinite' }}
          />

          {/* Selector de Tema interactivo sobre el banner */}
          <div className="absolute top-3 right-3 sm:top-5 sm:right-6 z-20">
            <ThemeSelector theme={themeMode} onChange={onChangeTheme} compact />
          </div>

          {/* Indicador de Mesa en móvil */}
          <div className="sm:hidden absolute bottom-2.5 left-3 z-20 px-2.5 py-1 rounded-full bg-black/70 text-white text-[10px] font-bold backdrop-blur-sm">
            Mesa #{tableNumber} · Carta en vivo
          </div>
        </div>
      </section>

      {/* Edge-to-edge Dark Architectural Michi Showcase Band (Alternating Tile, Zero Card-in-Card Nesting) */}
      <section className="w-full bg-[#1D1D1F] dark:bg-[#252220] text-white fluid-shell-pad py-5 border-b border-white/[0.08]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="shrink-0 apple-product-shadow rounded-full">
              <MichiAvatar config={michiConfig} size="sm" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{michiConfig.name} en Vivo</span>
                <span aria-hidden="true">·</span>
                <span className="text-white/70 font-normal">Voz Activa</span>
              </div>
              <p className="text-base sm:text-[17px] font-normal text-white leading-[1.44] line-clamp-2">
                {michiBubbleOpen
                  ? `¡Miau! Soy ${michiConfig.name}, atendiendo Mesa #${tableNumber}. Te recomiendo nuestro Ramen Criollo o la Smash Burger Doble.`
                  : michiGreeting}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMichiBubbleOpen((v) => !v)}
              className="px-5 py-2.5 rounded-full bg-[#9E3304] hover:bg-[#822802] text-white text-sm font-normal transition-colors min-h-[44px] whitespace-nowrap"
            >
              {michiBubbleOpen ? 'Ocultar saludo' : '¡Saludar!'}
            </button>
            <button
              type="button"
              onClick={onOpenMichiVoice}
              className="px-5 py-2.5 rounded-full border border-white/30 hover:border-white/60 text-white text-sm font-normal transition-colors min-h-[44px] whitespace-nowrap"
            >
              Pedir por voz
            </button>
          </div>
        </div>
      </section>

      {/* Banner Animado "¡PASEN A LA MESA!" debajo de Michi en Vivo */}
      <section className="w-full bg-[var(--mishiko-canvas)] fluid-shell-pad pt-5 pb-1">
        <button
          type="button"
          onClick={() => {
            const el = document.getElementById('mishiko-menu-grid');
            el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className="group relative w-full overflow-hidden rounded-3xl border border-amber-500/30 shadow-lg hover:shadow-xl transition-all block text-left cursor-pointer bg-[#F59E0B]"
          title="Ver toda la carta de MISHIKO"
        >
          <img
            src="./assets/banners/banner_pasen_mesa.jpg"
            alt="MISHIKO ¡Pasen a la mesa! Makis al centro, palillos en mano"
            className="w-full h-[155px] sm:h-[210px] md:h-[245px] object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
            style={{ animation: 'mishikoBannerBreath 6.5s ease-in-out infinite' }}
          />
        </button>
      </section>

      {/* Main Catalog Workspace (Adaptive Theme Canvas) */}
      <div id="mishiko-menu-grid" className="w-full flex-1 bg-[var(--mishiko-canvas)] fluid-shell-pad py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 xl:gap-10 items-start">
          {/* Main Menu Column */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-7 min-w-0">
            {/* Apple Pill Search Input */}
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#6E6E73] absolute left-5 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar hamburguesa, ramen, bebidas..."
                aria-label="Buscar en el menú"
                className="w-full min-h-[44px] pl-12 pr-14 py-2.5 rounded-full bg-[#F5F5F7] dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.12] text-[17px] text-[#1D1D1F] dark:text-white placeholder:text-[#6E6E73] focus:outline-none"
              />
              <button
                type="button"
                onClick={onOpenMichiVoice}
                title="Pedir por voz con Michi AI"
                aria-label="Pedir por voz con Michi AI"
                className="absolute right-1.5 w-9 h-9 rounded-full bg-[#9E3304] text-white flex items-center justify-center hover:bg-[#822802] transition-colors"
              >
                <Mic className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

          {/* Night Bistro Mode: Especiales de Luna Carousel */}
          {isNightMode && nightSpecials.length > 0 && (
            <section aria-label="Especiales de Luna" className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wine className="w-4 h-4 text-amber-400" />
                  <h2 className="text-lg font-bold text-stone-100">
                    Especiales de Luna
                  </h2>
                </div>
                <span className="text-xs font-medium text-amber-400">
                  Chef & Sommelier
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {nightSpecials.map((special) => (
                  <div
                    key={special.id}
                    className="rounded-[18px] overflow-hidden bg-[#1D1B19] border border-white/[0.1] flex flex-col"
                  >
                    <div className="relative h-44">
                      <DishImage
                        src={special.image}
                        alt={special.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-3 left-3 text-xs font-semibold text-amber-300 bg-black/75 apple-frosted px-3 py-1 rounded-full">
                        {special.highlightLabel}
                      </span>
                      <span className="absolute bottom-3 right-3 text-sm font-semibold tabular-nums text-white bg-[#9E3304] px-3 py-1 rounded-full">
                        S/ {special.price.toFixed(2)}
                      </span>
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <h3 className="text-[19px] font-semibold text-white">
                          {special.name}
                        </h3>
                        <p className="text-sm text-[#CCCCCC] mt-1 line-clamp-2">
                          {special.description}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-white/[0.08]">
                        <span className="text-xs text-amber-300/90 flex items-center gap-1.5">
                          <Wine className="w-3.5 h-3.5" aria-hidden="true" />
                          {special.pairing ?? 'Sugerencia nocturna'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddDish(special)}
                          className="w-10 h-10 rounded-full bg-[#9E3304] text-white font-semibold flex items-center justify-center hover:bg-[#822802] transition-colors"
                          aria-label={`Agregar ${special.name}`}
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Category Tabs (Apple Pill Grammar) */}
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
            role="tablist"
            aria-label="Categorías del menú"
          >
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(category)}
                  className={`px-5 py-2 rounded-full text-sm font-normal transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                    active
                      ? 'bg-[#9E3304] text-white'
                      : 'bg-[#F5F5F7] dark:bg-[#1D1B19] text-[#1D1D1F] dark:text-[#F5F5F7] border border-black/[0.08] dark:border-white/[0.1] hover:bg-stone-200/70 dark:hover:bg-[#272729]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* Dishes List */}
          {filteredDishes.length === 0 ? (
            <div className="rounded-[18px] bg-[#F5F5F7] dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-12 text-center">
              <Utensils className="w-8 h-8 text-[#6E6E73] mx-auto mb-3" />
              <p className="text-[17px] font-semibold text-[#1D1D1F] dark:text-white">
                No encontramos platillos con "{searchQuery}"
              </p>
              <p className="text-sm text-[#6E6E73] dark:text-[#A1A1A6] mt-1">
                Prueba otra categoría o pregúntale por voz a {michiConfig.name}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('Todos');
                }}
                className="mt-5 px-6 py-2.5 rounded-full bg-[#9E3304] text-white text-sm font-normal min-h-[44px]"
              >
                Restablecer filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))] gap-6 cq-cards">
              {filteredDishes.map((dish, idx) => {
                const isFeatured = idx === 0 && activeCategory === 'Todos' && !searchQuery;
                const activeMods = selectedModifiers[dish.id] ?? [];
                const extraCost = dish.modifiers
                  .filter((m) => activeMods.includes(m.id))
                  .reduce((sum, m) => sum + m.priceDelta, 0);
                const qty = getDishQty(dish.id);
                const lineTotal = (dish.price + extraCost) * qty;
                const isWaitlisted = waitlistDishIds.includes(dish.id);

                return (
                  <article
                    key={dish.id}
                    className={`dish-card min-w-0 rounded-[18px] bg-[#F5F5F7] dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] flex flex-col justify-between ${
                      isFeatured ? 'sm:col-span-2' : ''
                    } ${!dish.available ? 'opacity-80' : ''}`}
                  >
                    <div className="min-w-0">
                      <div className={`relative overflow-clip rounded-t-[18px] ${isFeatured ? 'h-60 sm:h-72' : 'h-48'}`}>
                        <DishImage
                          src={dish.image}
                          alt={dish.name}
                          className={`w-full h-full object-cover ${
                            isFeatured ? 'apple-product-shadow' : ''
                          } ${!dish.available ? 'grayscale' : ''}`}
                        />
                        {dish.available && dish.highlightLabel && (
                          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#9E3304] text-white text-xs font-semibold">
                            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                            {dish.highlightLabel}
                          </span>
                        )}
                        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-black/75 text-white text-xs tabular-nums">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {dish.prepMinutes}
                        </span>
                        {!dish.available && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <span className="px-4 py-1.5 rounded-full bg-red-600 text-white text-xs font-semibold tracking-wide">
                              AGOTADO
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-5 sm:p-6 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
                              {dish.category} · {dish.station}
                            </div>
                            <h3 className="text-[19px] sm:text-[21px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-white mt-0.5 leading-snug">
                              {dish.name}
                            </h3>
                          </div>
                          <span className="text-[17px] font-semibold tabular-nums text-[#9E3304] dark:text-amber-400 shrink-0">
                            S/ {dish.price.toFixed(2)}
                          </span>
                        </div>

                        <p className="text-sm sm:text-[15px] text-[#6E6E73] dark:text-[#CCCCCC] leading-[1.44] line-clamp-2">
                          {dish.description}
                        </p>

                        {(dish.allergens || (dish.stockPorciones != null && dish.stockPorciones > 0 && dish.stockPorciones <= 8)) && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            {dish.allergens && (
                              <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-[#272729] border border-black/[0.08] dark:border-white/[0.1] text-[#6E6E73] dark:text-[#CCCCCC]">
                                Alérgenos: {dish.allergens}
                              </span>
                            )}
                            {dish.stockPorciones != null && dish.stockPorciones > 0 && dish.stockPorciones <= 8 && (
                              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-[#9E3304] dark:text-amber-300 font-semibold tabular-nums">
                                Quedan {dish.stockPorciones} porciones
                              </span>
                            )}
                          </div>
                        )}

                        {dish.pairing && (
                          <div className="rounded-[11px] px-3.5 py-2 bg-white dark:bg-[#272729] border border-black/[0.06] dark:border-white/[0.08] text-xs text-[#1D1D1F] dark:text-amber-200 flex items-center gap-2">
                            <Wine className="w-3.5 h-3.5 text-[#9E3304] dark:text-amber-400 shrink-0" aria-hidden="true" />
                            <span>Maridaje Sommelier: {dish.pairing}</span>
                          </div>
                        )}

                        {dish.available && dish.modifiers.length > 0 && (
                          <div className="pt-2 space-y-2">
                            <div className="flex items-center justify-between text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
                              <span className="font-semibold">Personalización</span>
                              <span>Opcional</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {dish.modifiers.map((mod) => {
                                const selected = activeMods.includes(mod.id);
                                return (
                                  <button
                                    key={mod.id}
                                    type="button"
                                    onClick={() => toggleModifier(dish.id, mod.id)}
                                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs transition-colors min-h-[36px] bg-white dark:bg-[#272729] ${
                                      selected
                                        ? 'border-2 border-[#9E3304] dark:border-amber-400 text-[#9E3304] dark:text-amber-300 font-semibold'
                                        : 'border border-black/[0.08] dark:border-white/[0.12] text-[#1D1D1F] dark:text-stone-200'
                                    }`}
                                  >
                                    {selected && <Check className="w-3 h-3" aria-hidden="true" />}
                                    <span>{mod.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {dish.available && (
                          <div className="pt-1">
                            <input
                              type="text"
                              value={dishNotes[dish.id] ?? ''}
                              onChange={(e) =>
                                setDishNotes((prev) => ({
                                  ...prev,
                                  [dish.id]: e.target.value,
                                }))
                              }
                              aria-label={`Nota o alergia para ${dish.name}`}
                              placeholder="Nota o alergia (ej. sin maní, término 3/4)"
                              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#272729] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-stone-100 placeholder:text-[#6E6E73]/80 focus:outline-none focus:ring-2 focus:ring-[#9E3304]/40"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Footer */}
                    <footer className="px-5 sm:px-6 pb-5 sm:pb-6 pt-2">
                      {dish.available ? (
                        <div className="dish-actions">
                          <div className="dish-stepper inline-flex items-center gap-1 bg-white dark:bg-[#272729] border border-black/[0.08] dark:border-white/[0.1] rounded-full p-1">
                            <button
                              type="button"
                              onClick={() => setDishQty(dish.id, qty - 1)}
                              aria-label="Disminuir cantidad"
                              className="w-9 h-9 rounded-full flex items-center justify-center text-[#1D1D1F] dark:text-white hover:bg-[#F5F5F7] dark:hover:bg-stone-700 transition-colors"
                            >
                              <Minus className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <span className="w-7 text-center text-sm font-semibold tabular-nums text-[#1D1D1F] dark:text-white">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => setDishQty(dish.id, qty + 1)}
                              aria-label="Aumentar cantidad"
                              className="w-9 h-9 rounded-full bg-[#9E3304] text-white flex items-center justify-center hover:bg-[#822802] transition-colors"
                            >
                              <Plus className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAddDish(dish)}
                            className="dish-add-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#9E3304] hover:bg-[#822802] text-white text-sm font-normal transition-colors min-h-[44px] tabular-nums whitespace-nowrap"
                          >
                            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Agregar S/ {lineTotal.toFixed(2)}</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleWaitlist(dish.id)}
                          className={`w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold border transition-colors min-h-[44px] ${
                            isWaitlisted
                              ? 'bg-[#9E3304]/10 border-[#9E3304] text-[#9E3304] dark:text-amber-300'
                              : 'bg-white dark:bg-[#272729] border-black/[0.08] dark:border-white/[0.12] text-[#1D1D1F] dark:text-stone-200'
                          }`}
                        >
                          <Bell className="w-4 h-4" aria-hidden="true" />
                          <span>
                            {isWaitlisted
                              ? 'Te avisaremos cuando regrese'
                              : 'Avisarme cuando esté disponible'}
                          </span>
                        </button>
                      )}
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Sticky Order Summary Rail (Apple Utility Card) */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-[7.5rem]">
          <div className="rounded-[18px] bg-[#F5F5F7] dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-6 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-black/[0.08] dark:border-white/[0.1]">
              <div>
                <h2 className="text-[17px] font-semibold text-[#1D1D1F] dark:text-white">
                  Tu Bandeja · Mesa #{tableNumber}
                </h2>
                <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] mt-0.5">
                  Envío directo al KDS de cocina
                </p>
              </div>
              <span className="text-xs font-semibold tabular-nums text-[#9E3304] dark:text-amber-400">
                {cartCount} ítems
              </span>
            </div>

            {cart.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <ShoppingBag className="w-8 h-8 text-[#6E6E73] mx-auto" />
                <p className="text-sm font-semibold text-[#1D1D1F] dark:text-stone-300">
                  Tu bandeja está vacía
                </p>
                <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
                  Agrega platillos del menú o usa el asistente por voz {michiConfig.name}.
                </p>
                <button
                  type="button"
                  onClick={onGoToOrder}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E3304] dark:text-amber-400 hover:underline"
                >
                  <span>Ver comanda activa en curso</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <>
                <ul className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                  {cart.map((item) => (
                    <li
                      key={item.cartItemId}
                      className="flex items-start gap-3 pb-3 border-b border-black/[0.06] dark:border-white/[0.08] last:border-0 last:pb-0"
                    >
                      <DishImage
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-12 rounded-[8px] object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-semibold text-[#1D1D1F] dark:text-white truncate">
                            {item.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() => onRemoveCartItem(item.cartItemId)}
                            aria-label={`Quitar ${item.name}`}
                            className="text-[#6E6E73] hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {item.selectedModifiers.length > 0 && (
                          <p className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] mt-0.5 truncate">
                            {item.selectedModifiers.map((m) => m.label).join(' · ')}
                          </p>
                        )}
                        {item.note && (
                          <p className="text-[11px] font-semibold text-[#9E3304] dark:text-amber-300 mt-0.5 truncate">
                            Nota: {item.note}
                          </p>
                        )}
                        <div className="flex items-center justify-between mt-2">
                          <div className="inline-flex items-center gap-2 bg-white dark:bg-[#272729] border border-black/[0.08] dark:border-white/[0.1] rounded-full px-1.5 py-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateCartQuantity(item.cartItemId, -1)}
                              className="w-6 h-6 flex items-center justify-center text-[#1D1D1F] dark:text-white"
                              aria-label="Restar unidad"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateCartQuantity(item.cartItemId, 1)}
                              className="w-6 h-6 flex items-center justify-center text-[#1D1D1F] dark:text-white"
                              aria-label="Sumar unidad"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="text-xs font-semibold tabular-nums text-[#1D1D1F] dark:text-white">
                            S/ {(item.unitPrice * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.1] space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
                    <span>Subtotal (inc. IGV)</span>
                    <span className="font-semibold text-[17px] tabular-nums text-[#1D1D1F] dark:text-white">
                      S/ {cartSubtotal.toFixed(2)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onSubmitCartOrder}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#9E3304] hover:bg-[#822802] text-white text-sm font-normal transition-colors min-h-[46px]"
                  >
                    <span>Confirmar y Enviar a Cocina</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}
          </div>
        </aside>
        </div>
      </div>

      {/* Mobile Floating Sticky Bar (Apple Frosted Grammar) */}
      {cartCount > 0 && (
        <div className="lg:hidden fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:bottom-4 left-3 right-3 z-30">
          <div className="rounded-full bg-[#F5F5F7]/90 dark:bg-[#191614]/90 apple-frosted text-[#1D1D1F] dark:text-white p-2.5 pl-4 border border-black/[0.1] dark:border-white/[0.12] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#9E3304] text-white flex items-center justify-center font-semibold text-sm tabular-nums shrink-0">
                {cartCount}
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] truncate">
                  Bandeja Mesa #{tableNumber}
                </div>
                <div className="text-sm font-semibold tabular-nums">
                  S/ {cartSubtotal.toFixed(2)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onSubmitCartOrder}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#9E3304] hover:bg-[#822802] text-white text-xs font-normal min-h-[44px] whitespace-nowrap shrink-0"
            >
              <span>Enviar Pedido</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
