'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Empty } from 'antd';
import { useBlogsQuery } from '@/redux/api/blogApi';
import styles from './BlogAside.module.css';

const formatDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? ''
        : new Intl.DateTimeFormat('fr-TN', { dateStyle: 'medium' }).format(date);
};

const BlogAside = () => {
    const { data, isError, isLoading } = useBlogsQuery({ limit: 4 });
    const articles = data?.blogs?.data ?? [];

    return (
        <section className={styles.panel} aria-labelledby="recent-articles-title">
            <header className={styles.header}>
                <span className={styles.eyebrow}>À lire aussi</span>
                <h2 id="recent-articles-title">Articles récents</h2>
            </header>

            {isLoading && (
                <div className={styles.list} role="status" aria-label="Chargement des articles récents">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <div className={styles.skeleton} key={index}>
                            <span />
                            <div>
                                <span />
                                <span />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {isError && (
                <p className={styles.message} role="alert">
                    Les articles récents sont indisponibles.
                </p>
            )}

            {!isLoading && !isError && articles.length === 0 && (
                <Empty description="Aucun article récent." />
            )}

            {!isLoading && !isError && articles.length > 0 && (
                <ul className={styles.list}>
                    {articles.map((article: { id: string; title: string; img?: string | null; createdAt: string }) => (
                        <li key={article.id}>
                            <Link href={`/blog/${article.id}`} className={styles.articleLink}>
                                {article.img ? (
                                    <Image
                                        src={article.img}
                                        alt=""
                                        width={72}
                                        height={72}
                                        className={styles.thumbnail}
                                    />
                                ) : (
                                    <span className={styles.thumbnailPlaceholder} aria-hidden="true">DT</span>
                                )}
                                <span className={styles.articleInfo}>
                                    <strong>{article.title}</strong>
                                    <time dateTime={article.createdAt}>{formatDate(article.createdAt)}</time>
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
};

export default BlogAside;
