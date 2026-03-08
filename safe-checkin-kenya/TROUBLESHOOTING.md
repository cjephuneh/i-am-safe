# Troubleshooting Guide - Navigation Errors

## Error: "Cannot read property 'S' of undefined" or "Cannot read property 'default' of undefined"

This error typically indicates issues with React Navigation setup in Expo SDK 54.

### Possible Causes & Solutions

#### 1. **Metro Bundler Cache Issue**
```bash
# Clear all caches and restart
cd /Users/mac/Documents/code/i\ am\ safe/safe-checkin-kenya
rm -rf node_modules/.cache .expo
npx expo start --clear --reset-cache
```

#### 2. **Port Conflict**
If port 8081 is busy:
```bash
# Kill the process on port 8081
lsof -ti:8081 | xargs kill -9

# Or use a different port
npx expo start --port 8083
```

#### 3. **Missing React Navigation Dependencies**
Verify all navigation packages are installed:
```bash
npm list @react-navigation/native @react-navigation/native-stack react-native-screens react-native-safe-area-context
```

Should show:
- ✅ @react-navigation/native@6.1.18
- ✅ @react-navigation/native-stack@6.11.0
- ✅ react-native-screens@4.10.0
- ✅ react-native-safe-area-context@4.14.0

#### 4. **Corrupted node_modules**
Complete reinstall:
```bash
cd /Users/mac/Documents/code/i\ am\ safe/safe-checkin-kenya
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
npx expo start --clear
```

#### 5. **TypeScript Compilation Issues**
Check if TypeScript is compiling correctly:
```bash
npx tsc --noEmit
```

If there are errors, fix them before running the app.

#### 6. **Expo Version Mismatch**
Verify Expo SDK version:
```bash
npx expo --version
```

Should be 54.x.x to match your Expo Go app.

### Quick Fix Steps

1. **Stop all Expo processes**
   ```bash
   pkill -f expo
   ```

2. **Clear everything**
   ```bash
   cd /Users/mac/Documents/code/i\ am\ safe/safe-checkin-kenya
   rm -rf node_modules/.cache .expo watchman
   ```

3. **Restart fresh**
   ```bash
   npx expo start --clear
   ```

4. **Test on device**
   - Open Expo Go app
   - Scan QR code
   - If error persists, try opening in iOS simulator or Android emulator instead

### Alternative: Use Local Expo CLI

Instead of global expo-cli, use the local version:
```bash
cd /Users/mac/Documents/code/i\ am\ safe/safe-checkin-kenya
npx expo start --clear
```

### Check Console for More Details

Open the developer menu in Expo Go:
- Shake your device (or press Cmd+D on simulator)
- Select "Debug Remote JS"
- Check browser console for detailed error messages

### Last Resort: Create New Expo Project

If nothing works:
```bash
# Create a test project
npx create-expo-app test-nav --template blank-typescript
cd test-nav
npm install @react-navigation/native @react-navigation/native-stack react-native-screens react-native-safe-area-context
npx expo start
```

If this works, the issue is specific to your project configuration.

---

**Most Likely Solution:** The error is probably caused by cached Metro bundler data. Try step 1 first - it resolves 90% of these issues.
