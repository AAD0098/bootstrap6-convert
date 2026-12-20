"""Rebuilds test/classes.json from the two published stylesheets.

    npm pack bootstrap@5.3.9 bootstrap@6.0.0-alpha.2   # and unpack both
    python3 tools/extract.py <v5 bootstrap.css> <v6 bootstrap.css>
"""
import json
import pathlib
import re
import sys

NAME = re.compile(r"\.((?:\\[0-9a-fA-F]{1,6} ?|\\.|[A-Za-z_-])(?:\\[0-9a-fA-F]{1,6} ?|\\.|[\w-])*)")


def unescape(c):
    c = re.sub(r"\\([0-9a-fA-F]{1,6}) ?", lambda m: chr(int(m[1], 16)), c)
    return re.sub(r"\\(.)", r"\1", c)


def classes(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    return sorted({unescape(c) for sel in re.findall(r"([^{};]+)\{", css)
                   if not sel.strip().startswith("@") for c in NAME.findall(sel)})


def rem(x):
    return 0.0 if x.strip() == "0" else float(x.replace("rem", ""))


def size(x):
    """font-size -> [min rem, rem, vw, max rem], for calc() in v5 and clamp() in v6."""
    m = re.fullmatch(r"clamp\(([\d.]+)rem, ([\d.]+)rem \+ ([\d.]+)vw, ([\d.]+)rem\)", x)
    if m:
        return [float(g) for g in m.groups()]
    m = re.fullmatch(r"calc\(([\d.]+)rem \+ ([\d.]+)vw\)", x)
    return [0, float(m[1]), float(m[2]), 99] if m else [0, rem(x), 0, 99]


def sizes5(css, name):
    # The first rule is the fluid one; the one inside @media (min-width: 1200px) is the final size.
    found = re.findall(r"\.%s \{[^}]*?font-size: ([^;!]+?)(?: !important)?;" % name, css)
    return {"fluid": size(found[0]), "wide": size(found[-1])[1]}


v5, v6 = (pathlib.Path(p).read_text() for p in sys.argv[1:3])
named = {"1": "-sm", "2": "", "3": "-lg", "4": "-xl", "5": "-xxl"}
data = {
    "v5": classes(v5), "v6": classes(v6),
    "spacer5": {k: rem(re.search(r"\n\.p-%s \{\s*padding: ([^ ;]+)" % k, v5)[1]) for k in "012345"},
    "spacer6": {k: rem(x) for k, x in re.findall(r"--bs-spacer-(\d+): ([^;]+);", v6)},
    "radius5": {"0": 0.0, **{k: rem(re.search(r"--bs-border-radius%s: ([^;]+);" % n, v5)[1]) for k, n in named.items()}},
    "font5": {n: sizes5(v5, n) for n in [f"{p}-{k}" for p in ("fs", "display") for k in "123456"]},
    "font6": {k: size(x) for k, x in re.findall(r"--bs-font-size-([\w]+): ([^;]+);", v6)},
    "radius6": {k: rem(x) for k, x in re.findall(r"--bs-radius-(\d): ([^;]+);", v6)},
}
(pathlib.Path(__file__).parent.parent / "test" / "classes.json").write_text(json.dumps(data, indent=0))
print(len(data["v5"]), len(data["v6"]), data["spacer6"], data["radius5"])
