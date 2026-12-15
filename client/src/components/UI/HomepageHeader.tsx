'use client'

import Image from 'next/image';
import logoDark from '@/assets/logo-dark.png';
import Link from 'next/link';
import { Dropdown, MenuProps } from 'antd';
import { usePathname, useRouter } from 'next/navigation';
import { isLoggedIn, loggedOut } from '@/service/auth.service';
import { authKey } from '@/constants/storageKey';
import avatar from '@/assets/avatar.jpg';
import { useAppSelector } from '@/redux/hooks';
import { userLoggedOut } from '@/redux/slice/userSlice';
import useAuthCheck from '@/redux/hooks/useAuthCheck';
import { useEffect, useState } from 'react';
import styles from './HomepageHeader.module.css';

const navigationItems = [
  { label: 'Accueil', href: '/' },
  { label: 'Produits', href: '/products' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contact', href: '/contact' },
  { label: 'À propos', href: '/about' },
];

export default function HomepageHeader() {
  useAuthCheck();
  const router = useRouter();
  const pathname = usePathname();
  const [isLogin, setIsLogin] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const user = useAppSelector((state) => state.auth.user);

  useEffect(() => {
    setIsLogin(isLoggedIn());
    setAuthChecked(true);
  }, []);

  useEffect(() => {
    let lastScrollY = window.scrollY;
    let animationFrame = 0;

    const updateHeaderVisibility = () => {
      const currentScrollY = window.scrollY;
      const scrollDifference = currentScrollY - lastScrollY;

      if (currentScrollY <= 80 || isMenuOpen) {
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
  }, [isMenuOpen]);

  const logout = () => {
    loggedOut(authKey);
    userLoggedOut();
    router.push('/login');
  };

  const dashboardPath =
    user?.role === 'admin' || user?.role === 'super_admin'
      ? '/admin/dashboard'
      : '/customer/dashboard';

  const accountMenuItems: MenuProps['items'] = [
    {
      key: 'logout',
      label: (
        <button type="button" className={styles.logoutButton} onClick={logout}>
          Déconnexion
        </button>
      ),
    },
  ];

  return (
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
              {navigationItems.map(({ label, href }) => {
                const isActive =
                  pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));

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
              })}
            </ul>
          </nav>

          <div className={styles.actions}>
            {authChecked && (
              isLogin ? (
                <>
                  <Link
                    href={dashboardPath}
                    className={styles.dashboardLink}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Tableau de bord
                  </Link>
                  <Dropdown menu={{ items: accountMenuItems }} trigger={['click']} placement="bottomRight">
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
  );
}
