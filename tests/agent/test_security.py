import json
import subprocess
from unittest.mock import patch

import httpx
import pytest
import engine
import main as api

HEADERS = {'Origin': 'http://127.0.0.1:5173', 'Authorization': 'Bearer ' + api.TOKEN}


@pytest.mark.asyncio
@pytest.mark.parametrize('headers,status', [({},403),({'Origin':'https://evil.example'},403),({'Origin':'null'},403),({'Origin':'http://127.0.0.1:5173'},401),({'Origin':'http://127.0.0.1:5173','Authorization':'Bearer wrong'},401)])
async def test_auth_and_origin(headers,status):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=api.app),base_url='http://127.0.0.1:8765') as client:
        assert (await client.get('/health',headers=headers)).status_code == status


@pytest.mark.asyncio
async def test_dns_rebinding_host_rejected():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=api.app),base_url='http://evil.example:8765') as client:
        assert (await client.get('/health',headers=HEADERS)).status_code == 400


@pytest.mark.asyncio
async def test_health_and_cors():
    with patch.object(engine,'health',return_value={'target':'local-docker','docker':False}):
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=api.app),base_url='http://127.0.0.1:8765') as client:
            response=await client.get('/health',headers=HEADERS)
            assert response.status_code == 200
            assert response.headers['access-control-allow-origin'] == HEADERS['Origin']
            assert response.headers['cache-control'] == 'no-store'


@pytest.mark.asyncio
@pytest.mark.parametrize('payload', [{'command':'rm -rf /'}, {'confirm':'yes'}, {'assisted':1}])
async def test_no_arbitrary_payload(payload):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=api.app),base_url='http://127.0.0.1:8765') as client:
        response=await client.post('/labs/LINUX-001/start',headers=HEADERS,json=payload)
        assert response.status_code == 422


@pytest.mark.parametrize('lab', ['../etc/passwd','LINUX-001;id','$(whoami)','unknown'])
def test_unknown_ids_never_reach_docker(lab):
    with patch.object(engine,'command') as command:
        with pytest.raises(engine.LabError):
            engine.operate(lab,'start')
        command.assert_not_called()


@pytest.mark.parametrize('action',['reset','cleanup','stop'])
def test_destructive_operations_require_confirmation(action):
    with patch.object(engine,'command') as command:
        with pytest.raises(engine.LabError,match='confirmation'):
            engine.operate('LINUX-001',action)
        command.assert_not_called()


def test_unowned_container_is_never_modified():
    foreign={'Config':{'Labels':{}},'State':{'Running':True}}
    with patch.object(engine,'command',return_value=subprocess.CompletedProcess([],0,json.dumps([foreign]),'')) as command:
        with pytest.raises(engine.LabError,match='unowned'):
            engine.operate('LINUX-001','cleanup',True)
        assert command.call_count == 1


def test_resource_isolation_flags():
    with patch.object(engine,'inspect_owned',return_value=None), patch.object(engine,'command',return_value=subprocess.CompletedProcess([],0,'ok','')) as command:
        engine.operate('LINUX-001','start')
        args=next(call.args[0] for call in command.call_args_list if call.args[0][0]=='run')
        assert args[args.index('--network')+1]=='none'
        assert '--read-only' in args and '--cap-drop' in args
        assert args[args.index('--user')+1]=='1000:1000'
        assert '--pids-limit' in args and '--memory' in args and '--cpus' in args
        assert '-v' not in args and '--privileged' not in args and '-p' not in args


def test_nonzero_exit_cannot_pass_even_with_matching_output():
    with patch.object(engine,'inspect_owned',return_value={'State':{'Running':True}}), patch.object(engine,'health',return_value={'target':'local'}), patch.object(engine,'command',return_value=subprocess.CompletedProcess([],1,'ready','')):
        report=engine.check('LINUX-001')
        assert report['checks'][0]['status']=='failed'


def test_stopped_container_is_not_checked():
    with patch.object(engine,'inspect_owned',return_value=None), patch.object(engine,'health',return_value={'target':'local'}):
        assert engine.check('LINUX-001')['checks'][0]['status']=='not_checked'


def test_ssh_alias_rejects_options(monkeypatch):
    monkeypatch.setenv('ACADEMY_SSH_TARGET','-oProxyCommand=evil')
    with pytest.raises(engine.LabError):
        engine.ssh_target()
