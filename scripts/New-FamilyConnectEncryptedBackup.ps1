# Run interactively by the owner. Password is entered into 7-Zip's masked prompt,
# never an argument, script variable, transcript, environment variable or chat.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$vault=Join-Path $env:LOCALAPPDATA 'FamilyConnect\Recovery\jmsntxwkaneluqgnzzim'
$source=(Resolve-Path -LiteralPath ((Get-Content -LiteralPath (Join-Path $vault 'latest-capture.json') -Raw|ConvertFrom-Json).runDir)).Path
if(!$source.StartsWith($vault+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Unexpected backup location'}
$verified=Get-Content -LiteralPath (Join-Path $source 'recovery-verification.json') -Raw|ConvertFrom-Json
if(!$verified.passed){throw 'Backup restore verification has not passed'}
$seal=Get-Content -LiteralPath (Join-Path $source 'recovery-package-sha256.json') -Raw|ConvertFrom-Json
foreach($entry in $seal.PSObject.Properties){
 if($entry.Name -match '(^[\\/]|\.\.|:)'){throw 'Invalid manifest path'}
 if((Get-FileHash -LiteralPath (Join-Path $source $entry.Name) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.Value){throw 'Sealed backup file changed'}
}
$seven=(Get-Command 7z.exe -ErrorAction Stop).Source
$exportDir=Join-Path $vault 'encrypted-exports'
New-Item -ItemType Directory -Path $exportDir -Force|Out-Null
$archive=Join-Path $exportDir ((Split-Path -Leaf $source)+'.7z')
if(Test-Path -LiteralPath $archive){throw 'Archive already exists; refusing to overwrite'}
Write-Host 'Choose a strong unique archive passphrase and save it separately in your password manager. Do not paste it into chat.'
Write-Host '7-Zip will ask for it without echoing it. The archive uses AES-256 and encrypted filenames.'
Push-Location (Split-Path -Parent $source)
try{& $seven a -t7z -mhe=on -mx=3 -p $archive (Split-Path -Leaf $source);if($LASTEXITCODE -ne 0){throw 'Encrypted archive creation failed'}}finally{Pop-Location}
Write-Host 'Testing encrypted archive; enter the same passphrase again.'
& $seven t -p $archive
if($LASTEXITCODE -ne 0){throw 'Encrypted archive integrity test failed'}
$digest=(Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
Set-Content -LiteralPath ($archive+'.sha256') -Value $digest -Encoding ASCII
Write-Output ('Encrypted archive: '+$archive)
Write-Output ('SHA-256: '+$digest)
Write-Host 'Copy only this .7z and its .sha256 to your off-machine destination. This script does not upload or copy them.'
