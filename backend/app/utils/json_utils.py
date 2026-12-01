import json
import re


def parse_json(text: str):
    """Parse JSON from a model reply, tolerating ```json fences."""
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip())
    return json.loads(cleaned)
