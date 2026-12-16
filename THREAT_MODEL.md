# Threat model

Protected assets include host files, process ownership, speech privacy and the integrity of proposed commands. Untrusted inputs include transcripts, filenames, browser messages and stale jobs. The OS account, installed dependencies and project directory must be trusted.

A remote page should fail Origin checks. A malicious local process or extension may impersonate the client. A user concurrently replacing files can race path checks. Canonicalisation is insufficient against a hostile local writer. Keep exclusive control of .data. A ticket binds names and arguments, not an inode or file version. Process names, usernames and interface names may appear locally. Filename checks cannot classify arbitrary secrets.

The application has no kernel sandbox, storage quota, cgroup limit, cryptographic audit chain or multi-user isolation. Recursive copies and directory scans can block the event loop. Keep the workspace small. Review dependencies before reuse. For stronger isolation use a disposable Linux VM and investigate descriptor-relative filesystem operations and OS-level resource limits.
