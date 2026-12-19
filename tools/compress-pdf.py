"""Shrinks the PDF made by make-pdf.js: photos become JPEGs at about 200 dpi.
Usage (from the repository root):  pip install pikepdf pillow  (once), then  python3 tools/compress-pdf.py"""
import io, sys, zlib
import pikepdf
from pikepdf import PdfImage, Name
from PIL import Image

path = sys.argv[1] if len(sys.argv) > 1 else "ROOTS-Gabrielle-Simard-Moore.pdf"
MAX_SIDE, QUALITY = 1100, 78

pdf = pikepdf.open(path, allow_overwriting_input=True)
masks = {o.objgen for o in pdf.objects if isinstance(o, pikepdf.Stream) and "/SMask" in o for o in [o.SMask]}
for raw in list(pdf.objects):
        if not isinstance(raw, pikepdf.Stream) or raw.get("/Subtype") != Name.Image:
            continue
        if raw.objgen in masks or raw.get("/BitsPerComponent") != 8 or raw.get("/Filter") == Name.DCTDecode:
            continue
        img = PdfImage(raw).as_pil_image().convert("RGB")
        if img.width < 300 and img.height < 300:
            continue
        img.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
        buf = io.BytesIO(); img.save(buf, "JPEG", quality=QUALITY, optimize=True, progressive=True)
        raw.write(buf.getvalue(), filter=Name.DCTDecode)
        raw.Width, raw.Height = img.width, img.height
        raw.ColorSpace, raw.BitsPerComponent = Name.DeviceRGB, 8
        for k in ("/DecodeParms", "/Decode"):
            if k in raw: del raw[k]
        if "/SMask" in raw:                       # resize the transparency mask to match
            sm = raw.SMask
            m = PdfImage(sm).as_pil_image().convert("L").resize(img.size, Image.LANCZOS)
            sm.write(zlib.compress(m.tobytes(), 9), filter=Name.FlateDecode)
            sm.Width, sm.Height = img.width, img.height
            if "/DecodeParms" in sm: del sm["/DecodeParms"]
pdf.save(path, compress_streams=True, object_stream_mode=pikepdf.ObjectStreamMode.generate)
print("compressed", path)
