"""Resolve the shared web and Android build version."""
import os
import re
import subprocess

NUMBER = r'(?:0|[1-9][0-9]*)'
CORE = r'\.'.join([NUMBER] * 3)


def validate(value):
    if not re.fullmatch(CORE + r'(?:-dev)?', value):
        raise SystemExit('Expected X.Y.Z or X.Y.Z-dev')
    major, minor, patch = map(int, value.split('-')[0].split('.'))
    if max(minor, patch) > 99 or not 0 < major * 10000 + minor * 100 + patch <= 2100000000:
        raise SystemExit('Version outside Android versionCode range')
    return value


def resolve():
    if 'RELEASE_TAG' in os.environ:
        tag = os.environ['RELEASE_TAG']
        if not re.fullmatch('v' + CORE, tag):
            raise SystemExit('Publish a release tagged vX.Y.Z')
        return validate(tag[1:])
    if 'VERSION' in os.environ:
        return validate(os.environ['VERSION'])
    try:
        tags = subprocess.check_output(
            ['git', 'tag', '--merged', 'HEAD', '--sort=-version:refname'],
            text=True, stderr=subprocess.DEVNULL).splitlines()
    except (FileNotFoundError, subprocess.CalledProcessError):
        tags = []
    version = next((t[1:] for t in tags if re.fullmatch('v' + CORE, t)), '0.0.1')
    if os.getenv('GITHUB_EVENT_NAME') in ('push', 'pull_request'):
        version += '-dev'
    return validate(version)


if __name__ == '__main__':
    print(resolve())
