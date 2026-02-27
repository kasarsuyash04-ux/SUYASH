import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ShieldCheck, GraduationCap, User, Loader2, ArrowLeft } from "lucide-react";

const ROLE_CONFIG = {
  admin: {
    title: "Admin Portal",
    subtitle: "System administration & management",
    icon: ShieldCheck,
    accent: "from-indigo-600 to-violet-600",
    accentBg: "bg-indigo-500/10",
    accentText: "text-indigo-600 dark:text-indigo-400",
    accentBorder: "border-indigo-500/20",
    ring: "ring-indigo-500/30",
    btnClass: "bg-indigo-600 hover:bg-indigo-700",
    emailLabel: "Admin Email",
    emailPlaceholder: "admin@grading.com",
    passwordLabel: "Password",
    hint: { email: "admin@grading.com", password: "admin123" },
  },
  teacher: {
    title: "Teacher Portal",
    subtitle: "Marks entry & student grading",
    icon: GraduationCap,
    accent: "from-emerald-600 to-teal-600",
    accentBg: "bg-emerald-500/10",
    accentText: "text-emerald-600 dark:text-emerald-400",
    accentBorder: "border-emerald-500/20",
    ring: "ring-emerald-500/30",
    btnClass: "bg-emerald-600 hover:bg-emerald-700",
    emailLabel: "Teacher Email",
    emailPlaceholder: "teacher@school.com",
    passwordLabel: "Password",
    hint: null,
  },
  student: {
    title: "Student Portal",
    subtitle: "View grades, GPA & results",
    icon: User,
    accent: "from-amber-500 to-orange-500",
    accentBg: "bg-amber-500/10",
    accentText: "text-amber-600 dark:text-amber-400",
    accentBorder: "border-amber-500/20",
    ring: "ring-amber-500/30",
    btnClass: "bg-amber-600 hover:bg-amber-700",
    emailLabel: "Student Email",
    emailPlaceholder: "student@school.com",
    passwordLabel: "Password",
    hint: null,
  },
};

function RoleCard({ role, config, onClick }) {
  const Icon = config.icon;
  return (
    <Card
      className={`cursor-pointer group hover:-translate-y-2 transition-all duration-300 hover:shadow-xl border-2 hover:${config.accentBorder}`}
      onClick={onClick}
      data-testid={`role-card-${role}`}
    >
      <CardContent className="p-8 text-center space-y-4">
        <div className={`mx-auto w-16 h-16 rounded-2xl ${config.accentBg} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
          <Icon className={`h-8 w-8 ${config.accentText}`} />
        </div>
        <div>
          <h3 className="font-chivo text-xl font-bold tracking-tight">{config.title}</h3>
          <p className="text-sm text-muted-foreground mt-1">{config.subtitle}</p>
        </div>
        <div className={`h-1 w-12 mx-auto rounded-full bg-gradient-to-r ${config.accent} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
      </CardContent>
    </Card>
  );
}

function RoleLoginForm({ role }) {
  const config = ROLE_CONFIG[role];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const Icon = config.icon;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password, role);
      toast.success("Welcome back!");
      navigate("/");
    } catch (error) {
      const msg = error.response?.data?.detail || "Login failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4" data-testid={`login-page-${role}`}>
      <div className="w-full max-w-md space-y-4">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          data-testid="back-to-roles-btn"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to role selection
        </Link>

        <Card className={`shadow-lg border-2 ${config.accentBorder}`}>
          <CardHeader className="text-center space-y-3">
            <div className={`mx-auto w-14 h-14 rounded-xl ${config.accentBg} flex items-center justify-center`}>
              <Icon className={`h-7 w-7 ${config.accentText}`} />
            </div>
            <div>
              <CardTitle className="font-chivo text-2xl tracking-tight">{config.title}</CardTitle>
              <CardDescription className="text-sm mt-1">{config.subtitle}</CardDescription>
            </div>
            <div className={`h-1 w-16 mx-auto rounded-full bg-gradient-to-r ${config.accent}`} />
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" data-testid={`login-form-${role}`}>
              <div className="space-y-2">
                <Label htmlFor="email">{config.emailLabel}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder={config.emailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  data-testid="login-email-input"
                  className={`bg-background focus-visible:${config.ring}`}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">{config.passwordLabel}</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  data-testid="login-password-input"
                  className={`bg-background focus-visible:${config.ring}`}
                />
              </div>
              <Button
                type="submit"
                className={`w-full font-medium tracking-wide active:scale-95 transition-transform duration-100 text-white ${config.btnClass}`}
                disabled={loading}
                data-testid="login-submit-btn"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Sign In as {role.charAt(0).toUpperCase() + role.slice(1)}
              </Button>
            </form>

            {config.hint && (
              <div className={`mt-6 p-4 rounded-lg ${config.accentBg} border ${config.accentBorder} text-sm space-y-1`}>
                <p className={`font-medium text-xs uppercase tracking-wider mb-2 ${config.accentText}`}>Default Credentials</p>
                <p className="text-muted-foreground">Email: <span className="text-foreground font-medium">{config.hint.email}</span></p>
                <p className="text-muted-foreground">Password: <span className="text-foreground font-medium">{config.hint.password}</span></p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function RoleSelection() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4" data-testid="role-selection-page">
      <div className="w-full max-w-3xl space-y-8">
        <div className="text-center space-y-3">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <GraduationCap className="h-8 w-8 text-primary" />
          </div>
          <h1 className="font-chivo text-4xl font-bold tracking-tight">Marks Master</h1>
          <p className="text-muted-foreground text-base max-w-md mx-auto">
            Student Grading System — Choose your role to continue
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {Object.entries(ROLE_CONFIG).map(([role, config]) => (
            <RoleCard
              key={role}
              role={role}
              config={config}
              onClick={() => navigate(`/login/${role}`)}
            />
          ))}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Select your role to access the appropriate login portal
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const { user } = useAuth();
  const { role } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  if (user) return null;

  if (role && ROLE_CONFIG[role]) {
    return <RoleLoginForm role={role} />;
  }

  return <RoleSelection />;
}

export { RoleSelection };
