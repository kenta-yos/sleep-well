"""Extract シークログ posts from the Mac app's Firestore LevelDB cache into JSON.

Usage: python3 -I seclog_extract.py <firestore main dir> <out.json>
"""
import json, os, re, struct, sys
from datetime import datetime, timezone

def varint(b, i):
    r = s = 0
    while True:
        c = b[i]; i += 1
        r |= (c & 0x7F) << s; s += 7
        if c < 0x80: return r, i

def snappy_decompress(b):
    n, i = varint(b, 0)
    out = bytearray()
    while i < len(b):
        tag = b[i]; i += 1; t = tag & 3
        if t == 0:
            ln = tag >> 2
            if ln >= 60:
                nb = ln - 59; ln = int.from_bytes(b[i:i+nb], "little"); i += nb
            ln += 1; out += b[i:i+ln]; i += ln; continue
        if t == 1:
            ln = ((tag >> 2) & 7) + 4; off = ((tag >> 5) << 8) | b[i]; i += 1
        elif t == 2:
            ln = (tag >> 2) + 1; off = int.from_bytes(b[i:i+2], "little"); i += 2
        else:
            ln = (tag >> 2) + 1; off = int.from_bytes(b[i:i+4], "little"); i += 4
        for _ in range(ln): out.append(out[-off])
    assert len(out) == n
    return bytes(out)

def read_block(f, off, size):
    f.seek(off); data = f.read(size + 5)
    body, ctype = data[:size], data[size]
    return snappy_decompress(body) if ctype == 1 else body

def block_entries(b):
    nrest = struct.unpack("<I", b[-4:])[0]
    end = len(b) - 4 - 4 * nrest
    i, key = 0, b""
    while i < end:
        shared, i = varint(b, i); ns, i = varint(b, i); vl, i = varint(b, i)
        key = key[:shared] + b[i:i+ns]; i += ns
        yield key, b[i:i+vl]; i += vl

def ldb_values(path):
    with open(path, "rb") as f:
        f.seek(-48, 2); footer = f.read(48)
        _, j = varint(footer, 0); _, j = varint(footer, j)  # metaindex
        io, j = varint(footer, j); isz, j = varint(footer, j)
        for _, h in block_entries(read_block(f, io, isz)):
            o, k = varint(h, 0); s, _ = varint(h, k)
            for _, v in block_entries(read_block(f, o, s)):
                yield v

def log_records(b):
    """Strip LevelDB log framing (32KiB blocks, 7-byte record headers)."""
    out, cur, i = [], bytearray(), 0
    while i + 7 <= len(b):
        left = 32768 - (i % 32768)
        if left < 7: i += left; continue
        ln = b[i+4] | (b[i+5] << 8); typ = b[i+6]
        data = b[i+7:i+7+ln]; i += 7 + ln
        if typ == 0 and ln == 0: continue
        if typ in (1, 2): cur = bytearray(data)
        else: cur += data
        if typ in (1, 4): out.append(bytes(cur)); cur = bytearray()
    return b"\x00".join(out)

def blobs(d):
    for name in sorted(os.listdir(d)):
        p = os.path.join(d, name)
        if name.endswith(".log"):
            yield log_records(open(p, "rb").read())
        elif name.endswith(".ldb"):
            yield b"".join(ldb_values(p))

def parse_value(b):
    i, out = 0, None
    while i < len(b):
        tag, i = varint(b, i); fn, wt = tag >> 3, tag & 7
        if wt == 2:
            ln, i = varint(b, i); v = b[i:i+ln]; i += ln
            if fn == 17: out = v.decode("utf-8")
            elif fn == 9:  # ArrayValue: repeated Value in field 1
                out, k = [], 0
                while k < len(v):
                    _, k = varint(v, k); l2, k = varint(v, k)
                    out.append(parse_value(v[k:k+l2])); k += l2
            elif fn == 10:
                sec = nanos = 0; k = 0
                while k < len(v):
                    t2, k = varint(v, k); x, k = varint(v, k)
                    if t2 >> 3 == 1: sec = x
                    else: nanos = x
                out = datetime.fromtimestamp(sec + nanos / 1e9, timezone.utc).isoformat()
        elif wt == 0: _, i = varint(b, i)
        elif wt == 1: i += 8
        elif wt == 5: i += 4
        else: break
    return out

PAT = re.compile(rb"\x0a.?documents/users/[A-Za-z0-9]+/posts/([A-Za-z0-9]+)")

def doc_fields(blob, i):
    """Read a Firestore Document's fields (repeated field 2) starting at i."""
    fields = {}
    while i < len(blob) and blob[i] == 0x12:
        ln, j = varint(blob, i + 1); entry = blob[j:j+ln]; i = j + ln
        k = 0; key = val = None
        while k < len(entry):
            t, k = varint(entry, k); l2, k = varint(entry, k)
            v = entry[k:k+l2]; k += l2
            if t >> 3 == 1: key = v.decode("utf-8", "replace")
            elif t >> 3 == 2: val = parse_value(v)
        if key: fields[key] = val
    return fields

def main(d, out):
    posts, comments = {}, {}
    for blob in blobs(d):
        for m in re.finditer(rb"documents/users/[A-Za-z0-9]+/posts/([A-Za-z0-9]{20})/comment/([A-Za-z0-9]{10,})", blob):
            f = doc_fields(blob, m.end())
            if f.get("message") and f.get("date"):
                comments.setdefault(m.group(1).decode(), {})[m.group(2).decode()] = {"at": f["date"], "body": f["message"]}
        for m in re.finditer(rb"projects/[^/]+/databases/\(default\)/documents/users/[A-Za-z0-9]+/posts/([A-Za-z0-9]{20})", blob):
            i = m.end(); fields = {}
            # Document fields follow the name: repeated field 2 (map entry).
            while i < len(blob) and blob[i] == 0x12:
                ln, j = varint(blob, i + 1); entry = blob[j:j+ln]; i = j + ln
                k = 0; key = val = None
                while k < len(entry):
                    t, k = varint(entry, k); l2, k = varint(entry, k)
                    v = entry[k:k+l2]; k += l2
                    if t >> 3 == 1: key = v.decode("utf-8", "replace")
                    elif t >> 3 == 2: val = parse_value(v)
                if key: fields[key] = val
            if "message" in fields and "date" in fields:
                posts[m.group(1).decode()] = {"id": m.group(1).decode(), "date": fields["date"],
                                              "message": fields["message"], "tag": fields.get("tag"),
                                              "images": [u for u in (fields.get("postImage") or []) if u]}
    for r in posts.values():
        r["comments"] = sorted(comments.get(r["id"], {}).values(), key=lambda c: c["at"])
    rows = sorted(posts.values(), key=lambda p: p["date"])
    json.dump(rows, open(out, "w"), ensure_ascii=False, indent=1)
    if rows:
        print(len(rows), "posts", rows[0]["date"], "→", rows[-1]["date"])
    tags = {}
    for r in rows: tags[r["tag"]] = tags.get(r["tag"], 0) + 1
    print("tags:", tags)
    print("comments:", sum(len(r["comments"]) for r in rows))
    print("posts with images:", sum(1 for r in rows if r["images"]), "images:", sum(len(r["images"]) for r in rows))

main(sys.argv[1], sys.argv[2])
