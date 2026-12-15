# -*- coding: utf-8 -*-
CASES=[]
def case(slug,title,requirements,load,diagram,data,api,decisions,security,cost,resilience,tradeoff,task):
    CASES.append(dict(id=slug,title=title,requirements=requirements.split('|'),load=load,diagram=diagram.split(' → '),data=data,api=api,decisions=decisions,security=security,cost=cost,resilience=resilience,tradeoff=tradeoff,task=task))
case('shortener','Сервис сокращения ссылок',
'Создать и отозвать ссылку владельца|Быстрый redirect без потери владения|Отдельная асинхронная аналитика переходов',
'Допущение: 10 млн redirects и 100 тыс. новых ссылок в сутки. Средние 116 и 1.16 RPS, пик 10× около 1160 и 12 RPS. 500 B × 100 тыс. × 365 ≈ 18.25 GB raw в год; индексы, копии и backup считаются отдельно.',
'Клиент → Edge / rate limit → Redirect API → Redis → PostgreSQL → Outbox / analytics worker',
'links(id, code UNIQUE, owner_id, target, expires_at, revoked_at); clicks(event_id, code, occurred_at). Код не является правом редактирования. Срок жизни и отзыв проверяются по источнику с заданной политикой свежести.',
'POST /v1/links с Idempotency-Key; GET /{code} возвращает договорённый redirect; DELETE /v1/links/{id} требует владельца; GET списка использует cursor. Аналитика не блокирует переход.',
'Начинаем с модульного монолита и PostgreSQL. Случайный code проверяем UNIQUE с ограниченным повтором генерации. Redis вводим после baseline и с коротким TTL. Событие перехода можно терять только если это прямо допускает договор аналитики.',
'Блокируем недопустимые схемы URL, ограничиваем создание и проверяем владельца. Если добавляется server-side preview, требуется отдельная SSRF защита и ограничения исходящей сети.',
'Основной расход при росте — трафик redirects, кеш и объём click events. Retention аналитики и агрегирование уменьшают хранение; конкретный облачный тариф здесь не обещается.',
'При отказе кеша ограниченный fallback в PostgreSQL; при отказе authoritative БД не создаём фиктивную ссылку. Backup восстанавливаем отдельно, потерю API реплики переживают stateless peers.',
'Кеш даёт низкую latency, но отзыв ссылки может устареть. Для опасного отзыва нужен обход кеша либо короткий согласованный TTL и явное окно действия.',
'Подготовьте HLD и LLD генерации code, измерьте redirect и проверьте гонку одинакового кода. Затем отзовите кешированную ссылку и докажите соблюдение выбранного окна.')
case('messenger','Telegram-подобный мессенджер',
'Диалоги, группы и история|Доставка offline пользователю|Порядок сообщений в диалоге и авторизация участников',
'Учебное допущение: 100 тыс. активных пользователей по 50 сообщений = 5 млн в сутки, 58 msg/s средних и 580 при пике 10×. Fanout группы 100 участников создаёт до 100 доставок на сообщение, а не один запрос.',
'Мобильный клиент → WebSocket gateway → Conversation service → Message store → Durable broker → Offline / push delivery',
'messages(conversation_id, seq, message_id, sender_id, body_ref, created_at), members(conversation_id,user_id), read_cursor(user_id,conversation_id,seq). Вложения хранятся отдельно, seq имеет область диалога.',
'POST /conversations/{id}/messages с client_message_id; GET ...?after_seq=; WebSocket события с message_id и seq; ACK хранения отличается от delivered и read. Права проверяются на каждом диалоге.',
'Сообщение подтверждаем после durable записи; socket только ускоряет уведомление. Пропущенное восстанавливаем по cursor. Большие группы требуют отдельной стратегии fanout, иначе один популярный диалог перегрузит consumer и store.',
'Проверяем членство, блокировки, лимит размера и злоупотребления. TLS не равен end-to-end encryption; E2E требует отдельного дизайна ключей и клиентской модели доверия.',
'Главные факторы — удержание истории, медиа, egress и большое число открытых соединений. Цена хранения текста не описывает стоимость видеовложений и повторных доставок.',
'После потери gateway клиент reconnect с jitter и дочитывает seq. Повтор client_message_id не создаёт второе сообщение. Репликация store и independent backup имеют отдельные сценарии восстановления.',
'Строгий порядок всего чата повышает координацию. Порядок в одном диалоге проще масштабировать, но большие группы и cross-device read state требуют явного согласования.',
'Нарисуйте reconnect sequence с повтором отправки после потери ответа. Смоделируйте группу на 1000 участников и сравните fanout-on-write и fanout-on-read по записи и задержке.')
case('video','YouTube-подобный видеохостинг',
'Загрузка больших файлов с продолжением|Асинхронная обработка форматов|Публикация и воспроизведение с ограничением доступа',
'Допущение: 1000 upload/day по 500 MB = 500 GB/day raw. Три rendition могут увеличить storage до порядка 1.5 TB/day до политики удаления. 10000 одновременных просмотров по 4 Mbps требуют около 40 Gbps выдачи.',
'Uploader → Signed multipart upload → Object storage → Durable transcode jobs → Renditions / manifest → CDN player',
'videos(id,owner_id,state,source_key), renditions(video_id,profile,object_key), jobs(id,video_id,state,attempt). Состояния uploading, processing, ready, rejected имеют допустимые переходы и version.',
'POST /uploads выдаёт ограниченный upload token; POST /uploads/{id}/complete проверяет объект; GET /videos/{id}/manifest требует политики доступа; status endpoint показывает processing, а не фиктивный ready.',
'Большой файл передаётся непосредственно в object store, API управляет метаданными. Worker обрабатывает profile идемпотентно и публикует manifest только после готовности всех необходимых объектов. CDN снижает origin egress и latency.',
'Upload URL ограничен ключом, размером и сроком. Декодирование непроверенного медиа изолируется ресурсами. Приватный manifest и сегменты не должны становиться общедоступными через общий кеш.',
'Хранение оригиналов, rendition, transcode CPU/GPU и egress доминируют. Lifecycle старых объектов и набор поддерживаемых профилей выбирают по спросу и договору качества.',
'Повтор job не портит готовый объект; новый manifest публикуется атомарным переключением версии. При недоступности transcoder upload остаётся processing. Потеря CDN не должна раскрывать origin credentials.',
'Предварительное кодирование ускоряет просмотр ценой storage и compute. Кодирование по запросу уменьшает неиспользуемые профили, но увеличивает первый старт и риск пиков.',
'Подготовьте state machine upload и расчёт хранения на 30 дней. Спроектируйте повтор прерванного transcode, атомарную публикацию manifest и удаление незавершённых объектов.')
case('shop','Интернет-магазин',
'Каталог, корзина и заказ|Резерв остатков без oversell|Согласованный статус оплаты и доставки',
'Допущение: 1 млн просмотров и 10000 заказов в день: 11.6 и 0.116 RPS средних. Пик распродажи 100× заказов может дать 12 RPS с высокой конкуренцией за одну SKU; среднее скрывает hot item.',
'Покупатель → Catalog / cart API → Order module → Inventory transaction → Payment adapter → Durable notifications',
'orders(id,buyer_id,status,total_cents,currency), order_items(order_id,sku,quantity,unit_price), reservations(order_id,sku,expires_at), payments(order_id,provider_ref,status). Цена фиксируется в заказе.',
'POST /orders с ключом идемпотентности; POST /orders/{id}/pay; webhook payment с проверкой подписи и event_id; GET /orders/{id} показывает pending, paid или failed без угадывания результата.',
'Остаток резервируем условным UPDATE в короткой транзакции. Внешнюю оплату не держим внутри SQL транзакции. Оркестратор хранит durable состояние заказа, а неопределённую оплату уточняет reconciliation у учебного провайдера.',
'Проверяем владельца заказа и сумму на сервере. Реальные платёжные данные в учебном проекте не используются; только тестовый адаптер. Webhook проверяет источник и повтор.',
'Каталог кешируется, а корректность заказа важнее минимального числа запросов. Стоимость включает поддержку отказов и расследование, не только VM и количество API реплик.',
'Повтор checkout возвращает тот же заказ. Если уведомления недоступны, оплаченный заказ остаётся durable и outbox ждёт. Восстановление сверяет локальный и провайдерский статус.',
'Мгновенное подтверждение повышает риск ложного успеха. Явный pending статус честнее при неопределённой внешней операции; компенсация резерва имеет срок и состояние.',
'Реализуйте два конкурентных checkout последнего товара на учебной БД. Остановите процесс после оплаты до ответа и покажите, как повтор не создаёт второй заказ и второе списание.')
case('marketplace','Маркетплейс',
'Много продавцов и tenant isolation|Заказ с несколькими продавцами|Поиск, комиссия и предметные статусы исполнения',
'Допущение: 100 тыс. продавцов по 100 SKU = 10 млн предложений. При 1 KB raw это 10 GB без индексов и истории. Один checkout из пяти продавцов порождает пять подзаказов и отдельные статусы.',
'Клиент → Search / catalog → Checkout coordinator → Seller orders → Settlement ledger → Delivery events',
'offers(seller_id,sku,price,currency,version), parent_orders(id,buyer_id), seller_orders(parent_id,seller_id,status), ledger_entries(id,account_id,amount,operation_id). Комиссия фиксируется версией правила.',
'GET /offers с cursor; POST /checkout с idempotency key; GET /orders/{id}/parts; seller API ограничен seller_id из credential. Поисковый индекс не является авторитетным остатком.',
'Поиск и персонализацию можно читать из асинхронных проекций, но checkout повторно проверяет цену и остаток у владельца. Частичный успех подзаказов требует продуктового договора: всё-или-ничего либо явно разрешённое частичное исполнение.',
'Tenant isolation проверяется и в запросе, и в предметной политике. Изменение цены, возврат и settlement журналируются; учебный ledger не объявляется готовой финансовой системой.',
'Индекс поиска, история offers и высокая cardinality tenant telemetry увеличивают расход. Малые продавцы разделяют ресурсы, крупные могут требовать отдельной квоты и размещения.',
'Недоступность одного продавца не блокирует весь поиск. Checkout имеет durable процесс и deadline, компенсации фиксируются отдельно. Проекции перестраиваются из устойчивого источника.',
'Общий каталог удобен пользователю, но агрегирует разные источники и свежесть. Межпродавцовый заказ усложняет доступность, возвраты и согласование намного сильнее одиночного заказа.',
'Опишите частичный отказ одного из трёх продавцов. Подготовьте API статуса и компенсации, модель tenant isolation и тест попытки продавца изменить чужое предложение.')
case('warehouse','Складская система',
'Приёмка, перемещение и отгрузка|Аудит по ячейке и партии|Сохранение неотрицательного доступного остатка',
'Допущение: 100 складов × 10000 операций = 1 млн движений в сутки, 11.6 RPS средних. За 3 года при 300 B на событие около 328.5 GB raw. Пик связан со сменой и пакетной синхронизацией терминалов.',
'Сканер → Warehouse API → Reservation / movement transaction → Movement ledger → Inventory projection',
'movements(id,warehouse_id,bin_id,sku,lot,delta,reason,operation_id), stock(warehouse_id,bin_id,sku,quantity,version), reservations(id,sku,quantity,expires_at). Исправление проводится обратным движением, не тихим удалением.',
'POST /receipts, /transfers и /shipments с device_operation_id; GET /stock?warehouse=; конфликт версии возвращает явное несогласованное состояние. Offline терминал синхронизирует операции с дедупликацией.',
'Одна локальная транзакция защищает движение между ячейками одного authoritative store. Доступный остаток отделён от физического и зарезервированного. Offline запись не может безусловно обещать глобально эксклюзивный резерв.',
'Роль оператора ограничена складом и действием. Массовое исправление требует аудитного контекста. Учебные данные не содержат адресов сотрудников и реальных коммерческих остатков.',
'Большую долю занимают история движений и аудит. Партиции по времени упрощают retention; архив должен сохранять возможность расследовать и пересчитать выбранный период.',
'Повтор сканирования с тем же operation_id безопасен. При потере терминала durable серверный журнал восстанавливает подтверждённые операции; неподтверждённый локальный буфер учитывается отдельно.',
'Сильный контроль остатка ограничивает offline автономность. Разрешение временно конфликтных операций требует предметной сверки, а не механического last-write-wins.',
'Спроектируйте перенос 5 единиц между ячейками и повтор после timeout. Добавьте offline сценарий и сверку, показав, какие обещания терминал вправе дать без связи.')
case('price-monitor','Сервис мониторинга цен',
'Сбор только разрешённых источников|История и нормализация предложений|Уведомления о подтверждённом изменении',
'Допущение: 100 тыс. товаров каждые 30 минут = 4.8 млн проверок в сутки, 55.6 проверок/s средних. Rate limit источника может быть всего 1/s, поэтому global throughput не определяет допустимый per-source поток.',
'Scheduler → Per-source limiter → Fetch workers → Raw snapshots → Normalization → Price history → Outbox notifications',
'sources(id,policy,rate_limit), snapshots(id,source_id,observed_at,content_hash), offers(product_key,source_id,price,currency,availability,version), subscriptions(user_id,product_key,rule). Raw и нормализованное разделены.',
'POST /subscriptions; GET /products/{id}/history; GET /jobs/{id}; admin endpoint управления source policy ограничен ролью. Неизвестная валюта и отсутствие цены не превращаются в ноль.',
'Сохраняем provenance и версию parser, чтобы объяснять изменение. Планирование не допускает перекрывающихся запусков одного источника без fencing. Уведомление отправляется после durable подтверждённой версии и дедупликации события.',
'Разрешённые источники, соблюдение квот и запрет доступа к приватной сети через произвольный URL. Секреты источников хранятся вне frontend; HTML и текст отображаются как данные.',
'Raw snapshots быстро растут, поэтому нужны retention, hash dedupe и архив. Стоимость повторного парсинга сравнивают с ценой хранения исходного материала и требованиями расследования.',
'При отказе источника последняя цена помечается stale, а не выдаётся как свежая. Retry имеет per-source бюджет. Parser regression проверяется на обезличенных fixtures до rollout.',
'Частый сбор даёт свежесть ценой нагрузки и квоты. Сохранение raw повышает воспроизводимость, но требует места и политики обработки данных.',
'Разработайте scheduler для трёх источников с разными квотами. Внесите ошибку parser и восстановите нормализацию из сохранённого snapshot, не отправляя повторное уведомление.')
case('notifications','Система уведомлений',
'Email, push и учебный webhook|Предпочтения и отказ пользователя|Статусы, дедупликация и ограничение провайдера',
'Допущение: 1 млн уведомлений в сутки = 11.6/s средних, но кампания 100 тыс. за 10 минут требует 167/s. При квоте провайдера 100/s минимальное время отправки 1000 секунд без учёта retries.',
'Producer → Durable notification intent → Channel queues → Rate-limited workers → Provider → Delivery status',
'notifications(id,user_id,channel,template_version,state,dedupe_key), attempts(notification_id,attempt,status,provider_ref), preferences(user_id,channel,enabled). Адрес и согласие проверяются в момент отправки.',
'POST /notifications с dedupe_key; GET /notifications/{id}; provider webhook проверяет подпись и event_id. Статусы queued, accepted, delivered и failed не смешиваются в одно слово sent.',
'Разделяем очереди каналов, чтобы медленный email не блокировал push. Retry только временных ошибок с ограничением возраста сообщения. Невалидный адрес не повторяем бесконечно; dead-letter имеет владельца и безопасный replay.',
'Шаблоны экранируются, приватные данные минимизируются. Отписка и запрет канала имеют приоритет над старым заданием. Реальные контакты для учебных прогонов не требуются.',
'Стоимость зависит от тарифа канала и числа попыток. Ограничение повторов и устаревших кампаний снижает бесполезные расходы; хранение тела сообщения имеет privacy retention.',
'Падение worker после provider accepted даёт неопределённость. Используем provider idempotency при наличии и reconciliation; иначе честно описываем риск дубликата, не обещаем exactly-once.',
'Повтор повышает вероятность доставки, но создаёт риск дубликата и расход. Срок актуальности, например OTP, может сделать позднюю доставку хуже явного отказа.',
'Спроектируйте OTP и маркетинговую кампанию отдельно: deadline, retry, priority, opt-out. Остановите worker между provider accepted и локальным commit и опишите восстановление.')
case('payments','Платёжная система: учебная модель ledger',
'Только тестовые операции без реальных денег|Идемпотентный перевод и неизменяемый аудит|Сверка и явное состояние неопределённого ответа',
'Допущение: 100 тыс. тестовых переводов в сутки = 1.16/s средних, пик 100/s. Каждый перевод даёт минимум две ledger entries; индексы, аудит и история попыток важнее размера одного JSON ответа.',
'Тестовый клиент → Auth и idempotency → Transfer use case → Ledger transaction → Outbox → Reconciliation',
'accounts(id,currency), transfers(id,key,request_hash,state), entries(transfer_id,account_id,amount_minor,currency). Сумма entries операции в одной валюте равна нулю; balance projection сверяется с журналом.',
'POST /test-transfers с Idempotency-Key и целой суммой; GET /test-transfers/{id}; запрос с тем же ключом и другим телом даёт конфликт. Административная коррекция создаёт новую аудируемую операцию.',
'Используем локальную ACID транзакцию и уникальный ключ операции. Блокировки счетов берём в стабильном порядке. Внешний провайдер только тестовый; его неизвестный результат не переименовываем в failed с автоматическим новым списанием.',
'Минимальные роли, object-level policy и аудит. Курс не предлагает хранить реальные платёжные реквизиты или использовать учебный код как готовую регулируемую финансовую систему.',
'Операционные проверки, аудит и восстановление доминируют над экономией одной VM. Хранение ledger и резервных копий рассчитывают отдельно от временных представлений баланса.',
'После сбоя повтор возвращает сохранённый результат. Restore сверяет суммы ledger и итоговые balances; неопределённая внешняя операция уходит в reconciliation с явным владельцем.',
'Сильные локальные инварианты упрощают учёт, но межрегиональная запись увеличивает координацию. Денормализованный баланс ускоряет чтение, требуя строгой сверки с источником.',
'Напишите тестовый перевод в PostgreSQL и конкурентный тест недостаточного остатка. Проверьте сумму entries, одинаковый idempotency key и повтор после потери ответа без реальных денег.')
case('cloud-platform','Облачная платформа: control plane и data plane',
'Tenant isolation и квоты|Асинхронное создание ресурса|Desired/observed state и аудит действий',
'Допущение: 10000 tenants по 100 ресурсов = 1 млн объектов управления. Reconcile каждые 60 секунд в среднем даёт 16667 проверок/s; нужны события и backoff, иначе polling перегрузит API.',
'Client API → Auth / quota → Desired state store → Reconcile controller → Provider adapter → Observed state',
'resources(id,tenant_id,spec,generation,status,observed_generation), operations(id,resource_id,state), audit(actor,action,resource_id). Удаление имеет finalizer и предел ожидания внешней очистки.',
'POST /resources возвращает 202 и operation_id; GET /operations/{id}; PATCH с version precondition; DELETE выставляет desired deletion. Успешный HTTP приём не означает готовность внешнего ресурса.',
'Control plane принимает намерение, controller идемпотентно приближает observed к desired. Сбои provider не теряют intent. Квоты резервируются согласованно до создания, а orphan cleanup проверяет ownership labels.',
'Каждый запрос ограничен tenant и ролью. Credentials provider отделены от пользовательского API и frontend. Dangerous actions имеют область, аудит и подтверждённый workflow.',
'Стоимость — инфраструктура tenants плюс control plane, reconcile и orphan ресурсы. Квоты, budget alerts и TTL учебных ресурсов уменьшают неожиданный расход.',
'Controller после рестарта читает durable desired state и продолжает. Provider timeout требует read-before-repeat по operation identity. Отказ control plane не должен автоматически останавливать исправный data plane.',
'Eventually reconciled API даёт устойчивость, но клиент должен понимать промежуточный статус. Синхронное создание проще интерфейсом, но плохо переносит долгие операции.',
'Спроектируйте создание учебного контейнера через desired state без платного облака. Добавьте quota, restart controller, повтор внешнего вызова и очистку orphan по ownership.')
case('distributed-files','Распределённая файловая система',
'Загрузка и чтение объектов по версии|Целостность chunk и управление metadata|Ремонт потерянной копии и ограниченный rebalance',
'Допущение: 1 PB raw, chunk 64 MB даёт примерно 15.6 млн chunks в десятичной оценке. Три копии требуют около 3 PB до metadata и свободного места для ремонта; рабочий запас обязателен.',
'Клиент → Metadata service → Placement → Chunk nodes разных failure domains → Checksum verification → Repair worker',
'files(file_id,version,size,manifest_hash), chunks(chunk_id,checksum,size), placements(chunk_id,node_id,state). Manifest связывает неизменяемую версию с набором chunks; metadata имеет отдельную модель согласования.',
'POST /uploads создаёт session; PUT chunk с checksum; POST complete атомарно публикует manifest; GET /files/{id}?version= возвращает согласованную версию; удаление учитывает retention и незавершённые uploads.',
'Отделяем metadata path от bulk data. Неизменяемые chunks упрощают проверку и повтор. Подтверждение записи определяется количеством durable копий, а repair не должен насыщать сеть в ущерб пользовательскому чтению.',
'Проверяем доступ к файлу и подписанные ограниченные операции chunk. Integrity checksum обнаруживает порчу, но не заменяет авторизацию и криптографическое доверие к metadata.',
'Репликация проста, но дорога по месту. Erasure coding уменьшает overhead ценой вычислений, чтений для восстановления и более сложного repair; сравнение выполняется для одинакового уровня риска.',
'Потерянная node запускает ограниченный repair в другой failure domain. Metadata backup и согласование отдельно защищают доступ к файлам. GC не удаляет chunk, ещё используемый опубликованной версией.',
'Большой chunk уменьшает metadata, но увеличивает минимальную передачу и стоимость повтора. Сильная согласованность rename и listing усложняет распределённый metadata plane.',
'Рассчитайте placement трёх копий по трём узлам и отказ одного. Напишите manifest двух версий, checksum проверку и безопасный GC незавершённой загрузки.')
case('autoscaler','Система автоматического масштабирования приложений',
'Стабильный контроль по прикладной метрике|Квоты и downstream budget|Аудируемое решение и безопасный scale down',
'Допущение: целевая ёмкость реплики 100 RPS при нужном p95, пик 700 RPS. Базовая оценка 7 реплик, N+1 — 8 до учёта startup и дисбаланса. CPU target сам по себе не доказывает эту ёмкость.',
'Metrics source → Window / freshness check → Scaling policy → Quota and DB budget → Deployment controller → Ready replicas',
'scaling_policies(service_id,min,max,target,stabilization), decisions(timestamp,metric_age,desired,reason), capacity_profiles(version,rps_at_slo,pool_size). Версия приложения влияет на измеренную ёмкость.',
'PUT /policies с validation; GET /decisions; scale action требует ограниченного credential. Метрика содержит timestamp; при stale данных выбирается документированный safe mode, а не произвольное scale-to-zero.',
'Используем период контроля, сглаживание, hysteresis и rate limit изменений. Scale up учитывает startup delay и max connections БД, scale down — draining и окно стабилизации. Два независимых autoscaler не должны конфликтовать за одно поле.',
'Controller может менять только выбранный workload и namespace. Внешний источник метрик валидируется; завышенные значения не должны обходить max и budget guard.',
'Минимальный резерв покупает низкий cold-start, а агрессивный scale down экономит compute ценой риска следующего всплеска. Стоимость метрик и controller тоже учитывается.',
'При потере метрик сохраняется безопасный ограниченный режим. Controller перезапускается без потери политики; actions идемпотентны. Неудачный rollout не должен лечиться бесконечным scale up.',
'Короткое окно быстрее реагирует, но усиливает шум и oscillation. Длинное стабильнее, но может опоздать к пику; предварительный резерв и прогноз имеют цену.',
'Смоделируйте задержку старта 60 секунд и всплеск 100→700 RPS. Сравните окна, N+1, общий pool БД и stale metrics. Подготовьте правила остановки scale down.')

