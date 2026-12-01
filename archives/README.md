# Approved avatar master archive

`avatar-master-v1.encrypted.json` freezes the avatar selected on 2026-12-01. It contains the original approved PNG, an identity-lock manifest, production instructions, the creation prompt and a Python utility that verifies or restores the original head pixels. No source photographs are included.

The original archive commit is pinned by the Git tag `avatar-master-v1`; use that tag to retrieve this exact archived version even after later website updates.

The bundle uses AES-256-GCM with a random 16-byte salt and 12-byte IV, PBKDF2-SHA256 with 310,000 iterations, and an authenticated ciphertext containing a gzip-compressed file bundle. It follows the site's encrypted-storage convention and uses the existing site access password. The password is not stored in this repository. The archive tool only requires Node.js built-ins; its optional interactive password prompt uses Python 3's hidden `getpass` input.

## Restore and verify

Run from the repository root:

```sh
node tools/avatar-archive.mjs verify archives/avatar-master-v1.encrypted.json
node tools/avatar-archive.mjs unpack archives/avatar-master-v1.encrypted.json /path/to/a/new/private-directory
```

Enter the existing site password when prompted. For noninteractive use, supply it through the local `AVATAR_ARCHIVE_PASSWORD` environment variable, not command-line arguments or committed files. Choose a new private extraction directory; the tool refuses to overwrite an existing directory. Do not extract private contents into the public repository.

The `avatar-master-v1.sha256` file records the encrypted archive's SHA-256. To check it, run `shasum -a 256 -c avatar-master-v1.sha256` from this directory. Every enclosed file also has an individual checksum that is checked during archive verification and extraction.

After extraction, read `IDENTITY_LOCK.md` and `AGENTS.md`, then run:

```sh
python3 /path/to/a/new/private-directory/lock_head.py check
python3 /path/to/a/new/private-directory/lock_head.py verify /path/to/candidate.png
python3 /path/to/a/new/private-directory/lock_head.py restore /path/to/candidate.png --output /path/to/final.png
python3 /path/to/a/new/private-directory/lock_head.py verify /path/to/final.png
```

The utility requires only Python's standard library. It supports lossless, non-interlaced 8-bit RGB/RGBA PNGs on the original canvas. Restoration copies the exact approved RGBA pixels into the protected head region without resampling and leaves all pixels outside the region untouched. It never overwrites the approved master or an existing output file.

## Meaning of the identity lock

For the original frontal angle, head position, scale and expression, direct pixel reuse plus successful verification provides exact equality inside the protected head region. Prompts, photo references or a saved seed cannot provide that guarantee by themselves. Different head angles, expressions, lighting or deliberate occlusion require a separate approved derivative; consistent multi-view rendering ultimately requires a shared 3D head asset.

Keep v1 immutable and create a new version for any future master redesign. This archive preserves source assets only; it does not alter the served homepage, encrypted site payload or displayed portrait.
