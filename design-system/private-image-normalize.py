"""Offline A07 candidate. Read an image from stdin, create a private JPEG once.

python3 design-system/private-image-normalize.py image/png /tmp/fixture.jpg < fixture.png

Requires Pillow with JPEG, PNG and WebP support. Limits are synthetic test values.
The output directory belongs to the caller. No Supabase credentials are needed.
"""
import argparse
import io
import os
from pathlib import Path
import sys
import tempfile

from PIL import Image, ImageOps

FORMATS = {"image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WEBP"}
MAX_INPUT = 5 * 1024 * 1024
MAX_PIXELS = 16_000_000
MAX_EDGE = 1280
MAX_OUTPUT = 600 * 1024


def normalize(stream, mime):
    payload = bytearray()
    while len(payload) <= MAX_INPUT:
        chunk = stream.read(min(65536, MAX_INPUT + 1 - len(payload)))
        if not chunk:
            break
        payload.extend(chunk)
    if len(payload) > MAX_INPUT:
        raise ValueError("input byte limit exceeded")
    with Image.open(io.BytesIO(payload), formats=[FORMATS[mime]]) as source:
        if source.width * source.height > MAX_PIXELS:
            raise ValueError("pixel limit exceeded")
        if getattr(source, "n_frames", 1) != 1:
            raise ValueError("animated images are unsupported")
        source.verify()
    with Image.open(io.BytesIO(payload), formats=[FORMATS[mime]]) as source:
        oriented = ImageOps.exif_transpose(source)
        oriented.thumbnail((MAX_EDGE, MAX_EDGE), Image.Resampling.LANCZOS)
        rgba = oriented.convert("RGBA")
        pixels = Image.new("RGB", rgba.size, "white")
        pixels.paste(rgba, mask=rgba.getchannel("A"))
        for quality in (85, 70, 55, 40):
            encoded = io.BytesIO()
            pixels.save(encoded, format="JPEG", quality=quality)
            if encoded.tell() <= MAX_OUTPUT:
                return encoded.getvalue()
    raise ValueError("encoded byte limit exceeded")


def write_once(path, data):
    # Link only the finished inode. A concurrent creator keeps its own output.
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".private-image-") as staging:
        staging.write(data)
        staging.flush()
        os.fsync(staging.fileno())
        os.link(staging.name, path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mime", choices=FORMATS)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    try:
        write_once(args.output, normalize(sys.stdin.buffer, args.mime))
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        # Never expose caller paths, decoder input or metadata in diagnostics.
        parser.exit(1, "Image unavailable\n")


if __name__ == "__main__":
    main()
