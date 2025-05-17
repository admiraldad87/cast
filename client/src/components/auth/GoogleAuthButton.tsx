import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "@/lib/auth-utils";
import { SiGoogle } from "react-icons/si";
import { useState } from "react";
import { Loader2 } from "lucide-react";

export function GoogleAuthButton() {
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      await signInWithGoogle();
      // The page will redirect to Google for authentication
    } catch (error) {
      console.error("Google login error:", error);
      setIsLoading(false);
    }
  };

  return (
    <Button
      variant="outline"
      className="w-full flex items-center gap-2"
      onClick={handleGoogleLogin}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin mr-2" />
      ) : (
        <SiGoogle className="h-4 w-4 mr-2" />
      )}
      Continue with Google
    </Button>
  );
}