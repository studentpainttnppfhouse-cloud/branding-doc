"""SEN-102 Image Mosaic Final Project
Name: Theerapat Arjaree

Improvement: --blend FRACTION (optional, 0 to 1, placed after the five normal
arguments). It mixes each icon with the source patch it replaced, so the mosaic
keeps more of the detail of the original photo. 0 means icons only, 1 means the
original patch only. If you leave it out, the program works exactly as the spec says.

Reflection (Session 1 GenAI time capsule vs this implementation):
My Session 1 GenAI time capsule was pretty good, and the main plan was close to what is
in this file. Cut the picture into patches, find the icon with the closest average color,
then paste it in. The part it missed was how much of the work is error handling: six
different things can go wrong and each one needs the right exit code. What I found
interesting is that the matching logic is only one short function, and most of the file
exists to make sure the program never crashes. A big issue I can spot is speed, because
every patch is compared against every icon with plain loops, so large images will be slow.
"""


import os
from pathlib import Path
import re
import sys
from tempfile import NamedTemporaryFile
import warnings

try:
    from PIL import Image
except ImportError:
    sys.exit("Install Pillow with: python -m pip install Pillow")


def read_rgb(path):
    if not path.is_file():
        raise OSError("Expected a regular image file")
    with warnings.catch_warnings():
        warnings.simplefilter("error", Image.DecompressionBombWarning)
        with Image.open(path) as image:
            return image.convert("RGB")


def average_color(image):
    red = green = blue = 0
    if hasattr(image, "get_flattened_data"):
        pixels = image.get_flattened_data()
    else:
        pixels = image.getdata()
    for r, g, b in pixels:
        red += r
        green += g
        blue += b
    count = image.width * image.height
    return red / count, green / count, blue / count


def load_icons(folder):
    icons = []
    for path in sorted(folder.iterdir()):
        try:
            image = read_rgb(path)
        except MemoryError:
            raise
        except Exception:
            continue
        icons.append((image, average_color(image)))
    return icons


def closest_icon(icons, patch):
    red, green, blue = average_color(patch)
    best_index = 0
    best_distance = float("inf")
    for index, (_, color) in enumerate(icons):
        r, g, b = color
        distance = (r - red)**2 + (g - green)**2 + (b - blue)**2
        if distance < best_distance:
            best_index = index
            best_distance = distance
    return best_index


def build_mosaic(source, icons, kernel, size, blend):
    columns = (source.width + kernel - 1) // kernel
    rows = (source.height + kernel - 1) // kernel
    output = Image.new("RGB", (columns * size, rows * size))
    tile_size = (size, size)
    resized = {}
    for row in range(rows):
        top = row * kernel
        for column in range(columns):
            left = column * kernel
            right = min(left + kernel, source.width)
            bottom = min(top + kernel, source.height)
            patch = source.crop((left, top, right, bottom))
            index = closest_icon(icons, patch)
            if index not in resized:
                resized[index] = icons[index][0].resize(tile_size, Image.Resampling.LANCZOS)
            tile = resized[index]
            if blend:
                detail = patch.resize(tile_size, Image.Resampling.LANCZOS)
                tile = Image.blend(tile, detail, blend)
            output.paste(tile, (column * size, row * size))
    return output


def save_mosaic(image, path):
    image_format = Image.registered_extensions().get(path.suffix.lower(), "PNG")
    if path.exists() and not path.is_file():
        raise OSError("Expected an output file path")
    with NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        temp_path = Path(temp.name)
        try:
            image.save(temp, format=image_format)
            temp.close()
            os.replace(temp_path, path)
        finally:
            temp.close()
            temp_path.unlink(missing_ok=True)


def positive_integer(text):
    if not re.fullmatch(r"\+?[0-9]+", text) or int(text) <= 0:
        raise ValueError("Expected a positive integer")
    return int(text)


def main(args):
    usage = "Usage: mosaic_theerapat.py SOURCE ICONS K I OUTPUT [--blend FRACTION]"
    if args == ["--help"]:
        print(usage)
        return 0

    code = 4
    try:
        blend = 0.0
        if len(args) == 7 and args[5] == "--blend":
            blend = float(args[6])
            if not 0 <= blend <= 1:
                raise ValueError("Blend must be between 0 and 1")
            args = args[:5]
        if len(args) != 5:
            raise ValueError(usage)
        source_path, icon_folder, kernel_text, icon_text, output_path = args
        kernel = positive_integer(kernel_text)
        code = 5
        size = positive_integer(icon_text)

        code = 1
        source = read_rgb(Path(source_path))
        code = 2
        icons = load_icons(Path(icon_folder))
        if not icons:
            code = 3
            raise ValueError("Icon folder contains no usable images")
        code = 6
        output = build_mosaic(source, icons, kernel, size, blend)
        save_mosaic(output, Path(output_path))
    except Exception as error:
        print(error, file=sys.stderr)
        return code
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