CODES={
'shortener':'''import secrets

def new_code():
    return secrets.token_urlsafe(6)
# INSERT защищён UNIQUE(code); конфликт повторяем ограниченно.''',
'messenger':'''def unseen(messages, after_seq):
    return [m for m in messages if m['seq'] > after_seq]
assert unseen([{'seq': 3}, {'seq': 4}], 3) == [{'seq': 4}]
# Авторизация диалога выполняется до чтения.''',
'video':'''def can_publish(renditions):
    return bool(renditions) and all(r['state'] == 'ready' for r in renditions)
assert not can_publish([{'state':'processing'}])
# Переключение manifest версии выполняется атомарно.''',
'shop':'''def reserve_local(stock, quantity):
    if quantity <= 0 or quantity > stock:
        raise ValueError('reservation rejected')
    return stock - quantity
# В БД нужен атомарный условный UPDATE, не только эта функция.''',
'marketplace':'''def split_by_seller(items):
    groups = {}
    for item in items:
        groups.setdefault(item['seller_id'], []).append(item)
    return groups
# Общая сумма и политика частичного исполнения проверяются отдельно.''',
'warehouse':'''def transfer(source, destination, amount):
    if amount <= 0 or source < amount:
        raise ValueError('invalid movement')
    return source - amount, destination + amount
assert sum(transfer(10, 4, 3)) == 14
# Сохранение обеих сторон требует одной согласованной транзакции.''',
'price-monitor':'''def newer(current, incoming):
    return incoming if incoming['version'] > current['version'] else current
assert newer({'version':2}, {'version':1})['version'] == 2
# observed_at и source version имеют разные определения.''',
'notifications':'''def retryable(status):
    return status == 429 or 500 <= status < 600
assert retryable(503) and not retryable(400)
# Даже retryable ответ требует idempotency, deadline и лимита попыток.''',
'payments':'''def balanced(entries):
    currencies = {entry['currency'] for entry in entries}
    return len(currencies) == 1 and sum(e['amount_minor'] for e in entries) == 0
assert balanced([{'currency':'TEST','amount_minor':-100},
                 {'currency':'TEST','amount_minor':100}])''',
'cloud-platform':'''def needs_reconcile(resource):
    return resource['observed_generation'] < resource['generation']
assert needs_reconcile({'generation':3, 'observed_generation':2})
# Внешние действия используют operation identity и ownership.''',
'distributed-files':'''import hashlib

def chunk_checksum(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()
assert chunk_checksum(b'hello') == chunk_checksum(b'hello')
# Checksum не заменяет проверку права доступа.''',
'autoscaler':'''import math

def desired_replicas(rps, per_replica, minimum=2, maximum=10):
    return min(maximum, max(minimum, math.ceil(rps/per_replica)))
assert desired_replicas(700, 100) == 7
# N+1, startup и downstream budget добавляются политикой.'''}
QUIZZES={
'shortener':('Почему отзыв кешированной ссылки может задержаться?','Кеш хранит старое значение до согласованной инвалидации или TTL','HTTPS делает отзыв невозможным','UNIQUE запрещает обновление','Свежесть кеша является частью пользовательского обещания. Для отзыва нужно определить допустимое окно и механизм его соблюдения.'),
'messenger':('Что означает ACK после durable записи сообщения?','Сервер сохранил сообщение, но получатель ещё мог его не прочитать','Все участники прочитали текст','WebSocket никогда не оборвётся','Сохранение, доставка устройству и прочтение человеком — разные состояния. Их нельзя сводить к одному транспортному подтверждению.'),
'video':('10000 просмотров по 4 Mbps требуют какой суммарный поток?','Около 40 Gbps до overhead','40 Mbps','4 KB в сутки','Умножаем число потоков на bitrate: 10000 × 4 Mbps = 40000 Mbps. Это оценка выдачи, а не объёма загрузки оригиналов.'),
'shop':('Почему hot SKU опасна даже при малом среднем RPS?','Многие запросы конкурируют за один инвариант остатка','Средний RPS всегда равен пику','Каталог отменяет транзакции','Распределение по ключам и пиковая конкуренция важнее одного среднего. Последняя единица товара требует согласованного резерва.'),
'marketplace':('Можно ли доверять устаревшему search индексу при checkout?','Нет, цену и остаток проверяет authoritative владелец','Да, поисковый индекс всегда сильнее БД','Да, если картинка свежая','Поиск допускает отдельную свежесть для удобства чтения. Подтверждение заказа обязано защитить текущие предметные инварианты.'),
'warehouse':('Как сохранить аудит исправления складского движения?','Добавить корректирующее движение с причиной','Удалить исходное событие незаметно','Поменять историю без записи','Неизменяемый след и явная корректировка позволяют расследовать и пересчитать состояние. Тихое удаление разрушает происхождение данных.'),
'price-monitor':('Глобальные 55.6 проверок/s разрешают столько запросов одному источнику?','Нет, действует отдельная квота и политика источника','Да, глобальный расчёт отменяет квоты','Да, если включить async','Глобальная ёмкость и per-source разрешённая скорость — разные ограничения. Планировщик должен удовлетворять обоим.'),
'notifications':('За сколько минимум отправятся 100000 сообщений при квоте 100/s?','За 1000 секунд без учёта повторов','За 10 секунд','Мгновенно при добавлении очереди','Очередь накапливает работу, но не отменяет внешнюю квоту. Дополнительные workers не дают права превышать лимит провайдера.'),
'payments':('Какой инвариант у учебной двухсторонней ledger операции?','Сумма entries одной валюты равна нулю','Каждый debit можно забыть','Баланс берётся из браузера','Согласованный журнал сохраняет учётное равенство. Это один из инвариантов; права, concurrency и reconciliation проверяются отдельно.'),
'cloud-platform':('Что означает HTTP 202 при создании ресурса?','Намерение принято, готовность проверяется по operation status','Ресурс обязательно уже работает','Все последующие ошибки невозможны','Асинхронный API различает приём и завершение. Durable состояние и operation endpoint позволяют переживать долгую работу и сбои.'),
'distributed-files':('Что должно быть атомарным при публикации версии файла?','Переключение на согласованный manifest готовых chunks','Удаление всех backup','Изменение любого случайного chunk','Клиент должен видеть определённую версию, а не смесь незавершённых частей. Проверки chunks и metadata обеспечивают разные аспекты целостности.'),
'autoscaler':('700 RPS при ёмкости 100 RPS на реплику дают сколько реплик без резерва?','Семь, а резерв и startup считаются дополнительно','Две всегда','Семь доказывают HA любой БД','Деление даёт базовую оценку ёмкости. N+1, дисбаланс, startup delay и downstream budget могут увеличить необходимое число и ограничить масштабирование.')}
