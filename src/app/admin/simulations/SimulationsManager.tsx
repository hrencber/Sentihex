"use client";

import { useState, useActionState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Loader2, Send, Trash2, Eye, MousePointerClick, KeyRound, X } from "lucide-react";
import { toast } from "sonner";
import ConfirmationDialog from "@/components/ui/confirmation-dialog";
import { createSimCampaign, sendSimCampaign, deleteSimCampaign } from "@/lib/actions/simulations";
import { SIM_TEMPLATES } from "@/lib/sim-templates";

type CompanyOption = { id: string; name: string };
type Campaign = {
  id: string;
  name: string;
  companyName: string;
  status: string;
  total: number;
  sent: number;
  opened: number;
  clicked: number;
  submitted: number;
};

const L = {
  TR: {
    count: (n: number) => `${n} simülasyon`,
    add: "Yeni Simülasyon",
    newTitle: "Yeni Simülasyon Testi",
    template: "Hazır şablon",
    templatePlaceholder: "Şablon seçin (opsiyonel)…",
    templateHint: "Bir şablon seçtiğinizde konu, gönderen ve içerik otomatik doldurulur; sonra düzenleyebilirsiniz.",
    name: "Simülasyon adı",
    company: "Hedef şirket",
    companyPlaceholder: "Şirket seçin…",
    from: "Gönderen (opsiyonel)",
    fromHint: "örn. IT Destek <support@sirket-tr.com>",
    systemSmtp: "noreply@sentihex.com üzerinden gönder",
    systemSmtpHint: "İşaretlenirse şirketin SMTP'si yerine sistem adresinden (bildirim mailleri gibi) gönderilir.",
    subject: "E-posta konusu",
    body: "E-posta içeriği (HTML)",
    bodyHint: "{{link}} yer tutucusunu sahte linkin geleceği yere koyun. Koymazsanız sona otomatik eklenir.",
    preview: "Önizle",
    previewTitle: "E-posta Önizleme",
    previewNote: "Alıcının gelen kutusunda görüneceği şekilde",
    previewEmpty: "Önizlenecek içerik yok.",
    previewTo: "Kime",
    previewYou: "siz",
    previewNow: "şimdi",
    close: "Kapat",
    save: "Oluştur",
    cancel: "İptal",
    empty: "Henüz simülasyon yok. İlk testi oluşturun.",
    draft: "Taslak",
    sent: "Gönderildi",
    send: "Gönder",
    sendTitle: "Simülasyonu Gönder",
    sendConfirm: (n: number) => `${n} çalışana gerçek phishing testi e-postası gönderilecek. Devam?`,
    detail: "Detay",
    delete: "Sil",
    deleteTitle: "Simülasyonu Sil",
    deleteConfirm: (name: string) => `"${name}" simülasyonu ve tüm sonuçları silinecek. Emin misiniz?`,
    cols: ["Simülasyon", "Şirket", "Durum", "Gönderildi", "Açıldı", "Tıklandı", "Form", ""],
  },
  EN: {
    count: (n: number) => `${n} simulations`,
    add: "New Simulation",
    newTitle: "New Simulation Test",
    template: "Ready-made template",
    templatePlaceholder: "Choose a template (optional)…",
    templateHint: "Selecting a template auto-fills the subject, sender and body; you can edit them afterward.",
    name: "Simulation name",
    company: "Target company",
    companyPlaceholder: "Select a company…",
    from: "Sender (optional)",
    fromHint: "e.g. IT Support <support@company.com>",
    systemSmtp: "Send from noreply@sentihex.com",
    systemSmtpHint: "If checked, the email is sent from the system address (like notification emails) instead of the company's SMTP.",
    subject: "Email subject",
    body: "Email body (HTML)",
    bodyHint: "Put the {{link}} placeholder where the fake link should go. If omitted, it is appended at the end.",
    preview: "Preview",
    previewTitle: "Email Preview",
    previewNote: "As it will appear in the recipient's inbox",
    previewEmpty: "Nothing to preview.",
    previewTo: "To",
    previewYou: "you",
    previewNow: "now",
    close: "Close",
    save: "Create",
    cancel: "Cancel",
    empty: "No simulations yet. Create your first test.",
    draft: "Draft",
    sent: "Sent",
    send: "Send",
    sendTitle: "Send Simulation",
    sendConfirm: (n: number) => `A real phishing test email will be sent to ${n} employees. Continue?`,
    detail: "Details",
    delete: "Delete",
    deleteTitle: "Delete Simulation",
    deleteConfirm: (name: string) => `Simulation "${name}" and all its results will be deleted. Are you sure?`,
    cols: ["Simulation", "Company", "Status", "Sent", "Opened", "Clicked", "Form", ""],
  },
} as const;

