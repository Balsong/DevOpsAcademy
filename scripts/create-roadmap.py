# -*- coding: utf-8 -*-
"""Normalize topic labels from the user's one-page DevOps Map, not its claims."""
import hashlib
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
AREAS=[
('git','1','Git',4,[
('Основа','P0','git init|git add|git commit|git push|git pull|Ветки: создание, переключение, слияние|Теги и версии|Markdown и README'),
('Работа с историей','P0','git checkout|git merge|git rebase|git fetch|git revert|git diff|git clone|Merge conflicts|Перенос коммитов между ветками|Что делает git pull'),
('Стратегии разработки','P1','Git Flow|GitHub Flow|GitLab Flow|Trunk-based development'),
('Практический этап','P0','Создать личный учебный репозиторий|Вести конспекты в Markdown|Регулярно коммитить результаты обучения')]),
('linux','2','Linux',1,[
('Файлы и редакторы','P0','Файловая система и абсолютные пути|cd|mkdir|rm и rm -rf: безопасное удаление|touch|nano|vim|find|locate|tree|ln и символические ссылки|stat|file|Копирование и перемещение'),
('Права и пользователи','P0','chmod и права 755 / 640|Пользователи, группы и UID|sudo|Первичная настройка сервера|SSH-ключи вместо паролей|Root login и безопасное изменение SSH|ufw и iptables'),
('Потоки и обработка текста','P0','stdin, stdout, stderr|Конвейеры: pipe|Перенаправление > и >>|Перенаправление 2>&1|grep|awk|sed|cut|sort|uniq|wc|xargs'),
('Окружение и автоматизация','P0','env и export|PATH|.bashrc, .bash_profile и .profile|Bash: условия|Bash: циклы|Bash: функции|Exit codes'),
('Процессы и сигналы','P0','ps aux и PID|kill, SIGTERM и SIGKILL|SIGHUP, SIGINT, SIGUSR1 и SIGUSR2|Состояния R, S, D, Z, T|Zombie-процессы|Псевдофайловая система /proc|fork, exec и wait|nice и renice|Фоновые процессы: &|nohup и disown|screen и tmux'),
('Службы и изоляция','P0','Загрузка Linux от включения до shell|systemd и SysV init|Собственный systemd unit|Зависимости systemd units|systemd timers и cron|Автозапуск и перезапуск службы|cgroups: CPU и память|Linux namespaces|OOM Killer и oom_score_adj'),
('Мониторинг ресурсов','P0','top и htop|Load average: 1, 5, 15 минут|CPU: us, sy, wa, si, id|free -h: available и free|RSS, VSZ и shared memory|Page cache|Swap'),
('Глубокая диагностика','P1','vmstat|iostat|sar|dstat|pidstat|strace и ltrace|perf top и perf record|Flamegraphs|ss и netstat|iftop и nload'),
('Диски и журналы','P0','df и du|inode и No space left on device|Файловые системы|mount и /etc/fstab|LVM|RAID|journalctl|syslog и /var/log|logrotate|Архивы и восстановление'),
('SSH','P0','ssh|ssh-keygen|ssh-copy-id|~/.ssh/config|SSH port forwarding|scp|rsync'),
('Практический этап','P0','Регулярно работать в учебной Linux VM|Создать пользователя и настроить sudo|Настроить SSH и firewall с резервным доступом|Оформить скрипт как systemd service|Проверить restart после аварийного завершения в VM|Развернуть frontend, backend и БД без Docker|Собрать baseline audit сервера')]),
('network','2.5','Сети',3,[
('Модель и протоколы','P0','OSI: все 7 уровней, акцент на L3, L4, L7|TCP и UDP|ICMP|HTTP|DNS|TLS и SSL|TLS handshake|SSH как сетевой протокол|ARP|IP-адресация и маска подсети|Путь запроса от адреса в браузере до сервера'),
('Диагностика и настройка','P0','ping|traceroute и mtr|netstat и ss|telnet и curl|nc / netcat|nmap|tcpdump|Wireshark|iftop|iptables'),
('Прокси и балансировка','P0','Nginx|HAProxy')]),
('docker','3','Docker',5,[
('Архитектура','P0','Контейнеризация и виртуализация|Docker daemon|Docker CLI|Docker API|cgroups и namespaces в контейнерах|Podman, Buildah и containerd'),
('Образы и Dockerfile','P0','FROM|RUN|COPY и ADD|WORKDIR|ENV и ARG|EXPOSE|CMD и ENTRYPOINT|USER|Тегирование и версионирование образов|Контекст сборки и .dockerignore|Слои и кеширование|Размер и оптимизация образа|Multi-stage build|Dockerfile best practices|Container registry'),
('Команды','P0','docker build|docker images|docker pull|docker push|docker tag|docker history|docker run|docker ps|docker stop|docker logs|docker exec|docker network'),
('Сети и данные','P0','bridge|host|none|overlay|macvlan|Публикация портов|Bind mounts|Volumes'),
('Compose и практика','P0','Docker Compose: несколько сервисов|Контейнеризировать прежнее Linux-приложение|Frontend + backend + БД + кеш + Nginx|Nginx со своим конфигом и статикой|Prometheus + Grafana + Node Exporter в Compose|cAdvisor для метрик контейнеров')]),
('cicd','4','CI/CD',11,[
('Методология','P0','Continuous Integration|Continuous Delivery|Continuous Deployment|Pipeline, stage, job|Стратегии разработки и релиза|Docker и Ansible в pipeline|GitOps и его отличие от CI'),
('GitLab CI: минимум и база','P0','.gitlab-ci.yml|Build → Test → Deploy|only и rules|variables: pipeline и job|CI/CD Variables и секреты|artifacts|cache|before_script и after_script|Сборка и push в GitLab Registry|environments|when: manual'),
('GitLab CI: углубление','P1','needs|extends|YAML anchors|include|trigger и multi-project pipelines|GitLab Runner: установка и настройка|Runner executors: shell, docker, kubernetes'),
('Jenkins: минимум и база','P0','Controller и agents (в PDF: Master / Agent)|Shell step и build log|Build triggers: вручную, webhook, расписание|Jenkinsfile|Declarative pipeline: agent, stages, stage, steps|post: success, failure, always|environment|Credentials|parameters|Git webhooks'),
('Jenkins: углубление','P1','Scripted pipelines и Groovy|Shared Libraries|Параллельные стадии|when|input и ручное подтверждение|Multibranch pipeline|Docker agents для чистой сборки'),
('Практический этап','P0','Pipeline: собрать образ, выполнить линтер, обновить контейнер|Dev, staging и prod с ручным подтверждением prod|Передача артефактов и кеширование зависимостей|Общие CI-шаблоны для Python, Node.js и Go|Спроектировать и объяснить свой pipeline')]),
('ansible','5','Ansible',8,[
('Фундамент','P0','Agentless: SSH и Python на целевой машине|Декларативная конфигурация|Идемпотентность|Inventory: INI и YAML|SSH-подключение|Ad hoc команды'),
('Playbooks и модули','P0','Структура playbook|Модули apt, yum, copy, template, file, service, user, docker_container, git|Handlers|Переменные и их приоритеты|Facts|when|loop|Jinja2 templates и .j2'),
('Роли и практика','P0','Структура роли|Переиспользование и тестирование ролей|Написать playbook|Написать роль'),
('Защита данных','P1','Ansible Vault')]),
('kubernetes','6','Kubernetes',9,[
('Архитектура','P0','Control plane и worker nodes|API server|etcd|Scheduler|Controller manager|Cloud controller manager|kubelet|Container runtime|kube-proxy|Почему Pod — минимальная единица'),
('Развёртывание кластера','P0','kubeadm|Kubespray|Managed Kubernetes|Minikube|Kind|k3d'),
('Сущности и команды','P0','kubectl|Pod|Deployment|DaemonSet|StatefulSet|ConfigMap|Secret|Job|CronJob'),
('Сеть','P0','CNI plugins|kube-proxy и сеть на уровне node|CoreDNS|Service и типы сервисов|Ingress|Ingress controller|NetworkPolicy|CNI configuration'),
('Хранилище','P0','PersistentVolume (PV)|PersistentVolumeClaim (PVC)|StorageClass|Access modes'),
('Helm','P0','Charts|Values|Templates|Команды Helm|Values для dev и prod|Разные namespaces'),
('Развёртывание приложения','P0','Написать Deployment + Service + ConfigMap вручную|RollingUpdate|Rollback|Масштабирование реплик|Liveness probe|Readiness probe|Frontend + backend + PostgreSQL|Свой Helm chart: replicas, image tag, resource limits, ingress host'),
('Продвинутые направления','P1','RBAC|HPA|Affinity и anti-affinity|Операторы|Service mesh: Istio и Linkerd|Backup и restore etcd|Multi-cluster стратегии|Troubleshooting на уровне кластера|GitOps: Argo CD и Flux')]),
('databases','7.1','Базы данных',6,[
('PostgreSQL','P0','Установка и базовая настройка PostgreSQL|pg_hba.conf|postgresql.conf|Backup и restore базы|Репликация|Мониторинг базы|SQL: SELECT, INSERT, CREATE TABLE, GRANT'),
('Обзор','P1','Redis и кеширование|MongoDB|ClickHouse')]),
('monitoring','7.2','Мониторинг',13,[
('Prometheus','P0','Pull model|Типы метрик: counter, gauge и другие|PromQL|Exporters|Alertmanager'),
('Grafana и методы','P0','Источники данных Grafana|Dashboards|Dashboard variables|Четыре золотых сигнала|USE method|RED method')]),
('logs','7.3','Централизованные логи',13,[
('Хранение и анализ','P1','Elasticsearch|Logstash|Kibana|ELK stack|Loki + Grafana'),
('Источники и сборщики','P1','Файловые логи серверов|stdout Kubernetes Pods|Fluentd|Filebeat|Fluent Bit')]),
('cloud','7.4','Облака',7,[
('Концепции','P1','IaaS, PaaS, SaaS|Виртуальная машина в облаке и SSH|VPC|Подсети|Security groups|S3 object storage|Managed databases|Managed Kubernetes|Российские и международные cloud providers')]),
('queues','7.5','Очереди сообщений',6,[
('Kafka и RabbitMQ','P1','Асинхронное взаимодействие микросервисов|Kafka|RabbitMQ|Брокер|Топик|Партиции|Оффсеты|Продюсеры|Консьюмеры|Репликация сообщений|Consumer groups|Различия модели хранения и доставки')]),
('terraform','7.6','Terraform',7,[
('Infrastructure as Code','P1','Provider|Resource|State|Plan|Module|Backend|Apply|Создание инфраструктуры через provider')]),
('gitops','7.7','GitOps: Argo CD',12,[
('Декларативная доставка','P1','Git как источник желаемого состояния|Установка Argo CD|Подключение Git repository|Deployment через Argo CD|App of Apps|Helm charts через Argo CD|Flux')]),
('vault','7.8','Vault',14,[
('Управление секретами','P1','Назначение Vault|KV secret engine|Базовые команды Vault|Auth methods|Жизненный цикл паролей, ключей и токенов')])]

