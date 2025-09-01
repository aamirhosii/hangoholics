# Google OAuth Setup Guide for Hangoholics.com

## Error: redirect_uri_mismatch

If you're seeing the "Error 400: redirect_uri_mismatch" error when trying to sign in with Google, follow these steps to fix it:

### 1. Update Google OAuth Configuration

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project
3. Navigate to "APIs & Services" > "Credentials"
4. Find and edit your OAuth 2.0 Client ID
5. Under "Authorized redirect URIs", add the exact production URL:
   - `https://www.hangoholics.com`
   
   Also add these variations to cover all bases:
   - `https://hangoholics.com` (without www)
   - `https://www.hangoholics.com/` (with trailing slash)
   - `https://hangoholics.com/` (without www, with trailing slash)

6. For local development, also add:
   - `http://localhost:3000`

7. Click "Save"

### 2. Verify Configuration

After updating the Google OAuth configuration, wait a few minutes for changes to propagate before testing again.

### 3. Common Issues

- **Trailing slashes**: Some OAuth providers are sensitive to trailing slashes
- **Protocol mismatch**: Make sure you're using `https://` for production
- **Subdomain issues**: The "www" subdomain matters - add both versions
- **Case sensitivity**: URLs are case-sensitive, so ensure the case matches exactly

### 4. Testing

After updating your Google OAuth configuration, try signing in again. If you still encounter issues, check the browser console for the exact redirect URL being used and ensure it matches one of your authorized redirect URIs.
