'use client'

import Image from 'next/image';
import logoDark from '@/assets/logo-dark.png';
import Link from 'next/link';
import { Dropdown, MenuProps } from 'antd';
import {
  AppstoreOutlined,
  ArrowRightOutlined,
  DownOutlined,
  FireOutlined,
  HeartOutlined,
  SearchOutlined,
  ShoppingCartOutlined,
} from '@ant-design/icons';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { isLoggedIn, loggedOut } from '@/service/auth.service';
import { authKey } from '@/constants/storageKey';
import avatar from '@/assets/avatar.jpg';
import { useAppSelector } from '@/redux/hooks';
import { userLoggedOut } from '@/redux/slice/userSlice';
import useAuthCheck from '@/redux/hooks/useAuthCheck';
import { Suspense, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useGetProductCategoriesQuery } from '@/redux/api/productsApi';
import { ProductCategory } from '@/types/products';
import useShopPersistence from '@/redux/hooks/useShopPersistence';
import dynamic from 'next/dynamic';
import type { ShopPanel } from './MobileShop';
import styles from './HomepageHeader.module.css';

// Bottom bar + drawers (antd Drawer, Slider, InputNumber): own chunk, rendered on the client only.
// The bar is position: fixed, so loading it after hydration causes no layout shift.
const MobileShop = dynamic(() => import('./MobileShop'), { ssr: false });

type NavigationItem = { label: string; href: string };

const navigationItems: NavigationItem[] = [
  { label: 'Accueil', href: '/' },
  { label: 'iPhone', href: '/products?category=iPhone' },
];

const secondaryNavigationItems: NavigationItem[] = [
  { label: 'Actualités', href: '/blog' },
  { label: 'Réparation', href: '/get-appointment' },
  { label: 'Contact', href: '/contact' },
];

const fallbackCategories: ProductCategory[] = [
  { id: 'tablettes', name: 'Tablettes', slug: 'tablettes', isActive: true },
  { id: 'pc-portables', name: 'PC portables', slug: 'pc-portables', isActive: true },
  { id: 'mac', name: 'Mac', slug: 'mac', isActive: true },
  { id: 'accessoires', name: 'Accessoires', slug: 'accessoires', isActive: true },
];

/**
 * Reports the URL query to the header. useSearchParams() makes Next.js skip server rendering up to the
 * nearest <Suspense>: isolated here (rendering nothing), the rest of the page stays server-rendered.
 */
function SearchParamsReporter({ onChange }: { onChange: (query: string) => void }) {
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  useEffect(() => onChange(query), [query, onChange]);
  return null;
}

