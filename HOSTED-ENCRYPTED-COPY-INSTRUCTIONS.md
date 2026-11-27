# No-cost encrypted OneDrive recovery copy

Prepared November 27, 2026. Uses your **existing 7-Zip installation and existing OneDrive storage**. No new service or paid feature. Copy verification is still an owner action; nothing has been uploaded by Codex.

## Exact source and destination

Verified raw source (keep outside OneDrive):

`C:\Users\kwame\AppData\Local\FamilyConnect\Recovery\jmsntxwkaneluqgnzzim\capture-2026-11-27T15-24-42-972Z`

The complete folder includes the database, roles, current settings, restore evidence, source fingerprints, manifests, companion scripts and guarded cutover candidate. Both account credential records are sensitive, so **never copy this raw folder into OneDrive**.

The encryption helper will create:

`C:\Users\kwame\AppData\Local\FamilyConnect\Recovery\jmsntxwkaneluqgnzzim\encrypted-exports\capture-2026-11-27T15-24-42-972Z.7z`

plus the same filename with `.sha256` appended. Proposed off-machine destination:

`C:\Users\kwame\OneDrive\FamilyConnect encrypted backups\capture-2026-11-27T15-24-42-972Z.7z`

That destination folder/archive has not been created by this preparation. Confirm sufficient existing OneDrive space; do not accept a paid upgrade. A local OneDrive folder alone is not proof that the archive reached the cloud.

## 1. Encrypt locally

Open PowerShell in the FamilyConnect repository and run:

```powershell
powershell -NoProfile -File .\scripts\New-FamilyConnectEncryptedBackup.ps1
```

Choose a strong unique passphrase and enter it only at 7-Zip's masked prompts. Save it separately in your existing password manager, with a recovery method that does not depend on this computer. Do not put it in chat, a command argument or the OneDrive backup folder.

The helper validates the sealed source, creates a **7z/AES-256 archive with encrypted filenames**, tests it with the passphrase, and writes its SHA-256. It refuses to overwrite an existing archive. The raw backup stays in the restricted vault. [Official 7z encryption information](https://www.7-zip.org/7z.html).

## 2. Copy only the encrypted files to OneDrive

In File Explorer, create `FamilyConnect encrypted backups` inside your existing OneDrive folder. Copy the `.7z` and `.7z.sha256` files from `encrypted-exports` into it. Do not share the folder or make a public link. Wait for upload completion.

Open your OneDrive website, confirm the archive exists there, and **download that cloud copy** to Downloads. This distinguishes a verified cloud copy from a local sync placeholder. Downloaded archive contents remain encrypted. Keep the archive name unchanged; if the browser adds `(1)`, use that actual name below.

## 3. Verify the downloaded copy and its contents

Run from the repository, substituting the actual downloaded filename if necessary:

```powershell
powershell -NoProfile -File .\scripts\Test-FamilyConnectEncryptedCopy.ps1 -ArchivePath 'C:\Users\kwame\Downloads\capture-2026-11-27T15-24-42-972Z.7z'
```

Enter the archive passphrase when asked. The helper:

- Compares the downloaded archive's SHA-256 with the original protected archive.
- Tests decryption and archive integrity.
- Extracts to a new restricted folder under `%LOCALAPPDATA%\FamilyConnect\Recovery\jmsntxwkaneluqgnzzim`, outside OneDrive.
- Compares **every extracted file** against the verified source by SHA-256 and file count.
- Saves a local verification receipt under `encrypted-exports\copy-verification-receipt.json`.

Success ends with `PASS: encrypted archive, password, and all extracted source files verified.` The script cannot prove where you downloaded the file from; confirm that you used the OneDrive website. Reply: **“Downloaded from OneDrive; verification passed.”** Do not send the archive, passphrase, recovery records or credentials in chat.

Keep the original capture unchanged after encryption. If a new capture is required because of hosted drift, encrypt/copy/verify that new capture instead. A DPAPI database-password file is deliberately not part of this portable package; the database archive preserves Auth credentials independently. The encrypted archive supports database recovery, not automatic recreation of Supabase-managed infrastructure or provider secrets missing from settings exports.

After verification, use the [migration-only approval wording](HOSTED-MIGRATION-EXECUTION-REQUEST.md). Copy completion alone does not authorize migration.
