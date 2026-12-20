def backend_files(root):
    yield from root.glob('*.py')
    yield root / 'requirements.txt'
    for folder in ('core', 'calculators'):
        for pattern in ('*.py', '*.json'):
            yield from (root / folder).rglob(pattern)
