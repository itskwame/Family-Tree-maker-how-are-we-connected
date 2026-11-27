# Owner runs interactively after downloading the encrypted archive from OneDrive.
[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$ArchivePath)
$ErrorActionPreference='Stop'
$vault=Join-Path $env:LOCALAPPDATA 'FamilyConnect\Recovery\jmsntxwkaneluqgnzzim'
$source=(Resolve-Path -LiteralPath ((Get-Content -LiteralPath (Join-Path $vault 'latest-capture.json') -Raw|ConvertFrom-Json).runDir)).Path
if(!$source.StartsWith($vault+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Unexpected source'}
$capture=Split-Path -Leaf $source
$original=Join-Path $vault ('encrypted-exports\'+$capture+'.7z')
$download=(Resolve-Path -LiteralPath $ArchivePath).Path
if($download -eq $original){throw 'Choose the copy downloaded from OneDrive, not the original archive'}
$expected=(Get-Content -LiteralPath ($original+'.sha256') -Raw).Trim()
if((Get-FileHash -LiteralPath $original -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected){throw 'Original archive changed'}
if((Get-FileHash -LiteralPath $download -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected){throw 'Downloaded archive hash mismatch'}
$seven=(Get-Command 7z.exe -ErrorAction Stop).Source
& $seven t -p $download
if($LASTEXITCODE -ne 0){throw 'Downloaded archive integrity/password test failed'}
$extracted=Join-Path $vault ('copy-verification-'+[Guid]::NewGuid().ToString('N'))
if(Test-Path -LiteralPath $extracted){throw 'Refuse existing extraction directory'}
New-Item -ItemType Directory -Path $extracted|Out-Null
& $seven x -p ('-o'+$extracted) $download
if($LASTEXITCODE -ne 0){throw 'Extraction failed'}
& (Join-Path $PSScriptRoot 'Verify-FamilyConnectRecoveryCopy.ps1') -Capture $capture -Destination (Join-Path $extracted $capture)
if(!$?){throw 'Restored file comparison failed'}
$receipt=[ordered]@{verifiedAt=(Get-Date).ToUniversalTime().ToString('o');capture=$capture;sha256=$expected;archiveTestPassed=$true;allExtractedFilesMatch=$true;offMachineOrigin='Owner must confirm this input was freshly downloaded from OneDrive'}
$receipt|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $vault 'encrypted-exports\copy-verification-receipt.json') -Encoding UTF8
Write-Host 'PASS: encrypted archive, password, and all extracted source files verified. Confirm that this archive was downloaded from OneDrive.'
