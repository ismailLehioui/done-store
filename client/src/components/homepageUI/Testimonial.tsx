'use client';

import { Alert, Empty } from 'antd';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import Image from 'next/image';
import avatar from '@/assets/avatar.jpg';
import { useReviewsQuery } from '@/redux/api/reviewsApi';
import styles from './Testimonial.module.css';

const Testimonial = () => {
    const { data, isError, isLoading } = useReviewsQuery({ limit: 10 });
    const reviews = data?.review?.data || [];

    return (
        <section className={styles.section}>
            <div className={`container ${styles.container}`}>
                <header className={styles.sectionHeader}>
                    <span className={styles.eyebrow}>La parole à nos clients</span>
                    <h2 className={styles.title}>Ils nous font confiance</h2>
                    <p className={styles.description}>
                        Découvrez les retours de nos clients après leur passage chez DONE TECH.
                    </p>
                </header>

                {isLoading ? (
                    <div className={styles.skeletonGrid} aria-label="Chargement des témoignages">
                        {Array.from({ length: 3 }).map((_, index) => (
                            <div className={styles.skeletonCard} key={index}>
                                <span className={styles.skeletonAvatar} />
                                <span className={styles.skeletonLine} />
                                <span className={`${styles.skeletonLine} ${styles.skeletonLineShort}`} />
                                <span className={styles.skeletonParagraph} />
                            </div>
                        ))}
                    </div>
                ) : isError ? (
                    <Alert
                        className={styles.stateMessage}
                        type="error"
                        showIcon
                        message="Les témoignages ne sont pas disponibles pour le moment."
                    />
                ) : reviews.length > 0 ? (
                    <Swiper
                        className={styles.swiper}
                        modules={[Autoplay, Pagination, Navigation]}
                        spaceBetween={24}
                        slidesPerView={1}
                        // keep a normal card width and centre the row when there are only 1–2 reviews
                        centerInsufficientSlides
                        autoplay={reviews.length > 1 ? { delay: 5000, disableOnInteraction: false } : false}
                        pagination={reviews.length > 1 ? { clickable: true } : false}
                        navigation={reviews.length > 3}
                        breakpoints={{
                            640: { slidesPerView: 2 },
                            1024: { slidesPerView: 3 },
                        }}
                    >
                        {reviews.map((review: any) => (
                            <SwiperSlide className={styles.slide} key={review.id}>
                                <article className={styles.reviewCard}>
                                    <span className={styles.quoteMark} aria-hidden="true">“</span>
                                    <span className={styles.reviewTopic}>
                                        {review.title || 'Avis client'}
                                    </span>
                                    <p className={styles.reviewText}>{review.description}</p>
                                    <div className={styles.reviewer}>
                                        <Image
                                            src={review.user?.profileImg || avatar}
                                            alt=""
                                            width={52}
                                            height={52}
                                            className={styles.reviewerAvatar}
                                        />
                                        <div className={styles.reviewerDetails}>
                                            <strong>{review.user?.name || 'Client DONE TECH'}</strong>
                                            <span>Client</span>
                                        </div>
                                    </div>
                                </article>
                            </SwiperSlide>
                        ))}
                    </Swiper>
                ) : (
                    <div className={styles.stateMessage}>
                        <Empty description="Les témoignages de nos clients apparaîtront ici." />
                    </div>
                )}
            </div>
        </section>
    );
};

export default Testimonial;
