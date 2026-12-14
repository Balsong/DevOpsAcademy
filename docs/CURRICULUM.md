# Учебные материалы DevOps Academy

Всего 79 уроков: 20 прежних Linux и 59 новых авторских материалов.

Новый пакет охватывает все 394 темы PDF в 52 связанных блоках и добавляет 7 материалов по подготовке, Python, DevSecOps и SRE.

Новые уроки имеют статус **draft**. Текст, команды, практикумы и вопросы написаны; независимая техническая / методическая рецензия ещё не завершена. Автоматическая валидация проверяет структуру и покрытие, а не сертифицирует факты.

Откройте раздел «Уроки» и выберите технологию. Каждая тема карты ведёт к уроку с отдельным пояснением. Практикумы новых уроков имеют самостоятельную проверку; только существующие Linux-лаборатории получают фактические отчёты агента.

## Состав нового пакета

| Модуль | Урок | Темы карты | Документация |
| --- | --- | --- | --- |
| 04 | [Git: рабочее дерево, индекс и коммит](https://balsong.github.io/DevOpsAcademy/#/lesson/course-git-basics) | 8 | [Источник](https://git-scm.com/book/en/v2/Git-Basics-Recording-Changes-to-the-Repository) |
| 04 | [История Git: merge, rebase и безопасная отмена](https://balsong.github.io/DevOpsAcademy/#/lesson/course-git-history) | 10 | [Источник](https://git-scm.com/docs/git-revert) |
| 04 | [Стратегии ветвления и безопасный релиз](https://balsong.github.io/DevOpsAcademy/#/lesson/course-git-workflows) | 4 | [Источник](https://git-scm.com/book/en/v2/Distributed-Git-Distributed-Workflows) |
| 04 | [Практикум: репозиторий инженерных результатов](https://balsong.github.io/DevOpsAcademy/#/lesson/course-git-learning-repo) | 3 | [Источник](https://git-scm.com/book/en/v2/Git-Basics-Viewing-the-Commit-History) |
| 01 | [Файлы Linux: пути, поиск и редакторы](https://balsong.github.io/DevOpsAcademy/#/lesson/course-linux-files) | 14 | [Источник](https://www.gnu.org/software/coreutils/manual/coreutils.html) |
| 01 | [Пользователи, sudo и минимальные права](https://balsong.github.io/DevOpsAcademy/#/lesson/course-linux-access) | 7 | [Источник](https://documentation.ubuntu.com/server/how-to/security/user-management/) |
| 01 | [Потоки и обработка текста: от лога к наблюдению](https://balsong.github.io/DevOpsAcademy/#/lesson/course-linux-streams) | 12 | [Источник](https://www.gnu.org/software/grep/manual/grep.html) |
| 02 | [Bash: окружение, условия и надёжный скрипт](https://balsong.github.io/DevOpsAcademy/#/lesson/course-bash-automation) | 7 | [Источник](https://www.gnu.org/software/bash/manual/bash.html) |
| 01 | [Жизненный цикл процесса и сигналы](https://balsong.github.io/DevOpsAcademy/#/lesson/course-linux-processes) | 11 | [Источник](https://man7.org/linux/man-pages/man7/signal.7.html) |
| 01 | [systemd, загрузка и изоляция ресурсов](https://balsong.github.io/DevOpsAcademy/#/lesson/course-linux-services) | 9 | [Источник](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html) |
| 01 | [CPU, память и load average без ложных выводов](https://balsong.github.io/DevOpsAcademy/#/lesson/course-linux-resources) | 7 | [Источник](https://man7.org/linux/man-pages/man8/vmstat.8.html) |
| 01 | [Глубокая диагностика: выбрать следующий инструмент](https://balsong.github.io/DevOpsAcademy/#/lesson/course-linux-diagnostics) | 10 | [Источник](https://man7.org/linux/man-pages/man1/strace.1.html) |
| 01 | [Диски, inode, журналы и проверяемое восстановление](https://balsong.github.io/DevOpsAcademy/#/lesson/course-linux-storage) | 10 | [Источник](https://man7.org/linux/man-pages/man8/findmnt.8.html) |
| 01 | [SSH: доверие серверу, ключи и туннели](https://balsong.github.io/DevOpsAcademy/#/lesson/course-linux-ssh) | 7 | [Источник](https://man.openbsd.org/ssh_config) |
| 01 | [Практикум: приложение на Ubuntu без Docker](https://balsong.github.io/DevOpsAcademy/#/lesson/course-linux-server-project) | 7 | [Источник](https://documentation.ubuntu.com/server/) |
| 03 | [Сети: путь запроса от адреса до ответа](https://balsong.github.io/DevOpsAcademy/#/lesson/course-network-protocols) | 11 | [Источник](https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview) |
| 03 | [Сетевая диагностика: гипотеза, команда, вывод](https://balsong.github.io/DevOpsAcademy/#/lesson/course-network-troubleshooting) | 10 | [Источник](https://curl.se/docs/manpage.html) |
| 03 | [Nginx и HAProxy: reverse proxy, upstream и 502](https://balsong.github.io/DevOpsAcademy/#/lesson/course-network-proxy) | 2 | [Источник](https://nginx.org/en/docs/beginners_guide.html) |
| 05 | [Контейнеры: границы изоляции и устройство Docker](https://balsong.github.io/DevOpsAcademy/#/lesson/course-docker-architecture) | 6 | [Источник](https://docs.docker.com/get-started/docker-overview/) |
| 05 | [Dockerfile: воспроизводимая сборка и слои](https://balsong.github.io/DevOpsAcademy/#/lesson/course-docker-images) | 15 | [Источник](https://docs.docker.com/reference/dockerfile/) |
| 05 | [CLI Docker: от сборки до диагностики контейнера](https://balsong.github.io/DevOpsAcademy/#/lesson/course-docker-lifecycle) | 12 | [Источник](https://docs.docker.com/reference/cli/docker/container/) |
| 05 | [Сети, порты, mounts и постоянные данные](https://balsong.github.io/DevOpsAcademy/#/lesson/course-docker-network-storage) | 8 | [Источник](https://docs.docker.com/engine/network/) |
| 05 | [Compose: собрать связный учебный стек](https://balsong.github.io/DevOpsAcademy/#/lesson/course-docker-compose) | 6 | [Источник](https://docs.docker.com/compose/compose-file/) |
| 11 | [CI/CD: проверять изменение и продвигать один артефакт](https://balsong.github.io/DevOpsAcademy/#/lesson/course-cicd-concepts) | 7 | [Источник](https://docs.gitlab.com/ci/) |
| 11 | [GitLab CI: jobs, rules, артефакты и окружения](https://balsong.github.io/DevOpsAcademy/#/lesson/course-gitlab-basics) | 11 | [Источник](https://docs.gitlab.com/ci/yaml/) |
| 11 | [GitLab CI: граф зависимостей, шаблоны и runners](https://balsong.github.io/DevOpsAcademy/#/lesson/course-gitlab-advanced) | 7 | [Источник](https://docs.gitlab.com/ci/yaml/needs/) |
| 11 | [Jenkins: controller, agents и Jenkinsfile](https://balsong.github.io/DevOpsAcademy/#/lesson/course-jenkins-basics) | 10 | [Источник](https://www.jenkins.io/doc/book/pipeline/jenkinsfile/) |
| 11 | [Jenkins: переиспользование, параллелизм и согласование](https://balsong.github.io/DevOpsAcademy/#/lesson/course-jenkins-advanced) | 7 | [Источник](https://www.jenkins.io/doc/book/pipeline/syntax/) |
| 11 | [Практикум: путь артефакта от commit до prod](https://balsong.github.io/DevOpsAcademy/#/lesson/course-cicd-release-project) | 5 | [Источник](https://docs.gitlab.com/ci/environments/) |
| 08 | [Ansible: желаемое состояние и inventory](https://balsong.github.io/DevOpsAcademy/#/lesson/course-ansible-basics) | 6 | [Источник](https://docs.ansible.com/projects/ansible/latest/inventory_guide/intro_inventory.html) |
| 08 | [Playbook: модули, переменные, handlers и шаблоны](https://balsong.github.io/DevOpsAcademy/#/lesson/course-ansible-playbooks) | 8 | [Источник](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_intro.html) |
| 08 | [Роли Ansible: контракт, переиспользование и тест](https://balsong.github.io/DevOpsAcademy/#/lesson/course-ansible-roles) | 4 | [Источник](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_reuse_roles.html) |
| 08 | [Ansible Vault: шифрование файлов и границы секрета](https://balsong.github.io/DevOpsAcademy/#/lesson/course-ansible-vault) | 1 | [Источник](https://docs.ansible.com/projects/ansible/latest/vault_guide/index.html) |
| 09 | [Kubernetes: API, control plane и reconciliation](https://balsong.github.io/DevOpsAcademy/#/lesson/course-kubernetes-architecture) | 10 | [Источник](https://kubernetes.io/docs/concepts/overview/components/) |
| 09 | [Выбрать и подготовить учебный Kubernetes-кластер](https://balsong.github.io/DevOpsAcademy/#/lesson/course-kubernetes-clusters) | 6 | [Источник](https://kubernetes.io/docs/tasks/tools/) |
| 09 | [Workloads и конфигурация: выбирать правильный объект](https://balsong.github.io/DevOpsAcademy/#/lesson/course-kubernetes-workloads) | 9 | [Источник](https://kubernetes.io/docs/concepts/workloads/controllers/) |
| 09 | [Service, DNS, Ingress и NetworkPolicy](https://balsong.github.io/DevOpsAcademy/#/lesson/course-kubernetes-network) | 8 | [Источник](https://kubernetes.io/docs/concepts/services-networking/) |
| 09 | [PV, PVC и судьба данных](https://balsong.github.io/DevOpsAcademy/#/lesson/course-kubernetes-storage) | 4 | [Источник](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) |
| 10 | [Helm: шаблон, values и проверенный release](https://balsong.github.io/DevOpsAcademy/#/lesson/course-helm-charts) | 6 | [Источник](https://helm.sh/docs/chart_template_guide/) |
| 09 | [Обновление приложения, probes и масштабирование](https://balsong.github.io/DevOpsAcademy/#/lesson/course-kubernetes-rollout) | 8 | [Источник](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/) |
| 09 | [RBAC, HPA и дальнейшая эксплуатация кластера](https://balsong.github.io/DevOpsAcademy/#/lesson/course-kubernetes-advanced) | 9 | [Источник](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/) |
| 06 | [PostgreSQL: доступ, настройки и проверяемый backup](https://balsong.github.io/DevOpsAcademy/#/lesson/course-postgresql-operations) | 7 | [Источник](https://www.postgresql.org/docs/current/backup.html) |
| 06 | [Redis, MongoDB и ClickHouse: разные контракты данных](https://balsong.github.io/DevOpsAcademy/#/lesson/course-databases-overview) | 3 | [Источник](https://redis.io/docs/latest/develop/use/keyspace/) |
| 13 | [Prometheus: targets, метрики и первый PromQL](https://balsong.github.io/DevOpsAcademy/#/lesson/course-prometheus-basics) | 5 | [Источник](https://prometheus.io/docs/prometheus/latest/querying/basics/) |
| 13 | [Grafana и полезные сигналы сервиса](https://balsong.github.io/DevOpsAcademy/#/lesson/course-grafana-signals) | 6 | [Источник](https://grafana.com/docs/grafana/latest/dashboards/) |
| 13 | [Централизованные логи: ELK и Loki](https://balsong.github.io/DevOpsAcademy/#/lesson/course-logs-storage) | 5 | [Источник](https://grafana.com/docs/loki/latest/get-started/) |
| 13 | [Сбор логов: файлы, stdout и устойчивость доставки](https://balsong.github.io/DevOpsAcademy/#/lesson/course-logs-pipeline) | 5 | [Источник](https://docs.fluentbit.io/manual/concepts/buffering) |
| 07 | [Облака: ответственность, сеть и контроль расходов](https://balsong.github.io/DevOpsAcademy/#/lesson/course-cloud-foundations) | 9 | [Источник](https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html) |
| 06 | [Kafka и RabbitMQ: доставка, повторы и consumer lag](https://balsong.github.io/DevOpsAcademy/#/lesson/course-message-brokers) | 12 | [Источник](https://kafka.apache.org/documentation/) |
| 07 | [Terraform: конфигурация, plan и чувствительный state](https://balsong.github.io/DevOpsAcademy/#/lesson/course-terraform-foundations) | 8 | [Источник](https://developer.hashicorp.com/terraform/cli/commands/plan) |
| 12 | [GitOps: Argo CD, drift и контролируемое согласование](https://balsong.github.io/DevOpsAcademy/#/lesson/course-gitops-delivery) | 7 | [Источник](https://argo-cd.readthedocs.io/en/stable/core_concepts/) |
| 14 | [Vault: доступ к секретам и жизненный цикл credentials](https://balsong.github.io/DevOpsAcademy/#/lesson/course-vault-secrets) | 5 | [Источник](https://developer.hashicorp.com/vault/docs/concepts/policies) |
| 00 | [Рабочее место DevOps: VM, ARM64 и безопасный маршрут](https://balsong.github.io/DevOpsAcademy/#/lesson/course-onboarding) | Дополнительно | [Источник](https://documentation.ubuntu.com/server/tutorial/basic-installation/) |
| 02 | [Python для автоматизации: файлы, данные и ошибки](https://balsong.github.io/DevOpsAcademy/#/lesson/course-python-files) | Дополнительно | [Источник](https://docs.python.org/3/library/json.html) |
| 02 | [Python и HTTP API: timeout, статус и повтор](https://balsong.github.io/DevOpsAcademy/#/lesson/course-python-http) | Дополнительно | [Источник](https://docs.python.org/3/library/urllib.request.html) |
| 14 | [DevSecOps: Trivy, Gitleaks и управление находками](https://balsong.github.io/DevOpsAcademy/#/lesson/course-devsecops-scanning) | Дополнительно | [Источник](https://github.com/gitleaks/gitleaks) |
| 14 | [TLS, cert-manager и минимальные привилегии](https://balsong.github.io/DevOpsAcademy/#/lesson/course-devsecops-tls) | Дополнительно | [Источник](https://cert-manager.io/docs/concepts/) |
| 15 | [Надёжность: SLI, SLO, error budget и нагрузка](https://balsong.github.io/DevOpsAcademy/#/lesson/course-sre-load) | Дополнительно | [Источник](https://grafana.com/docs/k6/latest/using-k6/thresholds/) |
| 15 | [Инцидент и восстановление: RTO, RPO и postmortem](https://balsong.github.io/DevOpsAcademy/#/lesson/course-sre-recovery) | Дополнительно | [Источник](https://sre.google/sre-book/postmortem-culture/) |

## Воспроизведение и проверка

`python3 scripts/build-curriculum.py` пересобирает JSON из явно написанных материалов `scripts/curriculum/` и проверяет, что ни одна тема карты не потеряна. `npm run validate:content` дополнительно проверяет связи, schema, prerequisites, карточки и наличие содержательных sections.
ID прежних уроков, карточек и тем сохранены. IndexedDB и JSON backup v1 совместимы с существующим прогрессом. В черновиках не заявляется, что вся реальная инфраструктура была развёрнута и проверена.
Команды требуют подготовки указанной среды и сверки с установленной версией. Приложение не устанавливает все инструменты, не создаёт облачные ресурсы и не выполняет задания вместо учащегося.
