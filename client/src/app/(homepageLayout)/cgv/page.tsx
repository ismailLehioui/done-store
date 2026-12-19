import type { Metadata } from 'next';
import Link from 'next/link';
import { ORDER_PHONE_DISPLAY, ORDER_PHONE_LINK, SHIPPING_FEE } from '@/constants/shop';
import { STORE_LOCATION } from '@/constants/store';
import { formatPrice } from '@/utils/productPricing';
import styles from './cgv.module.css';

export const metadata: Metadata = {
    title: 'DONE TECH | Conditions générales de vente',
    description: 'Conditions générales de vente de la boutique en ligne DONE TECH : commande, prix, livraison, paiement à la livraison, retours et garantie.',
};

const UPDATED_AT = '19/12/2026';

const sections = [
    {
        title: '1. Objet',
        body: (
            <p>
                Les présentes conditions générales de vente (CGV) encadrent les ventes de produits réalisées par DONE TECH
                sur son site internet, de la commande à la livraison, au paiement et au service après-vente. Toute commande
                validée sur le site vaut acceptation complète de ces conditions.
            </p>
        ),
    },
    {
        title: '2. Produits',
        body: (
            <p>
                Chaque produit est présenté avec ses caractéristiques essentielles, son état (neuf ou occasion), son prix et
                sa disponibilité. Nous veillons à l’exactitude de ces informations, mais une erreur reste possible. Si un
                produit devient indisponible après votre commande, nous vous contactons pour vous proposer un produit
                équivalent ou l’annulation de la commande, sans frais.
            </p>
        ),
    },
    {
        title: '3. Commande',
        body: (
            <>
                <p>
                    <strong>Passation.</strong> La commande est enregistrée lorsque vous cliquez sur « Confirmer la commande »
                    après avoir choisi vos produits, renseigné vos coordonnées de livraison et accepté les présentes CGV.
                    Un numéro de commande vous est alors attribué.
                </p>
                <p>
                    <strong>Confirmation.</strong> Notre équipe vous appelle au numéro indiqué pour confirmer la commande
                    avant l’expédition. Une commande que nous ne pouvons pas confirmer par téléphone peut être annulée.
                </p>
                <p>
                    <strong>Modification ou annulation.</strong> Pour modifier ou annuler une commande, contactez-nous au plus
                    vite au <a href={ORDER_PHONE_LINK}>{ORDER_PHONE_DISPLAY}</a>, avant son expédition.
                </p>
                <p>
                    DONE TECH se réserve le droit de refuser une commande anormale ou passée de mauvaise foi, notamment en cas
                    de litige antérieur avec le client.
                </p>
            </>
        ),
    },
    {
        title: '4. Prix',
        body: (
            <p>
                Les prix sont indiqués en dinars tunisiens (TND), toutes taxes comprises. Ils peuvent évoluer à tout moment ;
                la commande est facturée au prix affiché au moment de sa validation. Les frais de livraison s’ajoutent au
                prix des produits et sont affichés avant la confirmation de la commande.
            </p>
        ),
    },
    {
        title: '5. Paiement',
        body: (
            <p>
                Le paiement s’effectue <strong>à la livraison, en espèces</strong>, auprès du livreur, à la réception du colis.
                Aucune donnée bancaire n’est demandée sur le site.
            </p>
        ),
    },
    {
        title: '6. Livraison',
        body: (
            <>
                <p>
                    <strong>Zone et frais.</strong> Nous livrons dans toute la Tunisie. Les frais de livraison sont de{' '}
                    <strong>{formatPrice(SHIPPING_FEE)}</strong> par commande.
                </p>
                <p>
                    <strong>Délais.</strong> Le délai de livraison vous est communiqué lors de l’appel de confirmation. Il
                    dépend de votre gouvernorat et de la disponibilité des produits, et peut s’allonger en période de forte
                    demande ou pour des raisons indépendantes de notre volonté.
                </p>
                <p>
                    <strong>Réception.</strong> Vérifiez votre colis à la livraison. S’il est endommagé ou ne correspond pas à
                    votre commande, signalez-le-nous dans les 48 heures suivant la réception.
                </p>
            </>
        ),
    },
    {
        title: '7. Retours et rétractation',
        body: (
            <>
                <p>
                    <strong>Droit de rétractation.</strong> Conformément à la loi n° 2000-83 relative aux échanges et au commerce
                    électroniques, vous disposez de 10 jours ouvrables à compter de la réception du produit pour nous le
                    retourner, sans avoir à vous justifier.
                </p>
                <p>
                    <strong>Conditions.</strong> Le produit doit être retourné complet, dans son état et son emballage
                    d’origine, non utilisé, avec sa facture. Les frais de retour sont à votre charge, sauf produit défectueux
                    ou erreur de notre part.
                </p>
                <p>
                    <strong>Remboursement.</strong> Après réception et vérification du produit, nous vous remboursons le
                    montant payé dans un délai de 10 jours.
                </p>
            </>
        ),
    },
    {
        title: '8. Garantie et service après-vente',
        body: (
            <p>
                Les produits bénéficient de la garantie légale contre les vices cachés et de la garantie indiquée sur la
                fiche produit ou la facture (produits neufs ou d’occasion). En cas de panne ou de défaut, contactez-nous :
                notre atelier de réparation à Sahloul assure le diagnostic, la réparation, l’échange ou le remboursement
                selon les cas couverts.
            </p>
        ),
    },
    {
        title: '9. Données personnelles',
        body: (
            <p>
                Les informations recueillies lors de la commande (nom, téléphone, adresse, e-mail) servent uniquement à
                traiter et livrer votre commande et à assurer le service après-vente. Elles ne sont jamais vendues ; elles ne
                sont transmises qu’aux personnes chargées de la livraison ou lorsque la loi l’exige. Vous pouvez demander leur
                consultation, leur correction ou leur suppression en nous contactant.
            </p>
        ),
    },
    {
        title: '10. Responsabilité',
        body: (
            <p>
                DONE TECH ne saurait être tenue responsable des dommages résultant d’une mauvaise utilisation des produits,
                sauf faute grave de sa part. Les photos des produits sont non contractuelles.
            </p>
        ),
    },
    {
        title: '11. Propriété intellectuelle',
        body: (
            <p>
                Les textes, images, logos et éléments graphiques du site sont la propriété de DONE TECH ou de ses partenaires.
                Toute reproduction sans autorisation est interdite.
            </p>
        ),
    },
    {
        title: '12. Modification des CGV',
        body: (
            <p>
                DONE TECH peut modifier les présentes CGV à tout moment. Les conditions applicables sont celles en vigueur
                à la date de validation de votre commande.
            </p>
        ),
    },
    {
        title: '13. Droit applicable et litiges',
        body: (
            <p>
                Les présentes CGV sont soumises au droit tunisien. En cas de litige, contactez-nous d’abord pour trouver une
                solution amiable ; à défaut, le litige sera porté devant les tribunaux tunisiens compétents.
            </p>
        ),
    },
];

const CgvPage = () => (
    <main className={styles.page}>
        <article className={styles.article}>
            <p className={styles.eyebrow}>DONE TECH</p>
            <h1>Conditions générales de vente</h1>
            <p className={styles.updated}>Dernière mise à jour : {UPDATED_AT}</p>

            {sections.map((section) => (
                <section key={section.title} className={styles.section}>
                    <h2>{section.title}</h2>
                    {section.body}
                </section>
            ))}

            <section className={`${styles.section} ${styles.contact}`}>
                <h2>Contact</h2>
                <p>
                    DONE TECH · {STORE_LOCATION.address}
                    <br />
                    Téléphone et WhatsApp : <a href={ORDER_PHONE_LINK}>{ORDER_PHONE_DISPLAY}</a>
                    <br />
                    <Link href="/contact">Toutes nos coordonnées</Link>
                </p>
            </section>
        </article>
    </main>
);

export default CgvPage;
