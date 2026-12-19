'use client';

import { Drawer, InputNumber, Slider } from 'antd';
import {
  DeleteOutlined,
  FilterOutlined,
  HeartOutlined,
  MenuOutlined,
  MinusOutlined,
  LockOutlined,
  PlusOutlined,
  ShoppingCartOutlined,
} from '@ant-design/icons';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { useGetProductsQuery } from '@/redux/api/productsApi';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { addToCart, clearCart, removeFromCart, setCartQuantity, ShopItem, toggleFavorite, toShopItem } from '@/redux/slice/shopSlice';
import { ProductCategory } from '@/types/products';
import { formatPrice } from '@/utils/productPricing';
import { MAX_QUANTITY_PER_LINE, SHIPPING_FEE } from '@/constants/shop';
import styles from './MobileShop.module.css';

export type ShopPanel = 'filters' | 'favorites' | 'cart' | 'menu' | null;

type NavItem = { label: string; href: string };

interface MobileShopProps {
  panel: ShopPanel;
  onPanelChange: (panel: ShopPanel) => void;
  categories: ProductCategory[];
  navigationItems: NavItem[];
  /** Login / account links rendered at the bottom of the menu drawer. */
  accountSlot: ReactNode;
}


const EmptyState = ({ icon, text, onClose }: { icon: ReactNode; text: string; onClose: () => void }) => (
  <div className={styles.empty}>
    <span className={styles.emptyIcon}>{icon}</span>
    <p>{text}</p>
    <Link href="/products" className={styles.primaryButton} onClick={onClose}>Retour à la boutique</Link>
  </div>
);

const ItemThumb = ({ item }: { item: ShopItem }) => (
  <span className={styles.thumb}>
    {item.image ? <Image src={item.image} alt="" fill sizes="64px" className={styles.thumbImage} /> : null}
  </span>
);

