import argparse
import json
import os
import sys
import tempfile
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

PACK = Path(__file__).resolve().parent.parent / "reading-pack.js"
PACK_PREFIX = '"use strict";\n\nconst READING_PACK = '
GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/models/"
    "gemini-3.1-flash-lite:generateContent"
)
TOPICS = {
    "mixed": "Vary the topics across the three categories below.",
    "drone": "Mini drone hobby workshop, equipment check or test report.",
    "office": "Workplace email about a meeting, training or schedule change.",
    "delivery": "Store order, delivery or pickup notice.",
}
LEVELS = {
    "basic": "A1–A2: short sentences and common verbs.",
    "practice": "A2–B1: simple sentences and common workplace vocabulary.",
}


def object_schema(properties):
    return {"type": "object", "properties": properties, "required": list(properties)}


def string_fields(*names):
    return {name: {"type": "string"} for name in names}


def array_schema(items, count):
    return {"type": "array", "items": items, "minItems": count, "maxItems": count}


def lesson_schema(count):
    return array_schema(
        object_schema({
            **string_fields("title", "passage"),
            "questions": array_schema(object_schema(string_fields("question", "answer")), 3),
            "vocabulary": array_schema(object_schema(string_fields("phrase", "meaning", "example")), 5),
        }),
        count,
    )


def clean_fields(item, limits):
    result = {}
    for field, limit in limits.items():
        value = item.get(field) if isinstance(item, dict) else None
        if not isinstance(value, str) or not value.strip() or len(value) > limit:
            raise ValueError(f"Invalid lesson field: {field}.")
        result[field] = value.strip()
    return result


def clean_list(items, count, fields):
    if not isinstance(items, list) or len(items) != count:
        raise ValueError(f"Expected {count} items in the lesson.")
    return [clean_fields(item, fields) for item in items]


def clean_pack(lessons, expected_count=None):
    if not isinstance(lessons, list) or not lessons:
        raise ValueError("The reading pack must contain lessons.")
    if expected_count is not None and len(lessons) != expected_count:
        raise ValueError(f"Gemini did not return all {expected_count} lessons.")
    cleaned = []
    for item in lessons:
        lesson = clean_fields(item, {"title": 100, "passage": 1350})
        lesson["questions"] = clean_list(item.get("questions"), 3, {"question": 160, "answer": 220})
        lesson["vocabulary"] = clean_list(
            item.get("vocabulary"), 5, {"phrase": 100, "meaning": 160, "example": 260}
        )
        if expected_count is not None:
            if not 55 <= len(lesson["passage"].split()) <= 110:
                raise ValueError("Gemini returned a passage outside the requested length.")
            phrases = {word["phrase"].casefold() for word in lesson["vocabulary"]}
            if len(phrases) != 5 or any(phrase not in lesson["passage"].casefold() for phrase in phrases):
                raise ValueError("Gemini returned repeated phrases or phrases absent from the passage.")
        cleaned.append(lesson)
    return cleaned


def read_pack(path):
    source = path.read_text(encoding="utf-8").strip()
    if not source.startswith(PACK_PREFIX) or not source.endswith(";"):
        raise ValueError("The existing pack has an unexpected file format.")
    return clean_pack(json.loads(source[len(PACK_PREFIX):-1]))


def request_lessons(api_key, topic, level, count, previous):
    titles = "; ".join(lesson["title"] for lesson in previous[:10])
    prompt = "\n".join([
        f"Write {count} original TOEIC-style reading lessons for a Vietnamese learner.",
        "Level: " + LEVELS[level],
        "Topic: " + TOPICS[topic],
        "Categories: mini drone hobby and equipment; workplace schedules and meetings; order and delivery notices.",
        "For each lesson, write a unique English title and an English passage of 65–90 words.",
        "Include 3 short English comprehension questions with answers supported by the passage.",
        "Include 5 distinct vocabulary phrases copied exactly from the passage, each with a Vietnamese meaning "
        "and a new simple English example.",
        "Use fictional people and events. Use plain text, without Markdown.",
        "Avoid repeating these previous titles: " + titles,
    ])
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "maxOutputTokens": 1400 * count,
            "thinkingConfig": {"thinkingLevel": "MINIMAL"},
            "responseMimeType": "application/json",
            "responseJsonSchema": lesson_schema(count),
        },
    }
    request = Request(
        GEMINI_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    try:
        with urlopen(request, timeout=95) as response:
            envelope = json.load(response)
    except HTTPError as error:
        detail = " Wait for the quota window and retry." if error.code == 429 else ""
        raise ValueError(f"Gemini returned HTTP {error.code}." + detail) from None
    except (TimeoutError, URLError):
        raise ValueError("Connection to Gemini failed or timed out.") from None

    candidates = envelope.get("candidates") or []
    if not candidates or candidates[0].get("finishReason") != "STOP":
        raise ValueError("Gemini did not return a complete pack.")
    parts = candidates[0].get("content", {}).get("parts", [])
    text = "".join(part.get("text", "") for part in parts if not part.get("thought"))
    return clean_pack(json.loads(text), count)


def merge_packs(existing, added):
    known_titles = {lesson["title"].casefold() for lesson in existing}
    known_passages = {" ".join(lesson["passage"].casefold().split()) for lesson in existing}
    for lesson in added:
        title = lesson["title"].casefold()
        passage = " ".join(lesson["passage"].casefold().split())
        if title in known_titles or passage in known_passages:
            raise ValueError(f"Duplicate lesson: {lesson['title']}. Try another run.")
        known_titles.add(title)
        known_passages.add(passage)
    return added + existing


def write_pack(path, lessons):
    output = PACK_PREFIX + json.dumps(lessons, ensure_ascii=False, indent=2) + ";\n"
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w", dir=path.parent, encoding="utf-8", newline="\n", delete=False
        ) as file:
            temp_path = Path(file.name)
            file.write(output)
        temp_path.replace(path)
    finally:
        if temp_path:
            temp_path.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--topic", choices=TOPICS, default="mixed")
    parser.add_argument("--level", choices=LEVELS, default="basic")
    parser.add_argument("--count", type=int, choices=range(1, 7), default=3)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    try:
        current = read_pack(PACK)
        if args.check:
            print(f"Valid pack: {len(current)} lessons.")
            return
        key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not key:
            raise ValueError("Set GEMINI_API_KEY in the GitHub Actions repository secrets.")
        generated = request_lessons(key, args.topic, args.level, args.count, current)
        merged = merge_packs(current, generated)
        write_pack(PACK, merged)
        print(f"Added {len(generated)} lessons. Pack now contains {len(merged)}.")
    except (ValueError, OSError) as error:
        sys.exit(str(error))


if __name__ == "__main__":
    main()
