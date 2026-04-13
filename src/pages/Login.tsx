import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Scale, LogIn } from 'lucide-react';
import { toast } from 'sonner';

export default function Login() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleGoogleLogin = async () => {
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if user exists in Firestore
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      // Sync user profile and role
      const adminEmails = ['1legalhelpkolkata@gmail.com', 'mtripti85@gmail.com'];
      const isAdminEmail = adminEmails.includes(user.email || '');
      
      const existingData = userSnap.exists() ? userSnap.data() : null;
      const userRole = isAdminEmail ? 'admin' : (existingData?.role || 'client');
      
      await setDoc(userRef, {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        role: userRole,
        lastLogin: serverTimestamp(),
        createdAt: existingData?.createdAt || serverTimestamp(),
      }, { merge: true });

      toast.success('Logged in successfully!');
      navigate('/');
    } catch (error: any) {
      console.error('Login error:', error);
      if (error.code === 'auth/unauthorized-domain') {
        toast.error('This domain is not authorized in Firebase. Please add ' + window.location.hostname + ' to Authorized Domains in Firebase Console.');
      } else if (error.code === 'auth/popup-blocked') {
        toast.error('Login popup was blocked by your browser. Please allow popups for this site.');
      } else if (error.code === 'auth/popup-closed-by-user') {
        toast.info('Login cancelled. Please complete the sign-in process in the popup window.');
      } else {
        toast.error(error.message || 'Failed to login. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-slate-50 p-4">
      <Card className="max-w-md w-full shadow-xl border-none rounded-2xl overflow-hidden">
        <CardHeader className="bg-slate-900 text-white text-center py-10">
          <div className="bg-white/10 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur-md">
            <Scale className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold">Welcome Back</CardTitle>
          <CardDescription className="text-slate-400">
            Login to access your legal dashboard
          </CardDescription>
        </CardHeader>
        <CardContent className="p-8">
          <div className="space-y-6">
            <p className="text-center text-sm text-slate-500">
              We use Google Login to ensure secure and verified access to our platform.
            </p>
            <Button 
              onClick={handleGoogleLogin} 
              disabled={loading}
              className="w-full py-6 bg-white text-slate-900 border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-3 rounded-xl shadow-sm"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-slate-900"></div>
              ) : (
                <>
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
                  <span>Continue with Google</span>
                </>
              )}
            </Button>
          </div>
        </CardContent>
        <CardFooter className="bg-slate-50 p-6 text-center">
          <p className="text-xs text-slate-400 w-full">
            By logging in, you agree to our Terms & Conditions and Privacy Policy.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
