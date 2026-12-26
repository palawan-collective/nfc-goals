import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, Loader2, MessageCircle, Send, X } from "lucide-react";
import * as live from "../live";

type ChatMessage = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = ["What can I do here?", "How do I contact reception?", "What is on the menu?"];

/**
 * Guest-facing assistant on the public guest page. It only appears when the owner's own AI
 * connection has passed a real test, and it answers from the business's public page content.
 */
export default function GuestAssistant({ slug, businessName, page, enabled }: { slug: string; businessName: string; page: string; enabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!enabled) { setOpen(false); setMessages([]); setError(""); }
  }, [enabled, slug]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, open]);

  if (!enabled) return null;

  const greeting: ChatMessage = {
    role: "assistant",
    content: `Hi! I can help with questions about ${businessName} using the details on this page. For orders, bookings or payments, please use the buttons here.`,
  };
  const shown = messages.length ? messages : [greeting];

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    setError("");
    const history = messages.slice(-8).map((item) => ({ role: item.role, content: item.content }));
    setMessages((current) => [...current, { role: "user", content: question }]);
    setInput("");
    setBusy(true);
    try {
      const result = await live.askGuestAssistant(slug, { message: question, page, history });
      setMessages((current) => [...current, { role: "assistant", content: result.reply }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The assistant is unavailable right now. Please contact reception.");
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => { event.preventDefault(); void send(input); };

  return (
    <>
      {!open && (
        <button type="button" className="mq-guest-assistant-fab" onClick={() => { setError(""); setOpen(true); }} aria-label={`Ask ${businessName} a question`}>
          <MessageCircle /><span>Ask us</span>
        </button>
      )}
      {open && (
        <section className="mq-guest-assistant" role="dialog" aria-label={`${businessName} guest assistant`}>
          <header>
            <div>
              <span><Bot /></span>
              <div><b>{businessName} Assistant</b><small>Answers from this guest page</small></div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant"><X /></button>
          </header>
          <div className="mq-guest-assistant__messages" ref={listRef} aria-live="polite">
            {shown.map((message, index) => <p key={index} className={`is-${message.role}`}>{message.content}</p>)}
            {busy && <p className="is-assistant is-typing"><Loader2 className="mq-spin" /> Checking the guest page…</p>}
            {error && <p className="mq-guest-assistant__error" role="alert">{error}</p>}
          </div>
          {!messages.length && (
            <div className="mq-guest-assistant__chips">
              {SUGGESTIONS.map((chip) => <button key={chip} type="button" onClick={() => void send(chip)} disabled={busy}>{chip}</button>)}
            </div>
          )}
          <form onSubmit={submit}>
            <input ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask a question…" maxLength={600} aria-label="Your question" autoComplete="off" />
            <button type="submit" disabled={busy || !input.trim()} aria-label="Send question">{busy ? <Loader2 className="mq-spin" /> : <Send />}</button>
          </form>
          <small className="mq-guest-assistant__note">Answers come from this business's guest page. It cannot place orders, bookings or payments.</small>
        </section>
      )}
    </>
  );
}
