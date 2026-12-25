"""Build-time portfolio optimisation. Never changes the source repository."""
import base64
import html
import io
import os
import re
import sys
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit

from PIL import Image, ImageOps

ROOT = Path(sys.argv[1]).resolve()
BASE = os.environ.get("PAGES_BASE_PATH", "/portfolio").rstrip("/")
EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".avif"}
WIDTHS = (480, 800, 1200, 1800, 2400)
OUTPUT = ROOT / "_image-optimised"
OUTPUT.mkdir(exist_ok=True)
WARNINGS = set()
STATS = {"images": 0, "variants": 0, "css": 0}
PREVIEW_CSS = """
<style id="rk-image-preview-style">
img[data-rk-preview] {
  background-image: var(--rk-image-preview) !important;
  background-size: cover !important;
  background-position: center !important;
  background-repeat: no-repeat !important;
}
</style>"""
PREVIEW_JS = """
<script id="rk-image-preview-script">
document.querySelectorAll('img[data-rk-preview]').forEach(function (image) {
  function clearPreview() {
    image.removeAttribute('data-rk-preview');
    image.style.removeProperty('--rk-image-preview');
  }
  image.addEventListener('load', clearPreview, {once:true});
  image.addEventListener('error', clearPreview, {once:true});
  if (image.complete) {
    if (image.naturalWidth || image.currentSrc) clearPreview();
  }
});
</script>"""


def local_image(url, document):
    try:
        parsed = urlsplit(url)
        if parsed.scheme or parsed.netloc or parsed.query or parsed.fragment:
            return None
        path = unquote(parsed.path)
        if not path or Path(path).suffix.lower() not in EXTENSIONS:
            return None
        if path.startswith("/"):
            if BASE and path.startswith(BASE + "/"):
                path = path[len(BASE):]
            elif BASE:
                return None
            target = ROOT / path.lstrip("/")
        else:
            target = document.parent / path
        target = target.resolve()
        if not target.is_relative_to(ROOT):
            return None
        if target.is_file():
            return target
        WARNINGS.add(str(target.relative_to(ROOT)))
    except (OSError, ValueError):
        pass
    return None


def relative_url(path, document):
    return quote(os.path.relpath(path, document.parent).replace(os.sep, "/"), safe="/")


@lru_cache(maxsize=None)
def metadata(source):
    try:
        with Image.open(source) as opened:
            if getattr(opened, "is_animated", False):
                return None
            image = ImageOps.exif_transpose(opened)
            # When orientation is stored in metadata, preserve the rotated visual.
            alpha = "A" in image.getbands() or "transparency" in image.info
            image = image.convert("RGBA" if alpha else "RGB")
            if alpha and image.getchannel("A").getextrema() == (255, 255):
                image = image.convert("RGB")
                alpha = False
            return image.size, alpha
    except (OSError, ValueError):
        return None


def load_pixels(source):
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened)
        info = metadata(source)
        return image.convert("RGBA" if info[1] else "RGB"), opened.info.get("icc_profile")


def webp_bytes(image, profile, quality, lossless=False):
    stream = io.BytesIO()
    options = {"quality": quality, "method": 5, "lossless": lossless}
    if image.mode == "RGBA":
        options["alpha_quality"] = 100
        options["exact"] = True
    if profile:
        options["icc_profile"] = profile
    image.save(stream, format="WEBP", **options)
    return stream.getvalue()


@lru_cache(maxsize=None)
def variant(source, width):
    info = metadata(source)
    if not info:
        return source
    (original_width, original_height), alpha = info
    width = min(original_width, width)
    name = str(source.relative_to(ROOT)) + f".{width}w.webp"
    target = OUTPUT / name
    image, icc = load_pixels(source)
    if width != original_width:
        height = max(1, round(original_height * width / original_width))
        image = image.resize((width, height), Image.Resampling.LANCZOS)
    # Higher fidelity for illustrations, artwork and diagrams.
    path = source.as_posix().lower()
    artwork = "/art/" in path or "stakeholder" in path or "diagram" in path
    quality = 93 if artwork else 88
    data = webp_bytes(image, icc, quality)
    # Preserve the original at its native size if re-encoding brings little benefit.
    if width == original_width and (artwork or len(data) >= source.stat().st_size * 0.8):
        return source
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    STATS["variants"] += 1
    return target


@lru_cache(maxsize=None)
def preview(source):
    info = metadata(source)
    if not info or info[1]:
        return None
    # Avoid placeholders behind cutouts or CSS-keyed collage elements.
    rel = source.relative_to(ROOT).as_posix().lower()
    if "/intro/" in rel or "cutout" in rel or "kuwait-towers" in rel:
        return None
    image, _ = load_pixels(source)
    image.thumbnail((28, 28), Image.Resampling.LANCZOS)
    data = webp_bytes(image, None, 48)
    return "data:image/webp;base64," + base64.b64encode(data).decode("ascii")


def responsive_sizes(source, attrs, eager):
    path = source.relative_to(ROOT).as_posix().lower()
    classes = attrs.get("class") or ""
    if "/intro/" in path or source.name == "moi.webp":
        sizes = "(max-width: 760px) 85vw, 45vw"
    elif "/photography/" in path:
        sizes = "(max-width: 760px) 70vw, 435px"
    elif "/places/" in path:
        sizes = "(max-width: 760px) 80vw, 44vw"
    elif "/art/" in path:
        sizes = "(max-width: 760px) 90vw, 34vw"
    elif "project-photo" in classes:
        sizes = "(max-width: 760px) 90vw, 33vw"
    else:
        sizes = "(max-width: 760px) 95vw, 90vw"
    return sizes if eager else "auto, " + sizes


