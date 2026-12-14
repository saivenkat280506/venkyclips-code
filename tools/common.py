"""Shared paths for the project tools (new planes-style pipeline)."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OFF = {**os.environ, "HF_HUB_OFFLINE": "1", "TRANSFORMERS_OFFLINE": "1"}


def work(name):
    """edit phase/<name>/ : voice/, audio/, frames/, title and description.md, render.mp4"""
    return os.path.join(ROOT, "edit phase", name)


def code(name):
    """src/videos/<name>/ : the short's engine copy (Bridge.tsx, story.ts, sets.ts, ...)"""
    return os.path.join(ROOT, "src", "videos", name)


def comp_of(name):
    """composition id registered in src/Root.tsx for a short (planes -> PlanesShort, my_story -> MyStoryShort)"""
    return "".join(p[:1].upper() + p[1:] for p in name.replace("-", "_").split("_")) + "Short"
