# -*- coding: utf-8 -*-
"""Build deterministic downloadable local lab starter without a finished app."""
from pathlib import Path
import zipfile
ROOT=Path(__file__).resolve().parents[1]
files={
'README.md':'''# System Design local workspace
Работайте в отдельной папке. Python 3.12+, macOS ARM64 / Ubuntu.

1. Напишите solution.py: first_duplicate(values) возвращает первый повтор по порядку обнаружения либо None.
2. Выполните python3 check_solution.py. Нет решения или неверное решение => nonzero exit code.
3. report.json содержит реальные результаты тестов и SHA-256 исходника. Это изменяемый локальный отчёт, не сертификат.
4. Для API самостоятельно напишите app.py. Контракт GET /health => {"status":"ok"}.
5. Установите requirements в собственный venv; запустите uvicorn app:app --host 127.0.0.1 --port 18888.
6. python3 check_api.py выполняет настоящий HTTP запрос к фиксированному loopback адресу.

Для SQL/Redis этапов проверьте docker compose -p sd-academy-lab config, затем явно запустите:
docker compose -p sd-academy-lab up -d db redis

Учебные credentials: academy / academy-demo, только для этого изолированного compose.
DB: postgresql://academy:academy-demo@127.0.0.1:15439/academy
Redis: redis://127.0.0.1:16389/0
Очистка контейнеров: docker compose -p sd-academy-lab down (volume сохраняется).
Перед удалением данных отдельно изучите docker volume inspect sd-academy-lab_pgdata.
Не используйте этот комплект для production и не добавляйте реальные ключи.

Лаборатории и уровни практики: https://balsong.github.io/DevOpsAcademy/#/system-design/labs
''',
'requirements.txt':'''fastapi>=0.115,<1
uvicorn>=0.30,<1
httpx>=0.27,<1
psycopg[binary,pool]>=3.2,<4
redis>=5,<8
pytest>=8,<10
''',
'.gitignore':'.venv/\n__pycache__/\n.env\nreport.json\n',
'compose.yaml':'''services:
  db:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: academy
      POSTGRES_PASSWORD: academy-demo
      POSTGRES_DB: academy
    ports: ["127.0.0.1:15439:5432"]
    volumes: ["pgdata:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U academy -d academy"]
      interval: 3s
      retries: 20
  redis:
    image: redis:7-alpine
    ports: ["127.0.0.1:16389:6379"]
volumes:
  pgdata:
''',
'check_solution.py':'''"""Run actual learner code locally. Only use your own trusted solution.py."""
import hashlib
import importlib.util
import json
from datetime import datetime, timezone
from pathlib import Path
import sys
import unittest

path = Path(__file__).resolve().parent / "solution.py"
if not path.is_file():
    print("Write solution.py with first_duplicate(values) first.", file=sys.stderr)
    raise SystemExit(2)
try:
    spec = importlib.util.spec_from_file_location("student", path)
    student = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(student)
except Exception as error:
    print("Import failed:", type(error).__name__, str(error), file=sys.stderr)
    raise SystemExit(2)

class Checks(unittest.TestCase):
    def test_empty(self): self.assertIsNone(student.first_duplicate([]))
    def test_unique(self): self.assertIsNone(student.first_duplicate([1, 2, 3]))
    def test_first(self): self.assertEqual(student.first_duplicate([3, 1, 3, 1]), 3)
    def test_zero(self): self.assertEqual(student.first_duplicate([0, 1, 0]), 0)
    def test_negative(self): self.assertEqual(student.first_duplicate([-1, 2, -1]), -1)
    def test_iterator(self): self.assertEqual(student.first_duplicate(iter([8, 4, 8])), 8)
    def test_early(self): self.assertEqual(student.first_duplicate([1, 1, 2, 2]), 1)

result = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(Checks))
report = dict(course="system-design", exercise="first-duplicate", passed=result.wasSuccessful(),
              total=result.testsRun, failures=len(result.failures)+len(result.errors),
              code_sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
              at=datetime.now(timezone.utc).isoformat())
(path.parent / "report.json").write_text(json.dumps(report, indent=2)+"\\n", encoding="utf-8")
raise SystemExit(0 if result.wasSuccessful() else 1)
''',
'check_api.py':'''"""Check real local HTTP; no infrastructure is started by this script."""
import json
from urllib.request import urlopen

with urlopen("http://127.0.0.1:18888/health", timeout=3) as response:
    assert response.status == 200
    data = json.load(response)
    assert data.get("status") == "ok", data
print("Real HTTP /health passed. This does not verify all laboratory criteria.")
''',
'project-checklist.md':'''# Pricewatch portfolio
Для каждой стадии: commit, среда, команда, фактический вывод, ограничение, cleanup.

- Требования и профиль источников
- C4 context/container и ADR
- Python CLI / FastAPI / tests
- PostgreSQL invariants / concurrency
- Redis TTL / fallback
- ARM64 container / SIGTERM
- Nginx и две реплики
- Outbox / broker / idempotent worker
- ADR выделения collector (только при причине)
- Локальный kind namespace
- CI с минимальными правами
- SLI / traces / ограниченные labels
- Bounded load / profiling
- Autoscale и downstream budget
- Independent restore / failure drill
- README / cost / review / limitations
'''
}
path=ROOT/'public/labs/system-design/workspace.zip'
with zipfile.ZipFile(path,'w',compression=zipfile.ZIP_DEFLATED) as archive:
    for name,value in files.items():
        item=zipfile.ZipInfo(name,date_time=(2026,12,15,0,0,0))
        item.compress_type=zipfile.ZIP_DEFLATED
        item.external_attr=0o644 << 16
        archive.writestr(item,value.encode('utf-8'))
print('Built local workspace:',path.name)
