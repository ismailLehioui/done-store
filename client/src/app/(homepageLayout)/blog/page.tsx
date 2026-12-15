'use client';

import Image from 'next/image';
import Link from 'next/link';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import { useEffect, useState } from 'react';
import {
    ArrowRightOutlined,
    CalendarOutlined,
    CloseOutlined,
    HomeOutlined,
    SearchOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { Alert, Empty, Pagination } from 'antd';
import { truncate } from '@/helpers/truncate';
import { useDebounced } from '@/redux/hooks';
import { useBlogsQuery } from '@/redux/api/blogApi';
import type { IMeta } from '@/types';
import styles from './BlogPage.module.css';

type BlogArticle = {
    id: string;
    title: string;
    description: string;
    img?: string | null;
    createdAt?: string | Date | null;
    user?: { name?: string | null } | null;
};

const PAGE_SIZE = 9;

const ArticleMeta = ({ article }: { article: BlogArticle }) => {
    const publishedAt =
        article.createdAt && dayjs(article.createdAt).isValid()
            ? dayjs(article.createdAt).locale('fr').format('D MMMM YYYY')
            : null;

    return (
        <div className={styles.articleMeta}>
            {publishedAt && (
                <span>
                    <CalendarOutlined aria-hidden="true" />
                    {publishedAt}
                </span>
            )}
            <span>
                <UserOutlined aria-hidden="true" />
                {article.user?.name || 'DONE TECH'}
            </span>
        </div>
    );
};

const BlogPage = () => {
    const [page, setPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');
    const debouncedTerm = useDebounced({ searchQuery: searchTerm, delay: 500 });

    useEffect(() => {
        setPage(1);
    }, [debouncedTerm]);

    const query = {
        page,
        limit: PAGE_SIZE,
        ...(debouncedTerm.trim() ? { searchTerm: debouncedTerm.trim() } : {}),
    };
    const { currentData, isError, isFetching, isLoading } = useBlogsQuery(query);
    const articles = (currentData?.blogs?.data ?? []) as BlogArticle[];
    const meta = currentData?.blogs?.meta as IMeta | undefined;
    const [featuredArticle, ...otherArticles] = articles;
    const isBusy = isLoading || isFetching;

    return (
        <main className={styles.page}>
            <section className={styles.hero}>
                <div className={styles.container}>
                    <nav className={styles.breadcrumbs} aria-label="Fil d’Ariane">
                        <Link href="/">
                            <HomeOutlined aria-hidden="true" />
                            Accueil
                        </Link>
                        <span aria-hidden="true">/</span>
                        <span aria-current="page">Conseils & actualités</span>
                    </nav>

                    <div className={styles.heroContent}>
                        <div className={styles.heroCopy}>
                            <span className={styles.eyebrow}>Conseils & actualités</span>
                            <h1>
                                Le journal <span>DONE TECH</span>
                            </h1>
                            <p>
                                Des conseils utiles, des idées pratiques et les actualités
                                de votre boutique technologique à Sahloul.
                            </p>
                        </div>

                        <div className={styles.searchPanel}>
                            <label htmlFor="blog-search">Que recherchez-vous ?</label>
                            <div className={styles.searchField}>
                                <SearchOutlined aria-hidden="true" />
                                <input
                                    id="blog-search"
                                    type="search"
                                    value={searchTerm}
                                    onChange={(event) => setSearchTerm(event.target.value)}
                                    placeholder="Un conseil, un appareil..."
                                />
                                {searchTerm && (
                                    <button
                                        type="button"
                                        aria-label="Effacer la recherche"
                                        onClick={() => setSearchTerm('')}
                                    >
                                        <CloseOutlined aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                            <p>Parcourez nos articles et trouvez l’information qu’il vous faut.</p>
                        </div>
                    </div>
                </div>
            </section>

            <section className={styles.content} aria-labelledby="articles-title">
                <div className={styles.container}>
                    <header className={styles.sectionHeading}>
                        <div>
                            <span className={styles.sectionEyebrow}>Le blog DONE TECH</span>
                            <h2 id="articles-title">
                                {debouncedTerm ? 'Résultats de recherche' : 'À lire en ce moment'}
                            </h2>
                        </div>
                        {!isBusy && !isError && articles.length > 0 && (
                            <span className={styles.articleCount}>
                                {meta?.total ?? articles.length}{' '}
                                {(meta?.total ?? articles.length) === 1 ? 'article' : 'articles'}
                            </span>
                        )}
                    </header>

                    {isBusy ? (
                        <div className={styles.loadingGrid} aria-label="Chargement des articles">
                            <div className={`${styles.skeletonCard} ${styles.skeletonFeatured}`} />
                            <div className={styles.skeletonCard} />
                            <div className={styles.skeletonCard} />
                        </div>
                    ) : isError ? (
                        <Alert
                            className={styles.stateMessage}
                            type="error"
                            showIcon
                            message="Les articles ne sont pas disponibles pour le moment."
                            description="Veuillez réessayer un peu plus tard."
                        />
                    ) : featuredArticle ? (
                        <>
                            <article className={styles.featuredCard}>
                                <Link
                                    href={`/blog/${featuredArticle.id}`}
                                    className={styles.featuredImage}
                                    aria-label={`Lire l’article : ${featuredArticle.title}`}
                                >
                                    {featuredArticle.img ? (
                                        <Image
                                            src={featuredArticle.img}
                                            alt={featuredArticle.title || 'Illustration de l’article'}
                                            fill
                                            priority
                                            sizes="(max-width: 760px) 100vw, 48vw"
                                            className={styles.articleImage}
                                        />
                                    ) : (
                                        <span className={styles.imageFallback}>DONE TECH</span>
                                    )}
                                    <span className={styles.imageBadge}>À la une</span>
                                </Link>
                                <div className={styles.featuredBody}>
                                    <span className={styles.articleCategory}>Conseils & actualités</span>
                                    <ArticleMeta article={featuredArticle} />
                                    <h3 className={styles.featuredTitle}>
                                        <Link href={`/blog/${featuredArticle.id}`}>
                                            {featuredArticle.title}
                                        </Link>
                                    </h3>
                                    <p className={styles.featuredExcerpt}>
                                        {truncate(featuredArticle.description, 230)}
                                    </p>
                                    <Link
                                        href={`/blog/${featuredArticle.id}`}
                                        className={styles.readMore}
                                    >
                                        Découvrir l’article
                                        <ArrowRightOutlined aria-hidden="true" />
                                    </Link>
                                </div>
                            </article>

                            {otherArticles.length > 0 && (
                                <div className={styles.articleGrid}>
                                    {otherArticles.map((article) => (
                                        <article className={styles.articleCard} key={article.id}>
                                            <Link
                                                href={`/blog/${article.id}`}
                                                className={styles.cardImage}
                                                aria-label={`Lire l’article : ${article.title}`}
                                            >
                                                {article.img ? (
                                                    <Image
                                                        src={article.img}
                                                        alt={article.title || 'Illustration de l’article'}
                                                        fill
                                                        sizes="(max-width: 640px) 100vw, (max-width: 960px) 50vw, 33vw"
                                                        className={styles.articleImage}
                                                    />
                                                ) : (
                                                    <span className={styles.imageFallback}>DONE TECH</span>
                                                )}
                                            </Link>
                                            <div className={styles.cardBody}>
                                                <ArticleMeta article={article} />
                                                <h3 className={styles.cardTitle}>
                                                    <Link href={`/blog/${article.id}`}>
                                                        {truncate(article.title, 72)}
                                                    </Link>
                                                </h3>
                                                <p className={styles.cardExcerpt}>
                                                    {truncate(article.description, 130)}
                                                </p>
                                                <Link
                                                    href={`/blog/${article.id}`}
                                                    className={styles.readMore}
                                                >
                                                    Lire l’article
                                                    <ArrowRightOutlined aria-hidden="true" />
                                                </Link>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            )}

                            {(meta?.total ?? 0) > PAGE_SIZE && (
                                <div className={styles.pagination}>
                                    <Pagination
                                        current={page}
                                        pageSize={PAGE_SIZE}
                                        total={meta?.total}
                                        onChange={setPage}
                                        showSizeChanger={false}
                                        showTotal={(total, range) =>
                                            `${range[0]}–${range[1]} sur ${total} articles`
                                        }
                                        aria-label="Pagination des articles"
                                    />
                                </div>
                            )}
                        </>
                    ) : (
                        <div className={styles.emptyState}>
                            <Empty
                                description={
                                    debouncedTerm
                                        ? 'Aucun article ne correspond à votre recherche.'
                                        : 'Les prochains articles seront bientôt publiés.'
                                }
                            />
                            {debouncedTerm && (
                                <button
                                    type="button"
                                    className={styles.clearSearch}
                                    onClick={() => setSearchTerm('')}
                                >
                                    Effacer la recherche
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </section>
        </main>
    );
};

export default BlogPage;
