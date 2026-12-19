import { z } from "zod";
import { GOVERNORATES, MAX_ITEMS_PER_ORDER, MAX_QUANTITY_PER_LINE, SHOP_ORDER_STATUSES } from "./shopOrders.constant";

const text = (label: string, max: number) =>
    z.string({ message: `${label} requis` }).trim().min(1, `${label} requis`).max(max, `${label} trop long`);

/** Tunisian mobile or landline: 8 digits, optional +216 / 00216 prefix, spaces allowed. */
const tunisianPhone = z
    .string({ message: "Téléphone requis" })
    .transform((value) => value.replace(/[\s.-]/g, "").replace(/^(\+|00)216/, ""))
    .refine((value) => /^[2-9]\d{7}$/.test(value), "Numéro de téléphone tunisien invalide (8 chiffres)");

export const createShopOrderSchema = z.object({
    email: z.union([z.literal(""), z.string().trim().toLowerCase().email("E-mail invalide").max(120)]).optional(),
    firstName: text("Prénom", 60),
    lastName: text("Nom", 60),
    phone: tunisianPhone,
    address: text("Adresse", 200),
    city: text("Ville", 80),
    governorate: z.enum(GOVERNORATES, { message: "Gouvernorat invalide" }),
    postalCode: z.union([z.literal(""), z.string().trim().regex(/^\d{4}$/, "Code postal invalide (4 chiffres)")]).optional(),
    note: z.string().trim().max(500, "Note trop longue").optional(),
    acceptTerms: z.literal(true, { message: "Vous devez accepter les conditions générales de vente" }),
    items: z
        .array(z.object({
            productId: z.string().min(1).max(64),
            quantity: z.coerce.number().int().min(1).max(MAX_QUANTITY_PER_LINE),
        }))
        .min(1, "Votre panier est vide")
        .max(MAX_ITEMS_PER_ORDER, "Trop d'articles dans une seule commande"),
});

export const updateShopOrderStatusSchema = z.object({
    status: z.enum(SHOP_ORDER_STATUSES, { message: "Statut invalide" }),
});

export type CreateShopOrderInput = z.infer<typeof createShopOrderSchema>;
