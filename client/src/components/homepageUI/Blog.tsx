'use client';

import Image from 'next/image';
import Link from 'next/link';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import { Alert, Empty } from 'antd';
import { ArrowRightOutlined, CalendarOutlined, UserOutlined } from '@ant-design/icons';
import { useBlogsQuery } from '@/redux/api/blogApi';
import { truncate } from '@/helpers/truncate';
import styles from './Blog.module.css';

const Blog = () => {
    const { data, isError, isLoading } = useBlogsQuery({ limit: 3 });
    const articles = data?.blogs?.data || [];

    return (
        <section className={styles.section}>
            <div className={`container ${styles.container}`}>
                <header className={styles.sectionHeader}>
                    <div>
                        <span className={styles.eyebrow}>Conseils & actualités</span>
                        <h2 className={styles.title}>Le journal DONE TECH</h2>
                        <p className={styles.description}>
                            Nouveautés, conseils pratiques et actualités de la boutique.
                        </p>
                    </div>
                    <Link href="/blog" className={styles.allArticlesLink}>
                        Toutes les actualités
                        <ArrowRightOutlined aria-hidden="true" />
                    </Link>
                </header>

                {isLoading ? (
                    <div className={styles.articleGrid} aria-label="Chargement des articles">
                        {Array.from({ length: 3 }).map((_, index) => (
                            <div className={styles.skeletonCard} key={index}>
                                <div className={styles.skeletonImage} />
                                <div className={styles.skeletonBody}>
                                    <span className={styles.skeletonLine} />
                                    <span className={`${styles.skeletonLine} ${styles.skeletonLineShort}`} />
                                    <span className={styles.skeletonParagraph} />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : isError ? (
                    <Alert
                        className={styles.stateMessage}
                        type="error"
                        showIcon
                        message="Les articles ne sont pas disponibles pour le moment."
                    />
                ) : articles.length > 0 ? (
                    <div
                        className={[
                            styles.articleGrid,
                            articles.length === 1 ? styles.singleArticle : '',
                            articles.length === 2 ? styles.twoArticles : '',
                        ].filter(Boolean).join(' ')}
                    >
                        {articles.map((article: any) => {
                            const publishedAt =
                                article.createdAt && dayjs(article.createdAt).isValid()
                                    ? dayjs(article.createdAt).locale('fr').format('D MMMM YYYY')
                                    : null;

                            return (
                                <article className={styles.articleCard} key={article.id}>
                                    <Link
                                        href={`/blog/${article.id}`}
                                        className={styles.imageLink}
                                        aria-label={`Lire l’article : ${article.title}`}
                                    >
                                        {article.img ? (
                                            <Image
                                                src={article.img}
                                                alt={article.title || 'Illustration de l’article'}
                                                fill
                                                sizes="(max-width: 767px) 100vw, (max-width: 1100px) 50vw, 33vw"
                                                className={styles.articleImage}
                                            />
                                        ) : (
                                            <span className={styles.imageFallback}>DONE TECH</span>
                                        )}
                                        <span className={styles.imageBadge}>Actualité</span>
                                    </Link>

                                    <div className={styles.articleBody}>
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
                                        <h3 className={styles.articleTitle}>
                                            <Link href={`/blog/${article.id}`}>
                                                {truncate(article.title, 72)}
                                            </Link>
                                        </h3>
                                        <p className={styles.articleExcerpt}>
                                            {truncate(article.description, 150)}
                                        </p>
                                        <Link href={`/blog/${article.id}`} className={styles.readMore}>
                                            Lire l’article
                                            <ArrowRightOutlined aria-hidden="true" />
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className={styles.stateMessage}>
                        <Empty description="Les prochains articles seront bientôt publiés." />
                    </div>
                )}
            </div>
        </section>
    );
};

export default Blog;