export default function HomepageHeader() {
  useAuthCheck();
  useShopPersistence();
  const router = useRouter();
  const pathname = usePathname();
  const [currentQuery, setCurrentQuery] = useState('');
  const searchParams = new URLSearchParams(currentQuery);
  /** A link with a query (e.g. a category) is active only when that query matches too. */
  const isLinkActive = (href: string) => {
    const [itemPath, query] = href.split('?');
    const pathMatches = pathname === itemPath || (itemPath !== '/' && pathname.startsWith(`${itemPath}/`));
    if (!pathMatches || !query) return pathMatches;
    return Array.from(new URLSearchParams(query).entries()).every(([key, value]) => searchParams.get(key) === value);
  };
  const isSmartphonesPage = isLinkActive('/products?category=smartphones');
  const [isLogin, setIsLogin] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [headerSearch, setHeaderSearch] = useState('');
  const [shopPanel, setShopPanel] = useState<ShopPanel>(null);
  const [isShopMenuOpen, setIsShopMenuOpen] = useState(false);
  const cartCount = useAppSelector((state) => state.shop.cart.reduce((sum, line) => sum + line.quantity, 0));
  const favoriteCount = useAppSelector((state) => state.shop.favorites.length);
  const user = useAppSelector((state) => state.auth.user);
  const { data: categories = [] } = useGetProductCategoriesQuery();

  useEffect(() => {
    setIsLogin(isLoggedIn());
    setAuthChecked(true);
  }, []);

  useEffect(() => {
    setHeaderSearch(new URLSearchParams(window.location.search).get('searchTerm') || '');
  }, [pathname]);

  useEffect(() => {
    let lastScrollY = window.scrollY;
    let animationFrame = 0;

    const updateHeaderVisibility = () => {
      const currentScrollY = window.scrollY;
      const scrollDifference = currentScrollY - lastScrollY;

      if (currentScrollY <= 80 || isMenuOpen || shopPanel) {
        setIsHeaderVisible(true);
      } else if (scrollDifference > 6) {
        setIsHeaderVisible(false);
      } else if (scrollDifference < -6) {
        setIsHeaderVisible(true);
      }

      lastScrollY = currentScrollY;
      animationFrame = 0;
    };

    const handleScroll = () => {
      if (!animationFrame) {
        animationFrame = window.requestAnimationFrame(updateHeaderVisibility);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
    };
  }, [isMenuOpen, shopPanel]);

  const logout = () => {
    loggedOut(authKey);
    userLoggedOut();
    router.push('/login');
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const searchTerm = headerSearch.trim();
    router.push(searchTerm ? `/products?searchTerm=${encodeURIComponent(searchTerm)}` : '/products');
    setIsMenuOpen(false);
  };

  const dashboardPath =
    user?.role === 'admin' || user?.role === 'super_admin'
      ? '/admin/dashboard'
      : '/customer/dashboard';

  // Load the dashboard code as soon as the account menu opens, so the click feels instant.
  const prefetchDashboard = () => {
    if (isLogin) router.prefetch(dashboardPath);
  };

  useEffect(() => {
    if (isMenuOpen && isLogin) router.prefetch(dashboardPath);
  }, [isMenuOpen, isLogin, dashboardPath, router]);

  const accountMenuItems: MenuProps['items'] = [
    {
      key: 'dashboard',
      label: <Link href={dashboardPath}>Tableau de bord</Link>,
    },
    { type: 'divider' },
    {
      key: 'logout',
      label: (
        <button type="button" className={styles.logoutButton} onClick={logout}>
          Déconnexion
        </button>
      ),
    },
  ];

  const orderedCategories = [...(categories.length ? categories : fallbackCategories)].sort(
    (first, second) => {
      const order = ['smartphones', 'tablettes', 'pc-portables', 'mac', 'accessoires'];
      const firstOrder = order.indexOf(first.slug);
      const secondOrder = order.indexOf(second.slug);
      return (firstOrder < 0 ? order.length : firstOrder) -
        (secondOrder < 0 ? order.length : secondOrder);
    },
  );

  const categoryMenuItems: MenuProps['items'] = [
    {
      key: 'all-products',
      label: (
        <Link
          href="/products"
          className={styles.allProductsLink}
          onClick={() => setIsMenuOpen(false)}
        >
          <span className={styles.allProductsIcon}>
            <AppstoreOutlined aria-hidden="true" />
          </span>
          <span className={styles.allProductsText}>
            <strong>Tous les produits</strong>
            <small>Découvrir la boutique</small>
          </span>
          <ArrowRightOutlined className={styles.categoryMenuArrow} aria-hidden="true" />
        </Link>
      ),
    },
    {
      type: 'group',
      label: <span className={styles.categoryMenuHeading}>Parcourir par catégorie</span>,
      children: orderedCategories.map((category) => ({
        key: category.slug,
        label: (
          <Link
            href={`/products?category=${encodeURIComponent(category.slug)}`}
            className={styles.categoryMenuLink}
            onClick={() => setIsMenuOpen(false)}
          >
            <span>{category.name}</span>
            <ArrowRightOutlined className={styles.categoryMenuArrow} aria-hidden="true" />
          </Link>
        ),
      })),
    },
  ];

  const renderNavigationItems = (items: NavigationItem[]) =>
    items.map(({ label, href }) => {
      const isActive = isLinkActive(href);

      return (
        <li key={href}>
          <Link
            href={href}
            className={`${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => setIsMenuOpen(false)}
          >
            {label}
          </Link>
        </li>
      );
    });

  const mobileNavigationItems: NavigationItem[] = [
    navigationItems[0],
    { label: 'Boutique', href: '/products' },
    ...navigationItems.slice(1),
    ...secondaryNavigationItems,
  ];

  const mobileAccountSlot = authChecked && (
    isLogin ? (
      <>
        <Link href={dashboardPath} className={styles.dashboardLink}>Tableau de bord</Link>
        <button type="button" className={styles.loginLink} onClick={logout}>Déconnexion</button>
      </>
    ) : (
      <>
        <Link href="/login" className={styles.loginLink}>Connexion</Link>
        <Link href="/signup" className={styles.signupLink}>Inscription</Link>
      </>
    )
  );

  return (
    <>
    <Suspense fallback={null}>
      <SearchParamsReporter onChange={setCurrentQuery} />
    </Suspense>
    <header className={`${styles.header} ${isHeaderVisible ? '' : styles.headerHidden}`}>
      <div className={`container ${styles.container}`}>
        <Link
          href="/"
          className={styles.brand}
          aria-label="DONE TECH, accueil"
          onClick={() => setIsMenuOpen(false)}
        >
          <Image
            src={logoDark}
            width={140}
            height={72}
            alt="DONE TECH"
            priority
            className={styles.logo}
          />
        </Link>

        <form className={styles.searchForm} role="search" onSubmit={submitSearch}>
          <label className={styles.visuallyHidden} htmlFor="header-product-search">
            Rechercher un produit
          </label>
          <input
            id="header-product-search"
            type="search"
            name="searchTerm"
            placeholder="Rechercher un produit"
            value={headerSearch}
            onChange={(event) => setHeaderSearch(event.target.value)}
            className={styles.searchInput}
          />
          <button type="submit" className={styles.searchButton} aria-label="Lancer la recherche">
            <SearchOutlined aria-hidden="true" />
          </button>
        </form>

        <button
          type="button"
          className={styles.menuToggle}
          aria-label={isMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={isMenuOpen}
          aria-controls="primary-navigation"
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        <div
          id="primary-navigation"
          className={`${styles.navigation} ${isMenuOpen ? styles.navigationOpen : ''}`}
        >
          <nav aria-label="Navigation principale">
            <ul className={styles.links}>
              {renderNavigationItems(navigationItems)}
              <li>
                <Dropdown
                  menu={{ items: categoryMenuItems }}
                  open={isShopMenuOpen}
                  onOpenChange={setIsShopMenuOpen}
                  trigger={['hover', 'click']}
                  mouseEnterDelay={0.08}
                  mouseLeaveDelay={0.2}
                  placement="bottom"
                  rootClassName={styles.categoryDropdown}
                  dropdownRender={() => (
                    <div className={styles.megaMenu} onClick={() => setIsShopMenuOpen(false)}>
                      <div className={styles.megaAside}>
                        <Link href="/products" className={styles.megaFeature}>
                          <span className={styles.megaFeatureIcon}><AppstoreOutlined aria-hidden="true" /></span>
                          <strong>Tous les produits</strong>
                          <small>Tout le catalogue DONE TECH</small>
                          <span className={styles.megaFeatureCta}>
                            Découvrir <ArrowRightOutlined aria-hidden="true" />
                          </span>
                        </Link>
                        <Link href="/products?onSale=true" className={styles.megaPromo}>
                          <FireOutlined aria-hidden="true" />
                          <span>
                            <strong>Promotions</strong>
                            <small>Les meilleures offres du moment</small>
                          </span>
                        </Link>
                      </div>
                      <div className={styles.megaCategories}>
                        <p className={styles.megaHeading}>Parcourir par catégorie</p>
                        <ul className={styles.megaGrid}>
                          {orderedCategories.map((category) => (
                            <li key={category.slug}>
                              <Link
                                href={`/products?category=${encodeURIComponent(category.slug)}`}
                                className={styles.megaCategory}
                              >
                                <span className={styles.megaThumb}>
                                  {category.image ? (
                                    <Image src={category.image} alt="" fill sizes="56px" className={styles.megaThumbImage} />
                                  ) : (
                                    <AppstoreOutlined aria-hidden="true" />
                                  )}
                                </span>
                                <span className={styles.megaCategoryText}>
                                  <strong>{category.name}</strong>
                                  {category._count && (
                                    <small>
                                      {category._count.products} produit{category._count.products > 1 ? 's' : ''}
                                    </small>
                                  )}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                >
                  <button
                    type="button"
                    className={`${styles.navLink} ${pathname === '/products' && !isSmartphonesPage ? styles.navLinkActive : ''} ${styles.categoryToggle}`}
                    aria-label="Parcourir les catégories de produits"
                  >
                    Boutique
                    <DownOutlined aria-hidden="true" />
                  </button>
                </Dropdown>
              </li>
              {renderNavigationItems(secondaryNavigationItems)}
            </ul>
          </nav>

          <div className={styles.actions}>
            <div className={styles.shopIcons}>
              <button type="button" className={styles.shopIcon} aria-label={`Favoris (${favoriteCount})`} onClick={() => setShopPanel('favorites')}>
                <HeartOutlined aria-hidden="true" />
                {favoriteCount > 0 && <span className={styles.shopBadge}>{favoriteCount}</span>}
              </button>
              <button type="button" className={styles.shopIcon} aria-label={`Panier (${cartCount})`} onClick={() => setShopPanel('cart')}>
                <ShoppingCartOutlined aria-hidden="true" />
                {cartCount > 0 && <span className={styles.shopBadge}>{cartCount}</span>}
              </button>
            </div>
            {authChecked && (
              isLogin ? (
                <>
                  <Dropdown
                    menu={{ items: accountMenuItems }}
                    trigger={['click']}
                    placement="bottomRight"
                    onOpenChange={(open) => open && prefetchDashboard()}
                  >
                    <button
                      type="button"
                      className={styles.profileButton}
                      aria-label="Ouvrir le menu du compte"
                    >
                      <Image
                        src={user?.profileImg || avatar}
                        width={34}
                        height={34}
                        alt=""
                        className={styles.profileImage}
                      />
                      <span className={styles.chevron} aria-hidden="true" />
                    </button>
                  </Dropdown>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className={styles.loginLink}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Connexion
                  </Link>
                  <Link
                    href="/signup"
                    className={styles.signupLink}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Inscription
                  </Link>
                </>
              )
            )}
          </div>
        </div>
      </div>
    </header>
    <MobileShop
      panel={shopPanel}
      onPanelChange={setShopPanel}
      categories={orderedCategories}
      navigationItems={mobileNavigationItems}
      accountSlot={mobileAccountSlot}
    />
    </>
  );
}
