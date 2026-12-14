"""Opt-in integration tests. Dedicated names; never touch learner containers."""
import os
import uuid

import pytest
import engine

pytestmark=pytest.mark.skipif(os.environ.get('ACADEMY_TEST_REAL')!='1',reason='Set ACADEMY_TEST_REAL=1 to run disposable Docker integration tests.')


@pytest.mark.parametrize('lab_id',list(engine.CATALOG))
def test_fresh_lab_fails_then_actual_solution_passes(lab_id,monkeypatch):
    original=engine.container_name
    suffix=uuid.uuid4().hex[:8]
    monkeypatch.setattr(engine,'container_name',lambda ident:original(ident)+'-test-'+suffix)
    monkeypatch.setattr(engine,'OWNER','devops-academy-integration-test')
    try:
        engine.operate(lab_id,'start')
        before=engine.operate(lab_id,'check')
        assert all(c['status']=='failed' for c in before['checks']),before
        solution=engine.CATALOG[lab_id]['solution']
        engine.require_success(engine.command(['exec',engine.container_name(lab_id),'/bin/bash','-c',solution]))
        after=engine.operate(lab_id,'check')
        assert all(c['status']=='passed' for c in after['checks']),after
        engine.operate(lab_id,'reset',confirm=True)
        reset=engine.operate(lab_id,'check')
        assert all(c['status']=='failed' for c in reset['checks']),reset
        engine.operate(lab_id,'stop',confirm=True)
        assert all(c['status']=='not_checked' for c in engine.operate(lab_id,'check')['checks'])
    finally:
        engine.operate(lab_id,'cleanup',confirm=True)
