# -*- coding: utf-8 -*-
"""Build original cross-technology lessons from explicit authoring data."""
import importlib
import json
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from curriculum.common import MAP,UNITS

for name in ['git','linux','network','docker','cicd','ansible','kubernetes','platform','extras']:
    importlib.import_module('curriculum.'+name)
previous={}
foundations={'network':'course-linux-files','docker':'course-linux-processes','cicd':'course-git-basics','ansible':'course-linux-ssh','kubernetes':'course-docker-architecture','databases':'course-linux-storage','monitoring':'course-docker-compose','logs':'course-linux-streams','cloud':'course-network-protocols','queues':'course-postgresql-operations','terraform':'course-git-basics','gitops':'course-kubernetes-workloads','vault':'course-linux-access','security':'course-git-basics','sre':'course-prometheus-basics','python':'course-bash-automation'}
for lesson in UNITS:
    area=lesson['area']
    prerequisite=previous.get(area) or foundations.get(area)
    lesson['prerequisites']=[prerequisite] if prerequisite else []
    previous[area]=lesson['id']
covered={s['topicId'] for u in UNITS for s in u['sections'] if 'topicId' in s}
expected={t['id'] for a in MAP['areas'] for g in a['groups'] for t in g['topics']}
if covered!=expected:
    raise ValueError(f'Missing source topics: {sorted(expected-covered)}')
if len({u['id'] for u in UNITS})!=len(UNITS):
    raise ValueError('Duplicate lesson IDs')
destination=ROOT/'content/curriculum/catalog.json'
destination.parent.mkdir(parents=True,exist_ok=True)
destination.write_text(json.dumps(dict(version=1,authoredAt='2026-12-14',lessons=UNITS),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
base=json.loads((ROOT/'content/modules/course.json').read_text(encoding='utf-8'))
lines=['# Учебные материалы DevOps Academy',
       f'Всего {len(base["lessons"])+len(UNITS)} уроков: {len(base["lessons"])} прежних Linux и {len(UNITS)} новых авторских материалов.',
       f'Новый пакет охватывает все {len(covered)} темы PDF в 52 связанных блоках и добавляет 7 материалов по подготовке, Python, DevSecOps и SRE.',
       'Новые уроки имеют статус **draft**. Текст, команды, практикумы и вопросы написаны; независимая техническая / методическая рецензия ещё не завершена. Автоматическая валидация проверяет структуру и покрытие, а не сертифицирует факты.',
       'Откройте раздел «Уроки» и выберите технологию. Каждая тема карты ведёт к уроку с отдельным пояснением. Практикумы новых уроков имеют самостоятельную проверку; только существующие Linux-лаборатории получают фактические отчёты агента.',
       '## Состав нового пакета','','| Модуль | Урок | Темы карты | Документация |','| --- | --- | --- | --- |']
for u in UNITS:
    count=sum(1 for s in u['sections'] if 'topicId' in s)
    link='https://balsong.github.io/DevOpsAcademy/#/lesson/'+u['id']
    lines.append(f'| {u["module"]:02} | [{u["title"]}]({link}) | {count if count else "Дополнительно"} | [Источник]({u["reference"]}) |')
lines.extend(['','## Воспроизведение и проверка','','`python3 scripts/build-curriculum.py` пересобирает JSON из явно написанных материалов `scripts/curriculum/` и проверяет, что ни одна тема карты не потеряна. `npm run validate:content` дополнительно проверяет связи, schema, prerequisites, карточки и наличие содержательных sections.',
              'ID прежних уроков, карточек и тем сохранены. IndexedDB и JSON backup v1 совместимы с существующим прогрессом. В черновиках не заявляется, что вся реальная инфраструктура была развёрнута и проверена.',
              'Команды требуют подготовки указанной среды и сверки с установленной версией. Приложение не устанавливает все инструменты, не создаёт облачные ресурсы и не выполняет задания вместо учащегося.'])
(ROOT/'docs/CURRICULUM.md').write_text('\n\n'.join(lines[:5])+'\n\n'+'\n'.join(lines[5:])+'\n',encoding='utf-8')
print(f'Compiled {len(UNITS)} authored lessons covering {len(covered)} source topics. Editorial review: draft.')
