'use client';

import { Alert, Empty } from 'antd';
import { ArrowLeftOutlined, CalendarOutlined, UserOutlined } from '@ant-design/icons';
import Image from 'next/image';
import Link from 'next/link';
import BlogAside from './BlogAside';
import FBreadCrumb from '../UI/FBreadCrumb';
import { useGetBlogQuery } from '@/redux/api/blogApi';
import styles from './BlogDetail.module.css';

const formatDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? ''
        : new Intl.DateTimeFormat('fr-TN', { dateStyle: 'long' }).format(date);
};

const BlogDetail = ({ id }: { id: string }) => {
    const { data, isError, isLoading } = useGetBlogQuery(id);

    return (
        <main className={styles.page}>
            <div className={`container ${styles.container}`}>
                <div className={styles.breadcrumb}>
                    <FBreadCrumb items={[{ label: 'Actualités', link: '/blog' }]} />
                </div>

                {isLoading && (
                    <div className={styles.state} role="status">
                        Chargement de l’article…
                    </div>
                )}

                {isError && (
                    <Alert
                        type="error"
                        showIcon
                        message="Impossible de charger cet article."
                        description={<Link href="/blog">Retour aux actualités</Link>}
                    />
                )}

                {!isLoading && !isError && !data && (
                    <div className={styles.state}>
                        <Empty description="Cet article est introuvable." />
                        <Link href="/blog" className={styles.backLink}>
                            <ArrowLeftOutlined aria-hidden="true" />
                            Toutes les actualités
                        </Link>
                    </div>
                )}

                {!isLoading && !isError && data && (
                    <div className={styles.layout}>
                        <article className={styles.article}>
                            {data.img && (
                                <div className={styles.cover}>
                                    <Image
                                        src={data.img}
                                        alt={data.title}
                                        fill
                                        priority
                                        sizes="(max-width: 900px) 100vw, 780px"
                                        className={styles.coverImage}
                                    />
                                </div>
                            )}

                            <div className={styles.content}>
                                <span className={styles.eyebrow}>Actualités DONE TECH</span>
                                <h1 className={styles.title}>{data.title}</h1>

                                <div className={styles.metadata}>
                                    {data.user?.name && (
                                        <span>
                                            <UserOutlined aria-hidden="true" />
                                            {data.user.name}
                                        </span>
                                    )}
                                    {data.createdAt && (
                                        <time dateTime={data.createdAt}>
                                            <CalendarOutlined aria-hidden="true" />
                                            {formatDate(data.createdAt)}
                                        </time>
                                    )}
                                </div>

                                <div className={styles.separator} />
                                <div className={styles.description}>{data.description}</div>
                                <Link href="/blog" className={styles.backLink}>
                                    <ArrowLeftOutlined aria-hidden="true" />
                                    Toutes les actualités
                                </Link>
                            </div>
                        </article>

                        <aside className={styles.sidebar}>
                            <BlogAside />
                        </aside>
                    </div>
                )}
            </div>
        </main>
    );
};

export default BlogDetail;
