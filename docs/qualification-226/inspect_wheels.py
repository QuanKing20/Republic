import json, hashlib, urllib.request as u, io, zipfile, concurrent.futures


def read(spec):
    name, v = spec
    metadata = json.load(
        u.urlopen(f"https://pypi.org/pypi/{name}/{v}/json", timeout=30)
    )
    item = next(
        x for x in metadata["urls"] if x["filename"].endswith("py3-none-any.whl")
    )
    data = u.urlopen(item["url"], timeout=45).read()
    sha = hashlib.sha256(data).hexdigest()
    assert sha == item["digests"]["sha256"]
    z = zipfile.ZipFile(io.BytesIO(data))
    matches = {}
    for path in z.namelist():
        if path.endswith(".py"):
            src = z.read(path).decode()
            if path.endswith(
                (
                    "file_download.py",
                    "utils/_fixes.py",
                    "_api.py",
                    "__init__.py",
                    "_winapi.py",
                    "_windows.py",
                )
            ):
                lines = [
                    i
                    for i, l in enumerate(src.splitlines(), 1)
                    if any(
                        k in l
                        for k in (
                            "WeakFileLock(",
                            "lock = FileLock(",
                            "lock = SoftFileLock(",
                            "StrictSoftFileLock",
                            "SoftReadWriteLock",
                            "WindowsFileLock",
                        )
                    )
                ]
                if lines:
                    matches[path] = lines
    return dict(
        package=name,
        version=v,
        wheel=item["filename"],
        sha256=sha,
        lockReferences=matches,
    )


with concurrent.futures.ThreadPoolExecutor(4) as pool:
    print(
        json.dumps(
            list(
                pool.map(
                    read,
                    [("huggingface-hub", v) for v in ("2.3.0", "2.6.0", "2.7.0")]
                    + [("filelock", "4.2.4")],
                )
            ),
            indent=2,
        )
    )
