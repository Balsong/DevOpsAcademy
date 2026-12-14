PYTHON ?= python3
AGENT_PYTHON = $(if $(wildcard .venv/bin/python),.venv/bin/python,$(PYTHON))
LAB ?= LINUX-001
CONFIRM ?=
.PHONY: setup dev test test-agent agent doctor lab-list lab-start lab-check lab-stop lab-reset lab-clean
setup:
	npm ci
	$(PYTHON) -m venv .venv
	.venv/bin/python -m pip install -r apps/lab-agent/requirements.txt
dev:
	npm run dev
test:
	npm run check
	$(MAKE) test-agent
	npm run test:e2e
test-agent:
	$(AGENT_PYTHON) -m pytest tests/agent -q
agent:
	$(AGENT_PYTHON) apps/lab-agent/cli.py serve
doctor:
	$(AGENT_PYTHON) apps/lab-agent/cli.py doctor
lab-list:
	$(AGENT_PYTHON) apps/lab-agent/cli.py list
lab-start:
	$(AGENT_PYTHON) apps/lab-agent/cli.py start --lab $(LAB)
lab-check:
	$(AGENT_PYTHON) apps/lab-agent/cli.py check --lab $(LAB) $(if $(OUTPUT),--output $(OUTPUT),)
lab-stop:
	$(AGENT_PYTHON) apps/lab-agent/cli.py stop --lab $(LAB) $(if $(filter yes,$(CONFIRM)),--confirm,)
lab-reset:
	$(AGENT_PYTHON) apps/lab-agent/cli.py reset --lab $(LAB) $(if $(filter yes,$(CONFIRM)),--confirm,)
lab-clean:
	$(AGENT_PYTHON) apps/lab-agent/cli.py cleanup --lab $(LAB) $(if $(filter yes,$(CONFIRM)),--confirm,)
