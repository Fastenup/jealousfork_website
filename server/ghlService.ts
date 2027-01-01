// GoHighLevel (GHL) email for jealousfork.com: order confirmations and the contact form go out through
// the Jealous Fork GHL sub-account (the same sub-account Kian uses for guest email and CRM sync).
// API v2: https://services.leadconnectorhq.com, Private Integration token (pit-...) as Bearer.
// Send = upsert contact (POST /contacts/upsert) then POST /conversations/messages { type: "Email" }.
// Website contacts get tags jf-website + jf-website-order / jf-website-contact; never a marketing tag.
type ContactFormData = { firstName: string; lastName: string; email: string; phone?: string | null; message: string };

type SendResult = { success: boolean; messageId?: string; error?: string };

const BASE = (process.env.GHL_API_BASE || "https://services.leadconnectorhq.com").replace(/\/$/, "");
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function ghlConfigured(): boolean {
  return !!(process.env.GHL_API_TOKEN && process.env.GHL_LOCATION_ID);
}

export class GhlEmailService {
  private token: string;
  private locationId: string;

  constructor() {
    const token = process.env.GHL_API_TOKEN, loc = process.env.GHL_LOCATION_ID;
    if (!token || !loc) throw new Error("GHL_API_TOKEN and GHL_LOCATION_ID are required");
    this.token = token.trim();
    this.locationId = loc.trim();
  }

  private async call<T = any>(method: string, path: string, body: unknown, version: string): Promise<T> {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: { Authorization: `Bearer ${this.token}`, Version: version, "Content-Type": "application/json", Accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    if (!res.ok) {
      const err: any = new Error(`GHL ${method} ${path.split("?")[0]} HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return (text ? JSON.parse(text) : {}) as T;
  }

  private async upsertContact(c: { email: string; name?: string; phone?: string | null; tags: string[] }): Promise<string> {
    const parts = (c.name || "").trim().split(/\s+/).filter(Boolean);
    const body: Record<string, unknown> = {
      locationId: this.locationId,
      email: c.email,
      tags: c.tags,
      source: "jealousfork.com",
    };
    if (parts.length) { body.firstName = parts[0]; if (parts.length > 1) body.lastName = parts.slice(1).join(" "); }
    if (c.phone) body.phone = c.phone;
    const j = await this.call<any>("POST", "/contacts/upsert", body, "2021-07-28");
    const id = j?.contact?.id || j?.id;
    if (!id) throw new Error("GHL upsert returned no contact id");
    return id;
  }

  private async sendEmail(contactId: string, subject: string, html: string): Promise<string | undefined> {
    const body: Record<string, unknown> = { type: "Email", contactId, subject, html };
    const from = process.env.GHL_EMAIL_FROM; // e.g. "Jealous Fork <orders@mg.jealousfork.com>", only once the domain is verified in GHL
    if (from) body.emailFrom = from;
    const j = await this.call<any>("POST", "/conversations/messages", body, "2021-04-15");
    return j?.emailMessageId || j?.messageId;
  }

  private fail(where: string, error: any): SendResult {
    const status = error?.status;
    console.error(`GHL ${where} error:`, status || "", error?.message || "");
    return { success: false, error: status ? `HTTP ${status}` : (error?.message || "send failed") };
  }

  /** Order confirmation to the guest (plain, readable on any phone). */
  async sendOrderConfirmation(to: { email: string; name: string; phone?: string | null }, subject: string, text: string): Promise<SendResult> {
    try {
      const contactId = await this.upsertContact({ email: to.email, name: to.name, phone: to.phone, tags: ["jf-website", "jf-website-order"] });
      const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:560px"><pre style="font-family:inherit;white-space:pre-wrap;margin:0">${esc(text)}</pre></div>`;
      const messageId = await this.sendEmail(contactId, subject, html);
      return { success: true, messageId };
    } catch (e: any) {
      return this.fail("order confirmation", e);
    }
  }

  /** Contact form: the guest lands in the CRM (with the message as a note) and the restaurant inbox gets the message. */
  async sendContactEmail(d: ContactFormData): Promise<SendResult> {
    try {
      const name = `${d.firstName} ${d.lastName}`.trim();
      const guestId = await this.upsertContact({ email: d.email, name, phone: d.phone, tags: ["jf-website", "jf-website-contact"] });
      await this.call("POST", `/contacts/${guestId}/notes`, { body: `Website contact form:\n${d.message}` }, "2021-07-28").catch(() => {});
      const inbox = process.env.RESTAURANT_EMAIL || "hello@jealousfork.com";
      const inboxId = await this.upsertContact({ email: inbox, name: "Jealous Fork Inbox", tags: ["jf-internal"] });
      const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:560px">
<p><strong>New message from the website contact form</strong></p>
<p>Name: ${esc(name)}<br>Email: <a href="mailto:${esc(d.email)}">${esc(d.email)}</a>${d.phone ? `<br>Phone: ${esc(d.phone)}` : ""}</p>
<pre style="font-family:inherit;white-space:pre-wrap;margin:0;padding:12px;background:#f5f1ea;border-radius:8px">${esc(d.message)}</pre>
<p style="color:#666;font-size:13px">Answer the guest at the email above. The guest is saved in the Jealous Fork CRM with this message as a note.</p></div>`;
      const messageId = await this.sendEmail(inboxId, `New contact form message from ${name}`, html);
      return { success: true, messageId };
    } catch (e: any) {
      return this.fail("contact form", e);
    }
  }

  async testConnection(): Promise<{ success: boolean; error?: string; message?: string }> {
    try {
      await this.call("GET", `/locations/${this.locationId}/customFields`, undefined, "2021-07-28");
      return { success: true, message: "Connected to the Jealous Fork GoHighLevel sub-account" };
    } catch (e: any) {
      return { success: false, error: e?.status ? `HTTP ${e.status}` : e?.message };
    }
  }
}

/** GHL when configured, otherwise the old Brevo path. */
export async function getEmailService(): Promise<Pick<GhlEmailService, "sendOrderConfirmation" | "sendContactEmail" | "testConnection">> {
  if (ghlConfigured()) return new GhlEmailService();
  const { BrevoEmailService } = await import("./brevoService");
  return new BrevoEmailService() as any;
}
