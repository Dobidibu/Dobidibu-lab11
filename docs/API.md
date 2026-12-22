# REST API — ДомУют

Базовый адрес при локальном запуске: `http://localhost:3000/api`.
Все данные передаются в JSON. В случае ошибки сервер возвращает JSON вида `{ "error": "Описание ошибки" }`.

## Служебный маршрут

| Метод | Endpoint | Назначение |
|---|---|---|
| GET | `/health` | Проверка доступности PostgreSQL |

## Категории

| Метод | Endpoint | Назначение |
|---|---|---|
| GET | `/categories` | Список категорий с количеством товаров |
| GET | `/categories/:id` | Одна категория |
| POST | `/categories` | Создать категорию (`name`, `slug`, `description`) |
| PUT | `/categories/:id` | Изменить категорию |
| DELETE | `/categories/:id` | Удалить категорию, если на неё не ссылаются товары |

## Товары

| Метод | Endpoint | Назначение |
|---|---|---|
| GET | `/products?q=лампа&categoryId=1&sort=price-asc` | Каталог, поиск, фильтр и сортировка |
| GET | `/products/:id` | Подробная информация о товаре |
| POST | `/products` | Добавить товар |
| PUT | `/products/:id` | Изменить товар |
| DELETE | `/products/:id` | Удалить товар |

Поля товара: `name`, `slug`, `description`, `price`, `oldPrice`, `imageUrl`, `categoryId`, `stockQuantity`, `rating`, `reviewCount`, `isFeatured`.

## Покупатели

| Метод | Endpoint | Назначение |
|---|---|---|
| GET | `/users` | Список покупателей |
| GET | `/users/:id` | Покупатель по ID |
| POST | `/users` | Создать покупателя или обновить его по email (`fullName`, `email`, `phone`) |
| PUT | `/users/:id` | Изменить данные покупателя |
| DELETE | `/users/:id` | Удалить покупателя, если это не нарушает связи заказов |

## Корзина

| Метод | Endpoint | Назначение |
|---|---|---|
| GET | `/cart?userId=1` | Корзина и рассчитанные сервером суммы |
| POST | `/cart/items` | Добавить позицию (`userId`, `productId`, `quantity`) |
| PUT | `/cart/items/:productId` | Изменить количество (`userId`, `quantity`) |
| DELETE | `/cart/items/:productId?userId=1` | Удалить позицию |
| DELETE | `/cart?userId=1` | Очистить корзину |

Если `userId` не передан, используется демонстрационный покупатель из `DEMO_USER_ID`.

## Заказы

| Метод | Endpoint | Назначение |
|---|---|---|
| GET | `/orders?userId=1` | История заказов покупателя |
| GET | `/orders/:id?userId=1` | Заказ с позициями |
| POST | `/orders` | Оформить заказ из корзины |
| PUT | `/orders/:id/status` | Изменить статус (`new`, `processing`, `shipped`, `completed`, `cancelled`) |

Для `POST /orders` передаются `userId`, `customerName`, `customerEmail`, `customerPhone`, `address`. Создание заказа выполняется в транзакции: сервер блокирует строки товаров, перепроверяет складские остатки, рассчитывает стоимость, сохраняет снимок товарных позиций, уменьшает склад и очищает корзину.

## Примеры запросов

```bash
# Каталог
curl http://localhost:3000/api/products

# Добавить товар № 2 в корзину
curl -X POST http://localhost:3000/api/cart/items \
  -H "Content-Type: application/json" \
  -d '{"userId":1,"productId":2,"quantity":1}'

# Получить корзину
curl http://localhost:3000/api/cart?userId=1
```
