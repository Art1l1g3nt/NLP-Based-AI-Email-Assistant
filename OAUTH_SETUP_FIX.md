# Gmail OAuth Setup Fix Guide

## Current Issue
Your Gmail integration is failing because `http://localhost:8081` is not registered as an authorized origin in your Google Cloud Console OAuth configuration.

## Error Message
```
"idpiframe_initialization_failed","details":"Not a valid origin for the client: http://localhost:8081 has not been registered for client ID 1086789201816-079m8geevb5d8qvoc17n0honfgic0vfk.apps.googleusercontent.com"
```

## Solution Steps

### 1. Access Google Cloud Console
1. Go to [Google Cloud Console](https://console.developers.google.com/)
2. Make sure you're logged in with the correct Google account
3. Select the project that contains your OAuth client ID: `1086789201816-079m8geevb5d8qvoc17n0honfgic0vfk.apps.googleusercontent.com`

### 2. Navigate to OAuth Configuration
1. In the left sidebar, click **APIs & Services**
2. Click **Credentials**
3. Find your OAuth 2.0 Client ID in the list
4. Click on the client ID to edit it

### 3. Configure Authorized Origins
1. Scroll down to **Authorized JavaScript origins**
2. Click **+ ADD URI**
3. Add the following URIs:
   - `http://localhost:8081`
   - `http://localhost:3000` (backup for different ports)
   - `http://localhost:5173` (Vite default port)
   - `http://127.0.0.1:8081` (alternative localhost format)

### 4. Configure Redirect URIs (Optional)
1. Scroll down to **Authorized redirect URIs**
2. Click **+ ADD URI**
3. Add the following URIs:
   - `http://localhost:8081`
   - `http://localhost:8081/oauth/callback`
   - `http://localhost:3000`
   - `http://localhost:5173`

### 5. Save Changes
1. Click **SAVE** at the bottom of the page
2. Wait for the changes to propagate (usually takes 1-2 minutes)

### 6. Test the Connection
1. Go back to your app at `http://localhost:8081`
2. Refresh the page
3. Try the Gmail connection test again

## Additional Configuration

### Enable Gmail API
Make sure the Gmail API is enabled:
1. In Google Cloud Console, go to **APIs & Services** → **Library**
2. Search for "Gmail API"
3. Click on it and ensure it's **ENABLED**

### Required Scopes
Your current configuration requests these scopes (which is correct):
- `https://www.googleapis.com/auth/gmail.readonly`
- `https://www.googleapis.com/auth/gmail.send`
- `https://www.googleapis.com/auth/userinfo.email`

## Troubleshooting

### If you still get errors:
1. **Clear browser cache** and refresh the page
2. **Wait 2-3 minutes** for Google's servers to update
3. **Check the exact URL** in your browser - make sure it matches what you added
4. **Try incognito/private browsing** to avoid cached authentication

### Common Issues:
- **Port mismatch**: Make sure the port in your URL matches what you added to authorized origins
- **Protocol mismatch**: Use `http://` for localhost, not `https://`
- **Trailing slash**: Don't add trailing slashes to the origins
- **Wrong project**: Make sure you're editing the OAuth client in the correct Google Cloud project

## After Fix - Testing Gmail Integration

Once you've fixed the OAuth configuration:

1. **Test Connection**: Use the debug tool at `http://localhost:8081/debug-gmail.html`
2. **Authenticate**: Click "Test Gmail Connection" and complete the OAuth flow
3. **Fetch Emails**: The app should now be able to fetch your Gmail messages

## Your Current Client Configuration
- **Client ID**: `1086789201816-079m8geevb5d8qvoc17n0honfgic0vfk.apps.googleusercontent.com`
- **Current URL**: `http://localhost:8081`
- **Required Origin**: `http://localhost:8081`

## Next Steps After Fix
1. Test Gmail connection
2. Implement email fetching in your app
3. Add email sending functionality
4. Test with real Gmail data

The fix should take about 2-3 minutes to propagate through Google's servers.
