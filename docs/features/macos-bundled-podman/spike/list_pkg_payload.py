"""Lists the files inside a macOS flat installer package (.pkg) without macOS tooling.

Usage: python -I list_pkg_payload.py <installer.pkg>

A flat .pkg is a xar archive whose component package holds a gzip-compressed odc cpio `Payload`.
Windows bsdtar cannot read either layer ("tar: This does not look like a tar archive"), so both are
parsed by hand. Man pages and shared docs are skipped. Throwaway spike code, not part of the build.
"""
import gzip
import struct
import sys
import xml.etree.ElementTree as ET
import zlib


def xar_members(path):
    """Yields (member path, raw bytes) for every file in the xar archive."""
    with open(path, "rb") as f:
        _magic, header_size, _ver, toc_comp, _toc_raw, _alg = struct.unpack(">4sHHQQI", f.read(28))
        f.seek(header_size)
        toc = ET.fromstring(zlib.decompress(f.read(toc_comp)))
        heap = header_size + toc_comp

        def walk(node, prefix):
            for entry in node.findall("file"):
                name = prefix + "/" + entry.find("name").text
                data = entry.find("data")
                if data is not None:
                    f.seek(heap + int(data.find("offset").text))
                    yield name, f.read(int(data.find("length").text))
                yield from walk(entry, name)

        yield from walk(toc.find("toc"), "")


def cpio_entries(blob):
    """Yields (mode, size, name) for each entry of an odc cpio archive."""
    pos = 0
    while pos < len(blob):
        header = blob[pos : pos + 76]
        assert header[:6] == b"070707", "not an odc cpio archive"
        mode = int(header[18:24], 8)
        name_size = int(header[59:65], 8)
        size = int(header[65:76], 8)
        name = blob[pos + 76 : pos + 76 + name_size - 1].decode()
        pos += 76 + name_size + size
        if name == "TRAILER!!!":
            return
        yield mode, size, name


for member, raw in xar_members(sys.argv[1]):
    if member.endswith("/Payload"):
        for mode, size, name in cpio_entries(gzip.decompress(raw)):
            parts = name.split("/")
            if "man" not in parts and "share" not in parts:
                print(oct(mode), size, name)
