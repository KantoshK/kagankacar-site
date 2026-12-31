"use client";

import React, { useState } from "react";
import { Check, Copy, KeyRound, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import type { Locale } from "@/lib/i18n";

interface SetupPayload {
  secret: string;
  formattedSecret: string;
  qrDataUrl: string;
  issuer: string;
  account: string;
}

const COPY: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    statusActive: string;
    statusInactive: string;
    activeDesc: string;
    inactiveDesc: string;
    generateBtn: string;
    rotateBtn: string;
    generating: string;
    step1Title: string;
    step1Desc: string;
    manualKeyLabel: string;
    copy: string;
    copied: string;
    step2Title: string;
    step2Desc: string;
    codePlaceholder: string;
    verifyBtn: string;
    verifying: string;
    verifiedOk: string;
    step3Title: string;
    step3Desc: string;
    envNameLabel: string;
    envValueLabel: string;
    step3List: [string, string, string];
    recoveryTitle: string;
    recoveryDesc: string;
    regenerateNote: string;
  }
> = {
  en: {
    title: "2-Step Verification (Google Authenticator)",
    subtitle: "Protect your admin panel with a 6-digit code from Google Authenticator or any TOTP app.",
    statusActive: "Active",
    statusInactive: "Not enabled",
    activeDesc: "Every admin sign-in currently requires your password plus a 6-digit authenticator code.",
    inactiveDesc: "Admin sign-in currently uses password only. Follow the steps below to enable Google Authenticator.",
    generateBtn: "Set up Google Authenticator",
    rotateBtn: "Generate new key",
    generating: "Generating...",
    step1Title: "1. Scan QR code in Google Authenticator",
    step1Desc: "Open Google Authenticator on your phone, tap +, choose 'Scan a QR code', and scan below.",
    manualKeyLabel: "Or enter this setup key manually",
    copy: "Copy",
    copied: "Copied",
    step2Title: "2. Test the 6-digit code",
    step2Desc: "Enter the 6-digit code shown in Google Authenticator to confirm the key is linked properly.",
    codePlaceholder: "000000",
    verifyBtn: "Verify code",
    verifying: "Checking...",
    verifiedOk: "Code verified! Your Google Authenticator app is synced correctly.",
    step3Title: "3. Activate in Vercel",
    step3Desc: "Because this site has no database and the repository is public, save the secret in Vercel Environment Variables:",
    envNameLabel: "Variable name",
    envValueLabel: "Variable value",
    step3List: [
      "Open Vercel -> Project -> Settings -> Environment Variables.",
      "Add ADMIN_TOTP_SECRET with the copied value above (Production / Preview / Development).",
      "Redeploy your latest deployment. 2FA will be required on the next sign-in.",
    ],
    recoveryTitle: "Lost phone / recovery",
    recoveryDesc: "If you lose access to your phone, remove or update ADMIN_TOTP_SECRET in Vercel Environment Variables and redeploy.",
    regenerateNote: "Generating a new key does not disable your current active key until you update ADMIN_TOTP_SECRET in Vercel and redeploy.",
  },
  tr: {
    title: "2 Aşamalı Doğrulama (Google Authenticator)",
    subtitle: "Yönetim paneline girişi Google Authenticator uygulamasındaki 6 haneli tek kullanımlık kodla koru.",
    statusActive: "Aktif",
    statusInactive: "Kapalı",
    activeDesc: "Şu anda admin girişinde şifreye ek olarak 6 haneli Google Authenticator kodu zorunlu.",
    inactiveDesc: "Şu anda sadece şifre ile giriş yapılıyor. Google Authenticator bağlamak için aşağıdaki adımları izle.",
    generateBtn: "Google Authenticator Kur",
    rotateBtn: "Yeni Anahtar Oluştur",
    generating: "Oluşturuluyor...",
    step1Title: "1. Google Authenticator ile QR kodu okut",
    step1Desc: "Telefonunda Google Authenticator uygulamasını aç, '+' butonuna bas, 'QR kodu tara' seç ve bu kodu okut.",
    manualKeyLabel: "Veya kurulum anahtarını elle gir",
    copy: "Kopyala",
    copied: "Kopyalandı",
    step2Title: "2. 6 haneli kodu test et",
    step2Desc: "Vercel'e eklemeden önce bağlantının doğru çalıştığını doğrulamak için uygulamadaki 6 haneli kodu gir.",
    codePlaceholder: "000000",
    verifyBtn: "Kodu Doğrula",
    verifying: "Kontrol ediliyor...",
    verifiedOk: "Kod doğrulandı! Google Authenticator doğru şekilde eşleşti.",
    step3Title: "3. Vercel'de Aktif Et",
    step3Desc: "Repo herkese açık olduğu için bu anahtar kodda tutulmaz; Vercel Environment Variables kısmına eklenir:",
    envNameLabel: "Değişken adı",
    envValueLabel: "Değişken değeri",
    step3List: [
      "Vercel -> Projen -> Settings -> Environment Variables bölümünü aç.",
      "Değişken adı olarak ADMIN_TOTP_SECRET, değer olarak yukarıdaki anahtarı yapıştırıp kaydet.",
      "Deployments sekmesinden son sürümü Redeploy et. Sonraki girişte 2FA otomatik olarak aktif olur.",
    ],
    recoveryTitle: "Telefon kaybolursa / kurtarma",
    recoveryDesc: "Telefonuna erişemezsen Vercel Environment Variables içinden ADMIN_TOTP_SECRET değişkenini silip Redeploy ederek 2FA'yı kapatabilirsin.",
    regenerateNote: "Yeni anahtar üretmek, Vercel'deki ADMIN_TOTP_SECRET değerini güncelleyip Redeploy edene kadar mevcut aktif anahtarını bozmaz.",
  },
  de: {
    title: "Zweistufige Bestätigung (Google Authenticator)",
    subtitle: "Schütze den Admin-Bereich mit einem 6-stelligen Code aus Google Authenticator oder jeder TOTP-App.",
    statusActive: "Aktiv",
    statusInactive: "Deaktiviert",
    activeDesc: "Jede Admin-Anmeldung erfordert derzeit dein Passwort plus einen 6-stelligen Authenticator-Code.",
    inactiveDesc: "Der Admin-Login nutzt derzeit nur ein Passwort. Folge den Schritten unten, um Google Authenticator einzurichten.",
    generateBtn: "Google Authenticator einrichten",
    rotateBtn: "Neuen Schlüssel erstellen",
    generating: "Wird erstellt...",
    step1Title: "1. QR-Code in Google Authenticator scannen",
    step1Desc: "Öffne Google Authenticator, tippe auf '+', wähle 'QR-Code scannen' und scanne den Code unten.",
    manualKeyLabel: "Oder Einrichtungsschlüssel manuell eingeben",
    copy: "Kopieren",
    copied: "Kopiert",
    step2Title: "2. 6-stelligen Code testen",
    step2Desc: "Gib den 6-stelligen Code aus Google Authenticator ein, um die Verknüpfung vorab zu prüfen.",
    codePlaceholder: "000000",
    verifyBtn: "Code prüfen",
    verifying: "Wird geprüft...",
    verifiedOk: "Code bestätigt! Google Authenticator ist korrekt verknüpft.",
    step3Title: "3. In Vercel aktivieren",
    step3Desc: "Da das Repository öffentlich ist, wird der Schlüssel sicher in den Vercel Environment Variables gespeichert:",
    envNameLabel: "Variablenname",
    envValueLabel: "Variablenwert",
    step3List: [
      "Öffne Vercel -> Projekt -> Settings -> Environment Variables.",
      "Füge ADMIN_TOTP_SECRET mit dem kopierten Schlüssel oben hinzu.",
      "Starte unter Deployments ein Redeploy. Danach ist 2FA beim nächsten Login aktiv.",
    ],
    recoveryTitle: "Wiederherstellung bei Verlust",
    recoveryDesc: "Falls du dein Handy verlierst, entferne oder ändere ADMIN_TOTP_SECRET in Vercel und führe ein Redeploy aus.",
    regenerateNote: "Ein neuer Schlüssel deaktiviert deinen aktuellen Schlüssel erst, wenn du ADMIN_TOTP_SECRET in Vercel aktualisierst und neu deployst.",
  },
};

