@echo off
for /f "tokens=4" %%a in ('route print ^| findstr 0.0.0.0.*0.0.0.0') do (
    set IP=%%a
    goto :found
)
:found
echo ==========================================
echo   Aurelia - Expo Go Dev Server (SDK 58)
echo   Detected IP: %IP%
echo ==========================================
set REACT_NATIVE_PACKAGER_HOSTNAME=%IP%
npx expo start -c
