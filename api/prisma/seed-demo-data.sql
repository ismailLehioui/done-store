BEGIN;

DO $seed$
DECLARE
    v_customer_id TEXT;
    v_author_id TEXT;
BEGIN
    SELECT "id"
    INTO v_customer_id
    FROM "users"
    ORDER BY
        CASE WHEN "role"::TEXT = 'customer' THEN 0 ELSE 1 END,
        "createdAt" ASC
    LIMIT 1;

    SELECT "id"
    INTO v_author_id
    FROM "users"
    ORDER BY
        CASE WHEN "role"::TEXT IN ('admin', 'super_admin') THEN 0 ELSE 1 END,
        "createdAt" ASC
    LIMIT 1;

    IF v_customer_id IS NULL OR v_author_id IS NULL THEN
        RAISE EXCEPTION
            'Create at least one user before running this seed script. The users table will not be modified.';
    END IF;

    INSERT INTO "product_categories"
        ("id", "name", "slug", "description", "isActive", "createdAt", "updatedAt")
    VALUES
        ('00000000-0000-4000-8000-000000000101', 'Téléphones', 'demo-telephones',
         'Téléphones neufs et reconditionnés.', TRUE, NOW(), NOW()),
        ('00000000-0000-4000-8000-000000000102', 'Accessoires', 'demo-accessoires',
         'Accessoires et solutions de protection pour smartphones.', TRUE, NOW(), NOW()),
        ('00000000-0000-4000-8000-000000000103', 'Pièces détachées', 'demo-pieces-detachees',
         'Pièces détachées pour la réparation de smartphones.', TRUE, NOW(), NOW())
    ON CONFLICT ("slug") DO UPDATE
    SET "description" = EXCLUDED."description",
        "isActive" = TRUE,
        "updatedAt" = NOW();

    INSERT INTO "products"
        ("id", "name", "slug", "description", "brand", "model", "price",
         "condition", "stock", "images", "isPublished", "categoryId", "createdAt", "updatedAt")
    SELECT
        seed."id", seed."name", seed."slug", seed."description", seed."brand",
        seed."model", seed."price", seed."condition"::"ProductCondition",
        seed."stock", ARRAY[]::TEXT[], TRUE, category."id", NOW(), NOW()
    FROM (VALUES
        ('00000000-0000-4000-8000-000000000201', 'iPhone 13 128 Go reconditionné',
         'demo-iphone-13-128-go', 'iPhone 13 reconditionné, testé et prêt à l’emploi.',
         'Apple', 'iPhone 13', 429.000, 'used', 5, 'demo-telephones'),
        ('00000000-0000-4000-8000-000000000202', 'Samsung Galaxy S22 reconditionné',
         'demo-samsung-galaxy-s22', 'Galaxy S22 reconditionné et vérifié par notre équipe.',
         'Samsung', 'Galaxy S22', 349.000, 'used', 3, 'demo-telephones'),
        ('00000000-0000-4000-8000-000000000203', 'Coque de protection universelle',
         'demo-coque-protection', 'Coque de protection transparente avec bords renforcés.',
         'DONE TECH', 'Protection universelle', 14.900, 'new', 20, 'demo-accessoires'),
        ('00000000-0000-4000-8000-000000000204', 'Chargeur USB-C 25 W',
         'demo-chargeur-usb-c-25w', 'Chargeur secteur USB-C 25 W.',
         'DONE TECH', 'USB-C 25 W', 19.900, 'new', 15, 'demo-accessoires'),
        ('00000000-0000-4000-8000-000000000205', 'Écran de remplacement iPhone 13',
         'demo-ecran-iphone-13', 'Écran de remplacement compatible avec iPhone 13.',
         'Compatible', 'Écran iPhone 13', 89.000, 'new', 8, 'demo-pieces-detachees')
    ) AS seed("id", "name", "slug", "description", "brand", "model", "price",
              "condition", "stock", "category_slug")
    JOIN "product_categories" AS category ON category."slug" = seed."category_slug"
    ON CONFLICT ("slug") DO NOTHING;

    INSERT INTO "services"
        ("id", "appointment_date", "userId", "deviceType", "issueDescription",
         "technician", "estimated_completion_time", "pickup_date", "status",
         "isPaid", "isReady", "isFixed", "deviceIssue", "img", "createdAt", "updatedAt")
    VALUES
        ('00000000-0000-4000-8000-000000000301',
         NOW() + INTERVAL '1 day', v_customer_id, 'iPhone 13',
         'Remplacement de l’écran et vérification du tactile.',
         'Équipe DONE TECH', NOW() + INTERVAL '2 days', NULL, 'scheduled',
         FALSE, FALSE, FALSE, 'Écran fissuré', NULL, NOW(), NOW()),
        ('00000000-0000-4000-8000-000000000302',
         NOW() - INTERVAL '1 day', v_customer_id, 'Samsung Galaxy S21',
         'Diagnostic et remplacement de la batterie.',
         'Équipe DONE TECH', NOW() + INTERVAL '2 days', NULL, 'awaiting_parts',
         FALSE, FALSE, FALSE, 'Autonomie faible', NULL, NOW(), NOW()),
        ('00000000-0000-4000-8000-000000000303',
         NOW() - INTERVAL '5 days', v_customer_id, 'iPhone 11',
         'Remplacement du connecteur de charge et test de fonctionnement.',
         'Équipe DONE TECH', NOW() - INTERVAL '3 days', NOW() - INTERVAL '2 days',
         'completed', TRUE, TRUE, TRUE, 'Ne charge plus', NULL, NOW(), NOW())
    ON CONFLICT ("id") DO NOTHING;

    INSERT INTO "orders"
        ("id", "hardware", "software", "parts", "technician_bill", "totalAmount",
         "tax", "oversarbation", "invoiceNumber", "serviceId", "isPaid", "createdAt", "updatedAt")
    VALUES
        ('00000000-0000-4000-8000-000000000401', 0, 0, 'Écran de remplacement',
         4500, 89500, 4500, 'Donnée de démonstration', 'DEMO-INV-001',
         '00000000-0000-4000-8000-000000000301', FALSE, NOW(), NOW()),
        ('00000000-0000-4000-8000-000000000402', 0, 0, 'Batterie compatible',
         3500, 59900, 3000, 'En attente de réception de la pièce', 'DEMO-INV-002',
         '00000000-0000-4000-8000-000000000302', FALSE, NOW(), NOW()),
        ('00000000-0000-4000-8000-000000000403', 0, 0, 'Connecteur de charge',
         3000, 49900, 2500, 'Réparation terminée', 'DEMO-INV-003',
         '00000000-0000-4000-8000-000000000303', TRUE, NOW(), NOW())
    ON CONFLICT ("id") DO NOTHING;

    INSERT INTO "reviews"
        ("id", "title", "description", "userId", "createdAt", "updatedAt")
    VALUES
        ('00000000-0000-4000-8000-000000000501', 'Service rapide',
         'Accueil professionnel et réparation effectuée rapidement.', v_customer_id, NOW(), NOW()),
        ('00000000-0000-4000-8000-000000000502', 'Très satisfait',
         'Mon téléphone fonctionne parfaitement après la réparation.', v_customer_id, NOW(), NOW()),
        ('00000000-0000-4000-8000-000000000503', 'Bon conseil',
         'Équipe à l’écoute et tarifs expliqués clairement.', v_customer_id, NOW(), NOW())
    ON CONFLICT ("id") DO NOTHING;

    INSERT INTO "blogs"
        ("id", "title", "description", "img", "userId", "createdAt", "updatedAt")
    VALUES
        ('00000000-0000-4000-8000-000000000601', 'Comment préserver la batterie de son smartphone ?',
         'Évitez les températures extrêmes, utilisez un chargeur adapté et gardez votre téléphone à jour. Si la batterie se décharge rapidement, un diagnostic peut identifier son état.',
         NULL, v_author_id, NOW(), NOW()),
        ('00000000-0000-4000-8000-000000000602', 'Écran fissuré : pourquoi faire réparer rapidement ?',
         'Une fissure peut s’aggraver et réduire la protection de l’écran. Faites examiner l’appareil pour choisir une réparation adaptée avant que d’autres composants soient affectés.',
         NULL, v_author_id, NOW(), NOW()),
        ('00000000-0000-4000-8000-000000000603', 'Reconditionné : les points à vérifier avant l’achat',
         'Vérifiez l’état général, les fonctions principales, la capacité de la batterie et les conditions de garantie avant de choisir un appareil reconditionné.',
         NULL, v_author_id, NOW(), NOW())
    ON CONFLICT ("id") DO NOTHING;
END
$seed$;

COMMIT;
