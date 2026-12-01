# Approved avatar archive

For avatar work, start with `archives/README.md`. The approved master and its complete identity-lock rules are in `archives/avatar-master-v1.encrypted.json`.

- The original approved image is authoritative. Do not replace its head with a new face generated from prompts, source photographs or older candidates.
- For exact matching in the original frontal view, reuse the archived head pixels and run the archived `lock_head.py` verifier. Prompt-only editing is not an exact-identity guarantee.
- Preserve the versioned archive and its checksum. New master designs belong in new versions; do not overwrite v1.
- Keep image originals, creation prompts and passwords out of this public repository as plaintext. Maintain the existing encrypted storage convention.
- Archiving the master does not request a homepage layout or portrait replacement.
