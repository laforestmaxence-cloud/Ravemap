"""Run with python3 design-system/private-image-normalize.test.py."""
import io
import runpy
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from PIL import Image, PngImagePlugin

SCRIPT = Path(__file__).with_name("private-image-normalize.py")


def encode(image, fmt, **options):
    output = io.BytesIO()
    image.save(output, format=fmt, **options)
    return output.getvalue()


class NormalizerTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)

    def convert(self, data, mime, filename="output.jpg"):
        return subprocess.run([sys.executable, SCRIPT, mime, self.root / filename],
                              input=data, capture_output=True)

    def test_allowed_formats_decode_resize_and_strip_metadata(self):
        for fmt, mime in [("PNG", "image/png"), ("WEBP", "image/webp"), ("JPEG", "image/jpeg")]:
            with self.subTest(fmt=fmt):
                exif = Image.Exif()
                exif[274] = 6
                exif[270] = "synthetic-caption"
                image = Image.new("RGB", (1920, 960), "red")
                data = encode(image, fmt, exif=exif)
                name = fmt + ".jpg"
                run = self.convert(data, mime, name)
                self.assertEqual(run.returncode, 0, run.stderr)
                path = self.root / name
                self.assertLessEqual(path.stat().st_size, 600 * 1024)
                self.assertEqual(path.stat().st_mode & 0o777, 0o600)
                self.assertNotIn(b"synthetic-caption", path.read_bytes())
                with Image.open(path) as output:
                    self.assertEqual((output.format, output.size), ("JPEG", (640, 1280)))
                    self.assertFalse(output.getexif())

    def test_transparency_flattens_on_white(self):
        metadata = PngImagePlugin.PngInfo()
        metadata.add_text("Description", "hidden fixture text")
        data = encode(Image.new("RGBA", (16, 16), (0, 0, 0, 0)), "PNG", pnginfo=metadata)
        self.assertEqual(self.convert(data, "image/png").returncode, 0)
        path = self.root / "output.jpg"
        self.assertNotIn(b"hidden fixture text", path.read_bytes())
        with Image.open(path) as output:
            self.assertEqual(output.getpixel((8, 8)), (255, 255, 255))

    def test_rejections_create_no_output(self):
        image = Image.new("RGB", (32, 32), "red")
        png = encode(image, "PNG")
        animated = encode(image, "WEBP", save_all=True,
                          append_images=[Image.new("RGB", image.size, "blue")], duration=100)
        for data, mime in [(png, "image/jpeg"), (png[:38], "image/png"), (animated,"image/webp"),
                           (b"x" * (5 * 1024 * 1024 + 1), "image/png"),
                           (encode(Image.new("1", (4001, 4000)), "PNG"), "image/png")]:
            with self.subTest(size=len(data), mime=mime):
                self.assertNotEqual(self.convert(data, mime).returncode, 0)
                self.assertEqual(list(self.root.iterdir()), [])

    def test_short_reads_are_not_treated_as_end_of_input(self):
        class ShortReader(io.BytesIO):
            def read(self, size=-1):
                return super().read(min(size, 7))
        normalize = runpy.run_path(str(SCRIPT))["normalize"]
        png = encode(Image.new("RGB", (32, 32), "red"), "PNG")
        with Image.open(io.BytesIO(normalize(ShortReader(png), "image/png"))) as result:
            self.assertEqual(result.size, (32, 32))

    def test_errors_do_not_disclose_private_paths(self):
        data = encode(Image.new("RGB", (32, 32), "red"), "PNG")
        run = self.convert(data, "image/png", "private-account-id/missing.jpg")
        self.assertNotEqual(run.returncode, 0)
        self.assertEqual(run.stderr, b"Image unavailable\n")
        self.assertEqual(list(self.root.iterdir()), [])

    def test_simultaneous_writers_publish_one_complete_file(self):
        images = [encode(Image.new("RGB", (64, 32), color), "PNG") for color in ("red", "blue")]
        processes = [subprocess.Popen([sys.executable, SCRIPT, "image/png", self.root / "same.jpg"],
                                      stdin=subprocess.PIPE, stderr=subprocess.PIPE) for _ in images]
        for process, data in zip(processes, images):
            process.stdin.write(data)
            process.stdin.close()
        for process in processes:
            process.wait()
            process.stderr.close()
        self.assertEqual(sorted(process.returncode for process in processes), [0, 1])
        [path] = self.root.iterdir()
        with Image.open(path) as output:
            self.assertEqual(output.size, (64, 32))
            center = output.getpixel((32, 16))
            self.assertGreater(center[0] if processes[0].returncode == 0 else center[2], 245)


if __name__ == "__main__":
    unittest.main()
