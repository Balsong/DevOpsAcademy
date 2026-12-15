import json
from pathlib import Path
import subprocess
import tempfile
import unittest
import zipfile

ROOT=Path(__file__).resolve().parents[1]
class WorkspaceTests(unittest.TestCase):
    def run_solution(self,code):
        with tempfile.TemporaryDirectory() as path:
            folder=Path(path)
            with zipfile.ZipFile(ROOT/'public/labs/system-design/workspace.zip') as archive:
                for name in archive.namelist():
                    if name.endswith('.py'): compile(archive.read(name),name,'exec')
                archive.extractall(folder)
            if code is not None:(folder/'solution.py').write_text(code)
            result=subprocess.run(['python3',str(folder/'check_solution.py')],cwd=folder,capture_output=True,timeout=10)
            report=folder/'report.json'
            return result.returncode,json.loads(report.read_text()) if report.exists() else None
    def test_missing_is_not_success(self):
        code,report=self.run_solution(None)
        self.assertNotEqual(code,0);self.assertIsNone(report)
    def test_wrong_code_fails_actual_tests(self):
        code,report=self.run_solution('def first_duplicate(values): return None\n')
        self.assertNotEqual(code,0);self.assertFalse(report['passed']);self.assertGreater(report['failures'],0)
    def test_correct_code_passes_and_contains_hash(self):
        code,report=self.run_solution('def first_duplicate(values):\n seen=set()\n for value in values:\n  if value in seen: return value\n  seen.add(value)\n return None\n')
        self.assertEqual(code,0);self.assertTrue(report['passed']);self.assertEqual(report['total'],7);self.assertEqual(len(report['code_sha256']),64)
if __name__=='__main__':unittest.main()
