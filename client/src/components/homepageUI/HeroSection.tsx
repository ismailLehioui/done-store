'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRightOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons';
import Image from 'next/image';
import Link from 'next/link';
import { useGetAnnouncementsQuery } from '@/redux/api/announcementsApi';
import { Announcement } from '@/types/announcements';
import styles from './HeroSection.module.css';

const AUTOPLAY_MS = 6000;

// "-20" or "20" → "-20%"; any other text is shown as typed.
const formatBadge = (badge: string) => (/^-?\d+$/.test(badge.trim()) ? `-${badge.trim().replace('-', '')}%` : badge);

const SlideCta = ({ announcement }: { announcement: Announcement }) => {
    if (!announcement.ctaLink) return null;
    const content = (
        <>
            {announcement.ctaLabel || 'Découvrir'}
            <ArrowRightOutlined aria-hidden="true" />
        </>
    );
    return announcement.ctaLink.startsWith('/') ? (
        <Link href={announcement.ctaLink} className={styles.cta}>{content}</Link>
    ) : (
        <a href={announcement.ctaLink} className={styles.cta} target="_blank" rel="noreferrer">{content}</a>
    );
};

/** Homepage announcement carousel, managed from /admin/announcements. */
const HeroSection = ({ initialAnnouncements }: { initialAnnouncements?: Announcement[] | null }) => {
    // Server-rendered list first (image in the HTML), then the live list once the browser has fetched it.
    const { data, isLoading: isFetchingFirst } = useGetAnnouncementsQuery();
    const announcements = data ?? initialAnnouncements ?? [];
    const isLoading = isFetchingFirst && !initialAnnouncements;
    const [active, setActive] = useState(0);
    const [paused, setPaused] = useState(false);
    const count = announcements.length;

    const goTo = useCallback((index: number) => setActive((index + count) % count), [count]);

    // Swipe left/right on touch screens to change announcement.
    const touchStart = useRef<{ x: number; y: number } | null>(null);
    const SWIPE_MIN_PX = 40;
    const onTouchStart = (event: React.TouchEvent) => {
        const touch = event.touches[0];
        touchStart.current = { x: touch.clientX, y: touch.clientY };
        setPaused(true);
    };
    const onTouchEnd = (event: React.TouchEvent) => {
        const start = touchStart.current;
        touchStart.current = null;
        setPaused(false);
        if (!start || count < 2) return;
        const touch = event.changedTouches[0];
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy)) goTo(active + (dx < 0 ? 1 : -1));
    };

    useEffect(() => {
        if (active >= count) setActive(0);
    }, [active, count]);

    useEffect(() => {
        if (count < 2 || paused) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const timer = window.setTimeout(() => goTo(active + 1), AUTOPLAY_MS);
        return () => window.clearTimeout(timer);
    }, [active, count, paused, goTo]);

    if (isLoading) {
        return <section className={styles.hero} aria-busy="true"><div className={styles.skeleton} /></section>;
    }
    if (count === 0) return null;

    return (
        <section
            className={styles.hero}
            aria-roledescription="carrousel"
            aria-label="Annonces DONE TECH"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
        >
            <div className={styles.viewport} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
                {announcements.map((announcement, index) => (
                    <article
                        key={announcement.id}
                        className={`${styles.slide} ${index === active ? styles.slideActive : ''}`}
                        aria-roledescription="diapositive"
                        aria-label={`${index + 1} sur ${count}`}
                        aria-hidden={index !== active}
                    >
                        <div className={styles.content}>
                            <span className={styles.kicker}>DONE TECH · Offre du moment</span>
                            {index === 0 ? (
                                <h1 className={styles.title}>{announcement.title}</h1>
                            ) : (
                                <h2 className={styles.title}>{announcement.title}</h2>
                            )}
                            {announcement.subtitle && <p className={styles.subtitle}>{announcement.subtitle}</p>}
                            {index === active && (
                                <div className={styles.actions}>
                                    <SlideCta announcement={announcement} />
                                    <Link href="/products" className={styles.secondaryCta}>Tout le catalogue</Link>
                                </div>
                            )}
                        </div>
                        <div className={styles.visual}>
                            <div className={styles.glow} aria-hidden="true" />
                            <div className={styles.imageFrame}>
                                <Image
                                    src={announcement.image}
                                    alt={announcement.title}
                                    fill
                                    priority={index === 0}
                                    sizes="(max-width: 760px) 100vw, 680px"
                                    className={styles.image}
                                />
                            </div>
                            {announcement.badge && <span className={styles.sticker}>{formatBadge(announcement.badge)}</span>}
                        </div>
                    </article>
                ))}

                {count > 1 && (
                    <div className={styles.controls}>
                        <span className={styles.counter} aria-hidden="true">
                            <strong>{String(active + 1).padStart(2, '0')}</strong> / {String(count).padStart(2, '0')}
                        </span>
                        <div className={styles.dots}>
                            {announcements.map((announcement, index) => (
                                <button
                                    type="button"
                                    key={announcement.id}
                                    className={`${styles.dot} ${index === active ? styles.dotActive : ''}`}
                                    onClick={() => goTo(index)}
                                    aria-label={`Afficher l’annonce ${index + 1}`}
                                    aria-current={index === active}
                                >
                                    <span
                                        key={index === active ? `${active}-${paused}` : undefined}
                                        className={`${styles.dotProgress} ${paused ? styles.dotPaused : ''}`}
                                        style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
                                    />
                                </button>
                            ))}
                        </div>
                        <div className={styles.arrows}>
                            <button type="button" className={styles.arrow} onClick={() => goTo(active - 1)} aria-label="Annonce précédente">
                                <LeftOutlined />
                            </button>
                            <button type="button" className={styles.arrow} onClick={() => goTo(active + 1)} aria-label="Annonce suivante">
                                <RightOutlined />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
};

export default HeroSection;
