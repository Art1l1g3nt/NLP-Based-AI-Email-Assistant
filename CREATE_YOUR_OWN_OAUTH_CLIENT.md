# Create Your Own OAuth Client - Complete Guide

## The Problem
The current Client ID (`1086789201816-079m8geevb5d8qvoc17n0honfgic0vfk.apps.googleusercontent.com`) belongs to someone else's Google Cloud project, and you don't have permission to modify it. That's why you're getting the "Save failed" error.

## Solution: Create Your Own OAuth Client

### Step 1: Create a New Google Cloud Project

1. **Go to Google Cloud Console**
   - Open [Google Cloud Console](https://console.developers.google.com/)
   - Sign in with your Google account

2. **Create New Project**
   - Click the project dropdown at the top (next to "Google Cloud")
   - Click **"NEW PROJECT"**
   - Enter project name: `Gmail Integration Project` (or any name you prefer)
   - Click **"CREATE"**
   - Wait for the project to be created

3. **Select Your New Project**
   - Make sure your new project is selected in the dropdown

### Step 2: Enable Gmail API

1. **Go to APIs & Services**
   - In the left sidebar, click **"APIs & Services"**
   - Click **"Library"**

2. **Enable Gmail API**
   - Search for "Gmail API"
   - Click on **"Gmail API"**
   - Click **"ENABLE"**
   - Wait for it to be enabled

### Step 3: Configure OAuth Consent Screen

1. **Go to OAuth Consent Screen**
   - In the left sidebar, click **"APIs & Services"**
   - Click **"OAuth consent screen"**

2. **Choose User Type**
   - Select **"External"** (unless you have a Google Workspace account)
   - Click **"CREATE"**

3. **Fill Required Information**
   - **App name**: `Gmail Integration App` (or any name)
   - **User support email**: Your email address
   - **Developer contact information**: Your email address
   - Click **"SAVE AND CONTINUE"**

4. **Scopes (Optional)**
   - Click **"ADD OR REMOVE SCOPES"**
   - Search and add these scopes:
     - `https://www.googleapis.com/auth/gmail.readonly`
     - `https://www.googleapis.com/auth/gmail.send`
     - `https://www.googleapis.com/auth/userinfo.email`
   - Click **"UPDATE"**
   - Click **"SAVE AND CONTINUE"**

5. **Test Users**
   - Click **"ADD USERS"**
   - Add your email address
   - Click **"SAVE AND CONTINUE"**

6. **Summary**
   - Review your settings
   - Click **"BACK TO DASHBOARD"**

### Step 4: Create OAuth 2.0 Client ID

1. **Go to Credentials**
   - In the left sidebar, click **"APIs & Services"**
   - Click **"Credentials"**

2. **Create OAuth Client ID**
   - Click **"+ CREATE CREDENTIALS"**
   - Select **"OAuth client ID"**

3. **Configure OAuth Client**
   - **Application type**: Select **"Web application"**
   - **Name**: `Gmail Integration Client`
   - **Authorized JavaScript origins**: Add these URLs:
     ```
     http://localhost:8081
     http://localhost:3000
     http://localhost:5173
     http://127.0.0.1:8081
     ```
   - **Authorized redirect URIs**: Add these URLs:
     ```
     http://localhost:8081
     http://localhost:8081/oauth/callback
     http://localhost:3000
     http://localhost:5173
     ```

4. **Create the Client**
   - Click **"CREATE"**
   - **IMPORTANT**: Copy the **Client ID** that appears in the popup
   - Click **"OK"** to close the popup

### Step 5: Update Your Application Code

1. **Update Gmail Service**
   - Open `/src/services/simpleGmailService.ts`
   - Replace `YOUR_NEW_CLIENT_ID_HERE` with your actual Client ID
   - Line 28 should look like:
     ```typescript
     private CLIENT_ID = 'your-actual-client-id-here.apps.googleusercontent.com';
     ```

2. **Update Test Files**
   - Open `/test-gmail-connection.html`
   - Replace `YOUR_NEW_CLIENT_ID_HERE` with your actual Client ID
   - Line 34 should look like:
     ```javascript
     const CLIENT_ID = 'your-actual-client-id-here.apps.googleusercontent.com';
     ```

   - Open `/debug-gmail.html`
   - Replace `YOUR_NEW_CLIENT_ID_HERE` with your actual Client ID
   - Line 37 should look like:
     ```javascript
     const CLIENT_ID = 'your-actual-client-id-here.apps.googleusercontent.com';
     ```

### Step 6: Test Your Setup

1. **Start Your Application**
   - Make sure your app is running on `http://localhost:8081`

2. **Test Gmail Connection**
   - Go to `http://localhost:8081/debug-gmail.html`
   - Click **"Run Full Diagnostics Test"**
   - You should see successful initialization

3. **Authenticate**
   - Click **"Test Gmail Connection"**
   - Complete the OAuth flow
   - Grant the requested permissions

### Step 7: Verify Everything Works

After authentication, you should be able to:
- ✅ See your Gmail connection status as "Connected"
- ✅ Fetch your Gmail messages
- ✅ Use all Gmail functionality in your app

## Important Notes

### Security
- Never share your Client ID publicly
- The Client Secret is not needed for frontend OAuth
- Keep your authorized origins limited to your development URLs

### Development vs Production
- For production, you'll need to:
  - Add your production domain to authorized origins
  - Publish your OAuth consent screen (if needed)
  - Use HTTPS URLs

### Troubleshooting

If you still get errors:
1. **Wait 2-3 minutes** after creating the OAuth client
2. **Clear browser cache** and refresh
3. **Check the exact URL** matches your authorized origins
4. **Verify you're using the correct Client ID**

## Your New Client ID Format
Your new Client ID will look like:
```
123456789012-abcdefghijklmnopqrstuvwxyz123456.apps.googleusercontent.com
```

Replace `YOUR_NEW_CLIENT_ID_HERE` in all the files with this actual Client ID.

## Next Steps
After setting up your OAuth client:
1. Test the Gmail connection
2. Implement email fetching in your app
3. Add any additional Gmail functionality you need

The setup process takes about 5-10 minutes, and you'll have full control over your Gmail integration!
