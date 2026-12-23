# Detect active Wi-Fi IPv4 address automatically
$wifiIp = (Get-NetIPAddress -InterfaceAlias "*Wi-Fi*", "*Wireless*", "*WLAN*" -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike "169.254*" } | Select-Object -First 1).IPAddress

if (-not $wifiIp) {
    # Fallback to default active IPv4
    $wifiIp = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254*" } | Select-Object -First 1).IPAddress
}

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  Aurelia - Expo Go Dev Server (SDK 58)  " -ForegroundColor Yellow
Write-Host "  Detected Wi-Fi IPv4: $wifiIp           " -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Cyan

$env:REACT_NATIVE_PACKAGER_HOSTNAME = $wifiIp
npx expo start -c
