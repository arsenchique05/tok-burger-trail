# Tok Burger Trail

Сделай фронтенд демо-сайта заказов бургерной "Tok Burger". React + Vite, язык русский, в первую очередь для телефона. Бэкенд уже готов (Django REST): свою базу, Supabase и моки не создавай, все данные бери из API.

BASE_URL = http://127.0.0.1:8000/api
Вынеси BASE_URL в одну константу. Авторизации нет. Слэш в конце URL обязателен. Бэкенд работает локально, поэтому в превью он может быть недоступен: тогда просто покажи ошибку с кнопкой "Повторить", моками не подменяй.

API

1. GET /branches/
[{"id":1,"name":"...","address":"...","working_hours":"10:00–23:00"}]

2. GET /menu/
[{"id":1,"name":"Бургеры","products":[{"id":1,"name":"...","description":"","price":2000,"image_url":""}]}]
Если image_url пустой, покажи заглушку.

3. POST /orders/  (Content-Type: application/json)
{"branch":1,"delivery_type":"delivery","customer_name":"Тест","phone":"+7 700 000 00 00","address":"Тестовый адрес","items":[{"product":1,"quantity":2}]}
delivery_type: "delivery" или "pickup". address обязателен только для delivery. quantity от 1 до 20. Цену и сумму не отправляй. id филиала и блюд бери из API.
Успех: 201, тело как в пункте 4. Ошибка: 400, объект вида {"поле":["текст"]}, покажи текст пользователю.

4. GET /orders/{public_id}/
{"id":1,"public_id":"uuid","branch":{"id":1,"name":"...","address":"...","working_hours":"..."},"delivery_type":"delivery","total":4000,"status":"cooking","status_label":"Готовится","courier":null,"items":[{"product":1,"name":"...","quantity":2,"price":2000}],"created_at":"ISO 8601"}
status: accepted, cooking, ready, on_the_way, delivered, cancelled.

ЭКРАНЫ
1. Выбор филиала.
2. Меню по категориям, кнопка добавления, корзина внизу.
3. Корзина и оформление: доставка или самовывоз, имя, телефон, адрес. Поля заранее заполнены тестовыми данными.
4. Статус заказа: полоса прогресса, опрос пункта 4 каждые 3 секунды. Шаги для самовывоза: Принят, Готовится, Готов (на ready опрос продолжать). Для доставки: Принят, Готовится, В пути, Выдан. Опрос останавливать на delivered и cancelled, для cancelled показать "Заказ отменён". Если courier не null, покажи его.

ЕЩЁ
- Кнопка "Повторить заказ": последний заказ храни в localStorage, недоступные блюда пропускай.
- Корзину не теряй при обновлении страницы.
- Везде видная плашка: "Демо: заказы не принимаются, время ускорено".
- Состояния загрузки и ошибки.
- Валюта ₸. Логотип не выдумывай, напиши название текстом.

Карту пока не делаем: пользователь сам выбирает нужный филиал из списка.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3c2c8361-bf35-4e36-a655-a2bf235d8d31).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