CSS_URL = re.compile(r"url\(\s*(?:\"([^\"]+)\"|'([^']+)'|([^\s\)]+))\s*\)", re.I)


def optimise_css(text, document):
    def swap(match):
        url = next(group for group in match.groups() if group is not None)
        source = local_image(url, document)
        if not source or not metadata(source):
            return match.group()
        # Keep the native dimensions for CSS sprite sheets and positioned backgrounds.
        target = variant(source, metadata(source)[0][0])
        if target == source:
            return match.group()
        STATS["css"] += 1
        return 'url("' + relative_url(target, document) + '")'
    return CSS_URL.sub(swap, text)


def render_tag(name, attrs, raw):
    parts = []
    for key, value in attrs.items():
        parts.append(key if value is None else key + '="' + html.escape(value, quote=True) + '"')
    end = " />" if raw.rstrip().endswith("/>") else ">"
    return "<" + name + (" " + " ".join(parts) if parts else "") + end


class PortfolioHTML(HTMLParser):
    def __init__(self, document, text):
        super().__init__(convert_charrefs=False)
        self.document = document
        self.text = text
        self.offsets = [0]
        for match in re.finditer("\n", text):
            self.offsets.append(match.end())
        self.edits = []
        self.image_count = 0
        self.has_preview = False
        self.picture_depth = 0
        self.feed(text)

    def handle_starttag(self, tag, pairs):
        self.process(tag, pairs)

    def handle_startendtag(self, tag, pairs):
        self.process(tag, pairs)

    def handle_endtag(self, tag):
        if tag == "picture":
            self.picture_depth = max(0, self.picture_depth - 1)

    def process(self, tag, pairs):
        if tag == "picture":
            self.picture_depth += 1
        attrs = dict(pairs)
        changed = False
        if attrs.get("style") and "url(" in attrs["style"].lower():
            old = attrs["style"]
            attrs["style"] = optimise_css(old, self.document)
            changed = attrs["style"] != old
        if tag == "img" and attrs.get("src"):
            self.image_count += 1
            source = local_image(attrs["src"], self.document)
            if source and metadata(source) and not self.picture_depth and not attrs.get("srcset"):
                self.optimise_img(source, attrs)
                changed = True
        if changed:
            raw = self.get_starttag_text()
            line, column = self.getpos()
            offset = self.offsets[line-1] + column
            self.edits.append((offset, offset + len(raw), render_tag(tag, attrs, raw)))

    def optimise_img(self, source, attrs):
        (w, h), alpha = metadata(source)
        priority = attrs.get("fetchpriority") == "high" or self.image_count == 1
        eager = priority or attrs.get("loading") == "eager"
        attrs["loading"] = "eager" if eager else "lazy"
        if priority:
            attrs["fetchpriority"] = "high"
        attrs.setdefault("decoding", "async")
        attrs.setdefault("width", str(w))
        attrs.setdefault("height", str(h))
        # Some artwork needs its native size available when viewed on a large display.
        widths = sorted(set([min(w, x) for x in WIDTHS] + [min(w, 2400)]))
        candidates = [(width, variant(source, width)) for width in widths]
        default = next((path for width, path in candidates if width >= 1200), candidates[-1][1])
        attrs["src"] = relative_url(default, self.document)
        attrs["srcset"] = ", ".join(f"{relative_url(path, self.document)} {width}w" for width, path in candidates)
        attrs["sizes"] = responsive_sizes(source, attrs, eager)
        # Add the lightweight placeholder only to opaque gallery/card images.
        p = source.relative_to(ROOT).as_posix().lower()
        use_preview = any(part in p for part in ("/places/", "/art/", "/photography/", "/projects/"))
        use_preview = use_preview and not alpha and not attrs.get("onload")
        if use_preview and (tiny := preview(source)):
            inline = (attrs.get("style") or "").rstrip("; ")
            attrs["style"] = (inline + ";" if inline else "") + "--rk-image-preview:url('" + tiny + "')"
            attrs["data-rk-preview"] = ""
            self.has_preview = True
        STATS["images"] += 1

    def result(self):
        text = self.text
        for start, end, replacement in reversed(self.edits):
            text = text[:start] + replacement + text[end:]
        if self.has_preview:
            text = re.sub(r"</head\s*>", lambda m: PREVIEW_CSS + m.group(), text, count=1, flags=re.I)
            text = re.sub(r"</body\s*>", lambda m: PREVIEW_JS + m.group(), text, count=1, flags=re.I)
        return text


for document in sorted(ROOT.rglob("*.css")):
    if not document.is_relative_to(OUTPUT):
        old = document.read_text(encoding="utf-8")
        new = optimise_css(old, document)
        if new != old:
            document.write_text(new, encoding="utf-8")

for document in sorted(ROOT.rglob("*.html")):
    if not document.is_relative_to(OUTPUT):
        old = document.read_text(encoding="utf-8")
        new = PortfolioHTML(document, old).result()
        if new != old:
            document.write_text(new, encoding="utf-8")

print("Optimised portfolio:", STATS)
for warning in sorted(WARNINGS):
    print("Existing image reference not found (left unchanged):", warning)
