'use client';

import dynamic from 'next/dynamic';

/** Testimonials sit far below the fold: Swiper (JS + CSS) loads in its own chunk, not in the initial bundle. */
const LazyTestimonial = dynamic(() => import('./Testimonial'), { ssr: false });

export default LazyTestimonial;
