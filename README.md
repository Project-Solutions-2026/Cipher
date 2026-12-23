# Cipher

Scramble a message with a password, then paste it into any chat, email or note. Only someone with the password can read it. Cipher is an app for [Solutions Hub](https://github.com/Project-Solutions-2026/Solutions-Hub).

![Cipher in Solutions Hub](screenshot.png)

## Videos

How to use it (57 s):

https://github.com/user-attachments/assets/e5148e18-3818-4621-ae37-d0bad4dac1cf

Promo (31 s):

https://github.com/user-attachments/assets/4686f8ca-f965-458c-baa6-c0e0db7b942e

## Install it

You need Solutions Hub 0.3 or newer. In the hub, go to Home, Community app, Add from GitHub, and paste:

```
https://github.com/Project-Solutions-2026/Cipher
```

## How to use it

**To scramble:** type your message, type a password and press Scramble. Press Copy and paste the result wherever you like. It starts with `CIPHER1:`.

**To read:** paste the scrambled message into the same box, type the password and press Read. It's fine if the message has other text around it, or if a chat app has split it over several lines.

Tell the other person the password a different way, never in the same chat as the message. Agree on it in person if you can.

## What it uses

- **Files:** none.
- **Saved data:** none. Messages and passwords are gone when you close the app.
- **Internet:** none. It never sends anything anywhere.

## How it works

- Your password is turned into a key with PBKDF2-SHA256 and 600,000 rounds, with a random salt for every message.
- The message is encrypted with AES-256-GCM, so any change to the scrambled text is detected. A wrong password or a changed message both give the same answer and nothing is shown.
- The same message scrambled twice looks completely different each time.
- Everything uses the encryption built into the hub's web engine. There are no outside libraries.

The message format is written out at the top of [cipher.js](cipher.js), so anyone can check it or write a compatible tool.

## Licence

MIT. See [LICENSE](LICENSE).
