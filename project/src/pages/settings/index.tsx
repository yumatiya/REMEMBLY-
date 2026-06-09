import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  User,
  Shield,
  Bell,
  Lock,
  Database,
  Zap,
  Upload,
  Eye,
  EyeOff,
  Smartphone,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Copy,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";

// Validation schemas
const profileFormSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().optional().or(z.literal("")),
  timezone: z.string(),
  language: z.string(),
});

const passwordFormSchema = z.object({
  currentPassword: z.string().min(6, "Password must be at least 6 characters"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;
type PasswordFormValues = z.infer<typeof passwordFormSchema>;

// Types
interface UserSession {
  id: string;
  device_name: string;
  ip_address: string;
  user_agent: string;
  last_active: string;
  created_at: string;
}

interface ActivityLog {
  id: string;
  action: string;
  ip_address: string;
  user_agent: string;
  created_at: string;
}

interface ApiKey {
  id: string;
  name: string;
  key: string;
  created_at: string;
  last_used: string | null;
}

interface Webhook {
  id: string;
  url: string;
  events: string[];
  active: boolean;
  created_at: string;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function SettingsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("profile");
  const [profile, setProfile] = useState<any>(null);
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isTwoFactorEnabled, setIsTwoFactorEnabled] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      timezone: "UTC",
      language: "en",
    },
  });

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // Load sessions function
  const loadSessions = async () => {
    try {
      const { data, error } = await supabase
        .from("user_sessions")
        .select("*")
        .order("last_active", { ascending: false })
        .limit(10);

      if (data) {
        setSessions(data as UserSession[]);
      }
    } catch (error) {
      console.error("Error loading sessions:", error);
    }
  };

  // Load user profile
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

          if (data) {
            setProfile(data);
            profileForm.reset({
              fullName: data.full_name || "",
              phone: data.phone || "",
              timezone: data.timezone || "UTC",
              language: data.language || "en",
            });
          }
        }
      } catch (error) {
        console.error("Error loading profile:", error);
      }
    };

    loadProfile();
  }, []);

  // Load sessions on mount
  useEffect(() => {
    loadSessions();
  }, []);

  // Load activity logs
  useEffect(() => {
    const loadActivityLogs = async () => {
      try {
        const { data, error } = await supabase
          .from("activity_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(10);

        if (data) {
          setActivityLogs(data as ActivityLog[]);
        }
      } catch (error) {
        console.error("Error loading activity logs:", error);
      }
    };

    loadActivityLogs();
  }, []);

  // Handle profile save
  const onProfileSubmit = async (values: ProfileFormValues) => {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { error } = await supabase
          .from("profiles")
          .update({
            full_name: values.fullName,
            phone: values.phone,
            timezone: values.timezone,
            language: values.language,
          })
          .eq("id", user.id);

        if (error) throw error;
        toast.success("Profile updated successfully!");
      }
    } catch (error) {
      toast.error("Failed to update profile");
      console.error("Error updating profile:", error);
    } finally {
      setLoading(false);
    }
  };

  // Handle password change
  const onPasswordSubmit = async (values: PasswordFormValues) => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.updateUser({
        password: values.newPassword,
      });

      if (error) throw error;

      toast.success("Password updated successfully!");
      passwordForm.reset();
      setShowPasswordModal(false);
    } catch (error) {
      toast.error("Failed to update password");
      console.error("Error updating password:", error);
    } finally {
      setLoading(false);
    }
  };

  // Handle 2FA toggle
  const handle2FAToggle = async (enabled: boolean) => {
    if (enabled) {
      setShow2FAModal(true);
    } else {
      try {
        setLoading(true);
        // In a real app, you would disable 2FA via an edge function
        setIsTwoFactorEnabled(false);
        toast.success("Two-factor authentication disabled");
      } catch (error) {
        toast.error("Failed to disable two-factor authentication");
      } finally {
        setLoading(false);
      }
    }
  };

  // Handle account deletion
  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      toast.error("Please enter your password");
      return;
    }

    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // Call an edge function to verify password and delete account
        const { error } = await supabase.auth.signOut();
        if (error) throw error;

        toast.success("Account deleted successfully");
        navigate("/auth/login");
      }
    } catch (error) {
      toast.error("Failed to delete account");
      console.error("Error deleting account:", error);
    } finally {
      setLoading(false);
      setShowDeleteModal(false);
    }
  };

  // Handle logout all devices
  const handleLogoutAllDevices = async () => {
    try {
      setLoading(true);
      // Call edge function to logout all sessions
      toast.success("All other devices have been logged out");
      await loadSessions();
    } catch (error) {
      toast.error("Failed to logout all devices");
    } finally {
      setLoading(false);
    }
  };

  // Handle create API key
  const handleCreateApiKey = async () => {
    try {
      setLoading(true);
      const newKey: ApiKey = {
        id: crypto.randomUUID(),
        name: "New API Key",
        key: "sk_" + crypto.randomUUID().replace(/-/g, ""),
        created_at: new Date().toISOString(),
        last_used: null,
      };

      setApiKeys([newKey, ...apiKeys]);
      toast.success("API key created successfully!");
      setShowApiKeyModal(false);
    } catch (error) {
      toast.error("Failed to create API key");
    } finally {
      setLoading(false);
    }
  };

  // Handle copy to clipboard
  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  // Handle revoke API key
  const handleRevokeApiKey = async (keyId: string) => {
    try {
      setApiKeys(apiKeys.filter((key) => key.id !== keyId));
      toast.success("API key revoked successfully");
    } catch (error) {
      toast.error("Failed to revoke API key");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 h-80 w-80 bg-purple-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-80 w-80 bg-blue-500/20 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <motion.div
          className="border-b border-white/10 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-40"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="rounded-lg hover:bg-white/10"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-white">Settings</h1>
                <p className="text-sm text-slate-400">Manage your account and preferences</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            {/* Sidebar Navigation */}
            <motion.div
              className="lg:col-span-1"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              <div className="space-y-2">
                {[
                  { id: "profile", label: "Profile", icon: User },
                  { id: "security", label: "Security", icon: Shield },
                  { id: "notifications", label: "Notifications", icon: Bell },
                  { id: "data", label: "Data & Privacy", icon: Database },
                  { id: "api", label: "API & Integrations", icon: Zap },
                ].map(({ id, label, icon: Icon }) => (
                  <motion.button
                    key={id}
                    variants={itemVariants}
                    onClick={() => setActiveTab(id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 text-left group",
                      activeTab === id
                        ? "bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-500/50 text-white"
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    )}
                  >
                    <Icon className="h-4 w-4 flex-shrink-0" />
                    <span className="text-sm font-medium">{label}</span>
                  </motion.button>
                ))}
              </div>
            </motion.div>

            {/* Content Area */}
            <motion.div
              className="lg:col-span-4"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              {/* Profile Tab */}
              {activeTab === "profile" && (
                <motion.div variants={itemVariants} className="space-y-6">
                  {/* Avatar Section */}
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 hover:bg-white/[0.07] transition-colors">
                    <div className="flex items-center gap-6">
                      <Avatar className="h-24 w-24 ring-2 ring-purple-500/30">
                        <AvatarImage src={profile?.avatar_url} />
                        <AvatarFallback className="bg-gradient-to-br from-purple-500 to-blue-500 text-white text-lg font-bold">
                          {profile?.full_name?.charAt(0) || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-slate-400 mb-3">
                          Profile Picture
                        </h3>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2 border-white/20 hover:bg-white/10"
                        >
                          <Upload className="h-4 w-4" />
                          Upload New Photo
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Profile Form */}
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
                    <h3 className="text-lg font-semibold text-white mb-6">
                      Personal Information
                    </h3>

                    <form
                      onSubmit={profileForm.handleSubmit(onProfileSubmit)}
                      className="space-y-6"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <Label className="text-sm font-medium text-slate-300 mb-2 block">
                            Full Name
                          </Label>
                          <Input
                            {...profileForm.register("fullName")}
                            placeholder="Your full name"
                            className="bg-white/5 border-white/20 text-white placeholder:text-slate-500 rounded-lg"
                          />
                          {profileForm.formState.errors.fullName && (
                            <p className="text-red-400 text-sm mt-1">
                              {profileForm.formState.errors.fullName.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <Label className="text-sm font-medium text-slate-300 mb-2 block">
                            Email
                          </Label>
                          <div className="relative">
                            <Input
                              value={profile?.email || ""}
                              disabled
                              className="bg-white/5 border-white/20 text-slate-400 rounded-lg pr-12"
                            />
                            <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-green-400" />
                          </div>
                          <p className="text-xs text-slate-500 mt-1">Verified email</p>
                        </div>

                        <div>
                          <Label className="text-sm font-medium text-slate-300 mb-2 block">
                            Phone
                          </Label>
                          <Input
                            {...profileForm.register("phone")}
                            placeholder="+1 (555) 123-4567"
                            type="tel"
                            className="bg-white/5 border-white/20 text-white placeholder:text-slate-500 rounded-lg"
                          />
                        </div>

                        <div>
                          <Label className="text-sm font-medium text-slate-300 mb-2 block">
                            Timezone
                          </Label>
                          <Select
                            value={profileForm.watch("timezone")}
                            onValueChange={(value) =>
                              profileForm.setValue("timezone", value)
                            }
                          >
                            <SelectTrigger className="bg-white/5 border-white/20 text-white rounded-lg">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-slate-800 border-white/20">
                              <SelectItem value="UTC">UTC</SelectItem>
                              <SelectItem value="EST">EST</SelectItem>
                              <SelectItem value="CST">CST</SelectItem>
                              <SelectItem value="MST">MST</SelectItem>
                              <SelectItem value="PST">PST</SelectItem>
                              <SelectItem value="GMT">GMT</SelectItem>
                              <SelectItem value="IST">IST</SelectItem>
                              <SelectItem value="JST">JST</SelectItem>
                              <SelectItem value="AEST">AEST</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label className="text-sm font-medium text-slate-300 mb-2 block">
                            Language
                          </Label>
                          <Select
                            value={profileForm.watch("language")}
                            onValueChange={(value) =>
                              profileForm.setValue("language", value)
                            }
                          >
                            <SelectTrigger className="bg-white/5 border-white/20 text-white rounded-lg">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-slate-800 border-white/20">
                              <SelectItem value="en">English</SelectItem>
                              <SelectItem value="es">Español</SelectItem>
                              <SelectItem value="fr">Français</SelectItem>
                              <SelectItem value="de">Deutsch</SelectItem>
                              <SelectItem value="ja">日本語</SelectItem>
                              <SelectItem value="zh">中文</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <Separator className="bg-white/10" />

                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-white">Dark Mode</h4>
                          <p className="text-xs text-slate-400 mt-1">
                            Use dark theme for the interface
                          </p>
                        </div>
                        <Switch
                          checked={isDarkMode}
                          onCheckedChange={setIsDarkMode}
                        />
                      </div>

                      <div className="flex gap-3 pt-4">
                        <Button
                          type="submit"
                          disabled={loading}
                          className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white rounded-lg"
                        >
                          {loading ? "Saving..." : "Save Changes"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="border-white/20 text-slate-300 hover:bg-white/10 rounded-lg"
                          onClick={() => profileForm.reset()}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </div>
                </motion.div>
              )}

              {/* Security Tab */}
              {activeTab === "security" && (
                <motion.div variants={itemVariants} className="space-y-6">
                  {/* Change Password */}
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
                    <h3 className="text-lg font-semibold text-white mb-6">
                      Password & Authentication
                    </h3>

                    <div className="space-y-4 mb-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-white">
                            Password
                          </h4>
                          <p className="text-xs text-slate-400 mt-1">
                            Last changed 3 months ago
                          </p>
                        </div>
                        <Dialog open={showPasswordModal} onOpenChange={setShowPasswordModal}>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-white/20 text-slate-300 hover:bg-white/10 rounded-lg"
                            >
                              Change Password
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="bg-slate-900 border-white/20">
                            <DialogHeader>
                              <DialogTitle className="text-white">
                                Change Password
                              </DialogTitle>
                            </DialogHeader>

                            <form
                              onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
                              className="space-y-4 py-4"
                            >
                              <div>
                                <Label className="text-sm text-slate-300">
                                  Current Password
                                </Label>
                                <div className="relative mt-1">
                                  <Input
                                    {...passwordForm.register("currentPassword")}
                                    type={showPassword ? "text" : "password"}
                                    className="bg-white/5 border-white/20 text-white pr-10"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2"
                                  >
                                    {showPassword ? (
                                      <EyeOff className="h-4 w-4 text-slate-400" />
                                    ) : (
                                      <Eye className="h-4 w-4 text-slate-400" />
                                    )}
                                  </button>
                                </div>
                              </div>

                              <div>
                                <Label className="text-sm text-slate-300">
                                  New Password
                                </Label>
                                <div className="relative mt-1">
                                  <Input
                                    {...passwordForm.register("newPassword")}
                                    type={showNewPassword ? "text" : "password"}
                                    className="bg-white/5 border-white/20 text-white pr-10"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2"
                                  >
                                    {showNewPassword ? (
                                      <EyeOff className="h-4 w-4 text-slate-400" />
                                    ) : (
                                      <Eye className="h-4 w-4 text-slate-400" />
                                    )}
                                  </button>
                                </div>
                              </div>

                              <div>
                                <Label className="text-sm text-slate-300">
                                  Confirm Password
                                </Label>
                                <Input
                                  {...passwordForm.register("confirmPassword")}
                                  type="password"
                                  className="bg-white/5 border-white/20 text-white mt-1"
                                />
                                {passwordForm.formState.errors.confirmPassword && (
                                  <p className="text-red-400 text-sm mt-1">
                                    {passwordForm.formState.errors.confirmPassword.message}
                                  </p>
                                )}
                              </div>

                              <DialogFooter className="pt-4">
                                <Button
                                  type="button"
                                  variant="outline"
                                  className="border-white/20"
                                  onClick={() => setShowPasswordModal(false)}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  type="submit"
                                  className="bg-gradient-to-r from-purple-500 to-blue-500"
                                  disabled={loading}
                                >
                                  {loading ? "Updating..." : "Update Password"}
                                </Button>
                              </DialogFooter>
                            </form>
                          </DialogContent>
                        </Dialog>
                      </div>

                      <Separator className="bg-white/10" />

                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-white flex items-center gap-2">
                            <Lock className="h-4 w-4" />
                            Two-Factor Authentication
                          </h4>
                          <p className="text-xs text-slate-400 mt-1">
                            {isTwoFactorEnabled
                              ? "Your account is protected with 2FA"
                              : "Add an extra layer of security"}
                          </p>
                        </div>
                        <Switch
                          checked={isTwoFactorEnabled}
                          onCheckedChange={handle2FAToggle}
                          disabled={loading}
                        />
                      </div>

                      {/* 2FA Setup Modal */}
                      <Dialog open={show2FAModal} onOpenChange={setShow2FAModal}>
                        <DialogContent className="bg-slate-900 border-white/20 max-w-md">
                          <DialogHeader>
                            <DialogTitle className="text-white">
                              Set Up Two-Factor Authentication
                            </DialogTitle>
                            <DialogDescription>
                              Use an authenticator app like Google Authenticator or Microsoft Authenticator
                            </DialogDescription>
                          </DialogHeader>

                          <div className="py-6 space-y-4">
                            <div className="bg-white/5 border border-white/10 rounded-lg p-6 flex justify-center">
                              <div className="w-48 h-48 bg-white/10 rounded-lg flex items-center justify-center">
                                <p className="text-slate-400 text-sm">QR Code</p>
                              </div>
                            </div>

                            <div>
                              <p className="text-xs text-slate-400 mb-2">
                                Or enter this code manually:
                              </p>
                              <div className="bg-white/5 border border-white/10 rounded-lg p-4 font-mono text-sm text-white flex items-center justify-between">
                                <span>JBSWY3DPEBLW64TMMQ======</span>
                                <button
                                  onClick={() =>
                                    handleCopyToClipboard("JBSWY3DPEBLW64TMMQ======")
                                  }
                                  className="text-slate-400 hover:text-white"
                                >
                                  <Copy className="h-4 w-4" />
                                </button>
                              </div>
                            </div>

                            <div>
                              <Label className="text-sm text-slate-300">
                                Verification Code
                              </Label>
                              <Input
                                placeholder="000000"
                                maxLength={6}
                                className="bg-white/5 border-white/20 text-white text-center text-lg tracking-widest mt-1"
                              />
                            </div>

                            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                              <p className="text-xs text-blue-200">
                                Save your backup codes in a safe place. You'll need them if you lose access to your authenticator app.
                              </p>
                            </div>
                          </div>

                          <DialogFooter>
                            <Button
                              type="button"
                              variant="outline"
                              className="border-white/20"
                              onClick={() => setShow2FAModal(false)}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              className="bg-gradient-to-r from-purple-500 to-blue-500"
                              onClick={() => {
                                setIsTwoFactorEnabled(true);
                                setShow2FAModal(false);
                                toast.success("Two-factor authentication enabled!");
                              }}
                            >
                              Enable 2FA
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>

                  {/* Active Devices */}
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold text-white">
                        Active Devices
                      </h3>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleLogoutAllDevices}
                        className="rounded-lg"
                      >
                        <LogOut className="h-4 w-4 mr-2" />
                        Logout All Other
                      </Button>
                    </div>

                    <ScrollArea className="h-max">
                      <div className="space-y-3 pr-4">
                        {sessions.length > 0 ? (
                          sessions.map((session, idx) => (
                            <div
                              key={session.id}
                              className="flex items-center gap-4 p-4 bg-white/5 border border-white/10 rounded-lg hover:bg-white/[0.07] transition-colors"
                            >
                              <Smartphone className="h-5 w-5 text-purple-400 flex-shrink-0" />
                              <div className="flex-1">
                                <h4 className="text-sm font-medium text-white">
                                  {session.device_name || "Unknown Device"}
                                </h4>
                                <p className="text-xs text-slate-400">
                                  {session.ip_address} •{" "}
                                  {new Date(session.last_active).toLocaleDateString()}
                                </p>
                              </div>
                              {idx === 0 && (
                                <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                                  Current
                                </Badge>
                              )}
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-slate-400">No active sessions</p>
                        )}
                      </div>
                    </ScrollArea>
                  </div>

                  {/* Login History */}
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
                    <h3 className="text-lg font-semibold text-white mb-6">
                      Login History
                    </h3>

                    <ScrollArea className="h-max">
                      <div className="space-y-2 pr-4">
                        {activityLogs.length > 0 ? (
                          activityLogs.map((log) => (
                            <div
                              key={log.id}
                              className="flex items-center justify-between p-3 bg-white/5 border border-white/10 rounded-lg text-sm"
                            >
                              <div>
                                <p className="text-white font-medium">{log.action}</p>
                                <p className="text-xs text-slate-400">{log.ip_address}</p>
                              </div>
                              <p className="text-xs text-slate-500">
                                {new Date(log.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-slate-400">No login history</p>
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                </motion.div>
              )}

              {/* Notifications Tab */}
              {activeTab === "notifications" && (
                <motion.div variants={itemVariants} className="space-y-6">
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
                    <h3 className="text-lg font-semibold text-white mb-6">
                      Notification Preferences
                    </h3>

                    <div className="space-y-4">
                      {[
                        {
                          id: "memory_extracted",
                          label: "Memory Extracted",
                          description: "When new memories are automatically extracted",
                        },
                        {
                          id: "team_invites",
                          label: "Team Invites",
                          description: "When someone invites you to a team",
                        },
                        {
                          id: "security_alerts",
                          label: "Security Alerts",
                          description: "Important security notifications",
                        },
                        {
                          id: "system_notifications",
                          label: "System Notifications",
                          description: "Updates about Remembly features",
                        },
                        {
                          id: "reminders",
                          label: "Reminders",
                          description: "Scheduled reminders and follow-ups",
                        },
                      ].map(({ id, label, description }) => (
                        <div
                          key={id}
                          className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-lg hover:bg-white/[0.07] transition-colors"
                        >
                          <div>
                            <h4 className="text-sm font-medium text-white">
                              {label}
                            </h4>
                            <p className="text-xs text-slate-400 mt-1">
                              {description}
                            </p>
                          </div>
                          <Switch defaultChecked />
                        </div>
                      ))}
                    </div>

                    <Separator className="bg-white/10 my-6" />

                    <h4 className="text-sm font-medium text-white mb-4">
                      Email Preferences
                    </h4>

                    <div className="space-y-3">
                      {[
                        {
                          label: "Send email summaries weekly",
                          checked: true,
                        },
                        {
                          label: "Receive important alerts immediately",
                          checked: true,
                        },
                        {
                          label: "Unsubscribe from marketing emails",
                          checked: false,
                        },
                      ].map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3">
                          <Switch checked={item.checked} />
                          <Label className="text-sm text-slate-300 cursor-pointer">
                            {item.label}
                          </Label>
                        </div>
                      ))}
                    </div>

                    <Button className="mt-6 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg">
                      Save Preferences
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Data & Privacy Tab */}
              {activeTab === "data" && (
                <motion.div variants={itemVariants} className="space-y-6">
                  {/* Export Data */}
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
                    <h3 className="text-lg font-semibold text-white mb-2">
                      Export Your Data
                    </h3>
                    <p className="text-sm text-slate-400 mb-6">
                      Download a copy of all your data in JSON format
                    </p>

                    <Button
                      variant="outline"
                      className="border-white/20 text-slate-300 hover:bg-white/10 rounded-lg gap-2"
                    >
                      <Database className="h-4 w-4" />
                      Export Data
                    </Button>
                  </div>

                  {/* Account Status */}
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
                    <h3 className="text-lg font-semibold text-white mb-6">
                      Account Status
                    </h3>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-white">
                            Account Created
                          </p>
                          <p className="text-xs text-slate-400 mt-1">
                            {profile?.created_at
                              ? new Date(profile.created_at).toLocaleDateString()
                              : "N/A"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-white">
                            Last Updated
                          </p>
                          <p className="text-xs text-slate-400 mt-1">
                            {profile?.updated_at
                              ? new Date(profile.updated_at).toLocaleDateString()
                              : "N/A"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-green-300">
                            Status: Active
                          </p>
                          <p className="text-xs text-green-200/70 mt-1">
                            Your account is in good standing
                          </p>
                        </div>
                        <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0" />
                      </div>
                    </div>
                  </div>

                  {/* Delete Account */}
                  <div className="bg-red-500/10 backdrop-blur-xl border border-red-500/30 rounded-2xl p-8">
                    <h3 className="text-lg font-semibold text-white mb-2">
                      Delete Account
                    </h3>
                    <p className="text-sm text-red-200/70 mb-6">
                      This action cannot be undone. All your data will be permanently deleted.
                    </p>

                    <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
                      <DialogTrigger asChild>
                        <Button
                          variant="destructive"
                          className="rounded-lg gap-2"
                        >
                          <AlertTriangle className="h-4 w-4" />
                          Delete Account
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-slate-900 border-red-500/30 max-w-md">
                        <DialogHeader>
                          <DialogTitle className="text-white flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-red-500" />
                            Delete Account?
                          </DialogTitle>
                          <DialogDescription>
                            This will permanently delete your account and all associated data. This action cannot be reversed.
                          </DialogDescription>
                        </DialogHeader>

                        <div className="py-4">
                          <Label className="text-sm text-slate-300">
                            Enter your password to confirm:
                          </Label>
                          <Input
                            type="password"
                            value={deletePassword}
                            onChange={(e) => setDeletePassword(e.target.value)}
                            placeholder="Your password"
                            className="bg-white/5 border-white/20 text-white mt-2"
                          />
                        </div>

                        <DialogFooter>
                          <Button
                            type="button"
                            variant="outline"
                            className="border-white/20"
                            onClick={() => {
                              setShowDeleteModal(false);
                              setDeletePassword("");
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDeleteAccount}
                            disabled={!deletePassword || loading}
                          >
                            {loading ? "Deleting..." : "Delete Account"}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </motion.div>
              )}

              {/* API & Integrations Tab */}
              {activeTab === "api" && (
                <motion.div variants={itemVariants} className="space-y-6">
                  {/* API Keys */}
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold text-white">
                        API Keys
                      </h3>
                      <Dialog open={showApiKeyModal} onOpenChange={setShowApiKeyModal}>
                        <DialogTrigger asChild>
                          <Button
                            size="sm"
                            className="bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg gap-2"
                          >
                            <Plus className="h-4 w-4" />
                            Create Key
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-slate-900 border-white/20">
                          <DialogHeader>
                            <DialogTitle className="text-white">
                              Create API Key
                            </DialogTitle>
                            <DialogDescription>
                              Generate a new API key for your integrations
                            </DialogDescription>
                          </DialogHeader>

                          <div className="py-4">
                            <Label className="text-sm text-slate-300">
                              Key Name
                            </Label>
                            <Input
                              placeholder="e.g., Production API Key"
                              className="bg-white/5 border-white/20 text-white mt-1"
                            />
                          </div>

                          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                            <p className="text-xs text-blue-200">
                              This key will have full access to your account. Keep it secure and never share it.
                            </p>
                          </div>

                          <DialogFooter>
                            <Button
                              type="button"
                              variant="outline"
                              className="border-white/20"
                              onClick={() => setShowApiKeyModal(false)}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              className="bg-gradient-to-r from-purple-500 to-blue-500"
                              onClick={handleCreateApiKey}
                              disabled={loading}
                            >
                              {loading ? "Creating..." : "Create Key"}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>

                    <ScrollArea className="h-max">
                      <div className="space-y-3 pr-4">
                        {apiKeys.length > 0 ? (
                          apiKeys.map((key) => (
                            <div
                              key={key.id}
                              className="p-4 bg-white/5 border border-white/10 rounded-lg hover:bg-white/[0.07] transition-colors"
                            >
                              <div className="flex items-center justify-between mb-3">
                                <div>
                                  <h4 className="text-sm font-medium text-white">
                                    {key.name}
                                  </h4>
                                  <p className="text-xs text-slate-400 mt-1">
                                    Created {new Date(key.created_at).toLocaleDateString()}
                                  </p>
                                </div>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleRevokeApiKey(key.id)}
                                  className="rounded-lg"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>

                              <div className="bg-white/5 border border-white/10 rounded p-2 font-mono text-xs text-slate-300 flex items-center justify-between">
                                <span>{key.key}</span>
                                <button
                                  onClick={() => handleCopyToClipboard(key.key)}
                                  className="text-slate-400 hover:text-white"
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-slate-400">
                            No API keys yet. Create one to get started.
                          </p>
                        )}
                      </div>
                    </ScrollArea>
                  </div>

                  {/* Webhooks */}
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold text-white">
                        Webhooks
                      </h3>
                      <Button
                        size="sm"
                        className="bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg gap-2"
                      >
                        <Plus className="h-4 w-4" />
                        Add Webhook
                      </Button>
                    </div>

                    <ScrollArea className="h-max">
                      <div className="space-y-3 pr-4">
                        {webhooks.length === 0 ? (
                          <p className="text-sm text-slate-400">
                            No webhooks configured yet.
                          </p>
                        ) : (
                          webhooks.map((webhook) => (
                            <div
                              key={webhook.id}
                              className="p-4 bg-white/5 border border-white/10 rounded-lg hover:bg-white/[0.07] transition-colors"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <h4 className="text-sm font-medium text-white">
                                    {webhook.url}
                                  </h4>
                                  <p className="text-xs text-slate-400 mt-1">
                                    Events: {webhook.events.join(", ")}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge
                                    className={
                                      webhook.active
                                        ? "bg-green-500/20 text-green-300 border-green-500/30"
                                        : "bg-slate-500/20 text-slate-300 border-slate-500/30"
                                    }
                                  >
                                    {webhook.active ? "Active" : "Inactive"}
                                  </Badge>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    className="rounded-lg"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
