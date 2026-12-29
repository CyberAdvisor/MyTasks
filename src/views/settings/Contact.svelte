<!--
  Settings › Questions, Problems, Suggestions? (FR-25.3): name, contact email,
  type and details, all required, from which Create Email writes an email and
  opens it in the user's own mail app. The app can't tell whether a mail app
  opened, so the page then says what to do if none did: open it again, or copy
  the message. What's typed stays while the app is open (state/contact).
-->
<script lang="ts">
  import { tick } from 'svelte';
  import Segmented from '../../components/Segmented.svelte';
  import {
    CONTACT_EMAIL,
    CONTACT_TYPES,
    DETAILS_CHARS,
    contactErrors,
    contactMessage,
    mailtoUrl,
    messageText,
    type ContactErrors,
    type ContactFields,
    type ContactMessage,
  } from '../../lib/model/contact';
  import { contact } from '../../lib/state/contact.svelte';
  import { versionLabel } from '../../lib/version';

  const types = CONTACT_TYPES.map((t) => ({ value: t, label: t }));

  let form: HTMLFormElement;
  let errors = $state<ContactErrors>({});
  /** The email last created, until a field changes. */
  let made = $state<ContactMessage | null>(null);
  /** Copy Message's result. */
  let note = $state('');

  /** A field changed: its error goes, and the email made before no longer matches. */
  function changed(field: keyof ContactFields): void {
    delete errors[field];
    made = null;
    note = '';
  }

  async function create(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    note = '';
    errors = contactErrors(contact);
    if (Object.keys(errors).length) {
      made = null;
      await tick();
      form.querySelector<HTMLElement>('[aria-invalid="true"], .invalid button')?.focus();
      return;
    }
    made = contactMessage(contact, versionLabel());
    const link = Object.assign(document.createElement('a'), { href: mailtoUrl(made) });
    document.body.append(link);
    link.click();
    link.remove();
  }

  async function copy(): Promise<void> {
    if (!made) return;
    try {
      await navigator.clipboard.writeText(messageText(made));
      note = 'Copied.';
    } catch {
      note = `Couldn't copy. Write to ${CONTACT_EMAIL} and copy the details from this page.`;
    }
  }
</script>

<section aria-labelledby="contact-heading">
  <h2 id="contact-heading">Questions, Problems, Suggestions?</h2>
  <p class="help">Fill this in and My Tasks writes an email for you to send from your own mail app. All fields are required.</p>
  <form bind:this={form} onsubmit={(e) => void create(e)} novalidate>
    <label class="form-label" for="contact-name">Name</label>
    <input
      id="contact-name"
      class="form-field"
      type="text"
      autocomplete="name"
      bind:value={contact.name}
      oninput={() => changed('name')}
      aria-invalid={!!errors.name}
      aria-describedby="contact-name-error"
    />
    <p class="field-error" id="contact-name-error">{errors.name ?? ''}</p>

    <label class="form-label" for="contact-email">Contact email</label>
    <input
      id="contact-email"
      class="form-field"
      type="email"
      autocomplete="email"
      bind:value={contact.email}
      oninput={() => changed('email')}
      aria-invalid={!!errors.email}
      aria-describedby="contact-email-error contact-email-help"
    />
    <p class="field-error" id="contact-email-error">{errors.email ?? ''}</p>
    <p class="help" id="contact-email-help">Replies go to this address.</p>

    <div class="type" class:invalid={!!errors.type}>
      <span class="form-label">Type</span>
      <Segmented
        options={types}
        value={contact.type}
        label="Type"
        onchange={(t) => {
          contact.type = t;
          changed('type');
        }}
      />
      <p class="field-error">{errors.type ?? ''}</p>
    </div>

    <label class="form-label" for="contact-details">Details</label>
    <textarea
      id="contact-details"
      class="form-field"
      rows="7"
      bind:value={contact.details}
      oninput={() => changed('details')}
      aria-invalid={!!errors.details}
      aria-describedby="contact-details-error contact-details-help"
    ></textarea>
    <p class="field-error" id="contact-details-error">{errors.details ?? ''}</p>
    <p class="help" id="contact-details-help">
      Up to {DETAILS_CHARS.toLocaleString('en-US')} characters. Attach screenshots or files in your mail app, before you send.
    </p>

    <p class="included">Included automatically: <strong>My Tasks {versionLabel()}</strong>. None of your tasks are included.</p>
    <button type="submit" class="btn-primary">Create Email</button>
  </form>

  <div role="status">
    {#if made}
      <div class="made">
        <p><strong>Your email should now be open in your mail app.</strong> It isn't sent until you send it there.</p>
        <p>
          Nothing opened? <a href={mailtoUrl(made)}>Open the email again</a>, or copy the message and send it to
          <span class="address">{CONTACT_EMAIL}</span> from any email account.
        </p>
        <button type="button" class="outline" onclick={() => void copy()}>Copy Message</button>
        {#if note}<p class="help copied">{note}</p>{/if}
      </div>
    {/if}
  </div>
</section>

<style>
  .form-field {
    margin-bottom: 0;
    color: var(--text);
  }
  textarea {
    display: block;
    font-family: inherit;
    line-height: 1.45;
    resize: vertical;
  }
  .form-field[aria-invalid='true'] {
    border-color: var(--danger);
  }
  .form-label:not(:first-child) {
    margin-top: 14px;
  }
  .type {
    margin-top: 14px;
  }
  .field-error {
    margin: 4px 0 0;
    color: var(--danger);
    font-size: 13px;
  }
  .field-error:empty {
    display: none;
  }
  .included {
    margin: 14px 0;
    padding: 8px 10px;
    border-radius: var(--radius);
    background: var(--chip-bg);
    color: var(--text-2);
    font-size: 13px;
  }
  .made {
    margin-top: 14px;
    padding: 12px 14px;
    border: 1px solid var(--surface-border);
    border-radius: 8px;
    font-size: 14px;
    line-height: 1.45;
  }
  .made p {
    margin: 0 0 8px;
  }
  .made p.copied {
    margin: 8px 0 0;
  }
  .made a {
    color: var(--accent-text);
  }
  .address {
    user-select: text;
    overflow-wrap: anywhere;
  }
  /* Phones: the page's own title already says it; 16 px so iOS doesn't zoom in on a field. */
  @media (max-width: 767px) {
    #contact-heading {
      display: none;
    }
    .form-field {
      font-size: 16px;
    }
  }
</style>
