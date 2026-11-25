"""Render a bounded, model-authored face-paint design onto the submitted photograph."""
import base64
import binascii
import io
import math
import re
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps, UnidentifiedImageError

from .core import ApiError


def clean_photo(value):
    if not isinstance(value, str) or len(value) > 2_000_000 or not value.startswith("data:image/jpeg;base64,"):
        raise ApiError(400, "bad_image", "Choose a smaller photo and try again.")
    try:
        raw = base64.b64decode(value.split(",", 1)[1], validate=True)
        return raster_photo(io.BytesIO(raw), ["JPEG"])
    except (ValueError, OSError, binascii.Error, UnidentifiedImageError, Image.DecompressionBombError):
        raise ApiError(400, "bad_image", "This image could not open. Choose another photo.")


def raster_photo(source, formats):
    with Image.open(source, formats=formats) as src:
        if src.width * src.height > 24_000_000 or min(src.size) < 32:
            raise ValueError
        src.draft("RGB", (1280, 1280))
        image = ImageOps.exif_transpose(src).convert("RGB")
        image.thumbnail((1280, 1280), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        image.save(buf, "JPEG", quality=90)
        return buf.getvalue()


def chart_photo(path):
    try:
        return raster_photo(path, ["JPEG", "PNG", "WEBP"])
    except (OSError, ValueError, Image.DecompressionBombError):
        raise ApiError(400, "bad_image", "The chart X-ray could not open.")


def number(value, low, high):
    return type(value) in (int, float) and low <= value <= high and math.isfinite(value)


def check_design(design):
    if not isinstance(design, dict):
        return "The artist did not return a portrait design."
    if design.get("issue") == "no_face":
        return "Kiro needs one visible face. Try a face photo with the eyes and chin in view."
    if design.get("issue") == "unreadable":
        return "Kiro could not see an input. Choose a clear image and try again."
    for key, limit in (("title", 80), ("caption", 240)):
        if not isinstance(design.get(key), str) or not 0 < len(design[key].strip()) <= limit:
            return "The portrait is missing its title or caption."
    layers = design.get("layers")
    if not isinstance(layers, list) or not 4 <= len(layers) <= 48:
        return "The artist did not return a complete set of paint layers."
    for layer in layers:
        if not isinstance(layer, dict):
            return "A paint layer could not be read."
        kind, pts = layer.get("shape"), layer.get("points")
        if kind not in ("ellipse", "polygon", "stroke") or not isinstance(pts, list) or not 2 <= len(pts) <= 64:
            return "A paint shape could not be read."
        if any(not isinstance(p, list) or len(p) != 2 or not all(number(v, 0, 1000) for v in p) for p in pts):
            return "Paint coordinates fell outside the photo."
        if kind == "ellipse" and (len(pts) != 2 or any(a >= b for a, b in zip(*pts))):
            return "An ellipse needs ordered corners."
        if kind == "polygon" and len(pts) < 3:
            return "A polygon needs three points."
        if (not re.fullmatch(r"#[0-9a-fA-F]{6}", str(layer.get("color"))) or
                not number(layer.get("opacity"), 0.01, 1) or not number(layer.get("blur", 0), 0, 80) or
                not number(layer.get("width", 8), 1, 100) or
                layer.get("blend", "normal") not in ("normal", "screen", "multiply")):
            return "A lighting or paint value was outside the supported range."
    return None


def render(directory: Path, design):
    with Image.open(directory / "face.jpg") as photo:
        frame = photo.convert("RGB")
    w, h = frame.size
    scale = min(w, h) / 1000
    for layer in design["layers"]:
        pts = [(round(x * (w - 1) / 1000), round(y * (h - 1) / 1000)) for x, y in layer["points"]]
        mask = Image.new("L", frame.size)
        pen = ImageDraw.Draw(mask)
        alpha = round(layer["opacity"] * 255)
        if layer["shape"] == "stroke":
            pen.line(pts, fill=alpha, width=max(1, round(layer.get("width", 8) * scale)), joint="curve")
        elif layer["shape"] == "ellipse":
            pen.ellipse(pts, fill=alpha)
        else:
            pen.polygon(pts, fill=alpha)
        if layer.get("blur"):
            mask = mask.filter(ImageFilter.GaussianBlur(layer["blur"] * scale))
        paint = Image.new("RGB", frame.size, layer["color"])
        mode = layer.get("blend")
        if mode == "screen":
            paint = ImageChops.screen(frame, paint)
        elif mode == "multiply":
            paint = ImageChops.multiply(frame, paint)
        frame.paste(paint, mask=mask)
    result = io.BytesIO()
    frame.save(result, "JPEG", quality=93)
    return result.getvalue()


def clear_inputs(directory):
    for name in ("face.jpg", "xray.jpg"):
        (directory / name).unlink(missing_ok=True)
