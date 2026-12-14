"""Fixed, resource-limited Ubuntu lab operations. No arbitrary shell API."""
import json
import os
import re
import shlex
import shutil
import subprocess
import threading
import time
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CATALOG = json.loads((ROOT / 'validators/linux.json').read_text(encoding='utf-8'))
IMAGE = 'ubuntu:24.04'
OWNER = 'devops-academy-v1'
LOCK = threading.Lock()


class LabError(Exception):
    pass


def ssh_target():
    target = os.environ.get('ACADEMY_SSH_TARGET', '')
    # A trusted, preconfigured SSH alias only. No options, user-controlled host,
    # URL, path, ProxyCommand, private key or command can come from the HTTP API.
    if target and not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,62}', target):
        raise LabError('ACADEMY_SSH_TARGET must be a preconfigured SSH alias.')
    return target


def command(args, timeout=15):
    target = ssh_target()
    if target:
        argv = ['ssh', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
                '-o', 'ConnectTimeout=5', '--', target, shlex.join(['docker'] + args)]
    else:
        if not shutil.which('docker'):
            raise LabError('Docker CLI not found. Install Docker or configure a VM alias.')
        argv = ['docker'] + args
    try:
        return subprocess.run(argv, capture_output=True, text=True, timeout=timeout,
                              check=False, encoding='utf-8', errors='replace')
    except (OSError, subprocess.TimeoutExpired) as exc:
        raise LabError('Docker/SSH unavailable or operation timed out.') from exc


def require_success(result):
    if result.returncode:
        # Do not expose command lines, SSH config, environment or credentials.
        raise LabError('Docker operation failed. Check Docker, the SSH alias and lab state in your local terminal.')
    return result.stdout.strip()


def definition(lab_id):
    if lab_id not in CATALOG:
        raise LabError('Unknown lab ID.')
    return CATALOG[lab_id]


def container_name(lab_id):
    definition(lab_id)
    return 'devops-academy-' + lab_id.lower()


def inspect_owned(lab_id):
    name = container_name(lab_id)
    result = command(['container', 'inspect', name])
    if result.returncode:
        # Distinguish missing container from inaccessible Docker before creating.
        require_success(command(['info', '--format', '{{.Architecture}}']))
        return None
    try:
        state = json.loads(result.stdout)[0]
        labels = state.get('Config', {}).get('Labels') or {}
        if labels.get('devops.academy.owner') != OWNER or labels.get('devops.academy.lab') != lab_id:
            raise LabError('Container name is occupied by an unowned resource. Refusing operation.')
        return state
    except (ValueError, KeyError, IndexError, TypeError) as exc:
        raise LabError('Invalid Docker inspection response.') from exc


def health():
    target = ssh_target()
    try:
        result = command(['info', '--format', '{{.Architecture}}'])
        available = result.returncode == 0
        arch = result.stdout.strip() if available else 'unknown'
    except LabError:
        available, arch = False, 'unknown'
    return {'version': 1, 'target': 'ssh:' + target if target else 'local-docker',
            'docker': available, 'architecture': arch}


def initialize(lab_id):
    # Fixture scripts are source-controlled constants. No interpolation from HTTP.
    require_success(command(['exec', container_name(lab_id), '/bin/bash', '-c', definition(lab_id)['setup']]))


