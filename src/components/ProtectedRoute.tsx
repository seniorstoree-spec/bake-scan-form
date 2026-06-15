import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useTeamMember } from "@/hooks/useTeamMember";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { member, memberLoading } = useTeamMember();

  if (loading || memberLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <div className="h-8 w-8 mx-auto border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  if (!user || !member) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
