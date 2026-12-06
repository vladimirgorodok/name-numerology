# Числовой профиль имени

Расчёт числовых профилей имён по дням недели и месяцам.

## Что это

Автономное приложение без привязки к внешним платформам и аккаунтам.
Android-сборка (Capacitor) включает интерфейс внутрь APK.

## Возможности

- Расчёт числового профиля по имени.
- Разбивка по дням недели, месяцам и числам.
- Сохранение истории расчётов на устройстве.
- Полностью офлайн.

## Разработка

```bash
npm install
npm run dev        # http://localhost:3000
```

## Сборка сайта

```bash
npm run build      # статика в out/
```

## Сборка APK

```bash
npm run android
```

Готовый файл:

```
cap-android/android/app/build/outputs/apk/debug/app-debug.apk
```

## Значки и сплэш

Исходники в `assets/`: `icon.png` (с фоном), `foreground.png` (символ),
`splash.png`. Из них `android/make_graphics.py` рисует adaptive-значок (safe zone и themed-icon на Android 13+), круглый значок и сплэши для всех ориентаций с логотипом и названием.

## Технологии

Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui, Capacitor 7.

## Лицензия

MIT — см. [LICENSE](LICENSE).
