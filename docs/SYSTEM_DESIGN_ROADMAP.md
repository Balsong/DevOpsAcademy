# System Design & Software Engineering

Самостоятельный курс внутри Academy. DevOps остаётся отдельным: его учебные файлы, 79 уроков, лаборатории, ID, IndexedDB и backup v1 не изменяются. Выбор курса — `#/`, прежняя главная DevOps — `#/devops`, остальные старые deep links сохранены. Новый маршрут — `#/system-design`.

## Программа и нагрузка

1. Computer Science: алгоритмы, Big O, ОС, процессы/потоки, память, конкурентность, параллельность, async и сеть.
2. Программирование: Python от типов и функций до генераторов, context managers и async; ООП, SOLID/DRY/KISS/YAGNI, паттерны, Clean Code/Architecture, ошибки, отладка, тесты, CLI, Git и дополнительный Go.
3. Backend: HTTP/HTTPS, REST/OpenAPI, FastAPI/middleware, auth/JWT/OAuth, background jobs, gRPC/WebSocket.
4. Данные: SQL/NoSQL/PostgreSQL/Redis, ограничения/нормализация, ACID/изоляция, индексы/EXPLAIN, pooling, репликация, партиции/шарды.
5. System Design: требования, RPS/storage, latency/throughput, масштабирование, LB/proxy/gateway/CDN/cache, stateless, HLD/LLD/C4/UML/ADR.
6. Распределённые системы: CAP/PACELC, consistency, Raft/election, locks/fencing, idempotency, транзакции, discovery, failure domains, distributed storage.
7. Паттерны: монолит/модульный монолит/микросервисы, DDD/hexagonal, event-driven/CQRS/Event Sourcing, Saga/Outbox, timeout/retry/breaker/bulkhead/backpressure/rate limit.
8. Highload: Kafka/RabbitMQ, delivery semantics, потоки/batches/checkpoints/cache, нагрузка/profiling/bottlenecks и degradation/overload.
9. Инфраструктурная архитектура: ARM64/Docker/Kubernetes, IaC/cloud/CI/CD/GitOps, blue-green/canary, observability/OTel/SLI/SLO/SLA/autoscale, DR/chaos/security/cost.
10. Двенадцать подробных кейсов: shortener, messenger, video, shop, marketplace, warehouse, price monitoring, notifications, учебный payment ledger, cloud control plane, distributed files, autoscaler.

План — около 100 часов вместе с самостоятельными заданиями: каждый модуль имеет одинаковую долю оценочного времени. Четыре модуля архитектуры дают 40%, три программирования/backend/данных — 30%, два инфраструктуры/highload — 20%, CS — 10%. Внутри оценочного времени 30% теория и 70% практика. Это учебный бюджет, а не измеренный факт и не обещание профессионального уровня за фиксированное число часов. Теория разбивается на мобильные сессии 5–20 минут; практика — компьютерные блоки 30–90 минут.

## Что реализовано

- 50 содержательных уроков, 100 вопросов с объяснениями, 100 карточек, 50 ориентиров собеседования, 51 термин. Первая авторская редакция, статус draft; независимая техническая/методическая рецензия не завершена.
- В уроке: простое объяснение, 3–5 тематических разделов, схема, код/SQL/контракт, решение и компромиссы, ошибки, задание, критерии, вопросы, интервальное повторение и рабочий конспект.
- Отдельные главная, программа, дерево навыков/прогресс, labs, trainers, cases, project, glossary, cards, interview, assessment и backup.
- 14 работающих тренажёров: редактор графа с drag/drop и мобильными кнопками, request path, balancing, lag/shards, LRU/TTL, failure capacity, RPS, storage, bounded queues, linear/binary search, настоящий SQLite/WASM worker, Python editor/local runner, интервью с timer/rubric, bottleneck model.
- 10 локальных лабораторий трёх уровней, downloadable starter и 16 стадий Pricewatch. Примеры решений скрыты в раскрываемом разборе; готовое приложение не подставляется вместо самостоятельного кода.
- Отдельный IndexedDB `system-design-academy-v1`, export/import `app=system-design-academy, version=1`. DevOps-копия отклоняется до записи. Схемы Zod, восстановление атомарно.
- PWA precache включает оба учебника, SQLite JS/WASM и starter ZIP. Сайт работает на Pages без локального backend. Практика с Docker/kind выполняется пользователем на компьютере.

## Реальная практика и доказательства

`workspace.zip` содержит compose с PostgreSQL 17/Redis 7 на loopback, зависимости, checklist, `check_solution.py` и `check_api.py`. Автоматически ничего не устанавливается и не запускается. Необходимые инструменты устанавливает учащийся.

Python runner действительно импортирует локальный `solution.py`, выполняет 7 unittest, формирует `report.json` с SHA-256 и nonzero exit code при ошибке. Проверены отсутствующий, неверный и верный исходники. Импорт в редактор сверяет SHA-256 текущего кода, но JSON изменяем, поэтому не является защищённой аттестацией. HTTP runner делает настоящий запрос только к фиксированному `127.0.0.1:18888/health`; это узкий smoke check, не автоматическая оценка всего backend.

Остальные критерии лабораторий проверяются указанными командами, собственными тестами и review. Запись текста результата не создаёт verified/agent passed. Новые инфраструктурные сценарии всего проекта не заявлены как автоматически исполненные автором. Browser-модели не считаются настоящими отказами Kafka/Kubernetes и не подтверждают HA.

## Сквозной проект

Pricewatch: требования → архитектура → Python/backend → PostgreSQL → Redis → container → LB → outbox/broker → обоснованное разделение → kind → CI/CD → observability → load/profile → autoscale → restore/failure → оптимизация и защита. На каждом этапе нужны artefact, commit, factual acceptance, границы и rollback. Если разделение сервиса не оправдано, ADR сохраняет модульный монолит.

Итоговая аттестация разделяет 20 вопросов по десяти модулям и проектную защиту по шести рубрикам. Самооценка не выдаёт профессиональный сертификат. Нужен независимый reviewer для подтверждения воспроизводимого запуска и фактического сценария отказа.

## Продолжение редакционной работы

- Независимая техническая рецензия каждого урока и лаборатории.
- Дополнительные задачи Python/Go и advanced exercises на основе результатов учащихся.
- Расширение автоматических локальных валидаторов за пределы алгоритма и healthcheck.
- Прогоны полного Pricewatch на реальном Mac M1/Ubuntu и независимый review портфолио.
- Многозонные/многорегиональные проверки отдельно от одноузлового kind.

Не выданы за готовые: облачная синхронизация, удалённое исполнение Python, автоматическая экспертная оценка дизайна, защищённая сертификация, production платёжный сервис.

## Сборка

`python3 scripts/build-system-design.py` пересобирает отдельно написанные материалы `scripts/system_design/` в `content/system-design/catalog.json`. `python3 scripts/build-system-workspace.py` создаёт воспроизводимый ZIP. `npm run check` валидирует оба курса, Python workspace tests, unit/storage tests, TypeScript, artifact и precache. SQL WASM и лицензия копируются из locked sql.js до Vite build; внешнего CDN для runtime нет.
