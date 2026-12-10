"use client";

import type { Lang } from "@/lib/quiz";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Link2 } from "lucide-react";

export interface ScenarioProps {
  lang: Lang;
  /** -1 = tooltip yok; 0..n-1 = ilgili tüyo gösterilir */
  activeTrick: number;
}

/* ---------------------------------------------------------------- Alıcı (quizi çözen çalışan) */
export interface Recipient {
  name: string;
  email: string;
}
const DEFAULT_RECIPIENT: Record<Lang, Recipient> = {
  TR: { name: "Ayşe Kaya", email: "ayse.kaya@waternet.com.tr" },
  EN: { name: "John Sparkman", email: "jsparkman@purunity.co" },
};
const RecipientContext = createContext<Recipient | null>(null);

export function RecipientProvider({ value, children }: { value: Recipient | null; children: ReactNode }) {
  return <RecipientContext.Provider value={value}>{children}</RecipientContext.Provider>;
}

/** E-postanın alıcısı: giriş yapmış çalışan; yoksa dile göre örnek kişi. */
export function useRecipient(lang: Lang): Recipient & { first: string; domain: string } {
  const r = useContext(RecipientContext) ?? DEFAULT_RECIPIENT[lang];
  const name = r.name?.trim() || DEFAULT_RECIPIENT[lang].name;
  const email = r.email?.trim() || DEFAULT_RECIPIENT[lang].email;
  return { name, email, first: name.split(/\s+/)[0], domain: email.split("@")[1] || "" };
}

/** Şirket alan adına tek harf farkıyla benzeyen sahte alan adı (rn↔m, i→l, l→i, o→0). */
export function lookalikeDomain(domain: string): string {
  const d = domain.toLowerCase();
  const dot = d.indexOf(".");
  const head = dot > 0 ? d.slice(0, dot) : d;
  const tail = dot > 0 ? d.slice(dot) : "";
  const swaps: [RegExp, string][] = [[/rn/, "m"], [/m/, "rn"], [/i/, "l"], [/l/, "i"], [/o/, "0"], [/e/, "3"]];
  for (const [re, to] of swaps) if (re.test(head)) return head.replace(re, to) + tail;
  return head + head.slice(-1) + tail;
}

/* ---------------------------------------------------------------- URL önizleme (tarayıcı durum çubuğu gibi) */
type SetPreview = (url: string | null) => void;
const LinkPreviewContext = createContext<SetPreview>(() => {});

function useSetPreview() {
  return useContext(LinkPreviewContext);
}

function UrlStatusBar({ url, corner = "rounded-bl-xl" }: { url: string | null; corner?: string }) {
  if (!url) return null;
  const secure = url.startsWith("https://");
  return (
    <div className={`pointer-events-none absolute bottom-0 left-0 z-20 flex max-w-[92%] items-center gap-1.5 rounded-tr-lg ${corner} bg-slate-900 px-3 py-1.5 text-[11px] text-slate-100 shadow-lg`}>
      <Link2 className="h-3 w-3 flex-shrink-0 opacity-70" />
      <span className="truncate">
        {secure && <span className="text-green-400">🔒 </span>}
        {url}
      </span>
    </div>
  );
}

/** Link/buton URL'sini hover veya aktif tüyo sırasında durum çubuğunda gösterir */
function useLinkBehavior(href?: string, active?: boolean) {
  const setPreview = useSetPreview();
  useEffect(() => {
    if (active && href) {
      setPreview(href);
      return () => setPreview(null);
    }
  }, [active, href, setPreview]);
  return {
    onMouseEnter: () => href && setPreview(href),
    onMouseLeave: () => setPreview(null),
  };
}

