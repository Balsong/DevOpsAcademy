"""Command line runner; destructive operations require --confirm."""
import argparse
import json
import sys
from pathlib import Path

import engine


def main():
    parser = argparse.ArgumentParser(description='DevOps Academy lab manager')
    parser.add_argument('action', choices=['serve', 'doctor', 'list', 'start', 'check', 'stop', 'reset', 'cleanup'])
    parser.add_argument('--lab', default='LINUX-001')
    parser.add_argument('--confirm', action='store_true')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    if args.action == 'serve':
        import uvicorn
        import main as api
        print('Local UI: http://127.0.0.1:5173', flush=True)
        print('Agent token (keep private): ' + api.TOKEN, flush=True)
        uvicorn.run(api.app, host='127.0.0.1', port=8765, access_log=False)
        return
    try:
        if args.action == 'doctor':
            result = engine.health()
        elif args.action == 'list':
            result = list(engine.CATALOG)
        else:
            result = engine.operate(args.lab, args.action, confirm=args.confirm)
        text = json.dumps(result, ensure_ascii=False, indent=2)
        if args.output:
            args.output.write_text(text + '\n', encoding='utf-8')
        else:
            print(text)
        if args.action == 'check' and not all(c['status'] == 'passed' for c in result['checks']):
            sys.exit(1)
    except engine.LabError as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(2)


if __name__ == '__main__':
    main()
