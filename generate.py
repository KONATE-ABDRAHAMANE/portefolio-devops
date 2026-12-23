
from pathlib import Path
import yaml
from jinja2 import Environment, FileSystemLoader, StrictUndefined

base_dir = Path(__file__).resolve().parent

with open(base_dir / "variables.yml", encoding="utf-8") as file:
    variables = yaml.safe_load(file)

env = Environment(
    loader=FileSystemLoader(base_dir / "templates"),
    undefined=StrictUndefined,
    autoescape=False
)

template = env.get_template("playbook.yml.j2")

playbook = template.render(**variables)

yaml.safe_load(playbook)

output_dir = base_dir / "output"
output_dir.mkdir(exist_ok=True)

output_file = output_dir / "playbook.yml"
output_file.write_text(playbook, encoding="utf-8")

print(f"Playbook généré : {output_file}")