/** Phone/tablet shop chrome: fixed bottom bar + sliding drawers (filters & menu on the left, favourites & cart on the right). */
export default function MobileShop({ panel, onPanelChange, categories, navigationItems, accountSlot }: MobileShopProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const { cart, favorites } = useAppSelector((state) => state.shop);
  const close = () => onPanelChange(null);

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const cartTotal = cart.reduce((sum, line) => sum + line.price * line.quantity, 0);

  // Highest published price bounds the price slider.
  // cross-sell: cheap accessories in stock, loaded only when the cart is open and not empty
  const { data: accessories } = useGetProductsQuery(
    { page: 1, limit: 8, category: 'accessoires', available: 'true', sortBy: 'price', sortOrder: 'asc' },
    { skip: panel !== 'cart' || cart.length === 0 },
  );
  const suggestions = (accessories?.data || [])
    .filter((product) => !cart.some((line) => line.id === product.id))
    .slice(0, 3);
  const { data: priciest } = useGetProductsQuery(
    { page: 1, limit: 1, sortBy: 'price', sortOrder: 'desc' },
    { skip: panel !== 'filters' },
  );
  const maxPrice = Math.ceil(Number(priciest?.data?.[0]?.price ?? 10000));
  const [range, setRange] = useState<[number, number]>([0, maxPrice]);

  useEffect(() => {
    if (panel !== 'filters') return;
    const params = new URLSearchParams(window.location.search);
    setRange([Number(params.get('minPrice') ?? 0), Number(params.get('maxPrice') ?? maxPrice)]);
  }, [panel, maxPrice]);

  // Close any drawer after navigating.
  useEffect(() => {
    onPanelChange(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const applyPriceFilter = () => {
    const params = new URLSearchParams(pathname === '/products' ? window.location.search : '');
    params.delete('page');
    if (range[0] > 0) params.set('minPrice', String(range[0])); else params.delete('minPrice');
    if (range[1] < maxPrice) params.set('maxPrice', String(range[1])); else params.delete('maxPrice');
    router.push(`/products${params.toString() ? `?${params}` : ''}`);
    close();
  };

  const tabs: { key: Exclude<ShopPanel, null>; label: string; icon: ReactNode; badge?: number }[] = [
    { key: 'filters', label: 'Filtres', icon: <FilterOutlined /> },
    { key: 'favorites', label: 'Favoris', icon: <HeartOutlined />, badge: favorites.length },
    { key: 'cart', label: 'Panier', icon: <ShoppingCartOutlined />, badge: cartCount },
    { key: 'menu', label: 'Menu', icon: <MenuOutlined /> },
  ];

  const drawerProps = { onClose: close, closeIcon: null, rootClassName: styles.drawer, width: 'min(88vw, 380px)' };
  const drawerHeader = (title: string) => (
    <div className={styles.drawerHeader}>
      <strong>{title}</strong>
      <button type="button" onClick={close} className={styles.closeButton}>✕ Fermer</button>
    </div>
  );

  return (
    <>
      <nav className={styles.bottomBar} aria-label="Raccourcis boutique" data-shop-bar>
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.key}
            className={`${styles.tab} ${panel === tab.key ? styles.tabActive : ''}`}
            onClick={() => onPanelChange(panel === tab.key ? null : tab.key)}
            aria-expanded={panel === tab.key}
          >
            <span className={styles.tabIcon} aria-hidden="true">
              {tab.icon}
              {tab.badge !== undefined && <span className={styles.badge}>{tab.badge}</span>}
            </span>
            {tab.label}
          </button>
        ))}
      </nav>

      <Drawer {...drawerProps} placement="left" open={panel === 'filters'} title={drawerHeader('Filtres')}>
        <section className={styles.block}>
          <h3>Filtrer par prix</h3>
          <Slider range min={0} max={maxPrice} step={10} value={range} onChange={(value) => setRange(value as [number, number])} />
          <div className={styles.priceInputs}>
            <InputNumber min={0} max={range[1]} value={range[0]} onChange={(value) => setRange([Number(value ?? 0), range[1]])} addonAfter="DT" />
            <InputNumber min={range[0]} max={maxPrice} value={range[1]} onChange={(value) => setRange([range[0], Number(value ?? maxPrice)])} addonAfter="DT" />
          </div>
          <button type="button" className={styles.primaryButton} onClick={applyPriceFilter}>Filtrer</button>
        </section>
        <section className={styles.block}>
          <h3>Catégories de produits</h3>
          <ul className={styles.categoryList}>
            {categories.map((category) => (
              <li key={category.id}>
                <Link href={`/products?category=${encodeURIComponent(category.slug)}`} onClick={close}>
                  <span>{category.name}</span>
                  {category._count && <span className={styles.count}>{category._count.products}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </Drawer>

      <Drawer {...drawerProps} placement="left" open={panel === 'menu'} title={drawerHeader('Menu')}>
        <ul className={styles.menuList}>
          {navigationItems.map((item) => (
            <li key={item.href}><Link href={item.href} onClick={close}>{item.label}</Link></li>
          ))}
        </ul>
        <div className={styles.menuAccount}>{accountSlot}</div>
      </Drawer>

      <Drawer {...drawerProps} placement="right" open={panel === 'favorites'} title={drawerHeader('Favoris')}>
        {favorites.length === 0 ? (
          <EmptyState icon={<HeartOutlined />} text="Aucun favori pour le moment." onClose={close} />
        ) : (
          <ul className={styles.itemList}>
            {favorites.map((item) => (
              <li key={item.id} className={styles.item}>
                <Link href={`/products/${item.slug}`} onClick={close}><ItemThumb item={item} /></Link>
                <div className={styles.itemBody}>
                  <Link href={`/products/${item.slug}`} onClick={close} className={styles.itemName}>{item.name}</Link>
                  <span className={styles.itemPrice}>{formatPrice(item.price)}</span>
                  <button
                    type="button"
                    className={styles.smallButton}
                    disabled={item.stock <= 0}
                    onClick={() => dispatch(addToCart(item))}
                  >
                    {item.stock > 0 ? 'Ajouter au panier' : 'Épuisé'}
                  </button>
                </div>
                <button type="button" className={styles.iconButton} aria-label={`Retirer ${item.name} des favoris`} onClick={() => dispatch(toggleFavorite(item))}>
                  <DeleteOutlined />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Drawer>

      <Drawer
        {...drawerProps}
        placement="right"
        open={panel === 'cart'}
        title={drawerHeader('Panier')}
        footer={cart.length > 0 && (
          <div className={styles.cartFooter}>
            <div className={styles.total}><span>Total</span><strong>{formatPrice(cartTotal)}</strong></div>
            <Link href="/checkout" className={styles.primaryButton} onClick={close}><LockOutlined /> Passer la commande</Link>
            <p className={styles.cartNote}>Paiement à la livraison · livraison {formatPrice(SHIPPING_FEE)}</p>
            <button type="button" className={styles.linkButton} onClick={() => dispatch(clearCart())}>Vider le panier</button>
          </div>
        )}
      >
        {cart.length === 0 ? (
          <EmptyState icon={<ShoppingCartOutlined />} text="Panier vide." onClose={close} />
        ) : (
          <ul className={styles.itemList}>
            {cart.map((line) => (
              <li key={line.id} className={styles.item}>
                <Link href={`/products/${line.slug}`} onClick={close}><ItemThumb item={line} /></Link>
                <div className={styles.itemBody}>
                  <Link href={`/products/${line.slug}`} onClick={close} className={styles.itemName}>{line.name}</Link>
                  <span className={styles.itemPrice}>{formatPrice(line.price * line.quantity)}</span>
                  <div className={styles.stepper}>
                    <button type="button" aria-label="Diminuer la quantité" disabled={line.quantity <= 1}
                      onClick={() => dispatch(setCartQuantity({ id: line.id, quantity: line.quantity - 1 }))}><MinusOutlined /></button>
                    <span>{line.quantity}</span>
                    <button type="button" aria-label="Augmenter la quantité" disabled={line.quantity >= Math.min(line.stock, MAX_QUANTITY_PER_LINE)}
                      onClick={() => dispatch(setCartQuantity({ id: line.id, quantity: line.quantity + 1 }))}><PlusOutlined /></button>
                  </div>
                </div>
                <button type="button" className={styles.iconButton} aria-label={`Retirer ${line.name} du panier`} onClick={() => dispatch(removeFromCart(line.id))}>
                  <DeleteOutlined />
                </button>
              </li>
            ))}
          </ul>
        )}
        {cart.length > 0 && suggestions.length > 0 && (
          <section className={styles.suggestions} aria-label="Accessoires suggérés">
            <h3>Souvent ajoutés avec</h3>
            <ul className={styles.itemList}>
              {suggestions.map((product) => {
                const item = toShopItem(product);
                return (
                  <li key={product.id} className={styles.item}>
                    <Link href={`/products/${product.slug}`} onClick={close}><ItemThumb item={item} /></Link>
                    <div className={styles.itemBody}>
                      <Link href={`/products/${product.slug}`} onClick={close} className={styles.itemName}>{product.name}</Link>
                      <span className={styles.itemPrice}>{formatPrice(product.price)}</span>
                    </div>
                    <button
                      type="button"
                      className={styles.suggestionAdd}
                      aria-label={`Ajouter ${product.name} au panier`}
                      onClick={() => dispatch(addToCart(item))}
                    >
                      <PlusOutlined /> Ajouter
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </Drawer>
    </>
  );
}
