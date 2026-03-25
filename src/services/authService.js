import { auth, signInWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile } from './firebase'
import { reauthenticateWithCredential, updatePassword, EmailAuthProvider } from 'firebase/auth'

export const loginWithFirebase = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password)
    return {
      user: {
        id: userCredential.user.uid,
        email: userCredential.user.email,
        name: userCredential.user.displayName || email.split('@')[0],
        role: 'admin'
      },
      token: userCredential.user.uid
    }
  } catch (error) {
    console.error('Firebase login error:', error)
    throw new Error(getFirebaseErrorMessage(error.code))
  }
}

export const logoutFromFirebase = async () => {
  try {
    await signOut(auth)
    return { success: true }
  } catch (error) {
    console.error('Firebase logout error:', error)
    throw error
  }
}

export const onAuthChange = (callback) => {
  return onAuthStateChanged(auth, callback)
}

export const updateUserProfile = async (data) => {
  try {
    const user = auth.currentUser
    if (user) {
      await updateProfile(user, { displayName: data.name })
      return { success: true }
    }
    return { success: false }
  } catch (error) {
    console.error('Profile update error:', error)
    throw error
  }
}

export { updatePassword, reauthenticateWithCredential, EmailAuthProvider }

const getFirebaseErrorMessage = (code) => {
  switch (code) {
    case 'auth/user-not-found':
      return 'No account found with this email'
    case 'auth/wrong-password':
      return 'Incorrect password'
    case 'auth/invalid-email':
      return 'Invalid email address'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later'
    case 'auth/invalid-credential':
      return 'Invalid email or password'
    default:
      return 'Login failed. Please try again'
  }
}