/* ---------------------------------------------------------------- Vurgu (fosforlu kalem) */
export function Highlight({
  active,
  children,
  className = "",
}: {
  active: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`relative rounded-[4px] transition-all duration-300 ${
        active ? "bg-amber-200/80 shadow-[0_0_0_3px_rgba(245,158,11,0.35)]" : ""
      } ${className}`}
      style={
        active
          ? ({ boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" } as CSSProperties)
          : undefined
      }
    >
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------- Tooltip (modern beyaz kart) */
export function Tooltip({
  show,
  text,
  style,
  className = "",
  arrow = "bottom",
}: {
  show: boolean;
  text: string;
  style?: CSSProperties;
  className?: string;
  arrow?: "top" | "bottom" | "left" | "right";
}) {
  if (!show) return null;
  const arrowCls: Record<string, string> = {
    bottom:
      "after:top-full after:left-6 after:border-t-white after:border-t-8 after:border-x-transparent after:border-x-8 after:border-b-0",
    top: "after:bottom-full after:left-6 after:border-b-white after:border-b-8 after:border-x-transparent after:border-x-8 after:border-t-0",
    left: "after:right-full after:top-4 after:border-r-white after:border-r-8 after:border-y-transparent after:border-y-8 after:border-l-0",
    right:
      "after:left-full after:top-4 after:border-l-white after:border-l-8 after:border-y-transparent after:border-y-8 after:border-r-0",
  };
  return (
    <div
      style={style}
      className={`absolute z-30 w-64 max-w-[80vw] animate-[fadeIn_0.2s_ease-out] overflow-hidden rounded-xl bg-white text-xs leading-relaxed text-slate-700 shadow-2xl ring-1 ring-slate-900/10 after:absolute after:h-0 after:w-0 ${arrowCls[arrow]} ${className}`}
    >
      <div className="flex gap-2.5 p-3.5">
        <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px]">
          💡
        </span>
        <span>{text}</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- E-posta başlığı */
export function EmailHeader({
  initial,
  avatarColor,
  name,
  email,
  time,
  lang,
  emailHighlight,
}: {
  initial: string;
  avatarColor: string;
  name: string;
  email: string;
  time: string;
  lang: Lang;
  emailHighlight?: boolean;
}) {
  const to = useRecipient(lang);
  return (
    <div className="flex items-start gap-3 px-4 pt-4">
      <div
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-sm font-medium text-white"
        style={{ backgroundColor: avatarColor }}
      >
        {initial}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <div className="truncate text-sm">
            <span className="font-semibold text-slate-800">{name}</span>{" "}
            <Highlight active={!!emailHighlight} className="text-slate-500">
              &lt;{email}&gt;
            </Highlight>
          </div>
          <span className="flex-shrink-0 text-xs text-slate-400">{time}</span>
        </div>
        <div className="truncate text-xs text-slate-500">
          {lang === "EN" ? "To:" : "Alıcı:"} {to.name} &lt;{to.email}&gt; ▾
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- E-posta kartı (URL durum çubuğu sağlar) */
export function EmailCard({ children }: { children: ReactNode }) {
  const [url, setUrl] = useState<string | null>(null);
  return (
    <LinkPreviewContext.Provider value={setUrl}>
      <div className="relative mx-auto w-full max-w-xl rounded-xl border border-slate-200 bg-white pb-7 text-left shadow-sm">
        {children}
        <UrlStatusBar url={url} />
      </div>
    </LinkPreviewContext.Provider>
  );
}

/* ---------------------------------------------------------------- Buton (URL'li, tıklanamaz) */
export function FakeButton({
  children,
  color = "#1a73e8",
  href,
  active,
}: {
  children: ReactNode;
  color?: string;
  href?: string;
  active?: boolean;
}) {
  const behavior = useLinkBehavior(href, active);
  return (
    <span
      {...behavior}
      className="inline-block cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium text-white transition-shadow hover:shadow-md"
      style={{ backgroundColor: color }}
    >
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------- Satır içi e-posta bağlantısı */
export function EmailLink({
  children,
  href,
  active,
}: {
  children: ReactNode;
  href?: string;
  active?: boolean;
}) {
  const behavior = useLinkBehavior(href, active);
  return (
    <Highlight active={!!active}>
      <span {...behavior} className="cursor-pointer text-blue-600 underline">
        {children}
      </span>
    </Highlight>
  );
}

/* ---------------------------------------------------------------- SMS telefon çerçevesi (URL durum çubuğu sağlar) */
export function Phone({
  sender,
  children,
  senderHighlight,
}: {
  sender: string;
  children: ReactNode;
  senderHighlight?: boolean;
}) {
  const [url, setUrl] = useState<string | null>(null);
  return (
    <LinkPreviewContext.Provider value={setUrl}>
      <div className="relative mx-auto w-[300px] max-w-full rounded-[2rem] border-[6px] border-slate-700 bg-white shadow-md">
        <div className="rounded-t-[1.625rem] bg-slate-100 px-4 py-3 text-center">
          <div className="mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-300 text-xs">
            ☻
          </div>
          <Highlight active={!!senderHighlight} className="text-sm font-medium text-slate-700">
            {sender}
          </Highlight>
        </div>
        <div className="relative min-h-[280px] space-y-2 px-3 py-4">{children}</div>
        <UrlStatusBar url={url} corner="rounded-bl-[1.625rem]" />
      </div>
    </LinkPreviewContext.Provider>
  );
}

/* ---------------------------------------------------------------- Gelen SMS balonu */
export function SmsBubble({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-[80%] rounded-2xl rounded-tl-sm bg-slate-100 px-3 py-2 text-xs leading-relaxed text-slate-700">
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------- SMS içindeki bağlantı (URL'li) */
export function SmsLink({
  active,
  href,
  children,
}: {
  active?: boolean;
  href?: string;
  children: ReactNode;
}) {
  const behavior = useLinkBehavior(href, active);
  return (
    <Highlight active={!!active} className="break-all">
      <span {...behavior} className="cursor-pointer break-all text-blue-600 underline">
        {children}
      </span>
    </Highlight>
  );
}

/* ---------------------------------------------------------------- E-posta eki */
export function EmailAttachment({
  name,
  size,
  active,
}: {
  name: string;
  size: string;
  active?: boolean;
}) {
  const ext = name.split(".").pop()?.toUpperCase() ?? "";
  return (
    <Highlight active={!!active} className="inline-block">
      <span className="inline-flex max-w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2">
        <span className="flex h-8 w-7 flex-shrink-0 items-end justify-center rounded-sm bg-orange-600 pb-1 text-[8px] font-bold text-white">
          {ext}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-xs font-medium text-slate-700">{name}</span>
          <span className="block text-[11px] text-slate-400">{size}</span>
        </span>
      </span>
    </Highlight>
  );
}
