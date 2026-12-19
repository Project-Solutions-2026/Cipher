// Cipher message format, version 1
//
//   "CIPHER1:" followed by base64url of:
//     bytes 0-3    PBKDF2 rounds, big-endian
//     bytes 4-19   salt (random, 16 bytes)
//     bytes 20-31  nonce (random, 12 bytes)
//     bytes 32-    AES-256-GCM ciphertext of the UTF-8 message, with "CIPHER1" + bytes 0-31 as additional data

const Cipher = (() => {
  const PREFIX = "CIPHER1:";
  const ROUNDS = 600000;

  function b64url(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function fromB64url(text) {
    const t = text.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(t + "===".slice((t.length + 3) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function aad(head) {
    const tag = new TextEncoder().encode("CIPHER1");
    const out = new Uint8Array(tag.length + head.length);
    out.set(tag, 0); out.set(head, tag.length);
    return out;
  }
  async function keyFrom(password, salt, rounds) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }

  async function scramble(message, password) {
    const head = new Uint8Array(32);
    new DataView(head.buffer).setUint32(0, ROUNDS);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    head.set(salt, 4); head.set(iv, 20);
    const key = await keyFrom(password, salt, ROUNDS);
    const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad(head) }, key, new TextEncoder().encode(message)));
    const all = new Uint8Array(32 + sealed.length);
    all.set(head, 0); all.set(sealed, 32);
    return PREFIX + b64url(all);
  }

  // Finds a Cipher message inside pasted text. Chat apps sometimes break long lines, so the
  // message may be split by spaces or line breaks. Returns the possible messages, longest first;
  // the right one is the one that unscrambles, because anything else fails the integrity check.
  function find(text) {
    const i = text.indexOf(PREFIX);
    if (i < 0) return null;
    const parts = [];
    for (const word of text.slice(i + PREFIX.length).split(/\s+/)) {
      if (!word && !parts.length) continue;
      const m = word.match(/^[A-Za-z0-9_-]+/);
      if (!m) break;
      parts.push(m[0]);
      if (m[0].length !== word.length) break;
    }
    if (!parts.length) return null;
    const out = [];
    for (let k = parts.length; k >= 1; k--) out.push(parts.slice(0, k).join(""));
    return out;
  }

  async function readOne(body, password) {
    let all;
    try { all = fromB64url(body); } catch (e) { return { error: "incomplete" }; }
    if (all.length < 32 + 16) return { error: "incomplete" };
    const head = all.slice(0, 32);
    const rounds = new DataView(head.buffer).getUint32(0);
    if (rounds < 100000 || rounds > 10000000) return { error: "damaged" };
    const key = await keyFrom(password, head.slice(4, 20), rounds);
    try {
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: head.slice(20, 32), additionalData: aad(head) }, key, all.slice(32));
      return { text: new TextDecoder().decode(plain) };
    } catch (e) {
      return { error: "wrong" };
    }
  }

  async function read(text, password) {
    const options = find(text);
    if (!options) throw new Error("There's no scrambled message here. Scrambled messages start with CIPHER1:");
    let first = null;
    for (const body of options.slice(0, 6)) {
      const r = await readOne(body, password);
      if (r.text !== undefined) return r.text;
      if (!first) first = r.error;
    }
    if (first === "incomplete") throw new Error("This message is incomplete. Make sure you copied all of it.");
    if (first === "damaged") throw new Error("This message looks damaged.");
    throw new Error("Wrong password, or the message was changed or cut short.");
  }

  return { scramble, read, find };
})();