export default function SimulationsManager({
  campaigns,
  companies,
  lang,
}: {
  campaigns: Campaign[];
  companies: CompanyOption[];
  lang: "TR" | "EN";
}) {
  const t = L[lang];
  const [addOpen, setAddOpen] = useState(false);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-500">{t.count(campaigns.length)}</p>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700">
            <Plus className="h-4 w-4" />
            {t.add}
          </DialogTrigger>
          <DialogContent className="bg-white border-slate-200 text-slate-900 max-w-lg">
            <DialogHeader>
              <DialogTitle>{t.newTitle}</DialogTitle>
            </DialogHeader>
            <CampaignForm lang={lang} companies={companies} onDone={() => setAddOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {campaigns.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-slate-500 shadow-sm">
          {t.empty}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                {t.cols.map((c, i) => (
                  <th key={i} className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 text-sm font-medium text-slate-900">
                    <Link href={`/admin/simulations/${c.id}`} className="hover:text-blue-600 hover:underline">
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-sm text-slate-500">{c.companyName}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs ${
                        c.status === "sent" ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {c.status === "sent" ? t.sent : t.draft}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm text-slate-600">{c.sent}/{c.total}</td>
                  <td className="px-5 py-3 text-sm text-amber-600">{c.opened}</td>
                  <td className="px-5 py-3 text-sm text-orange-600">{c.clicked}</td>
                  <td className="px-5 py-3 text-sm font-semibold text-red-600">{c.submitted}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {c.status !== "sent" && <SendButton campaign={c} lang={lang} />}
                      <Link
                        href={`/admin/simulations/${c.id}`}
                        className="flex h-8 items-center rounded-lg px-2 text-xs text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                      >
                        {t.detail}
                      </Link>
                      <DeleteButton campaign={c} lang={lang} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Funnel legend */}
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1"><Send className="h-3 w-3" /> {t.cols[3]}</span>
        <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {t.cols[4]}</span>
        <span className="inline-flex items-center gap-1"><MousePointerClick className="h-3 w-3" /> {t.cols[5]}</span>
        <span className="inline-flex items-center gap-1"><KeyRound className="h-3 w-3" /> {t.cols[6]}</span>
      </div>
    </div>
  );
}

function CampaignForm({
  lang,
  companies,
  onDone,
}: {
  lang: "TR" | "EN";
  companies: CompanyOption[];
  onDone: () => void;
}) {
  const t = L[lang];
  const [state, formAction, pending] = useActionState(createSimCampaign, undefined);

  const [templateId, setTemplateId] = useState("");
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [fromName, setFromName] = useState("");
  const [bodyHtml, setBodyHtml] = useState("");
  const [useSystemSmtp, setUseSystemSmtp] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (state?.success) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  function applyTemplate(id: string) {
    setTemplateId(id);
    const tpl = SIM_TEMPLATES.find((x) => x.id === id);
    if (!tpl) return;
    setName(tpl.name);
    setSubject(tpl.subject);
    setFromName(tpl.fromName);
    setBodyHtml(tpl.bodyHtml);
  }

  return (
    <form action={formAction} className="mt-2 space-y-4">
      <div className="space-y-2">
        <Label className="text-slate-700">{t.template}</Label>
        <select
          value={templateId}
          onChange={(e) => applyTemplate(e.target.value)}
          className="w-full h-9 rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3"
        >
          <option value="">{t.templatePlaceholder}</option>
          {SIM_TEMPLATES.map((tpl) => (
            <option key={tpl.id} value={tpl.id}>{tpl.label}</option>
          ))}
        </select>
        <p className="text-xs text-slate-400">{t.templateHint}</p>
      </div>
      <div className="space-y-2">
        <Label className="text-slate-700">{t.name}</Label>
        <Input
          name="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="bg-white border-slate-300 text-slate-900"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label className="text-slate-700">{t.company}</Label>
          <select
            name="companyId"
            defaultValue=""
            required
            className="w-full h-9 rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3"
          >
            <option value="" disabled>{t.companyPlaceholder}</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label className="text-slate-700">{t.from}</Label>
          <Input
            name="fromName"
            placeholder={t.fromHint}
            value={fromName}
            onChange={(e) => setFromName(e.target.value)}
            className="bg-white border-slate-300 text-slate-900"
          />
        </div>
      </div>
      <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 cursor-pointer">
        <input
          type="checkbox"
          name="useSystemSmtp"
          checked={useSystemSmtp}
          onChange={(e) => setUseSystemSmtp(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
        />
        <span className="min-w-0">
          <span className="block text-sm font-medium text-slate-800">{t.systemSmtp}</span>
          <span className="block text-xs text-slate-500">{t.systemSmtpHint}</span>
        </span>
      </label>
      <div className="space-y-2">
        <Label className="text-slate-700">{t.subject}</Label>
        <Input
          name="subject"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="bg-white border-slate-300 text-slate-900"
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-slate-700">{t.body}</Label>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            disabled={!bodyHtml.trim()}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent"
          >
            <Eye className="h-3.5 w-3.5" />
            {t.preview}
          </button>
        </div>
        <textarea
          name="bodyHtml"
          required
          rows={7}
          value={bodyHtml}
          onChange={(e) => setBodyHtml(e.target.value)}
          placeholder={`<p>Merhaba,</p><p>Hesabınızı doğrulayın: <a href="{{link}}">Tıklayın</a></p>`}
          className="w-full rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3 py-2 font-mono"
        />
        <p className="text-xs text-slate-400">{t.bodyHint}</p>
      </div>

      <EmailPreview
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        lang={lang}
        subject={subject}
        fromName={fromName}
        bodyHtml={bodyHtml}
      />
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onDone}>{t.cancel}</Button>
        <Button type="submit" disabled={pending} className="bg-blue-600 hover:bg-blue-700">
          {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {t.save}
        </Button>
      </div>
    </form>
  );
}

/**
 * Alıcının gelen kutusunda maili nasıl göreceğini gösteren "yeni Outlook" tarzı
 * okuma bölmesi önizlemesi. E-posta HTML'i, uygulamanın stillerinden izole olması
 * için sandbox'lı bir iframe içinde render edilir (script çalışmaz).
 */
function EmailPreview({
  open,
  onClose,
  lang,
  subject,
  fromName,
  bodyHtml,
}: {
  open: boolean;
  onClose: () => void;
  lang: "TR" | "EN";
  subject: string;
  fromName: string;
  bodyHtml: string;
}) {
  const t = L[lang];
  if (!open) return null;

  // "Görünen Ad <email>" biçimini ayrıştır; yoksa yalnızca adı kullan.
  const m = fromName.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  const senderName = (m ? m[1].trim() : fromName.trim()) || "—";
  const senderEmail = m ? m[2].trim() : "";
  const initial = (senderName.charAt(0) || "?").toLocaleUpperCase(lang === "TR" ? "tr-TR" : "en-US");

  // {{link}} önizlemede zararsız "#" ile değişir. Sandbox + srcDoc = güvenli statik render.
  const doc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#ffffff">${
    bodyHtml.includes("{{link}}") ? bodyHtml.replaceAll("{{link}}", "#") : bodyHtml
  }</body></html>`;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Başlık çubuğu */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">{t.previewTitle}</p>
            <p className="text-xs text-slate-400">{t.previewNote}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label={t.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Outlook tarzı okuma bölmesi */}
        <div className="overflow-y-auto">
          <div className="px-6 pt-5 pb-3">
            <h2 className="break-words text-xl font-semibold text-slate-900">{subject || "—"}</h2>
          </div>
          <div className="flex items-start gap-3 border-b border-slate-100 px-6 pb-4">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {senderName}
                  {senderEmail ? (
                    <span className="ml-1 font-normal text-slate-400">&lt;{senderEmail}&gt;</span>
                  ) : null}
                </p>
                <span className="flex-shrink-0 text-xs text-slate-400">{t.previewNow}</span>
              </div>
              <p className="text-xs text-slate-500">
                {t.previewTo}: {t.previewYou}
              </p>
            </div>
          </div>
          <iframe
            title="email-preview"
            srcDoc={doc}
            sandbox=""
            className="h-[52vh] w-full border-0 bg-white"
          />
        </div>
      </div>
    </div>
  );
}

function SendButton({ campaign, lang }: { campaign: Campaign; lang: "TR" | "EN" }) {
  const t = L[lang];
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  function handleConfirm() {
    start(async () => {
      const res = await sendSimCampaign(campaign.id);
      if (res?.error) {
        toast.error(res.error);
      } else if (res?.success) {
        router.refresh();
      }
      setOpen(false);
    });
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-600 px-2.5 text-xs font-medium text-white hover:bg-blue-700"
      >
        <Send className="h-3.5 w-3.5" />
        {t.send}
      </button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title={t.sendTitle}
        description={t.sendConfirm(campaign.total)}
        confirmLabel={t.send}
        cancelLabel={t.cancel}
        onConfirm={handleConfirm}
        loading={pending}
      />
    </>
  );
}

function DeleteButton({ campaign, lang }: { campaign: Campaign; lang: "TR" | "EN" }) {
  const t = L[lang];
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  function handleConfirm() {
    start(async () => {
      const res = await deleteSimCampaign(campaign.id);
      if (res?.error) {
        toast.error(res.error);
      } else {
        router.refresh();
      }
      setOpen(false);
    });
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
        title={t.delete}
      >
        <Trash2 className="h-4 w-4" />
      </button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title={t.deleteTitle}
        description={t.deleteConfirm(campaign.name)}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        destructive
        onConfirm={handleConfirm}
        loading={pending}
      />
    </>
  );
}
