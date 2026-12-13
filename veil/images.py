from io import BytesIO
import warnings

from PIL import Image, ImageCms, ImageOps, UnidentifiedImageError

MAX_BYTES = 12 * 1024 * 1024
MAX_PIXELS = 16_000_000
FORMATS = ("JPEG", "PNG", "WEBP")


def decode(data):
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(BytesIO(data)) as source:
                if source.format not in FORMATS:
                    raise ValueError("Choose a JPEG, PNG or WebP image.")
                if source.width * source.height > MAX_PIXELS:
                    raise ValueError("The image exceeds 16 megapixels.")
                if getattr(source, "n_frames", 1) != 1:
                    raise ValueError("Choose a still image.")
                exif = source.getexif()
                metadata = {
                    "GPS coordinates": bool(exif.get(34853)),
                    "Device information": any(key in exif for key in (271, 272, 305)),
                    "Date and time": bool(exif.get(306) or exif.get_ifd(34665).get(36867)),
                    "EXIF, thumbnails and other camera tags": bool(exif),
                    "Copyright or text metadata": bool(source.info.get("xmp") or exif.get(33432)
                                                       or getattr(source, "text", {})),
                    "Colour profile": bool(source.info.get("icc_profile")),
                }
                image = ImageOps.exif_transpose(source)
                image.load()
                rgba = image.convert("RGBA")
                rgb = image.convert("RGB")
                if profile := image.info.get("icc_profile"):
                    try:
                        profile_input = image if image.mode in ("RGB", "L", "CMYK", "LAB") else rgb
                        rgb = ImageCms.profileToProfile(profile_input, BytesIO(profile),
                                                        ImageCms.createProfile("sRGB"), outputMode="RGB")
                    except (ImageCms.PyCMSError, OSError, ValueError) as error:
                        raise ValueError("This image contains an unsupported colour profile.") from error
                if rgba.getchannel("A").getextrema()[0] < 255:
                    rgb.putalpha(rgba.getchannel("A"))
                rgb.info.clear()
                return rgb, metadata
    except (Image.DecompressionBombError, Image.DecompressionBombWarning) as error:
        raise ValueError("The decoded image is too large.") from error
    except (UnidentifiedImageError, OSError, SyntaxError, TypeError, OverflowError) as error:
        raise ValueError("The file is damaged or is an unsupported image.") from error


def png(image):
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()
