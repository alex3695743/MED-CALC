import json
from importlib.resources import files

COUNTRIES = json.loads(files(__package__).joinpath('countries.json').read_text(encoding='utf-8'))
