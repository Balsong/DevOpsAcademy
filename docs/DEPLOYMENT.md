# GitHub Pages

Репозиторий: [Balsong/DevOpsAcademy](https://github.com/Balsong/DevOpsAcademy), основная ветка `main`.

Сайт: **https://balsong.github.io/DevOpsAcademy/**. Репозиторий публичный; Pages настроен с `build_type: workflow`, HTTPS включён. Статический frontend не зависит от включённого MacBook. Реальные лаборатории требуют отдельного учебного окружения; они не могут выполняться внутри GitHub Pages.

Workflow `.github/workflows/deploy.yml` запускается на каждый push в `main`, на Pull Request к `main` и вручную через Actions → Verify and deploy Academy → Run workflow. Только `main` может публиковаться. Личный токен в Actions Secrets не нужен: используется временный `GITHUB_TOKEN` и OIDC.

1. `verify`: Node 24, Python 3.12, `npm ci`; скан исходников и истории на известные форматы секретов; контент, unit-тесты, сборка и статический артефакт; агент, реальные Docker-валидаторы; Chromium desktop, iPhone / WebKit и Android. На ошибке сохраняются browser traces.
2. `deploy`: `actions/configure-pages@v5` проверяет настройку Pages, `actions/deploy-pages@v4` публикует загруженный `actions/upload-pages-artifact@v4` артефакт. Разрешения `pages: write`, `id-token: write` выдаются только этому job; для остальных — `contents: read`. Активный deploy не прерывается новым push.
3. `verify-publication`: проверяет HTTP 200 для HTML, JS, CSS, manifest, всех иконок, шрифта и service worker, а также совпадение `build-info.json` с SHA текущего workflow. Повторяет проверку при задержке CDN.

`VITE_BASE_PATH=/DevOpsAcademy/` задаётся в workflow. Vite использует его для JS, CSS и шрифта; PWA — для `id`, `scope` и `start_url`. HashRouter (`/#/learn`, `/#/lesson/linux-01`) сохраняет прямые ссылки и перезагрузку без серверной маршрутизации. Для локального dev по-прежнему используется `/`.

Pull Request выполняет проверки без публикации; push в main и ручной запуск публикуют только после успешных проверок. Build artifact содержит только dist; assets/, validators/, агент, SSH-ключи и .env в него не включаются. На GitHub Pages работает только статический frontend. Пользовательские прогресс и секреты в репозиторий не попадают.

Локальная проверка подкаталога:

```sh
VITE_BASE_PATH=/DevOpsAcademy/ npm run build
VITE_BASE_PATH=/DevOpsAcademy/ npm run test:e2e
```

Для обычного запуска снова выполните `npm run build`. HTTPS требуется для PWA вне localhost. Обновление service worker применяется кнопкой в приложении, чтобы не обрывать занятие. На телефоне и компьютере раздельные IndexedDB; переносите JSON вручную.

`npm run verify:site` проверяет публичный адрес. Для проверки конкретной версии задайте `EXPECTED_COMMIT=<полный SHA>`. CI использует собственный `GITHUB_SHA` автоматически. `PLAYWRIGHT_BASE_URL=https://balsong.github.io/DevOpsAcademy/ npm run test:e2e -- tests/e2e/deployment.spec.ts` проверяет опубликованную версию без локального сервера.

Имя IndexedDB и схема данных сохранены. Обновление приложения не очищает прогресс, заметки и отчёты. Хранилище зависит от origin: локальные данные переносятся через существующий JSON backup. Постоянное хранилище не является облачной синхронизацией и может очищаться браузером или пользователем.