def start(lab_id):
    state = inspect_owned(lab_id)
    if state and state['State']['Running']:
        return {'state': 'running', 'labId': lab_id}
    if state:
        # tmpfs is lost on stop; restart initializes the fixture again.
        require_success(command(['start', container_name(lab_id)]))
        initialize(lab_id)
        return {'state': 'running', 'labId': lab_id}
    image = command(['image', 'inspect', IMAGE])
    if image.returncode:
        raise LabError('Ubuntu image not present. Run docker pull ubuntu:24.04 on the lab host first.')
    # Every mutable filesystem is bounded tmpfs. No bind mounts, Docker socket,
    # published ports, host network, privileged mode or host PID namespace.
    args = ['run', '-d', '--name', container_name(lab_id),
            '--label', 'devops.academy.owner=' + OWNER,
            '--label', 'devops.academy.lab=' + lab_id,
            '--network', 'none', '--read-only', '--cap-drop', 'ALL',
            '--security-opt', 'no-new-privileges:true', '--cpus', '1',
            '--memory', '256m', '--memory-swap', '256m', '--pids-limit', '64',
            '--user', '1000:1000', '--workdir', '/workspace',
            '--env', 'HOME=/workspace', '--env', 'LC_ALL=C',
            '--tmpfs', '/workspace:rw,exec,nosuid,nodev,size=64m,uid=1000,gid=1000,mode=0700',
            '--tmpfs', '/tmp:rw,noexec,nosuid,nodev,size=16m',
            '--log-opt', 'max-size=1m', '--log-opt', 'max-file=1',
            IMAGE, '/bin/sleep', 'infinity']
    require_success(command(args))
    try:
        initialize(lab_id)
    except LabError:
        # Only the just-created, already verified resource is removed.
        require_success(command(['rm', '-f', container_name(lab_id)]))
        raise
    return {'state': 'running', 'labId': lab_id}


def stop(lab_id, confirm=False):
    if not confirm:
        raise LabError('Explicit confirmation required: stopping loses tmpfs data.')
    state = inspect_owned(lab_id)
    if state and state['State']['Running']:
        require_success(command(['stop', '--time', '3', container_name(lab_id)]))
    return {'state': 'stopped', 'labId': lab_id}


def cleanup(lab_id, confirm=False):
    if not confirm:
        raise LabError('Explicit confirmation required for lab cleanup.')
    if inspect_owned(lab_id):
        require_success(command(['rm', '-f', container_name(lab_id)]))
    return {'state': 'absent', 'labId': lab_id}


def check(lab_id, assisted=False):
    spec = definition(lab_id)
    state = inspect_owned(lab_id)
    checks = []
    for criterion in spec['checks']:
        result = None
        if state and state['State']['Running']:
            try:
                # The checker may execute the learner's script, but ONLY inside
                # the same isolated, unprivileged, bounded lab container.
                result = command(['exec', container_name(lab_id), '/usr/bin/timeout',
                                  '-k', '1', '5', '/bin/bash', '-c', criterion['command']], timeout=10)
            except LabError:
                pass
        if result is None:
            status, observed = 'not_checked', 'Container is stopped, missing or unavailable.'
        else:
            observed = result.stdout.strip()
            status = 'passed' if result.returncode == 0 and observed == criterion['expected'] else 'failed'
            if result.returncode:
                observed = (observed + '\nexit=' + str(result.returncode)).strip()
        checks.append({'name': criterion['name'], 'status': status, 'observed': observed[:4096],
                       'expected': criterion['expected'], 'diagnostic': criterion['diagnostic']})
    return {'version': 1, 'id': str(uuid.uuid4()), 'labId': lab_id,
            'at': int(time.time() * 1000), 'target': health()['target'],
            'assisted': bool(assisted), 'checks': checks}


def operate(lab_id, action, confirm=False, assisted=False):
    definition(lab_id)
    if not LOCK.acquire(blocking=False):
        raise LabError('Another lab operation is running. Try again shortly.')
    try:
        if action == 'start':
            return start(lab_id)
        if action == 'check':
            return check(lab_id, assisted)
        if action == 'stop':
            return stop(lab_id, confirm)
        if action == 'cleanup':
            return cleanup(lab_id, confirm)
        if action == 'reset':
            if not confirm:
                raise LabError('Explicit confirmation required for lab reset.')
            cleanup(lab_id, True)
            return start(lab_id)
        raise LabError('Unknown operation.')
    finally:
        LOCK.release()
