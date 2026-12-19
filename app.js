const hub = window.SolutionsHub;
const $ = (id) => document.getElementById(id);
let busy = false;

function say(text, kind) {
  $("status").textContent = text;
  $("status").className = "status" + (kind ? " " + kind : "");
}
function show(label, text, mono) {
  $("out-label").textContent = label;
  $("output").classList.toggle("mono", !!mono);
  $("output").value = text;
  $("out-card").classList.remove("hidden");
  $("copied").textContent = "";
}
function setBusy(b) {
  busy = b;
  $("scramble").disabled = b; $("read").disabled = b;
}

$("scramble").onclick = async () => {
  const text = $("input").value, pw = $("pw").value;
  if (!text.trim()) return say("Type a message first.", "bad");
  if (Cipher.find(text)) return say("This is already scrambled. Press Read to unscramble it.", "bad");
  if (pw.length < 8) return say("Use a password of at least 8 characters.", "bad");
  setBusy(true); say("Scrambling...");
  try {
    show("Scrambled message: copy this and paste it anywhere", await Cipher.scramble(text, pw), true);
    say("Done. Send the password to the other person a different way.", "ok");
  } catch (e) { say(e.message, "bad"); }
  setBusy(false);
};

$("read").onclick = async () => {
  const text = $("input").value, pw = $("pw").value;
  if (!Cipher.find(text)) return say("Paste a scrambled message first. They start with CIPHER1:", "bad");
  if (!pw) return say("Type the password.", "bad");
  setBusy(true); say("Reading...");
  try {
    show("Message", await Cipher.read(text, pw));
    say("Unscrambled.", "ok");
  } catch (e) { say(e.message, "bad"); $("out-card").classList.add("hidden"); }
  setBusy(false);
};

$("copy").onclick = async () => {
  try { await hub.copy($("output").value); $("copied").textContent = "Copied."; }
  catch (e) { $("copied").textContent = e.message; }
};

$("clear").onclick = () => {
  $("input").value = ""; $("pw").value = ""; $("output").value = "";
  $("out-card").classList.add("hidden"); say("");
};

if (!(window.crypto && crypto.subtle)) {
  say("This version of Solutions Hub can't run Cipher. Update the hub and try again.", "bad");
  $("scramble").disabled = true; $("read").disabled = true;
}

// Enter in the password box: read a scrambled message, otherwise scramble.
$("pw").addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || busy) return;
  (Cipher.find($("input").value) ? $("read") : $("scramble")).click();
});
