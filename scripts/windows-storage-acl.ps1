$ErrorActionPreference = 'Stop'
$storagePath = [IO.Path]::GetFullPath($env:ATELIER_LOCAL_ACL_PATH)
$qualifiedPath = $storagePath.ToUpperInvariant()
$sha = [Security.Cryptography.SHA256]::Create()
try { $key = [Convert]::ToBase64String($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($qualifiedPath))) }
finally { $sha.Dispose() }
$lockName = 'Global\Atelier.LocalStorage.' + $key.Replace('/', '_')
$mutex = [Threading.Mutex]::new($false, $lockName)
$locked = $false
$stage = 'lock'
$sidType = [Security.Principal.SecurityIdentifier]
$trusted = @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value, 'S-1-5-18', 'S-1-5-32-544') |
    Select-Object -Unique
$mask = [int][Security.AccessControl.FileSystemRights]::FullControl
$inherit = [Security.AccessControl.InheritanceFlags]'ContainerInherit, ObjectInherit'

function Test-StorageAcl($acl) {
    if (!$acl.AreAccessRulesProtected -or !$acl.AreAccessRulesCanonical) { return $false }
    $raw = [Security.AccessControl.RawSecurityDescriptor]::new($acl.GetSecurityDescriptorBinaryForm(), 0)
    if ($null -eq $raw.DiscretionaryAcl -or $raw.DiscretionaryAcl.Count -ne $trusted.Count) { return $false }
    $seen = @{}
    foreach ($ace in $raw.DiscretionaryAcl) {
        if ($ace.AceType -ne [Security.AccessControl.AceType]::AccessAllowed -or
            $ace.AceFlags -ne [Security.AccessControl.AceFlags]$inherit -or
            $ace.AccessMask -ne $mask -or $trusted -notcontains $ace.SecurityIdentifier.Value -or
            $seen.ContainsKey($ace.SecurityIdentifier.Value)) { return $false }
        $seen[$ace.SecurityIdentifier.Value] = $true
    }
    return $true
}

function Read-StorageAcl {
    $item = Get-Item -LiteralPath $storagePath -Force
    if (!$item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'INVALID_STORAGE_PATH'
    }
    $acl = [IO.Directory]::GetAccessControl($storagePath)
    if ($trusted -notcontains $acl.GetOwner($sidType).Value) { throw 'UNEXPECTED_OWNER' }
    return $acl
}

try {
    try { $locked = $mutex.WaitOne(60000) }
    catch [Threading.AbandonedMutexException] { $locked = $true }
    if (!$locked) { throw 'LOCK_TIMEOUT' }
    $stage = 'inspect'
    $acl = Read-StorageAcl
    if (Test-StorageAcl $acl) {
        [Console]::WriteLine('UNCHANGED')
    } else {
        $stage = 'repair'
        # Only write the Access section. The existing trusted owner and auditing stay in place.
        $replacement = [Security.AccessControl.DirectorySecurity]::new()
        $replacement.SetAccessRuleProtection($true, $false)
        foreach ($account in $trusted) {
            $rule = [Security.AccessControl.FileSystemAccessRule]::new(
                $sidType::new($account), [Security.AccessControl.FileSystemRights]$mask,
                $inherit, [Security.AccessControl.PropagationFlags]::None,
                [Security.AccessControl.AccessControlType]::Allow)
            $replacement.AddAccessRule($rule)
        }
        [IO.Directory]::SetAccessControl($storagePath, $replacement)
        $stage = 'verify'
        if (!(Test-StorageAcl (Read-StorageAcl))) { throw 'VERIFY_FAILED' }
        [Console]::WriteLine('REPAIRED')
    }
} catch {
    $errorObject = $_.Exception
    $cause = $errorObject.GetBaseException()
    $nativeCode = $cause.HResult -band 0xffff
    $reason = switch ($errorObject.Message) {
        'INVALID_STORAGE_PATH' { 'INVALID_STORAGE_PATH' }
        'UNEXPECTED_OWNER' { 'UNEXPECTED_OWNER' }
        'LOCK_TIMEOUT' { 'LOCK_TIMEOUT' }
        'VERIFY_FAILED' { 'VERIFY_FAILED' }
        default { if ($nativeCode -eq 5) { 'ACCESS_DENIED' } else { $cause.GetType().Name } }
    }
    [Console]::Error.WriteLine("$stage $reason (Windows $nativeCode)")
    if ($nativeCode -in 32, 33) { exit 75 }
    exit 1
} finally {
    if ($locked) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