READY={
'Файловая система и абсолютные пути':'linux-01','mkdir':'linux-03',
'ln и символические ссылки':'linux-12','stat':'linux-06','Копирование и перемещение':'linux-05',
'chmod и права 755 / 640':'linux-06','Пользователи, группы и UID':'linux-07',
'stdin, stdout, stderr':'linux-04','Конвейеры: pipe':'linux-10','Перенаправление > и >>':'linux-04',
'grep':'linux-09','sort':'linux-10','uniq':'linux-10','wc':'linux-10',
'env и export':'linux-15','Exit codes':'linux-14','kill, SIGTERM и SIGKILL':'linux-13',
'Псевдофайловая система /proc':'linux-13','systemd и SysV init':'linux-17',
'Автозапуск и перезапуск службы':'linux-17','df и du':'linux-16','journalctl':'linux-18',
'Архивы и восстановление':'linux-11','ssh':'linux-19','~/.ssh/config':'linux-19',
'Собрать baseline audit сервера':'linux-20','find':'linux-08'
}
areas=[]
for ident,order,title,module,groups in AREAS:
    normalized=[]
    for name,priority,topics in groups:
        normalized.append(dict(title=name,topics=[dict(
            id=ident+'-'+hashlib.sha1(topic.encode()).hexdigest()[:10],
            title=topic,priority=priority,lessonId=READY.get(topic),
            status='overview' if topic in READY else 'planned') for topic in topics.split('|')]))
    areas.append(dict(id=ident,order=order,title=title,module=module,groups=normalized))
data=dict(version=1,source='Roadmap Просто Devops (Copy).pdf',sourcePages=1,extractedAt='2026-12-13',
          note='Порядок и темы взяты из пользовательской DevOps Map. Формулировки нормализованы; приоритеты P0/P1 — редакционная разметка академии. Статистика рынка и частоты вопросов из PDF не переносится как проверенный факт.',areas=areas)
path=ROOT/'content/roadmap.json';path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
count=sum(len(g['topics']) for a in areas for g in a['groups'])
print(f'Normalized {count} topics in {len(areas)} areas from user PDF.')
