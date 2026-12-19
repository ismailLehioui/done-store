'use client';

import { CheckCircleFilled, DownOutlined, LockOutlined, ShoppingOutlined, UpOutlined } from '@ant-design/icons';
import Image from 'next/image';
import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import logoDark from '@/assets/logo-dark.png';
import { formatOrderNumber, GOVERNORATES, ORDER_PHONE_DISPLAY, ORDER_PHONE_LINK, SHIPPING_FEE } from '@/constants/shop';
import { useCreateShopOrderMutation, ShopOrder } from '@/redux/api/shopOrdersApi';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { CartLine, clearCart } from '@/redux/slice/shopSlice';
import { getUserInfo } from '@/service/auth.service';
import { formatPrice } from '@/utils/productPricing';
import styles from './checkout.module.css';

type Field = 'email' | 'phone' | 'firstName' | 'lastName' | 'address' | 'city' | 'governorate' | 'postalCode' | 'note';
const emptyForm: Record<Field, string> = {
    email: '', phone: '', firstName: '', lastName: '', address: '', city: '', governorate: '', postalCode: '', note: '',
};

const SummaryLines = ({ lines }: { lines: { key: string; name: string; image?: string | null; quantity: number; total: number }[] }) => (
    <ul className={styles.lines}>
        {lines.map((line) => (
            <li key={line.key} className={styles.line}>
                <span className={styles.thumb}>
                    {line.image ? <Image src={line.image} alt="" fill sizes="64px" className={styles.thumbImage} /> : <ShoppingOutlined />}
                    <span className={styles.qtyBadge} aria-label={`Quantité ${line.quantity}`}>{line.quantity}</span>
                </span>
                <span className={styles.lineName}>{line.name}</span>
                <span className={styles.linePrice}>{formatPrice(line.total)}</span>
            </li>
        ))}
    </ul>
);

const Totals = ({ subtotal, shipping, count }: { subtotal: number; shipping: number; count: number }) => (
    <dl className={styles.totals}>
        <div><dt>Sous-total · {count} article{count > 1 ? 's' : ''}</dt><dd>{formatPrice(subtotal)}</dd></div>
        <div><dt>Livraison</dt><dd>{formatPrice(shipping)}</dd></div>
        <div className={styles.grandTotal}><dt>Total</dt><dd><small>TND</small> {formatPrice(subtotal + shipping)}</dd></div>
    </dl>
);

const Confirmation = ({ order }: { order: ShopOrder }) => (
    <div className={styles.confirmation}>
        <CheckCircleFilled className={styles.confirmIcon} aria-hidden="true" />
        <p className={styles.confirmRef}>Commande {formatOrderNumber(order.orderNumber)}</p>
        <h1>Merci {order.firstName} !</h1>
        <p>
            Votre commande est enregistrée. Nous vous appelons au <strong>{order.phone}</strong> pour la confirmer
            avant l’expédition. Vous paierez <strong>{formatPrice(order.total)}</strong> en espèces à la livraison.
        </p>
        <div className={styles.confirmBox}>
            <SummaryLines
                lines={order.items.map((item) => ({
                    key: item.id, name: item.name, image: item.image, quantity: item.quantity,
                    total: Number(item.unitPrice) * item.quantity,
                }))}
            />
            <Totals
                subtotal={Number(order.subtotal)}
                shipping={Number(order.shippingFee)}
                count={order.items.reduce((sum, item) => sum + item.quantity, 0)}
            />
            <p className={styles.confirmAddress}>
                <strong>Livraison :</strong> {order.firstName} {order.lastName}, {order.address}, {order.city}
                {order.postalCode ? ` ${order.postalCode}` : ''}, {order.governorate}
            </p>
        </div>
        <Link href="/products" className={styles.submit}>Continuer mes achats</Link>
        <p className={styles.help}>Une question ? <a href={ORDER_PHONE_LINK}>{ORDER_PHONE_DISPLAY}</a></p>
    </div>
);

