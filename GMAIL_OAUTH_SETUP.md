# Gmail OAuth Setup Guide

## Current Issue
The Gmail connection is failing with "undefined" error messages, which typically indicates an OAuth configuration issue.

## Quick Fix - Use Built-in Credentials

The app comes with pre-configured OAuth credentials that should work out of the box. However, if you're getting errors, you may need to set up your own OAuth client.

## Option 1: Use Built-in Credentials (Recommended)

1. **Test the current setup first:**
   - Go to `http://localhost:8081/debug-gmail.html`
   - Click "Run Full Diagnostics"
   - Check what specific error you get

2. **If it works:** You're all set! The built-in credentials should work.

## Option 2: Set Up Your Own OAuth Client

If the built-in credentials don't work, follow these steps:

### Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Gmail API:
   - Go to "APIs & Services" > "Library"
   - Search for "Gmail API"
   - Click "Enable"

### Step 2: Configure OAuth Consent Screen

1. Go to "APIs & Services" > "OAuth consent screen"
2. Choose "External" user type
3. Fill in the required fields:
   - App name: "NLP-Based AI Email Assistant"
   - User support email: Your email
   - Developer contact: Your email
4. Add scopes:
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/gmail.send`
   - `https://www.googleapis.com/auth/userinfo.email`
5. Add test users (your email address)

### Step 3: Create OAuth Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth 2.0 Client IDs"
3. Choose "Web application"
4. Add authorized redirect URIs:
   - `http://localhost:8081`
   - `http://localhost:8081/`
   - `http://localhost:8081/oauth/callback`
5. Copy the Client ID and Client Secret

### Step 4: Update the App

1. In the app, go to "Connect Email"
2. Select "Gmail (OAuth2)"
3. Enter your Gmail address
4. In the "Gmail Client ID" field, enter your Client ID
5. In the "Gmail Client Secret" field, enter your Client Secret
6. Click "Connect Email Account"

## Troubleshooting

### Common Errors and Solutions:

1. **"Redirect URI mismatch"**
   - Add `http://localhost:8081` to your OAuth client's authorized redirect URIs

2. **"Invalid client"**
   - Check that your Client ID is correct
   - Ensure the OAuth consent screen is properly configured

3. **"Access denied"**
   - Check that you've added yourself as a test user
   - Ensure the Gmail API is enabled

4. **"Undefined error"**
   - This usually means the OAuth client is not properly configured
   - Try using the built-in credentials first

### Debug Steps:

1. **Check browser console** for detailed error messages
2. **Use the debug tool** at `http://localhost:8081/debug-gmail.html`
3. **Verify network requests** in browser dev tools
4. **Check OAuth client configuration** in Google Cloud Console

## Testing

1. **Test with debug tool:**
   ```
   http://localhost:8081/debug-gmail.html
   ```

2. **Test in main app:**
   ```
   http://localhost:8081
   ```

3. **Check console logs** for detailed error information

## Current Configuration

- **Client ID:** `1086789201816-079m8geevb5d8qvoc17n0honfgic0vfk.apps.googleusercontent.com`
- **Redirect URI:** `http://localhost:8081`
- **Scopes:** Gmail readonly, Gmail send, User info email

If you continue to have issues, the debug tool will provide more specific error information to help identify the exact problem.
