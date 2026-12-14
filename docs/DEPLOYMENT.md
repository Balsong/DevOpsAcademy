# GitHub Pages

Репозиторий: [Balsong/DevOpsAcademy](https://github.com/Balsong/DevOpsAcademy), основная ветка `main`.

В `.github/workflows/deploy.yml` подготовлены CI, browser tests, проверка агента и публикация статического `dist/`. Состояние автоматической публикации проверяйте во вкладке Actions; сам push исходников ещё не подтверждает успешный deploy.

Для публикации включите Settings → Pages → Source: GitHub Actions. Workflow сам вычисляет base path: `/REPOSITORY/`, а для `OWNER.github.io` — `/`. HashRouter сохраняет прямые ссылки без server-side routing.

Pull Request выполняет проверки без публикации; push в main и ручной запуск публикуют только после успешных проверок. Build artifact содержит только dist; assets/, validators/, агент, SSH-ключи и .env в него не включаются. На GitHub Pages работает только статический frontend. Пользовательские прогресс и секреты в репозиторий не попадают.

Локальная проверка подкаталога:

```sh
VITE_BASE_PATH=/DevOpsAcademy/ npm run build
VITE_BASE_PATH=/DevOpsAcademy/ npm run test:e2e
```

Для обычного запуска снова выполните `npm run build`. HTTPS требуется для PWA вне localhost. Обновление service worker применяется кнопкой в приложении, чтобы не обрывать занятие. На телефоне и компьютере раздельные IndexedDB; переносите JSON вручную.
