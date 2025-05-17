import { auth } from './firebase';
import { 
  GoogleAuthProvider, 
  signInWithRedirect, 
  getRedirectResult, 
  signOut as firebaseSignOut 
} from 'firebase/auth';
import { queryClient } from './queryClient';

/**
 * Initialize the Google sign-in process
 * Redirects the user to the Google sign-in page
 */
export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  // Add scopes for additional profile information if needed
  provider.addScope('profile');
  provider.addScope('email');
  
  try {
    await signInWithRedirect(auth, provider);
  } catch (error) {
    console.error('Error starting Google sign-in:', error);
    throw error;
  }
}

/**
 * Handle the redirect result when the user returns from Google authentication
 * @returns The user credential object or null if no redirect result
 */
export async function handleRedirectResult() {
  try {
    const result = await getRedirectResult(auth);
    if (result) {
      // User is signed in with Google
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;

      // Send the token to your backend to create or update the user
      if (token) {
        const response = await fetch('/api/auth/firebase/callback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            token,
            provider: 'google',
            uid: result.user.uid,
            email: result.user.email,
            displayName: result.user.displayName,
            photoURL: result.user.photoURL,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to authenticate with server');
        }

        // Refresh user data
        queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      }

      return result;
    }
    return null;
  } catch (error) {
    console.error('Error handling redirect result:', error);
    throw error;
  }
}

/**
 * Sign out the current user
 */
export async function signOut() {
  try {
    await firebaseSignOut(auth);
    // Sign out from the backend to clear cookies
    await fetch('/api/auth/logout', {
      method: 'POST',
    });
    
    // Clear user data from the cache
    queryClient.setQueryData(['/api/user'], null);
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
}