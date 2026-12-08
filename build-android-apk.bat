@echo off
setlocal
set "JAVA_HOME=C:\khieem\jbr"
set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
set "PATH=%JAVA_HOME%\bin;%PATH%"

echo Dang build file EnglishPath-Android-release.apk (ban phat hanh man hinh doc)...
cd /d "%~dp0android"
call "%USERPROFILE%\.gradle\wrapper\dists\gradle-9.6.0-bin\42k10rwplmzkhuboz9kdazi7s\gradle-9.6.0\bin\gradle.bat" assembleRelease bundleRelease --no-daemon
if errorlevel 1 (
  echo Build that bai!
  pause
  exit /b 1
)

copy /Y "%~dp0android\app\build\outputs\apk\release\app-release.apk" "%~dp0EnglishPath-Android-release.apk" >nul
copy /Y "%~dp0android\app\build\outputs\bundle\release\app-release.aab" "%~dp0EnglishPath-Android-release.aab" >nul
echo.
echo Thanh cong!
echo - APK cai truc tiep: %~dp0EnglishPath-Android-release.apk
echo - AAB cho Google Play: %~dp0EnglishPath-Android-release.aab
pause
