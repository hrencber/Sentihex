"use client";

import { useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Mail,
  Server,
  KeyRound,
  Send,
  Loader2,
  CheckCircle2,
  XCircle,
  Trash2,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { toast } from "sonner";
import {
  saveCompanySmtpConfig,
  toggleCompanySmtp,
  deleteCompanySmtpConfig,
} from "@/lib/actions/company-smtp";

type SmtpData = {
  host: string;
  port: number;
  username: string;
  encryption: string;
  authMethod: string;
  fromName: string | null;
  fromEmail: string;
  enabled: boolean;
  testedAt: string | null;
  testResult: string | null;
  hasPassword: boolean;
};

const ENCRYPTION_OPTIONS = [
  { value: "TLS", label: "TLS (587)" },
  { value: "SSL", label: "SSL (465)" },
  { value: "STARTTLS", label: "STARTTLS (587)" },
] as const;

export default function SmtpSettingsForm({
  companyId,
  companyName,
  initialData,
  lang,
  sessionEmail,
}: {
  companyId: string;
  companyName: string;
  initialData: SmtpData | null;
  lang: "TR" | "EN";
  sessionEmail: string;
}) {
  const isEN = lang === "EN";

  // Form state
  const [host, setHost] = useState(initialData?.host ?? "");
  const [port, setPort] = useState(String(initialData?.port ?? 587));
  const [username, setUsername] = useState(initialData?.username ?? "");
  const [password, setPassword] = useState("");
  const [encryption, setEncryption] = useState(initialData?.encryption ?? "TLS");
  const [fromName, setFromName] = useState(initialData?.fromName ?? "");
  const [fromEmail, setFromEmail] = useState(initialData?.fromEmail ?? "");
  const [enabled, setEnabled] = useState(initialData?.enabled ?? false);
  const [testEmail, setTestEmail] = useState(sessionEmail);

  // UI state
  const [isTesting, startTestTransition] = useTransition();
  const [testStatus, setTestStatus] = useState<"idle" | "success" | "error">("idle");
  const [testMessage, setTestMessage] = useState("");
  const [isSaving, startSaveTransition] = useTransition();
  const [isToggling, startToggleTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();

  // Status display
  const testedAt = initialData?.testedAt
    ? new Date(initialData.testedAt).toLocaleString(isEN ? "en-US" : "tr-TR")
    : null;
  const testPassed = initialData?.testResult === "ok";

  // Default port follows encryption type; user can override freely.
  const defaultPort = encryption === "SSL" ? "465" : "587";

  // --- Save handler ---
  async function handleSave() {
    startSaveTransition(async () => {
      const result = await saveCompanySmtpConfig(companyId, {
        host: host.trim(),
        port: parseInt(port) || 587,
        username: username.trim(),
        password: password.trim() || undefined,
        encryption: encryption as "TLS" | "SSL" | "STARTTLS",
        authMethod: "PASSWORD",
        fromName: fromName.trim() || null,
        fromEmail: fromEmail.trim(),
        enabled,
      });

      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(isEN ? "Settings saved successfully" : "Ayarlar başarıyla kaydedildi");
        setPassword(""); // Clear password field after save
      }
    });
  }

  // --- Test handler ---
  async function handleTest() {
    setTestStatus("idle");
    setTestMessage("");
    startTestTransition(async () => {
      const res = await fetch("/api/admin/company-smtp/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, testEmailAddress: testEmail }),
      });
      const data = await res.json();

      if (data.error) {
        setTestStatus("error");
        setTestMessage(data.error);
        toast.error(isEN ? "Connection test failed" : "Bağlantı testi başarısız");
      } else {
        setTestStatus("success");
        setTestMessage(isEN ? "Test email sent successfully!" : "Test e-postası başarıyla gönderildi!");
        toast.success(isEN ? "SMTP connection verified" : "SMTP bağlantısı doğrulandı");
      }
    });
  }

  // --- Toggle handler ---
  async function handleToggle() {
    startToggleTransition(async () => {
      const result = await toggleCompanySmtp(companyId, !enabled);
      if (result.error) {
        toast.error(result.error);
      } else {
        setEnabled(!enabled);
        toast.success(
          !enabled
            ? isEN ? "SMTP enabled" : "SMTP etkinleştirildi"
            : isEN ? "SMTP disabled" : "SMTP devre dışı bırakıldı"
        );
      }
    });
  }

  // --- Delete handler ---
  async function handleDelete() {
    const confirmMsg = isEN
      ? `Delete SMTP configuration for ${companyName}? This cannot be undone.`
      : `${companyName} için SMTP yapılandırması silinsin mi? Bu işlem geri alınamaz.`;
    if (!confirm(confirmMsg)) return;

    startDeleteTransition(async () => {
      const result = await deleteCompanySmtpConfig(companyId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(isEN ? "SMTP configuration deleted" : "SMTP yapılandırması silindi");
        // Reset form
        setHost("");
        setPort("587");
        setUsername("");
        setPassword("");
        setEncryption("TLS");
        setFromName("");
        setFromEmail("");
        setEnabled(false);
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Status Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100">
              <Mail className="h-5 w-5 text-slate-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {isEN ? "Email Delivery Status" : "E-posta Gönderim Durumu"}
              </p>
              <p className="text-xs text-slate-500">
                {isEN ? "Company SMTP configuration" : "Şirket SMTP yapılandırması"}
              </p>
            </div>
          </div>
          <button
            onClick={handleToggle}
            disabled={isToggling}
            className="flex items-center gap-2 text-sm font-medium"
          >
            {isToggling ? (
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
            ) : enabled ? (
              <ToggleRight className="h-6 w-6 text-green-600" />
            ) : (
              <ToggleLeft className="h-6 w-6 text-slate-400" />
            )}
            <span className={enabled ? "text-green-700" : "text-slate-500"}>
              {enabled ? (isEN ? "Enabled" : "Etkin") : (isEN ? "Disabled" : "Devre Dışı")}
            </span>
          </button>
        </div>

        {/* Test status */}
        {testedAt && (
          <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex items-center gap-2 text-sm">
            {testPassed ? (
              <CheckCircle2 className="h-4 w-4 text-green-600" />
            ) : (
              <XCircle className="h-4 w-4 text-red-500" />
            )}
            <span className="text-slate-600">
              {isEN ? "Last tested:" : "Son test:"} {testedAt}
            </span>
            {!testPassed && initialData?.testResult && (
              <span className="text-red-500 text-xs ml-2 truncate max-w-[300px]">
                {initialData.testResult}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Sender Identity */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
            <Mail className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {isEN ? "Sender Identity" : "Gönderen Kimliği"}
            </p>
            <p className="text-xs text-slate-500">
              {isEN ? "How your emails will appear" : "E-postalarınız nasıl görünecek"}
            </p>
          </div>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <Label className="text-sm font-medium text-slate-700">
              {isEN ? "From Name" : "Gönderen Adı"}
            </Label>
            <Input
              value={fromName}
              onChange={(e) => setFromName(e.target.value)}
              placeholder={isEN ? "e.g. Acme Security" : "ör. Acme Güvenlik"}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label className="text-sm font-medium text-slate-700">
              {isEN ? "From Email" : "Gönderen E-postası"} *
            </Label>
            <Input
              value={fromEmail}
              onChange={(e) => setFromEmail(e.target.value)}
              placeholder="noreply@company.com"
              type="email"
              required
              className="mt-1.5"
            />
          </div>
        </div>
      </div>

      {/* SMTP Server */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
            <Server className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {isEN ? "SMTP Server" : "SMTP Sunucusu"}
            </p>
            <p className="text-xs text-slate-500">
              {isEN ? "Outgoing mail server settings" : "Giden posta sunucusu ayarları"}
            </p>
          </div>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-slate-700">
                {isEN ? "Host" : "Sunucu"} *
              </Label>
              <Input
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="smtp.company.com"
                required
                className="mt-1.5"
              />
            </div>
            <div>
              <Label className="text-sm font-medium text-slate-700">
                {isEN ? "Port" : "Port"} *
              </Label>
              <Input
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder={defaultPort}
                type="number"
                required
                className="mt-1.5"
              />
            </div>
          </div>
          <div>
            <Label className="text-sm font-medium text-slate-700">
              {isEN ? "Encryption" : "Şifreleme"}
            </Label>
            <div className="flex gap-3 mt-1.5">
              {ENCRYPTION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setEncryption(opt.value)}
                  className={`flex-1 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                    encryption === opt.value
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Authentication */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
            <KeyRound className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {isEN ? "Authentication" : "Kimlik Doğrulama"}
            </p>
            <p className="text-xs text-slate-500">
              {isEN ? "SMTP login credentials" : "SMTP giriş bilgileri"}
            </p>
          </div>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <Label className="text-sm font-medium text-slate-700">
              {isEN ? "Username" : "Kullanıcı Adı"} *
            </Label>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={isEN ? "SMTP username" : "SMTP kullanıcı adı"}
              required
              className="mt-1.5"
            />
          </div>
          <div>
            <Label className="text-sm font-medium text-slate-700">
              {isEN ? "Password" : "Şifre"} {initialData?.hasPassword ? `(${isEN ? "saved" : "kaydedildi"})` : "*"}
            </Label>
            <Input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                initialData?.hasPassword
                  ? isEN ? "Enter new password to change" : "Değiştirmek için yeni şifre girin"
                  : isEN ? "SMTP password" : "SMTP şifresi"
              }
              type="password"
              className="mt-1.5"
            />
          </div>
        </div>
      </div>

      {/* Test Connection */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-100">
            <Send className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {isEN ? "Test Connection" : "Bağlantıyı Test Et"}
            </p>
            <p className="text-xs text-slate-500">
              {isEN
                ? "Verify settings by sending a test email"
                : "Test e-postası göndererek ayarları doğrulayın"}
            </p>
          </div>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <Label className="text-sm font-medium text-slate-700">
              {isEN ? "Test email address" : "Test e-posta adresi"}
            </Label>
            <div className="flex gap-3 mt-1.5">
              <Input
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="you@company.com"
                type="email"
                className="flex-1"
              />
              <Button
                type="button"
                onClick={handleTest}
                disabled={isTesting || !host.trim() || !fromEmail.trim()}
                variant="outline"
                className="shrink-0"
              >
                {isTesting ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                {isEN ? "Send Test" : "Test Gönder"}
              </Button>
            </div>
          </div>

          {testStatus === "success" && (
            <div className="flex items-center gap-2 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {testMessage}
            </div>
          )}
          {testStatus === "error" && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              <XCircle className="h-4 w-4 shrink-0" />
              {testMessage}
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <Button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting || !initialData}
          variant="outline"
          className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
        >
          {isDeleting ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <Trash2 className="h-4 w-4 mr-2" />
          )}
          {isEN ? "Delete Config" : "Yapılandırmayı Sil"}
        </Button>

        <Button
          type="button"
          onClick={handleSave}
          disabled={isSaving || !host.trim() || !fromEmail.trim()}
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          {isEN ? "Save Settings" : "Ayarları Kaydet"}
        </Button>
      </div>

      {/* Fallback notice */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 px-5 py-4 text-sm text-slate-600">
        <p>
          {isEN
            ? "When company SMTP is disabled or fails, emails are sent using the platform\u2019s default SMTP."
            : "Şirket SMTP devre dışı kaldığında veya başarısız olduğunda, e-postalar platformun varsayılan SMTP\u2019si kullanılarak gönderilir."}
        </p>
      </div>
    </div>
  );
}