export default function SecurityTab({ twoFactorEnabled }: { twoFactorEnabled: boolean }) {
  const { locale } = useLanguage();
  const c = COPY[locale];

  const [setup, setSetup] = useState<SetupPayload | null>(null);
  const [generating, setGenerating] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const [testCode, setTestCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [copiedKey, setCopiedKey] = useState<"name" | "value" | "manual" | null>(null);

  const copyText = async (text: string, which: "name" | "value" | "manual") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(which);
      setTimeout(() => setCopiedKey((prev) => (prev === which ? null : prev)), 2000);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setSetupError(null);
    setVerifyError(null);
    setVerified(false);
    setTestCode("");
    try {
      const res = await fetch("/api/admin/2fa/setup", {
        method: "POST",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.secret || !data?.qrDataUrl) {
        setSetupError(data?.error || "Failed to generate 2FA setup");
        return;
      }
      setSetup(data as SetupPayload);
    } catch (err: unknown) {
      setSetupError(err instanceof Error ? err.message : "Connection error");
    } finally {
      setGenerating(false);
    }
  };

  const handleVerifySetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setup || testCode.length !== 6) return;
    setVerifying(true);
    setVerifyError(null);
    try {
      const res = await fetch("/api/admin/2fa/verify-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: testCode }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.valid) {
        setVerifyError(data?.error || "Verification failed");
        return;
      }
      setVerified(true);
      setTestCode("");
    } catch (err: unknown) {
      setVerifyError(err instanceof Error ? err.message : "Connection error");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Status Overview Card */}
      <div className="rounded-xl border border-line p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              {twoFactorEnabled ? (
                <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-500" />
              ) : (
                <ShieldAlert className="h-5 w-5 shrink-0 text-amber-500" />
              )}
              <h2 className="text-base font-medium text-fg">{c.title}</h2>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  twoFactorEnabled
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300"
                }`}
              >
                {twoFactorEnabled ? c.statusActive : c.statusInactive}
              </span>
            </div>
            <p className="text-sm text-muted">{c.subtitle}</p>
            <p className="text-xs text-muted">
              {twoFactorEnabled ? c.activeDesc : c.inactiveDesc}
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-line px-3.5 py-2 text-sm font-medium text-fg transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            {setup ? <RefreshCw className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
            <span>
              {generating ? c.generating : twoFactorEnabled || setup ? c.rotateBtn : c.generateBtn}
            </span>
          </button>
        </div>

        {twoFactorEnabled && (
          <p className="mt-3 border-t border-line pt-3 text-xs text-muted">{c.regenerateNote}</p>
        )}

        {setupError && (
          <p className="mt-3 text-xs text-rose-500" role="alert">
            {setupError}
          </p>
        )}
      </div>

      {/* Interactive Setup Wizard */}
      {setup && (
        <div className="space-y-4">
          {/* Step 1: QR Code + Manual Secret */}
          <div className="rounded-xl border border-line p-4 sm:p-5">
            <h3 className="text-sm font-medium text-fg">{c.step1Title}</h3>
            <p className="mt-1 text-xs text-muted">{c.step1Desc}</p>

            <div className="mt-4 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="shrink-0 rounded-xl border border-line bg-white p-3 shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={setup.qrDataUrl}
                  alt="Google Authenticator QR Code"
                  width={184}
                  height={184}
                  className="block h-[184px] w-[184px]"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-2.5">
                <p className="text-xs font-medium text-muted">{c.manualKeyLabel}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="break-all rounded-lg border border-line bg-bg px-3 py-2 font-mono text-xs text-fg sm:text-sm">
                    {setup.formattedSecret}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(setup.secret, "manual")}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line px-2.5 py-2 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    {copiedKey === "manual" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey === "manual" ? c.copied : c.copy}</span>
                  </button>
                </div>
                <p className="font-mono text-[11px] text-muted">
                  {setup.issuer} · {setup.account} · SHA1 · 6 digits · 30s
                </p>
              </div>
            </div>
          </div>

          {/* Step 2: Live Code Test */}
          <div className="rounded-xl border border-line p-4 sm:p-5">
            <h3 className="text-sm font-medium text-fg">{c.step2Title}</h3>
            <p className="mt-1 text-xs text-muted">{c.step2Desc}</p>

            {verified ? (
              <div
                role="status"
                className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
              >
                <Check className="h-4 w-4 shrink-0" />
                <span>{c.verifiedOk}</span>
              </div>
            ) : (
              <form onSubmit={handleVerifySetup} className="mt-3 flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={testCode}
                  onChange={(e) => {
                    setTestCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setVerifyError(null);
                  }}
                  placeholder={c.codePlaceholder}
                  className="w-36 rounded-lg border border-line bg-bg px-3 py-2 text-center font-mono text-base tracking-[0.25em] text-fg focus:border-accent focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={verifying || testCode.length !== 6}
                  className="cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {verifying ? c.verifying : c.verifyBtn}
                </button>
              </form>
            )}

            {verifyError && (
              <p className="mt-2 text-xs text-rose-500" role="alert">
                {verifyError}
              </p>
            )}
          </div>

          {/* Step 3: Vercel Activation Instructions */}
          <div
            className={`rounded-xl border p-4 sm:p-5 ${
              verified ? "border-emerald-500/50" : "border-line"
            }`}
          >
            <h3 className="text-sm font-medium text-fg">{c.step3Title}</h3>
            <p className="mt-1 text-xs text-muted">{c.step3Desc}</p>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <span className="block text-[11px] text-muted">{c.envNameLabel}</span>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-md border border-line bg-bg px-2.5 py-1.5 font-mono text-xs text-fg">
                    ADMIN_TOTP_SECRET
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText("ADMIN_TOTP_SECRET", "name")}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-line px-2 py-1.5 text-xs text-muted hover:border-accent hover:text-accent"
                  >
                    {copiedKey === "name" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey === "name" ? c.copied : c.copy}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-[11px] text-muted">{c.envValueLabel}</span>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-md border border-line bg-bg px-2.5 py-1.5 font-mono text-xs text-fg">
                    {setup.secret}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(setup.secret, "value")}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-line px-2 py-1.5 text-xs text-muted hover:border-accent hover:text-accent"
                  >
                    {copiedKey === "value" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey === "value" ? c.copied : c.copy}</span>
                  </button>
                </div>
              </div>
            </div>

            <ol className="mt-4 list-decimal space-y-1.5 pl-4 text-xs text-muted">
              {c.step3List.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* Recovery Note */}
      <div className="rounded-xl border border-line p-4 text-xs text-muted">
        <span className="font-medium text-fg">{c.recoveryTitle}: </span>
        {c.recoveryDesc}
      </div>
    </div>
  );
}
