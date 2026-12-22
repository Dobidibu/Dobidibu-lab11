-- Демонстрационные данные магазина. Команду можно запускать повторно.
INSERT INTO users (id, full_name, email, phone)
VALUES (1, 'Демонстрационный покупатель', 'demo@domuyut.ru', '+7 900 000-00-00')
ON CONFLICT (id) DO UPDATE SET full_name=EXCLUDED.full_name, email=EXCLUDED.email, phone=EXCLUDED.phone;

INSERT INTO categories (id, name, slug, description) VALUES
  (1, 'Освещение', 'lighting', 'Светильники и мягкий свет для дома'),
  (2, 'Декор', 'decor', 'Детали, которые создают настроение'),
  (3, 'Текстиль', 'textile', 'Тактильные ткани и уютные акценты'),
  (4, 'Хранение', 'storage', 'Порядок с красивыми деталями'),
  (5, 'Кухня', 'kitchen', 'Посуда и полезные вещи для кухни')
ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, slug=EXCLUDED.slug, description=EXCLUDED.description;

INSERT INTO products (id, category_id, name, slug, description, price, old_price, image_url, stock_quantity, rating, review_count, is_featured) VALUES
  (1, 1, 'Настольная лампа «Сфера»', 'lamp-sphere', 'Лаконичная лампа с мягким рассеянным светом. Подойдёт для спальни, рабочего стола или уютного уголка для чтения.', 3490, 3990, '/images/lamp.jpg', 8, 4.9, 28, TRUE),
  (2, 2, 'Ваза «Олива»', 'vase-olive', 'Керамическая ваза с матовой фактурой и выразительным силуэтом. Красиво смотрится даже без букета.', 1790, NULL, '/images/vase.jpg', 14, 4.8, 19, TRUE),
  (3, 3, 'Подушка «Мягкий лен»', 'pillow-soft-linen', 'Декоративная подушка в спокойном молочном оттенке с фактурным плетением.', 1290, NULL, '/images/pillow.jpg', 20, 4.7, 36, FALSE),
  (4, 3, 'Комплект постельного белья «Лён»', 'linen-bedding-set', 'Натуральная фактура и спокойная клетка. Комплект для спальни в мягкой нейтральной гамме.', 4590, 5290, '/images/linen-set.jpg', 6, 4.9, 41, TRUE),
  (5, 4, 'Корзина плетёная «Рута»', 'woven-basket-ruta', 'Вместительная корзина для пледов, игрушек или мелочей. Натуральное плетение и удобные ручки.', 1490, NULL, '/images/basket.jpg', 12, 4.8, 23, FALSE),
  (6, 5, 'Чайник электрический «Тихий»', 'kettle-quiet', 'Минималистичный чайник в тёплом кремовом оттенке. Объём 1,5 литра.', 3290, 3690, '/images/kettle.jpg', 7, 4.6, 17, TRUE),
  (7, 2, 'Часы настенные «Сканди»', 'wall-clock-scandi', 'Настенные часы с деревянной рамой и простым циферблатом без лишних деталей.', 2490, NULL, '/images/clock.jpg', 5, 4.7, 12, FALSE),
  (8, 5, 'Набор посуды «Терра»', 'stoneware-set-terra', 'Керамический набор с природной крапчатой глазурью для красивой сервировки.', 2890, 3190, '/images/dinnerware.jpg', 10, 4.9, 32, TRUE),
  (9, 5, 'Френч-пресс «Утро»', 'french-press-morning', 'Стеклянный френч-пресс с металлической рамкой. Для неспешного утреннего кофе или чая.', 1190, NULL, '/images/french-press.jpg', 16, 4.8, 25, FALSE)
ON CONFLICT (id) DO UPDATE SET
  category_id=EXCLUDED.category_id, name=EXCLUDED.name, slug=EXCLUDED.slug,
  description=EXCLUDED.description, price=EXCLUDED.price, old_price=EXCLUDED.old_price,
  image_url=EXCLUDED.image_url, rating=EXCLUDED.rating, review_count=EXCLUDED.review_count,
  is_featured=EXCLUDED.is_featured;

INSERT INTO carts (id, user_id) VALUES (1, 1) ON CONFLICT (user_id) DO NOTHING;
INSERT INTO cart_items (cart_id, product_id, quantity)
SELECT 1, product_id, quantity FROM (VALUES (1,1),(5,1),(9,1)) AS demo(product_id, quantity)
ON CONFLICT (cart_id, product_id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('users','id'), GREATEST((SELECT COALESCE(MAX(id),1) FROM users),1));
SELECT setval(pg_get_serial_sequence('categories','id'), GREATEST((SELECT COALESCE(MAX(id),1) FROM categories),1));
SELECT setval(pg_get_serial_sequence('products','id'), GREATEST((SELECT COALESCE(MAX(id),1) FROM products),1));
SELECT setval(pg_get_serial_sequence('carts','id'), GREATEST((SELECT COALESCE(MAX(id),1) FROM carts),1));