const CheckoutPage = () => {
    const dispatch = useAppDispatch();
    const { cart, hydrated } = useAppSelector((state) => state.shop);
    const [createOrder, { isLoading }] = useCreateShopOrderMutation();
    const [form, setForm] = useState(emptyForm);
    const [acceptTerms, setAcceptTerms] = useState(false);
    const [error, setError] = useState('');
    const [placedOrder, setPlacedOrder] = useState<ShopOrder | null>(null);
    const [summaryOpen, setSummaryOpen] = useState(false);

    // Signed-in customer: pre-fill the e-mail of the account.
    useEffect(() => {
        const email = getUserInfo()?.email;
        if (typeof email === 'string') setForm((current) => (current.email ? current : { ...current, email }));
    }, []);

    const lines = useMemo(
        () => cart.map((line: CartLine) => ({
            key: line.id, name: line.name, image: line.image, quantity: line.quantity, total: line.price * line.quantity,
        })),
        [cart],
    );
    const subtotal = lines.reduce((sum, line) => sum + line.total, 0);
    const count = lines.reduce((sum, line) => sum + line.quantity, 0);

    const update = (field: Field) => (event: { target: { value: string } }) =>
        setForm((current) => ({ ...current, [field]: event.target.value }));

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');
        if (!acceptTerms) {
            setError('Veuillez accepter les conditions générales de vente.');
            return;
        }
        try {
            const order = await createOrder({
                ...form,
                acceptTerms,
                items: cart.map((line) => ({ productId: line.id, quantity: line.quantity })),
            }).unwrap();
            setPlacedOrder(order);
            dispatch(clearCart());
            window.scrollTo({ top: 0 });
        } catch (err) {
            const message = (err as { data?: { message?: string } })?.data?.message;
            setError(message || `La commande n’a pas pu être envoyée. Réessayez ou appelez-nous au ${ORDER_PHONE_DISPLAY}.`);
        }
    };

    const header = (
        <header className={styles.header}>
            <Link href="/" aria-label="DONE TECH, accueil">
                <Image src={logoDark} alt="DONE TECH" width={120} height={62} priority />
            </Link>
            <Link href="/products" className={styles.headerLink}><ShoppingOutlined /> Boutique</Link>
        </header>
    );

    if (placedOrder) {
        return <div className={styles.page}>{header}<main className={styles.confirmWrap}><Confirmation order={placedOrder} /></main></div>;
    }

    if (hydrated && cart.length === 0) {
        return (
            <div className={styles.page}>
                {header}
                <main className={styles.confirmWrap}>
                    <div className={styles.confirmation}>
                        <ShoppingOutlined className={styles.emptyIcon} aria-hidden="true" />
                        <h1>Votre panier est vide</h1>
                        <p>Ajoutez des produits à votre panier pour passer commande.</p>
                        <Link href="/products" className={styles.submit}>Voir la boutique</Link>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className={styles.page}>
            {header}

            <button type="button" className={styles.summaryToggle} onClick={() => setSummaryOpen((open) => !open)} aria-expanded={summaryOpen}>
                <span><ShoppingOutlined /> {summaryOpen ? 'Masquer' : 'Afficher'} le récapitulatif {summaryOpen ? <UpOutlined /> : <DownOutlined />}</span>
                <strong>{formatPrice(subtotal + SHIPPING_FEE)}</strong>
            </button>

            <div className={styles.layout}>
                <main className={styles.formColumn}>
                    <form onSubmit={onSubmit} method="post" noValidate={false}>
                        <section className={styles.section} aria-labelledby="contact-title">
                            <h2 id="contact-title">Contact</h2>
                            <label className={styles.field}>
                                <span>Téléphone *</span>
                                <input type="tel" inputMode="tel" autoComplete="tel" required value={form.phone} onChange={update('phone')} placeholder="Ex : 52 548 570" />
                            </label>
                            <label className={styles.field}>
                                <span>E-mail (facultatif)</span>
                                <input type="email" autoComplete="email" value={form.email} onChange={update('email')} placeholder="Pour recevoir le suivi" />
                            </label>
                        </section>

                        <section className={styles.section} aria-labelledby="delivery-title">
                            <h2 id="delivery-title">Livraison</h2>
                            <label className={styles.field}>
                                <span>Pays</span>
                                <input value="Tunisie" disabled />
                            </label>
                            <div className={styles.row}>
                                <label className={styles.field}>
                                    <span>Prénom *</span>
                                    <input autoComplete="given-name" required maxLength={60} value={form.firstName} onChange={update('firstName')} />
                                </label>
                                <label className={styles.field}>
                                    <span>Nom *</span>
                                    <input autoComplete="family-name" required maxLength={60} value={form.lastName} onChange={update('lastName')} />
                                </label>
                            </div>
                            <label className={styles.field}>
                                <span>Adresse *</span>
                                <input autoComplete="street-address" required maxLength={200} value={form.address} onChange={update('address')} placeholder="Rue, numéro, immeuble, étage…" />
                            </label>
                            <div className={styles.row3}>
                                <label className={styles.field}>
                                    <span>Ville *</span>
                                    <input autoComplete="address-level2" required maxLength={80} value={form.city} onChange={update('city')} />
                                </label>
                                <label className={styles.field}>
                                    <span>Gouvernorat *</span>
                                    <select required value={form.governorate} onChange={update('governorate')} autoComplete="address-level1">
                                        <option value="" disabled>Choisir</option>
                                        {GOVERNORATES.map((name) => <option key={name} value={name}>{name}</option>)}
                                    </select>
                                </label>
                                <label className={styles.field}>
                                    <span>Code postal</span>
                                    <input inputMode="numeric" autoComplete="postal-code" pattern="\d{4}" maxLength={4} value={form.postalCode} onChange={update('postalCode')} />
                                </label>
                            </div>
                        </section>

                        <section className={styles.section} aria-labelledby="shipping-title">
                            <h2 id="shipping-title">Mode d’expédition</h2>
                            <div className={`${styles.choice} ${styles.choiceActive}`}>
                                <span>Livraison à domicile · toute la Tunisie</span>
                                <strong>{formatPrice(SHIPPING_FEE)}</strong>
                            </div>
                        </section>

                        <section className={styles.section} aria-labelledby="payment-title">
                            <h2 id="payment-title">Paiement</h2>
                            <p className={styles.muted}><LockOutlined /> Aucune donnée bancaire n’est demandée.</p>
                            <label className={`${styles.choice} ${styles.choiceActive}`}>
                                <span><input type="radio" name="payment" checked readOnly /> Paiement à la livraison</span>
                            </label>
                            <p className={styles.choiceNote}>Vous payez en espèces au livreur à la réception de votre colis.</p>
                        </section>

                        <section className={styles.section}>
                            <label className={styles.field}>
                                <span>Note pour la commande (facultatif)</span>
                                <textarea rows={3} maxLength={500} value={form.note} onChange={update('note')} placeholder="Horaire de livraison, point de repère…" />
                            </label>
                            <label className={styles.terms}>
                                <input type="checkbox" checked={acceptTerms} onChange={(event) => setAcceptTerms(event.target.checked)} required />
                                <span>
                                    J’ai lu et j’accepte les{' '}
                                    <Link href="/cgv" target="_blank">conditions générales de vente</Link>.
                                </span>
                            </label>
                        </section>

                        {error && <p className={styles.error} role="alert">{error}</p>}

                        <button type="submit" className={styles.submit} disabled={isLoading || !hydrated}>
                            {isLoading ? 'Envoi…' : 'Confirmer la commande'}
                        </button>
                        <p className={styles.help}>Besoin d’aide ? <a href={ORDER_PHONE_LINK}>{ORDER_PHONE_DISPLAY}</a></p>
                    </form>
                </main>

                <aside className={`${styles.summary} ${summaryOpen ? styles.summaryOpen : ''}`} aria-label="Récapitulatif de la commande">
                    <SummaryLines lines={lines} />
                    <Totals subtotal={subtotal} shipping={SHIPPING_FEE} count={count} />
                </aside>
            </div>
        </div>
    );
};

export default CheckoutPage;
