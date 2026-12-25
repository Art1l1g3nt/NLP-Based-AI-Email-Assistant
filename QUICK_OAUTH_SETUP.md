# Quick OAuth Setup - Step by Step

## 🚨 You CANNOT edit the existing OAuth client
The error occurs because you're trying to modify someone else's OAuth client. You must create your own.

## ✅ Solution: Create Your Own OAuth Client

### Step 1: Create New Project (5 minutes)

1. **Go to**: https://console.developers.google.com/
2. **Click project dropdown** (top left, next to "Google Cloud")
3. **Click "NEW PROJECT"**
4. **Name**: "My Gmail Integration"
5. **Click "CREATE"**
6. **Select your new project** from the dropdown

### Step 2: Enable Gmail API (2 minutes)

1. **Left sidebar** → **APIs & Services** → **Library**
2. **Search**: "Gmail API"
3. **Click "Gmail API"**
4. **Click "ENABLE"**

### Step 3: Setup OAuth Consent (3 minutes)

1. **Left sidebar** → **APIs & Services** → **OAuth consent screen**
2. **Choose**: "External"
3. **Fill required fields**:
   - App name: "My Gmail App"
   - User support email: [your email]
   - Developer contact: [your email]
4. **Click "SAVE AND CONTINUE"** (skip scopes and users for now)
5. **Click "BACK TO DASHBOARD"**

### Step 4: Create OAuth Client (2 minutes)

1. **Left sidebar** → **APIs & Services** → **Credentials**
2. **Click "+ CREATE CREDENTIALS"**
3. **Select "OAuth client ID"**
4. **Application type**: "Web application"
5. **Name**: "Gmail Client"
6. **Authorized JavaScript origins**: Add `http://localhost:8081`
7. **Click "CREATE"**
8. **COPY THE CLIENT ID** that appears in the popup

### Step 5: Update Your Code (1 minute)

**Option A: Manual Update**
Replace `YOUR_NEW_CLIENT_ID_HERE` with your actual Client ID in:
- `src/services/simpleGmailService.ts` (line 28)
- `test-gmail-connection.html` (line 34)  
- `debug-gmail.html` (line 37)

**Option B: Use the Script**
1. Open `update-client-id.js`
2. Replace `YOUR_ACTUAL_CLIENT_ID_HERE` with your Client ID
3. Run: `node update-client-id.js`

### Step 6: Test (1 minute)

1. **Start your app**: Make sure it's running on `http://localhost:8081`
2. **Test**: Go to `http://localhost:8081/debug-gmail.html`
3. **Click**: "Test Gmail Connection"
4. **Authenticate**: Complete the Google sign-in

## 🎯 Expected Result

After these steps, you should see:
- ✅ "Gmail connection successful!"
- ✅ Your email address displayed
- ✅ No more "Save failed" errors

## ⚠️ Important Notes

- **You must create a NEW project** - don't try to edit existing ones
- **Wait 2-3 minutes** after creating the OAuth client
- **Make sure you're in YOUR project** (check the project name in the dropdown)
- **The Client ID will be different** from the old one

## 🔧 If You Still Get Errors

1. **Check project selection**: Make sure you're in YOUR project, not someone else's
2. **Wait longer**: Sometimes it takes 5-10 minutes for changes to propagate
3. **Clear browser cache**: Hard refresh the page (Ctrl+F5 or Cmd+Shift+R)
4. **Check URL**: Make sure you're accessing `http://localhost:8081`

## 📞 Quick Troubleshooting

**Error: "Save failed"** → You're in the wrong project
**Error: "Client not found"** → Wrong Client ID in your code
**Error: "Origin not allowed"** → Wrong URL or haven't added localhost:8081

Total time: ~10 minutes
